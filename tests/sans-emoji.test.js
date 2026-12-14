// Le jeu n'affiche pas d'emojis : les noms et les mots suffisent, et le style « journal » reste net.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const fichiers = (dossier) => readdirSync(dossier).flatMap(f => {
  const p = join(dossier, f);
  return statSync(p).isDirectory() ? fichiers(p) : /\.(js|astro|css)$/.test(f) ? [p] : [];
});

test("aucun emoji dans le code du jeu ni dans les pages", () => {
  const avecEmoji = fichiers('src').filter(p => /\p{Extended_Pictographic}/u.test(readFileSync(p, 'utf8')));
  expect(avecEmoji).toEqual([]);
});
