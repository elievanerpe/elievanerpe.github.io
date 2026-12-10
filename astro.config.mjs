import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { REGLAGES } from './reglages.mjs';

export default defineConfig({
  site: REGLAGES.domaine,
  integrations: [sitemap({ filter: (page) => !page.includes('/404') })],
});
