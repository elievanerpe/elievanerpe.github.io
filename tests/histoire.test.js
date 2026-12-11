// L'histoire : 5 chapitres, une mentore, des objectifs, des récompenses et un conseil par trimestre.
import { setSeed } from '../src/game/hasard.js';
import { initPartie, jouerTour } from '../src/game/moteur/partie.js';
import { CHAPITRES, MENTORE } from '../src/game/donnees/histoire.js';
import { avancerHistoire, chapitreCourant, objectifsDuChapitre, conseil, dureeChapitre } from '../src/game/moteur/histoire.js';

const nouvelle = (duree = 'standard') => { setSeed(11); return initPartie('ecommerce', 'Nova', duree, 'normal'); };

test('5 chapitres, chacun avec un titre, une introduction de la mentore et des objectifs', () => {
  expect(CHAPITRES).toHaveLength(5);
  expect(MENTORE.nom.length).toBeGreaterThan(3);
  for (const c of CHAPITRES) {
    expect(c.titre.length).toBeGreaterThan(3);
    expect(c.intro.length).toBeGreaterThan(40);
    expect(c.objectifs.length).toBeGreaterThanOrEqual(1);
    for (const o of c.objectifs) expect(typeof o.check).toBe('function');
  }
});

test('une nouvelle partie commence au chapitre 1, histoire active', () => {
  const s = nouvelle();
  expect(s.histoire).toMatchObject({ actif: true, chapitre: 0, debut: 1, reussis: [] });
  expect(chapitreCourant(s).titre).toBe(CHAPITRES[0].titre);
});

test('la durée d\'un chapitre suit la durée de la partie', () => {
  expect(dureeChapitre({ duree_max: 20 })).toBe(4);
  expect(dureeChapitre({ duree_max: 40 })).toBe(8);
  expect(dureeChapitre({ duree_max: 12 })).toBe(2);
  expect(dureeChapitre({ duree_max: 999 })).toBe(4);
});

test('atteindre tous les objectifs donne la récompense et ouvre le chapitre suivant', () => {
  const s = nouvelle();
  s.historique.push({ benefice: 5000, pdm: 0.08, ca: 30000 });
  const notoriete = s.notoriete;
  const log = [];
  avancerHistoire(s, log);
  expect(s.histoire.chapitre).toBe(1);
  expect(s.histoire.reussis).toEqual([0]);
  expect(s.notoriete).toBeGreaterThan(notoriete);
  expect(log.map(l => l.txt).join(' ')).toMatch(/Chapitre 2/);
});

test('un chapitre trop long passe au suivant sans récompense', () => {
  const s = nouvelle();
  s.tour = 1 + dureeChapitre(s);
  avancerHistoire(s, []);
  expect(s.histoire.chapitre).toBe(1);
  expect(s.histoire.reussis).toEqual([]);
});

test('le chapitre 3 lance une vraie attaque d\'un concurrent, et la repousser valide le chapitre', () => {
  const s = nouvelle();
  s.histoire.chapitre = 1;
  s.historique.push({ benefice: 1000, pdm: 0.05 });
  s.equipe = { tech: 2, commercial: 2, marketing: 1, operations: 1 };
  s.prets_contractes = 1;
  avancerHistoire(s, []);
  expect(s.histoire.chapitre).toBe(2);
  const cid = s.histoire.adversaire;
  expect(s.alertes.some(a => a.concurrentId === cid && a.type === 'copie')).toBe(true);
  expect(objectifsDuChapitre(s).every(o => !o.fait)).toBe(true);
  s.concurrents[cid].mise_en_demeure = 4;
  s.alertes = [];
  avancerHistoire(s, []);
  expect(s.histoire.chapitre).toBe(3);
  expect(s.histoire.reussis).toContain(2);
});

test('après le chapitre 5, l\'histoire est terminée et ne bouge plus', () => {
  const s = nouvelle();
  s.histoire.chapitre = 5;
  avancerHistoire(s, []);
  expect(s.histoire.chapitre).toBe(5);
  expect(chapitreCourant(s)).toBeNull();
});

test('en mode libre, l\'histoire ne fait rien', () => {
  const s = nouvelle();
  s.histoire.actif = false;
  s.historique.push({ benefice: 5000, pdm: 0.08 });
  avancerHistoire(s, []);
  expect(s.histoire.chapitre).toBe(0);
});

test('une vieille sauvegarde sans histoire en reçoit une', () => {
  const s = nouvelle();
  delete s.histoire;
  s.tour = 6;
  avancerHistoire(s, []);
  expect(s.histoire).toMatchObject({ actif: true, chapitre: 0, debut: 6 });
});

test('le conseil répond à la situation', () => {
  const s = nouvelle();
  s.alertes = [{ id: 'x', type: 'impaye' }];
  expect(conseil(s)).toMatch(/Tribunal/);
  s.alertes = [];
  s.decisions.prix = 15;
  expect(conseil(s)).toMatch(/perte|coût/i);
  s.decisions.prix = 50;
  s.decisions.pub = { social: 0, seo: 0, influenceur: 0, presse: 0 };
  expect(conseil(s)).toMatch(/pub/i);
  s.decisions.pub = { social: 500, seo: 0, influenceur: 0, presse: 500 };
  s.historique.push({ benefice: -20000 });
  s.tresorerie = 25000;
  expect(conseil(s)).toMatch(/banquier|Argent/);
});

test('jouer un tour fait avancer l\'histoire sans casser la partie', () => {
  const s = nouvelle();
  for (let i = 0; i < 8 && !s.fin; i++) jouerTour(s);
  expect(s.histoire.chapitre).toBeGreaterThanOrEqual(1);
});

test("une vieille affaire déjà signalée ne cache pas les autres conseils", () => {
  const s = nouvelle();
  s.tour = 6;
  s.alertes = [{ id: 'y', type: 'impaye', tour: 2 }];
  s.decisions.prix = 15;
  expect(conseil(s)).toMatch(/perte/);
});

test('les introductions ne félicitent pas d\'avance', () => {
  for (const c of CHAPITRES.slice(1)) expect(c.intro).not.toMatch(/^(Bravo|Vous avez tenu)/);
});

test('chaque objectif chiffrable dit où on en est', () => {
  const s = nouvelle();
  s.historique.push({ benefice: -100, pdm: 0.032 });
  const [benef, pdm] = objectifsDuChapitre(s);
  expect(benef.progres).toBeUndefined();
  expect(pdm.progres).toMatch(/3,2\s%/);
  s.histoire.chapitre = 1;
  const [equipe, financement] = objectifsDuChapitre(s);
  expect(equipe.progres).toMatch(/^\d+\/6/);
  expect(financement.progres).toMatch(/caisse/);
  s.histoire.chapitre = 4;
  s.historique.push({ benefice: 10, pdm: 0.1 }, { benefice: 20, pdm: 0.1 });
  expect(objectifsDuChapitre(s)[0].progres).toMatch(/^2\/3/);
  expect(objectifsDuChapitre(s)[1].progres).toMatch(/€/);
});

test('l\'histoire garde le résultat du dernier chapitre fermé', () => {
  const s = nouvelle();
  s.historique.push({ benefice: 5000, pdm: 0.08 });
  avancerHistoire(s, []);
  expect(s.histoire.dernier).toEqual({ chapitre: 0, reussi: true, texte: CHAPITRES[0].recompense.texte });
  s.tour = s.histoire.debut + dureeChapitre(s);
  avancerHistoire(s, []);
  expect(s.histoire.dernier).toMatchObject({ chapitre: 1, reussi: false });
});

// Chapitre 3 : un procès contre le copieur dure souvent plus longtemps que le chapitre.
const auChapitre3 = () => {
  const s = nouvelle();
  s.histoire.chapitre = 1;
  s.historique.push({ benefice: 1000, pdm: 0.05 });
  s.equipe = { tech: 2, commercial: 2, marketing: 1, operations: 1 };
  s.prets_contractes = 1;
  avancerHistoire(s, []);
  return s;
};

test('le chapitre 3 attend le verdict d\'un procès contre le copieur', () => {
  const s = auChapitre3();
  const cid = s.histoire.adversaire;
  s.alertes = [];
  s.proces = [{ concurrentId: cid, statut: 'en_cours' }];
  s.tour = s.histoire.debut + dureeChapitre(s) + 2;
  avancerHistoire(s, []);
  expect(s.histoire.chapitre).toBe(2);
  s.proces[0] = { concurrentId: cid, statut: 'verdict', verdict: { gagne: true } };
  avancerHistoire(s, []);
  expect(s.histoire.chapitre).toBe(3);
  expect(s.histoire.reussis).toContain(2);
});

test('si la mise en demeure échoue, la mentore conseille d\'attaquer le copieur au tribunal', () => {
  const s = auChapitre3();
  s.alertes = [];
  s.tour += 1;
  expect(conseil(s)).toMatch(/Attaquer un concurrent/);
  expect(conseil(s)).toContain(s.concurrents[s.histoire.adversaire].nom);
});

test('chapitre 5 : trois trimestres bénéficiaires sur les quatre derniers suffisent', () => {
  const s = nouvelle();
  s.histoire.chapitre = 4;
  s.historique.push({ benefice: 10 }, { benefice: -5 }, { benefice: 10 }, { benefice: 10 });
  expect(objectifsDuChapitre(s)[0].fait).toBe(true);
  s.historique.push({ benefice: -5 });
  expect(objectifsDuChapitre(s)[0].fait).toBe(false);
});

test('chapitre 5 : la boîte doit valoir six fois le capital de départ', () => {
  expect(CHAPITRES[4].objectifs[1].texte).toMatch(/six fois/);
});
