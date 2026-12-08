import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Adresse provisoire : remplacée par le vrai nom de domaine au chantier 3.
export default defineConfig({
  site: 'https://ma-boite.example',
  integrations: [sitemap({ filter: (page) => !page.includes('/404') })],
});
