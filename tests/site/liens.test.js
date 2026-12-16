import { existe, fichiers, lireHtml, SITE } from './dist.js';

const pages = fichiers().filter(f => f.endsWith('.html'));
const EXTERNES_PERMIS = /^https:\/\/((www\.)?(legifrance\.gouv\.fr|service-public\.fr|entreprendre\.service-public\.(gouv\.)?fr|inpi\.fr|urssaf\.fr|economie\.gouv\.fr|cnil\.fr|bpifrance\.fr|bpifrance-creation\.fr|teamfrance-export\.fr|code\.travail\.gouv\.fr|cybermalveillance\.gouv\.fr)|flash\.bpifrance\.fr|(policies|support|adssettings|myadcenter)\.google\.com|(docs|support)\.github\.com)\//;

test.each(pages)('les liens internes de %s mènent à une page existante', (f) => {
  const doc = lireHtml(f);
  const liens = [...doc.querySelectorAll('a[href], img[src], link[href]')]
    .map(e => e.getAttribute('href') || e.getAttribute('src'))
    .filter(h => h.startsWith('/') && !h.startsWith('//'));
  for (const h of liens) expect(existe(h), `${f} → ${h}`).toBe(true);
});

test.each(pages)('%s ne pointe que vers le site ou des sources reconnues', (f) => {
  const doc = lireHtml(f);
  const absolus = [...doc.querySelectorAll('a[href]')].map(a => a.getAttribute('href')).filter(h => /^https?:/.test(h));
  for (const h of absolus) expect(h.startsWith(SITE) || EXTERNES_PERMIS.test(h), `${f} → ${h}`).toBe(true);
});
