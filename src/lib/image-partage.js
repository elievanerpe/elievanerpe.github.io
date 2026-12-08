// Images de partage (Open Graph) : 1200 × 630, style C, générées à la construction du site.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';

const require = createRequire(import.meta.url);
const police = (poids) => readFileSync(require.resolve(
  `@fontsource/bricolage-grotesque/files/bricolage-grotesque-latin-${poids}-normal.woff`));
const POLICES = [
  { name: 'Bricolage', data: police(400), weight: 400, style: 'normal' },
  { name: 'Bricolage', data: police(800), weight: 800, style: 'normal' },
];

const el = (type, style, children) => ({ type, props: { style, children } });

export async function imagePartage({ titre, sousTitre = '' }) {
  const arbre = el('div', {
    width: '1200px', height: '630px', display: 'flex', flexDirection: 'column',
    justifyContent: 'space-between', background: '#16202b', fontFamily: 'Bricolage',
    padding: '72px 80px 0', color: '#eef1f4',
  }, [
    el('div', { fontSize: '34px', fontWeight: 800, color: '#ffb547' }, 'Ma Boîte'),
    el('div', { display: 'flex', flexDirection: 'column', gap: '22px' }, [
      el('div', { fontSize: titre.length > 40 ? '64px' : '76px', fontWeight: 800, lineHeight: 1.08, maxWidth: '1000px' }, titre),
      sousTitre ? el('div', { fontSize: '32px', color: '#c5d0db', maxWidth: '1000px', lineHeight: 1.3 }, sousTitre) : el('div', {}, ''),
    ]),
    el('div', { display: 'flex', height: '18px', marginLeft: '-80px', marginRight: '-80px' }, [
      el('div', { flex: 1, background: '#ffb547' }, ''),
    ]),
  ]);
  const svg = await satori(arbre, { width: 1200, height: 630, fonts: POLICES });
  return new Resvg(svg).render().asPng();
}

export function iconeTelephone(svg) {
  return new Resvg(svg, { fitTo: { mode: 'width', value: 180 } }).render().asPng();
}
