import { Injectable } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { Article } from '../models/article.model';
import { SortOption } from '../models/sort-option.model';

@Injectable({
  providedIn: 'root',
})
export class ArticleFilterWorkerService {
  private worker: Worker | null = null;
  private filterResults$ = new Subject<Article[]>();
  private popularTagsResults$ = new Subject<Array<{ tag: string; count: number }>>();

  constructor() {
    if (typeof Worker !== 'undefined') {
      this.worker = new Worker(new URL('../workers/article-filter.worker', import.meta.url), {
        type: 'module',
      });

      this.worker.onmessage = ({ data }) => {
        if (data.type === 'filter') {
          this.filterResults$.next(data.result);
        } else if (data.type === 'popularTags') {
          this.popularTagsResults$.next(data.result);
        }
      };
    }
  }

  filterArticles(
    articles: Article[],
    query: string,
    authorQuery: string,
    selectedTag: string,
    sortOption: SortOption
  ): Observable<Article[]> {
    if (this.worker) {
      this.worker.postMessage({
        type: 'filter',
        articles,
        query,
        authorQuery,
        selectedTag,
        sortOption,
      });
      return this.filterResults$.asObservable();
    } else {
      // Fallback if Web Workers not supported
      return new Observable((observer) => {
        observer.next(this.filterSync(articles, query, authorQuery, selectedTag, sortOption));
        observer.complete();
      });
    }
  }

  calculatePopularTags(
    articles: Article[],
    limit: number
  ): Observable<Array<{ tag: string; count: number }>> {
    if (this.worker) {
      this.worker.postMessage({
        type: 'popularTags',
        articles,
        limit,
      });
      return this.popularTagsResults$.asObservable();
    } else {
      // Fallback if Web Workers not supported
      return new Observable((observer) => {
        observer.next(this.calculatePopularTagsSync(articles, limit));
        observer.complete();
      });
    }
  }

  // Fallback sync methods
  private filterSync(
    articles: Article[],
    query: string,
    authorQuery: string,
    selectedTag: string,
    sortOption: SortOption
  ): Article[] {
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

    const tag = (selectedTag || '').trim().toLowerCase();
    if (tag) {
      filtered = filtered.filter((art) => (art.tags || []).includes(tag));
    }

    const sorted = [...filtered];
    switch (sortOption) {
      case 'latest':
        sorted.sort(
          (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
        );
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

  private calculatePopularTagsSync(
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

  ngOnDestroy(): void {
    if (this.worker) {
      this.worker.terminate();
    }
  }
}
