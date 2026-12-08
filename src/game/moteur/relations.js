// Confiance entre le joueur et chaque personnage (0 à 100).

const DEPART = { lazare: 70, kessel: 70 };
const DEPART_DEFAUT = 50;

export function confiance(s, id) {
  if (!s.relations) s.relations = {};
  if (s.relations[id] === undefined) s.relations[id] = DEPART[id] ?? DEPART_DEFAUT;
  return s.relations[id];
}

export function ajusterConfiance(s, id, delta, motif) {
  const avant = confiance(s, id);
  const apres = Math.max(0, Math.min(100, avant + delta));
  s.relations[id] = apres;
  if (!s.journal_relations) s.journal_relations = [];
  s.journal_relations.push({ tour: s.tour ?? 0, id, delta: apres - avant, motif });
  return apres;
}

export function estFache(s, id) {
  return confiance(s, id) < 20;
}
