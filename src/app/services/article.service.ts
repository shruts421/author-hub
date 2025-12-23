import { Injectable } from '@angular/core';
import { Article } from '../models/article.model';
import { Author } from '../models/author.model';
import { SortOption } from '../models/sort-option.model';

const STORAGE_KEY = 'author_hub_articles_v1';

@Injectable({ providedIn: 'root' })
export class ArticleService {
  seedIfEmpty(): void {
    const existing = localStorage.getItem(STORAGE_KEY);
    if (existing) return;
    const TAGS = [
      'technology',
      'science',
      'health',
      'design',
      'business',
      'travel',
      'education',
      'art',
      'sports',
    ];
    const authors: Author[] = [
      {
        id: 'a1',
        name: 'Alice Writer',
        bio: 'Storyteller and creative writer with a passion for narrative-driven content. Alice explores themes of identity, culture, and human connection through her compelling prose.',
        profilePicture: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Alice',
      },
      {
        id: 'a2',
        name: 'Bob Editor',
        bio: 'Editorial expert with over 15 years of experience in content strategy and digital publishing. Bob specializes in crafting thought-provoking pieces that challenge conventional wisdom.',
      },
      {
        id: 'a3',
        name: 'Charlie Poet',
        bio: "Contemporary poet and author blending classical techniques with modern sensibilities. Charlie's work captures the essence of everyday moments with lyrical beauty and philosophical depth.",
        profilePicture: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Charlie',
      },
    ];
    const now = new Date();
    const demo: Article[] = Array.from({ length: 25 }).map((_, i) => {
      const author = authors[i % authors.length];
      const tags = Array.from({ length: 3 })
        .map(() => TAGS[Math.floor(Math.random() * TAGS.length)])
        .filter((v, idx, arr) => arr.indexOf(v) === idx);
      return {
        id: `art-${i + 1}`,
        title: `Sample Article ${i + 1}`,
        description: 'A short teaser for the sample article.',
        content:
          'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
        thumbnailUrl: `https://picsum.photos/seed/${i + 1}/400/240`,
        author,
        publishedAt: new Date(now.getTime() - i * 86400000).toISOString(),
        status: 'published' as const,
        views: Math.floor(Math.random() * 1000),
        likes: Math.floor(Math.random() * 300),
        featured: i % 8 === 0,
        tags,
      } as Article;
    });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(demo));
  }

  list(): Article[] {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Article[]) : [];
  }

  listByStatus(status: 'published' | 'draft' | 'scheduled'): Article[] {
    return this.list().filter((a) => a.status === status);
  }

  getById(id: string): Article | undefined {
    return this.list().find((a) => a.id === id);
  }

  byAuthor(authorId: string, excludeId?: string): Article[] {
    return this.list()
      .filter(
        (a) =>
          a.author.id === authorId && (!excludeId || a.id !== excludeId) && a.status === 'published'
      )
      .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
  }

  related(to: Article, limit = 6): Article[] {
    const pool = this.list().filter((a) => a.id !== to.id);
    // Simple heuristic: same featured flag or similar views
    return pool
      .sort((a, b) => Math.abs(b.views - to.views) - Math.abs(a.views - to.views))
      .slice(0, limit);
  }

  add(article: Article): void {
    const all = this.list();
    all.unshift(article);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  }

  update(id: string, updates: Partial<Article>): void {
    const all = this.list();
    const idx = all.findIndex((a) => a.id === id);
    if (idx >= 0) {
      all[idx] = { ...all[idx], ...updates };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
    }
  }

  delete(id: string): void {
    const all = this.list();
    const filtered = all.filter((a) => a.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
  }

  search(query: string, authorName?: string): Article[] {
    const q = (query || '').toLowerCase();
    const a = (authorName || '').toLowerCase();
    return this.list().filter((art) => {
      const matchesQ =
        !q ||
        art.title.toLowerCase().includes(q) ||
        art.description.toLowerCase().includes(q) ||
        art.content.toLowerCase().includes(q);
      const matchesA = !a || art.author.name.toLowerCase().includes(a);
      return matchesQ && matchesA;
    });
  }

  sort(articles: Article[], option: SortOption): Article[] {
    const copy = [...articles];
    switch (option) {
      case 'latest':
        return copy.sort(
          (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
        );
      case 'popular':
        return copy.sort((a, b) => b.views - a.views);
      case 'editors':
        return copy.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
      default:
        return copy;
    }
  }

  // Tag helpers
  private normalizeTags(tags: string[]): string[] {
    return (tags || [])
      .map((t) => t.trim().toLowerCase())
      .filter((t) => t.length)
      .filter((v, i, arr) => arr.indexOf(v) === i);
  }

  setTags(id: string, tags: string[]): void {
    const all = this.list();
    const idx = all.findIndex((a) => a.id === id);
    if (idx >= 0) {
      all[idx] = { ...all[idx], tags: this.normalizeTags(tags) };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
    }
  }

  listByTag(tag: string): Article[] {
    const t = (tag || '').trim().toLowerCase();
    if (!t) return [];
    return this.list().filter((a) => (a.tags || []).includes(t));
  }

  popularTags(limit = 10): Array<{ tag: string; count: number }> {
    const counts = new Map<string, number>();
    for (const a of this.list()) {
      for (const t of a.tags || []) {
        counts.set(t, (counts.get(t) || 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([tag, count]) => ({ tag, count }));
  }
}
