// Snapshot supplied by the user on 4 December 2026.
export const mktbiStatuses = {'KPW-45': 'watch'};

export const mktbiLevels = {
  watch: {label:'Normal Waspada', rank:1},
  alert: {label:'Normal Siaga', rank:2},
  crisis: {label:'Ditengarai Krisis', rank:3},
};

export function highestMktbiStatus(locations) {
  return locations.reduce((highest,{id}) => {
    const status = mktbiStatuses[id];
    return (mktbiLevels[status]?.rank ?? 0) > (mktbiLevels[highest]?.rank ?? 0) ? status : highest;
  }, '');
}
