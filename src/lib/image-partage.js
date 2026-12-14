// Images de partage (Open Graph) : 1200 × 630, style « journal économique », générées à la construction du site.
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

const PAPIER = '#f3eee3';
const ENCRE = '#1c1a16';
const el = (type, style, children) => ({ type, props: { style, children } });

export async function imagePartage({ titre, sousTitre = '' }) {
  // une page papier, et dedans un bloc de 1040 × 510 : satori ne retire pas les marges intérieures de la taille
  const page = (contenu) => el('div', {
    width: '1200px', height: '630px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: PAPIER,
  }, [contenu]);
  const arbre = page(el('div', {
    width: '1040px', height: '510px', display: 'flex', flexDirection: 'column',
    fontFamily: 'Newsreader', color: ENCRE,
  }, [
    el('div', {
      display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end',
      paddingBottom: '18px', borderBottom: `6px double ${ENCRE}`,
    }, [
      el('div', { fontSize: '44px', fontWeight: 700 }, 'Ma Boîte'),
      el('div', { fontFamily: 'Plex Mono', fontSize: '24px', color: '#6b6354' }, 'simulateur de gestion'),
    ]),
    el('div', { display: 'flex', flexDirection: 'column', gap: '22px', marginTop: 'auto' }, [
      el('div', { fontSize: titre.length > 40 ? '68px' : '84px', fontWeight: 700, lineHeight: 1.05 }, titre),
      sousTitre ? el('div', { fontSize: '34px', fontStyle: 'italic', color: '#3f3a31', lineHeight: 1.3 }, sousTitre) : el('div', {}, ''),
    ]),
  ]));
  const svg = await satori(arbre, { width: 1200, height: 630, fonts: POLICES });
  return new Resvg(svg).render().asPng();
}

export function iconeTelephone(svg) {
  return new Resvg(svg, { fitTo: { mode: 'width', value: 180 } }).render().asPng();
}
