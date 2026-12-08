// Outils communs aux pages de guides.
import { getCollection } from 'astro:content';

export async function guidesTries() {
  const tous = await getCollection('guides');
  return tous.sort((a, b) => b.data.date - a.data.date || a.data.titre.localeCompare(b.data.titre, 'fr'));
}

export const minutesDeLecture = (texte) => Math.max(1, Math.ceil(texte.split(/\s+/).filter(Boolean).length / 200));

export const dateFr = (d) => d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
