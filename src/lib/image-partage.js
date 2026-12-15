// Images de partage (Open Graph) : 1200 × 630, style « nuit dorée », générées à la construction du site.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';

const require = createRequire(import.meta.url);
const fichier = (chemin) => readFileSync(require.resolve(chemin));
const POLICES = [
  { name: 'Newsreader', data: fichier('@fontsource/newsreader/files/newsreader-latin-700-normal.woff'), weight: 700, style: 'normal' },
  { name: 'Newsreader', data: fichier('@fontsource/newsreader/files/newsreader-latin-400-italic.woff'), weight: 400, style: 'italic' },
  { name: 'Plex Mono', data: fichier('@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff'), weight: 400, style: 'normal' },
];

const NUIT = '#0c1222';
const CADRE = '#121a30';
const OR = '#d6ab4f';
const TEXTE = '#eef1f8';
const el = (type, style, children) => ({ type, props: { style, children } });

export async function imagePartage({ titre, sousTitre = '' }) {
  // une page papier, et dedans un cadre de 1080 × 540 bords compris : satori ajoute marges et bordure à la taille
  const page = (contenu) => el('div', {
    width: '1200px', height: '630px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: NUIT,
  }, [contenu]);
  const arbre = page(el('div', {
    width: '970px', height: '448px', display: 'flex', flexDirection: 'column',
    fontFamily: 'Newsreader', color: TEXTE, background: CADRE, border: `3px solid ${OR}`, borderRadius: '18px', padding: '40px 52px 46px',
  }, [
    el('div', {
      display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end',
      paddingBottom: '18px', borderBottom: '1px solid #a8873f',
    }, [
      el('div', { fontSize: '44px', fontWeight: 700 }, 'Ma Boîte - Le jeu'),
      el('div', { fontFamily: 'Plex Mono', fontSize: '22px', color: OR }, 'simulateur de gestion'),
    ]),
    el('div', { display: 'flex', flexDirection: 'column', gap: '22px', marginTop: 'auto' }, [
      el('div', { fontSize: titre.length > 40 ? '62px' : '80px', fontWeight: 700, lineHeight: 1.05 }, titre),
      sousTitre ? el('div', { fontSize: '34px', fontStyle: 'italic', color: '#c4cbdd', lineHeight: 1.3 }, sousTitre) : el('div', {}, ''),
    ]),
  ]));
  const svg = await satori(arbre, { width: 1200, height: 630, fonts: POLICES });
  return new Resvg(svg).render().asPng();
}

export function iconeTelephone(svg) {
  return new Resvg(svg, { fitTo: { mode: 'width', value: 180 } }).render().asPng();
}
