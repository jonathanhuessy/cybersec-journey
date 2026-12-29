export const DEFAULT_FEEDS = [
  {
    id: 'bleepingcomputer',
    name: 'BleepingComputer',
    category: 'news',
    url: 'https://www.bleepingcomputer.com/feed/',
  },
  {
    id: 'krebs',
    name: 'Krebs on Security',
    category: 'news',
    url: 'https://krebsonsecurity.com/feed/',
  },
  {
    id: 'thehackernews',
    name: 'The Hacker News',
    category: 'news',
    url: 'https://feeds.feedburner.com/TheHackersNews',
  },
  {
    id: 'troyhunt',
    name: 'Troy Hunt',
    category: 'news',
    url: 'https://www.troyhunt.com/rss/',
  },
  {
    id: 'schneier',
    name: 'Schneier on Security',
    category: 'news',
    url: 'https://www.schneier.com/feed/atom/',
  },
  {
    id: 'cisa',
    name: 'CISA Advisories',
    category: 'news',
    url: 'https://www.cisa.gov/cybersecurity-advisories/all.xml',
  },
  {
    id: 'yt-computerphile',
    name: 'Computerphile (YouTube)',
    category: 'youtube',
    url: 'https://www.youtube.com/feeds/videos.xml?channel_id=UC9-y-6csu5WGm29I7JiwpnA',
  },
  {
    id: 'yt-johnhammond',
    name: 'John Hammond (YouTube)',
    category: 'youtube',
    url: 'https://www.youtube.com/feeds/videos.xml?channel_id=UCVeW9qkBjo3zosnqUbG7CFw',
  },
  {
    id: 'yt-networkchuck',
    name: 'NetworkChuck (YouTube)',
    category: 'youtube',
    url: 'https://www.youtube.com/feeds/videos.xml?channel_id=UC9x0AN7BWHpCDHSm9NiJFJQ',
  },
];

function decodeXmlEntities(str = '') {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)))
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTag(block, tagName) {
  const re = new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`, 'i');
  const match = block.match(re);
  return match ? decodeXmlEntities(match[1]) : '';
}

function extractAtomLink(block) {
  const hrefMatch = block.match(/<link[^>]*rel=["']alternate["'][^>]*href=["']([^"']+)["'][^>]*\/?>/i)
    || block.match(/<link[^>]*href=["']([^"']+)["'][^>]*\/?>/i);
  if (hrefMatch) return hrefMatch[1];
  return extractTag(block, 'link');
}

function parseFeedXml(xml, feed) {
  const items = [];
  const isAtom = /<entry[\s>]/i.test(xml) && !/<item[\s>]/i.test(xml);
  const blockRe = isAtom ? /<entry[\s>][\s\S]*?<\/entry>/gi : /<item[\s>][\s\S]*?<\/item>/gi;
  const blocks = xml.match(blockRe) || [];

  for (const block of blocks.slice(0, 6)) {
    const title = extractTag(block, 'title');
    const url = isAtom ? extractAtomLink(block) : extractTag(block, 'link');
    const rawDate = isAtom
      ? extractTag(block, 'published') || extractTag(block, 'updated')
      : extractTag(block, 'pubDate') || extractTag(block, 'dc:date');
    const rawSummary = isAtom
      ? extractTag(block, 'media:description') || extractTag(block, 'summary') || extractTag(block, 'content')
      : extractTag(block, 'description') || extractTag(block, 'content:encoded');

    if (!title || !url) continue;

    const parsedDate = rawDate ? new Date(rawDate) : null;
    const isoDate = parsedDate && !Number.isNaN(parsedDate.valueOf())
      ? parsedDate.toISOString()
      : new Date().toISOString();

    items.push({
      id: `${feed.id}-${Buffer.from(url).toString('base64url').slice(0, 14)}`,
      feedId: feed.id,
      sourceName: feed.name,
      category: feed.category,
      title,
      url,
      publishedAt: isoDate,
      summary: rawSummary.slice(0, 220),
    });
  }

  return items;
}

export async function scanAllFeeds(feeds = DEFAULT_FEEDS) {
  const results = await Promise.all(
    feeds.map(async (feed) => {
      try {
        const res = await fetch(feed.url, {
          headers: {
            'User-Agent': 'MyCyberSecJourney-LocalStudio/1.0 (+http://127.0.0.1)',
            Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml',
          },
          signal: AbortSignal.timeout(10000),
        });
        if (!res.ok) {
          return { feed: feed.name, ok: false, error: `HTTP ${res.status}`, items: [] };
        }
        const xml = await res.text();
        const items = parseFeedXml(xml, feed);
        return { feed: feed.name, ok: true, count: items.length, items };
      } catch (err) {
        return {
          feed: feed.name,
          ok: false,
          error: err instanceof Error ? err.message : 'Fetch failed',
          items: [],
        };
      }
    })
  );

  const seenUrls = new Set();
  const allItems = [];
  for (const r of results) {
    for (const item of r.items) {
      if (!seenUrls.has(item.url)) {
        seenUrls.add(item.url);
        allItems.push(item);
      }
    }
  }

  allItems.sort((a, b) => new Date(b.publishedAt).valueOf() - new Date(a.publishedAt).valueOf());

  return {
    scannedAt: new Date().toISOString(),
    sources: results.map(({ feed, ok, count, error }) => ({ feed, ok, count: count || 0, error })),
    items: allItems,
  };
}
