// Filled silhouettes with cutouts keep the pictograms legible on any menu surface.
const silhouettes = {
  home: 'M2 10.4 12 2l10 8.4-1.5 1.8L19 11v10h-5v-7h-4v7H5V11l-1.5 1.2z',
  layers: 'm12 2 10 5.5L12 13 2 7.5zm-10 9 2.1-1.2 7.9 4.4 7.9-4.4L22 11l-10 5.5zm0 4 2.1-1.2 7.9 4.4 7.9-4.4L22 15l-10 5.5z',
  monitoring: 'M12 2a10 10 0 1 0 10 10h-2.4a7.6 7.6 0 1 1-7.6-7.6zm3.4 0v4.7l-4.6 4.6 1.9 1.9 4.6-4.6H22V6h-4V2zM12 7a5 5 0 1 0 5 5h-2.4A2.6 2.6 0 1 1 12 9.4z',
  risk: 'M12 2 3.5 5v6.1c0 5 3.1 9 8.5 11.4 5.4-2.4 8.5-6.4 8.5-11.4V5zm-1.4 14.2-3.4-3.4 1.6-1.6 1.8 1.8 4.7-4.7 1.6 1.6z',
  guides: 'M2 4c3.4-.6 6.6 0 9 2v15c-2.3-2-5.6-2.6-9-2zm20 0c-3.4-.6-6.6 0-9 2v15c2.3-2 5.6-2.6 9-2z',
  news: 'M5 2h9l5 5v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1zm8 2v5h4.5zM8 12v1.8h8V12zm0 4v1.8h8V16z',
  search: 'M10 2a8 8 0 1 0 4.8 14.4l5.2 5.2 1.8-1.8-5.2-5.2A8 8 0 0 0 10 2zm0 2.6a5.4 5.4 0 1 1 0 10.8 5.4 5.4 0 0 1 0-10.8z',
  bell: 'M12 2a6 6 0 0 0-6 6v3c0 2.1-.8 3.6-2.5 5v2h17v-2C18.8 14.6 18 13.1 18 11V8a6 6 0 0 0-6-6zm-2.5 18a2.5 2.5 0 0 0 5 0z',
  people: 'M8 4a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zm8 1a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM8 13a6 6 0 0 0-6 6v1h12v-1a6 6 0 0 0-6-6zm8 0c-.6 0-1.2.1-1.7.3A7.9 7.9 0 0 1 16 19v1h6v-1a6 6 0 0 0-6-6z',
  settings: 'm10 2-.6 2.5-1.5.8L5.4 4.6 3.6 7.7l1.8 1.8v1.8l-1.8 1.8 1.8 3.1 2.5-.7 1.5.8.6 2.5h4l.6-2.5 1.5-.8 2.5.7 1.8-3.1-1.8-1.8V9.5l1.8-1.8-1.8-3.1-2.5.7-1.5-.8L14 2zm2 5.1a3.3 3.3 0 1 1 0 6.6 3.3 3.3 0 0 1 0-6.6z',
};

export function interfaceIcon(name) {
  return `<svg class="interface-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill-rule="evenodd" d="${silhouettes[name]}"/></svg>`;
}
