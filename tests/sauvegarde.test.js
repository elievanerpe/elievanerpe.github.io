// @vitest-environment jsdom
import { setSeed } from '../src/game/hasard.js';
import { initPartie, repondreDilemme } from '../src/game/moteur/partie.js';
import { sauver, charger } from '../src/game/sauvegarde.js';

beforeEach(() => localStorage.clear());

test('un dilemme actif reste répondable après rechargement', () => {
  setSeed(7);
  const s = initPartie('ecommerce', 'Test', 'standard', 'normal');
  s.dilemme_actif = 'greenwash';
  sauver(s);
  const s2 = charger();
  const retour = repondreDilemme(s2, 0);
  expect(typeof retour).toBe('string');
  expect(retour.length).toBeGreaterThan(0);
  expect(s2.dilemme_actif).toBe(null);
});

test('une ancienne sauvegarde v2 est ignorée', () => {
  localStorage.setItem('ma-boite-v2', JSON.stringify({ tour: 3 }));
  expect(charger()).toBe(null);
});
