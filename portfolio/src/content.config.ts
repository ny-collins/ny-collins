// The notebook is a content collection: one Markdown file per entry in src/content/notebook/.
// A file's name is its URL (ieee-754.md -> /notebook/ieee-754/). The build fails if the front
// matter breaks these rules, so a bad entry cannot be deployed.
import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

const notebook = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/notebook' }),
  schema: z
    .object({
      title: z.string().min(1),
      /** <meta name="description"> and the social card text. */
      description: z.string().min(50).max(200),
      /** The one-line card on the home page. */
      summary: z.string().min(1).max(170),
      /** The opening paragraph under the page title (plain text). */
      intro: z.string().min(1),
      tags: z.array(z.string()).min(1),
      date: z.coerce.date(),
      /** Names an interactive component that [slug].astro places under the introduction. */
      interactive: z.enum(['float-visualizer']).optional(),
      /** Social card in public/, 1200x630. Omit to use the site default. */
      image: z.string().startsWith('/').optional(),
      imageAlt: z.string().optional(),
    })
    .refine((d) => !d.image || d.imageAlt, { message: 'imageAlt is required when image is set' }),
});

export const collections = { notebook };
