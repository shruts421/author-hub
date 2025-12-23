/// <reference lib="webworker" />

interface Article {
  id: string;
  title: string;
  description: string;
  content: string;
  author: { id: string; name: string; bio: string; profilePicture?: string };
  tags?: string[];
  publishedAt: string;
  views: number;
  featured: boolean;
  [key: string]: any;
}

interface FilterRequest {
  type: 'filter';
  articles: Article[];
  query: string;
  authorQuery: string;
  selectedTag: string;
  sortOption: 'latest' | 'popular' | 'editors';
}

interface PopularTagsRequest {
  type: 'popularTags';
  articles: Article[];
  limit: number;
}

addEventListener('message', ({ data }: MessageEvent<FilterRequest | PopularTagsRequest>) => {
  if (data.type === 'filter') {
    const result = filterAndSortArticles(data);
    postMessage({ type: 'filter', result });
  } else if (data.type === 'popularTags') {
    const result = calculatePopularTags(data.articles, data.limit);
    postMessage({ type: 'popularTags', result });
  }
});

function filterAndSortArticles(request: FilterRequest): Article[] {
  const { articles, query, authorQuery, selectedTag, sortOption } = request;

  // Filter by search query and author
  const q = (query || '').toLowerCase();
  const a = (authorQuery || '').toLowerCase();

  let filtered = articles.filter((art) => {
    const matchesQ =
      !q ||
      art.title.toLowerCase().includes(q) ||
      art.description.toLowerCase().includes(q) ||
      art.content.toLowerCase().includes(q);
    const matchesA = !a || art.author.name.toLowerCase().includes(a);
    return matchesQ && matchesA;
  });

  // Filter by tag
  const tag = (selectedTag || '').trim().toLowerCase();
  if (tag) {
    filtered = filtered.filter((art) => (art.tags || []).includes(tag));
  }

  // Sort
  const sorted = [...filtered];
  switch (sortOption) {
    case 'latest':
      sorted.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
      break;
    case 'popular':
      sorted.sort((a, b) => b.views - a.views);
      break;
    case 'editors':
      sorted.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
      break;
  }

  return sorted;
}

function calculatePopularTags(
  articles: Article[],
  limit: number
): Array<{ tag: string; count: number }> {
  const counts = new Map<string, number>();

  for (const article of articles) {
    for (const tag of article.tags || []) {
      counts.set(tag, (counts.get(tag) || 0) + 1);
    }
  }

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([tag, count]) => ({ tag, count }));
}
