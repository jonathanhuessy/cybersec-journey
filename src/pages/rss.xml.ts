import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getPublishedPosts } from '../utils/posts';
import { withBase } from '../utils/url';

export async function GET(context: APIContext) {
  const posts = await getPublishedPosts();

  return rss({
    title: 'My CyberSec Journey',
    description:
      'Ongoing cybersecurity & cryptography learnings turned into warm, practical steps anyone can use to stay safe online.',
    site: context.site ?? 'https://example.github.io',
    items: posts.map((post) => ({
      title: post.data.title,
      pubDate: post.data.pubDate,
      description: post.data.description,
      link: withBase(`/posts/${post.id}`),
    })),
  });
}
