import { getCollection, type CollectionEntry } from 'astro:content';
import { slugifyTag } from './url';

export type PostEntry = CollectionEntry<'posts'>;

export interface AggregatedAction {
  id: string;
  text: string;
  effort: 'Quick Win' | 'Standard' | 'Deep Dive';
  impact: 'Essential' | 'Recommended';
  tags: string[];
  postSlug: string;
  postTitle: string;
  postType: 'lesson' | 'alert';
  track: number;
}

export async function getPublishedPosts(): Promise<PostEntry[]> {
  const posts = await getCollection('posts', ({ data }) => {
    return import.meta.env.PROD ? data.draft !== true : true;
  });
  return posts.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
}

export function getAllActions(posts: PostEntry[]): AggregatedAction[] {
  const actions: AggregatedAction[] = [];
  for (const post of posts) {
    for (const action of post.data.actions) {
      actions.push({
        id: action.id,
        text: action.text,
        effort: action.effort,
        impact: action.impact,
        tags: post.data.tags,
        postSlug: post.id,
        postTitle: post.data.title,
        postType: post.data.type,
        track: post.data.track,
      });
    }
  }
  return actions;
}

export interface TagSummary {
  tag: string;
  slug: string;
  count: number;
}

export function getTagSummaries(posts: PostEntry[]): TagSummary[] {
  const map = new Map<string, TagSummary>();
  for (const post of posts) {
    for (const rawTag of post.data.tags) {
      const slug = slugifyTag(rawTag);
      const existing = map.get(slug);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(slug, { tag: rawTag, slug, count: 1 });
      }
    }
  }
  return Array.from(map.values()).sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}
