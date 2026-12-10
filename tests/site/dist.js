// Lecture des pages construites dans dist/.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { JSDOM } from 'jsdom';

export const DIST = join(process.cwd(), 'dist');

export function cheminFichier(chemin) {
  const propre = chemin.replace(/^\//, '').replace(/[?#].*$/, '');
  const direct = join(DIST, propre);
  if (existsSync(direct) && statSync(direct).isFile()) return direct;
  return join(DIST, propre, 'index.html');
}

export function existe(chemin) {
  return existsSync(cheminFichier(chemin));
}

export function lireHtml(chemin) {
  return new JSDOM(readFileSync(cheminFichier(chemin), 'utf8')).window.document;
}

export function fichiers(dossier = DIST) {
  const out = [];
  for (const e of readdirSync(dossier, { withFileTypes: true })) {
    const p = join(dossier, e.name);
    if (e.isDirectory()) out.push(...fichiers(p));
    else out.push(relative(DIST, p).split(sep).join('/'));
  }
  return out;
}

import { REGLAGES } from '../../reglages.mjs';
export const SITE = REGLAGES.domaine;
