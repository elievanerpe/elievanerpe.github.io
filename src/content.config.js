import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const guides = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/guides' }),
  schema: z.object({
    titre: z.string(),
    description: z.string().max(160),
    date: z.coerce.date(),
    theme: z.enum(['gestion', 'droit']),
    sources: z.array(z.object({ nom: z.string(), url: z.string().url() })).min(1),
  }),
});

export const collections = { guides };
