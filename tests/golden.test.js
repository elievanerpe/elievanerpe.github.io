import golden from './fixtures/golden-v2.json';
import { jouerPartieSim } from '../scripts/sim.mjs';

for (const [diff, strats] of Object.entries(golden))
  for (const [strat, parties] of Object.entries(strats))
    // remplacé par l'équilibrage (Task 12)
    test.skip(`golden ${diff}/${strat}`, () => {
      parties.forEach((attendu, i) => expect(jouerPartieSim(strat, diff, 1000 + i, i)).toEqual(attendu));
    });
