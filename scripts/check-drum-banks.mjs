// Verifies every (bank, sample) the moods use exists in the drum-machine index.
const url = 'https://raw.githubusercontent.com/felixroos/dough-samples/main/tidal-drum-machines.json';
const index = await (await fetch(url)).json();
const plan = {
  RolandTR909: ['bd', 'sd', 'hh', 'oh', 'cp', 'cr'],
  LinnDrum: ['bd', 'sd', 'hh', 'oh'],
  RolandTR808: ['bd', 'sd', 'hh', 'cp'],
  AkaiMPC60: ['bd', 'sd', 'hh', 'rim'],
  RolandTR707: ['bd', 'sd', 'hh'],
};
let bad = 0;
for (const [bank, names] of Object.entries(plan)) {
  for (const n of names) {
    if (!index[`${bank}_${n}`]) { console.log(`MISSING ${bank}_${n}`); bad++; }
  }
}
console.log(bad ? `${bad} missing` : 'all present');
process.exit(bad ? 1 : 0);
