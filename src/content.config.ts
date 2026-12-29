import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const actionSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  effort: z.enum(['Quick Win', 'Standard', 'Deep Dive']),
  impact: z.enum(['Essential', 'Recommended']),
});

const sourceSchema = z.object({
  title: z.string().min(1),
  url: z.string().url(),
});

const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/posts' }),
  schema: z.object({
    title: z.string().min(1),
    description: z.string().min(1),
    type: z.enum(['lesson', 'alert']).default('lesson'),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    track: z.number().int().min(1).max(7),
    tags: z.array(z.string().min(1)).min(1),
    actions: z.array(actionSchema).default([]),
    sources: z.array(sourceSchema).default([]),
    draft: z.boolean().default(false),
  }),
});

export const collections = { posts };
