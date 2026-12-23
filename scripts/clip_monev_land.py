"""Clip national terrestrial archive rasters to the locally sourced Indonesia land boundary."""
import json
import math
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = ROOT / "src/monev-snapshots.json"
BOUNDARY = ROOT / "public/rainfall/boundary.geojson"
OFFSHORE_LAYERS = {"sesar", "risiko_abrasi"}


def mercator_y(latitude):
    return math.asinh(math.tan(math.radians(latitude)))


def build_mask(size, polygons, bounds):
    (south, west), (north, east) = bounds
    height_span = mercator_y(north) - mercator_y(south)
    width, height = size

    def project(point):
        longitude, latitude = point[:2]
        return (
            (longitude - west) / (east - west) * width,
            (mercator_y(north) - mercator_y(latitude)) / height_span * height,
        )

    scale = 2
    mask = Image.new("L", (width * scale, height * scale))
    draw = ImageDraw.Draw(mask)
    for exterior, *holes in polygons:
        for ring, fill in [(exterior, 255), *((hole, 0) for hole in holes)]:
            draw.polygon([(x * scale, y * scale) for x, y in map(project, ring)], fill=fill)
    return mask.resize(size, Image.Resampling.LANCZOS)


def main():
    manifest = json.loads(MANIFEST.read_text())
    polygons = json.loads(BOUNDARY.read_text())["features"][0]["geometry"]["coordinates"]
    masks = {}
    for key, metadata in manifest["layers"].items():
        if key in OFFSHORE_LAYERS or metadata.get("landClipped"):
            continue
        path = ROOT / f"public/monev-data/{key}.webp"
        with Image.open(path) as original:
            raster = original.convert("RGBA")
        if raster.size not in masks:
            masks[raster.size] = build_mask(raster.size, polygons, manifest["bounds"])
        raster.putalpha(ImageChops.multiply(raster.getchannel("A"), masks[raster.size]))
        if not raster.getbbox():
            raise ValueError(f"Empty land coverage for {key}")
        raster.save(path, lossless=True, method=4)
        metadata["landClipped"] = True
    MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")


if __name__ == "__main__":
    main()
