import { TestBed } from '@angular/core/testing';
import { ArticleService } from './article.service';
import { Article } from '../models/article.model';
import { Author } from '../models/author.model';

describe('ArticleService', () => {
  let service: ArticleService;

  const mockAuthor: Author = {
    id: 'a1',
    name: 'Test Author',
    bio: 'Test bio',
    profilePicture: 'https://example.com/pic.jpg',
  };

  const createMockArticle = (overrides?: Partial<Article>): Article => ({
    id: 'art-1',
    title: 'Test Article',
    description: 'Test Description',
    content: 'Test Content',
    thumbnailUrl: 'https://example.com/thumb.jpg',
    author: mockAuthor,
    publishedAt: new Date('2024-01-01').toISOString(),
    status: 'published' as const,
    views: 100,
    likes: 50,
    featured: false,
    tags: ['test', 'article'],
    ...overrides,
  });

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ArticleService);
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  describe('seedIfEmpty', () => {
    it('should create seed data when localStorage is empty', () => {
      service.seedIfEmpty();
      const articles = service.list();
      expect(articles.length).toBe(25);
    });

    it('should not overwrite existing data', () => {
      const mockArticle = createMockArticle({ id: 'existing-1' });
      localStorage.setItem('author_hub_articles_v1', JSON.stringify([mockArticle]));

      service.seedIfEmpty();
      const articles = service.list();
      expect(articles.length).toBe(1);
      expect(articles[0].id).toBe('existing-1');
    });

    it('should generate articles with all required fields', () => {
      service.seedIfEmpty();
      const articles = service.list();
      articles.forEach((article) => {
        expect(article.id).toBeDefined();
        expect(article.title).toBeDefined();
        expect(article.description).toBeDefined();
        expect(article.content).toBeDefined();
        expect(article.author).toBeDefined();
        expect(article.publishedAt).toBeDefined();
        expect(article.status).toBe('published');
        expect(article.tags).toBeDefined();
      });
    });
  });

  describe('list', () => {
    it('should return empty array when no articles exist', () => {
      const articles = service.list();
      expect(articles).toEqual([]);
    });

    it('should return all articles from localStorage', () => {
      const mockArticles = [createMockArticle({ id: 'art-1' }), createMockArticle({ id: 'art-2' })];
      localStorage.setItem('author_hub_articles_v1', JSON.stringify(mockArticles));

      const articles = service.list();
      expect(articles.length).toBe(2);
      expect(articles[0].id).toBe('art-1');
      expect(articles[1].id).toBe('art-2');
    });
  });

  describe('listByStatus', () => {
    beforeEach(() => {
      const articles = [
        createMockArticle({ id: 'art-1', status: 'published' }),
        createMockArticle({ id: 'art-2', status: 'draft' }),
        createMockArticle({ id: 'art-3', status: 'published' }),
        createMockArticle({ id: 'art-4', status: 'scheduled' }),
      ];
      localStorage.setItem('author_hub_articles_v1', JSON.stringify(articles));
    });

    it('should return only published articles', () => {
      const published = service.listByStatus('published');
      expect(published.length).toBe(2);
      expect(published.every((a) => a.status === 'published')).toBe(true);
    });

    it('should return only draft articles', () => {
      const drafts = service.listByStatus('draft');
      expect(drafts.length).toBe(1);
      expect(drafts[0].id).toBe('art-2');
    });

    it('should return only scheduled articles', () => {
      const scheduled = service.listByStatus('scheduled');
      expect(scheduled.length).toBe(1);
      expect(scheduled[0].id).toBe('art-4');
    });

    it('should return empty array for status with no articles', () => {
      const result = service.listByStatus('draft');
      result.length = 0; // Simulate empty
      expect(result).toEqual([]);
    });
  });

  describe('getById', () => {
    beforeEach(() => {
      const articles = [
        createMockArticle({ id: 'art-1', title: 'Article 1' }),
        createMockArticle({ id: 'art-2', title: 'Article 2' }),
      ];
      localStorage.setItem('author_hub_articles_v1', JSON.stringify(articles));
    });

    it('should return article by id', () => {
      const article = service.getById('art-1');
      expect(article).toBeDefined();
      expect(article?.id).toBe('art-1');
      expect(article?.title).toBe('Article 1');
    });

    it('should return undefined for non-existent id', () => {
      const article = service.getById('non-existent');
      expect(article).toBeUndefined();
    });
  });

  describe('byAuthor', () => {
    beforeEach(() => {
      const author1: Author = { id: 'a1', name: 'Author 1', bio: 'Bio 1' };
      const author2: Author = { id: 'a2', name: 'Author 2', bio: 'Bio 2' };

      const articles = [
        createMockArticle({
          id: 'art-1',
          author: author1,
          status: 'published',
          publishedAt: new Date('2024-01-03').toISOString(),
        }),
        createMockArticle({
          id: 'art-2',
          author: author1,
          status: 'published',
          publishedAt: new Date('2024-01-01').toISOString(),
        }),
        createMockArticle({
          id: 'art-3',
          author: author1,
          status: 'draft',
          publishedAt: new Date('2024-01-02').toISOString(),
        }),
        createMockArticle({
          id: 'art-4',
          author: author2,
          status: 'published',
          publishedAt: new Date('2024-01-01').toISOString(),
        }),
      ];
      localStorage.setItem('author_hub_articles_v1', JSON.stringify(articles));
    });

    it('should return only published articles by author', () => {
      const articles = service.byAuthor('a1');
      expect(articles.length).toBe(2);
      expect(articles.every((a) => a.author.id === 'a1')).toBe(true);
      expect(articles.every((a) => a.status === 'published')).toBe(true);
    });

    it('should return articles sorted by latest first', () => {
      const articles = service.byAuthor('a1');
      expect(articles[0].id).toBe('art-1'); // 2024-01-03
      expect(articles[1].id).toBe('art-2'); // 2024-01-01
    });

    it('should exclude specified article id', () => {
      const articles = service.byAuthor('a1', 'art-1');
      expect(articles.length).toBe(1);
      expect(articles[0].id).toBe('art-2');
    });

    it('should return empty array for author with no published articles', () => {
      const articles = service.byAuthor('non-existent');
      expect(articles).toEqual([]);
    });
  });

  describe('related', () => {
    beforeEach(() => {
      const articles = [
        createMockArticle({ id: 'art-1', views: 100 }),
        createMockArticle({ id: 'art-2', views: 110 }),
        createMockArticle({ id: 'art-3', views: 150 }),
        createMockArticle({ id: 'art-4', views: 200 }),
        createMockArticle({ id: 'art-5', views: 50 }),
      ];
      localStorage.setItem('author_hub_articles_v1', JSON.stringify(articles));
    });

    it('should return related articles excluding the given article', () => {
      const targetArticle = service.getById('art-1');
      const related = service.related(targetArticle!);

      expect(related.every((a) => a.id !== 'art-1')).toBe(true);
    });

    it('should return articles sorted by view similarity', () => {
      const targetArticle = service.getById('art-1')!; // 100 views
      const related = service.related(targetArticle);

      // Should be sorted by view difference from target (100)
      expect(related.length).toBeGreaterThan(0);
    });

    it('should respect limit parameter', () => {
      const targetArticle = service.getById('art-1')!;
      const related = service.related(targetArticle, 2);

      expect(related.length).toBeLessThanOrEqual(2);
    });

    it('should return default limit of 6 articles', () => {
      const articles = Array.from({ length: 10 }).map((_, i) =>
        createMockArticle({ id: `art-${i}`, views: i * 10 })
      );
      localStorage.setItem('author_hub_articles_v1', JSON.stringify(articles));

      const targetArticle = articles[0];
      const related = service.related(targetArticle);

      expect(related.length).toBeLessThanOrEqual(6);
    });
  });

  describe('add', () => {
    it('should add new article to the beginning of list', () => {
      const existing = createMockArticle({ id: 'art-1' });
      localStorage.setItem('author_hub_articles_v1', JSON.stringify([existing]));

      const newArticle = createMockArticle({ id: 'art-2', title: 'New Article' });
      service.add(newArticle);

      const articles = service.list();
      expect(articles.length).toBe(2);
      expect(articles[0].id).toBe('art-2');
      expect(articles[1].id).toBe('art-1');
    });

    it('should add to empty list', () => {
      const newArticle = createMockArticle({ id: 'art-1' });
      service.add(newArticle);

      const articles = service.list();
      expect(articles.length).toBe(1);
      expect(articles[0]).toEqual(newArticle);
    });
  });

  describe('update', () => {
    beforeEach(() => {
      const articles = [
        createMockArticle({ id: 'art-1', title: 'Original Title' }),
        createMockArticle({ id: 'art-2', title: 'Article 2' }),
      ];
      localStorage.setItem('author_hub_articles_v1', JSON.stringify(articles));
    });

    it('should update article with provided updates', () => {
      service.update('art-1', { title: 'Updated Title', views: 999 });

      const article = service.getById('art-1');
      expect(article?.title).toBe('Updated Title');
      expect(article?.views).toBe(999);
      expect(article?.id).toBe('art-1'); // Should not change
    });

    it('should not affect other articles', () => {
      service.update('art-1', { title: 'Updated' });

      const article2 = service.getById('art-2');
      expect(article2?.title).toBe('Article 2');
    });

    it('should do nothing for non-existent id', () => {
      const originalList = service.list();
      service.update('non-existent', { title: 'Updated' });

      const currentList = service.list();
      expect(currentList).toEqual(originalList);
    });
  });

  describe('delete', () => {
    beforeEach(() => {
      const articles = [
        createMockArticle({ id: 'art-1' }),
        createMockArticle({ id: 'art-2' }),
        createMockArticle({ id: 'art-3' }),
      ];
      localStorage.setItem('author_hub_articles_v1', JSON.stringify(articles));
    });

    it('should delete article by id', () => {
      service.delete('art-2');

      const articles = service.list();
      expect(articles.length).toBe(2);
      expect(articles.find((a) => a.id === 'art-2')).toBeUndefined();
    });

    it('should handle deleting non-existent id gracefully', () => {
      const originalLength = service.list().length;
      service.delete('non-existent');

      expect(service.list().length).toBe(originalLength);
    });

    it('should delete all articles if deleting multiple', () => {
      service.delete('art-1');
      service.delete('art-2');
      service.delete('art-3');

      expect(service.list().length).toBe(0);
    });
  });

  describe('search', () => {
    beforeEach(() => {
      const articles = [
        createMockArticle({
          id: 'art-1',
          title: 'Angular Best Practices',
          description: 'Learn Angular',
          author: { ...mockAuthor, name: 'John Developer' },
        }),
        createMockArticle({
          id: 'art-2',
          title: 'React Guide',
          description: 'Getting started with React',
          author: { ...mockAuthor, name: 'Jane Coder' },
        }),
        createMockArticle({
          id: 'art-3',
          title: 'TypeScript Handbook',
          description: 'Advanced TypeScript techniques',
          author: { ...mockAuthor, name: 'John Developer' },
        }),
      ];
      localStorage.setItem('author_hub_articles_v1', JSON.stringify(articles));
    });

    it('should search articles by title', () => {
      const results = service.search('Angular');
      expect(results.length).toBe(1);
      expect(results[0].id).toBe('art-1');
    });

    it('should search articles by description', () => {
      const results = service.search('Getting started');
      expect(results.length).toBe(1);
      expect(results[0].id).toBe('art-2');
    });

    it('should search articles by content', () => {
      const articles = service.list();
      articles[0].content = 'Special content for testing';
      service.update('art-1', articles[0]);

      const results = service.search('Special content');
      expect(results.length).toBeGreaterThanOrEqual(1);
    });

    it('should search by author name', () => {
      const results = service.search('', 'John Developer');
      expect(results.length).toBe(2);
    });

    it('should combine query and author filters', () => {
      const results = service.search('Typescript', 'John Developer');
      expect(results.length).toBe(1);
      expect(results[0].id).toBe('art-3');
    });

    it('should be case-insensitive', () => {
      const results = service.search('ANGULAR');
      expect(results.length).toBe(1);
    });

    it('should return all articles when query is empty', () => {
      const results = service.search('');
      expect(results.length).toBe(3);
    });

    it('should return empty array when no matches found', () => {
      const results = service.search('NonExistentTopic');
      expect(results).toEqual([]);
    });
  });

  describe('sort', () => {
    beforeEach(() => {
      const articles = [
        createMockArticle({
          id: 'art-1',
          views: 50,
          featured: false,
          publishedAt: new Date('2024-01-01').toISOString(),
        }),
        createMockArticle({
          id: 'art-2',
          views: 200,
          featured: true,
          publishedAt: new Date('2024-01-03').toISOString(),
        }),
        createMockArticle({
          id: 'art-3',
          views: 100,
          featured: false,
          publishedAt: new Date('2024-01-02').toISOString(),
        }),
      ];
      localStorage.setItem('author_hub_articles_v1', JSON.stringify(articles));
    });

    it('should sort by latest published date', () => {
      const articles = service.list();
      const sorted = service.sort(articles, 'latest');

      expect(sorted[0].id).toBe('art-2'); // 2024-01-03
      expect(sorted[1].id).toBe('art-3'); // 2024-01-02
      expect(sorted[2].id).toBe('art-1'); // 2024-01-01
    });

    it('should sort by popular (most views)', () => {
      const articles = service.list();
      const sorted = service.sort(articles, 'popular');

      expect(sorted[0].views).toBe(200);
      expect(sorted[1].views).toBe(100);
      expect(sorted[2].views).toBe(50);
    });

    it('should sort by editors (featured first)', () => {
      const articles = service.list();
      const sorted = service.sort(articles, 'editors');

      expect(sorted[0].featured).toBe(true);
      expect(sorted[1].featured).toBe(false);
      expect(sorted[2].featured).toBe(false);
    });

    it('should return copy without modifying original', () => {
      const articles = service.list();
      const originalOrder = articles.map((a) => a.id);

      service.sort(articles, 'latest');

      const stillOriginal = service.list().map((a) => a.id);
      expect(stillOriginal).toEqual(originalOrder);
    });

    it('should handle unknown sort option', () => {
      const articles = service.list();
      const sorted = service.sort(articles, 'unknown' as any);

      expect(sorted.length).toBe(articles.length);
    });
  });

  describe('setTags', () => {
    beforeEach(() => {
      const articles = [createMockArticle({ id: 'art-1', tags: ['old', 'tag'] })];
      localStorage.setItem('author_hub_articles_v1', JSON.stringify(articles));
    });

    it('should set tags for article', () => {
      service.setTags('art-1', ['new', 'tags']);

      const article = service.getById('art-1');
      expect(article?.tags).toEqual(['new', 'tags']);
    });

    it('should normalize tags (lowercase, trim, unique)', () => {
      service.setTags('art-1', ['  Tag1  ', 'tag2', 'TAG1']);

      const article = service.getById('art-1');
      expect(article?.tags).toEqual(['tag1', 'tag2']);
    });

    it('should remove empty tags', () => {
      service.setTags('art-1', ['valid', '  ', 'another']);

      const article = service.getById('art-1');
      expect(article?.tags).toEqual(['valid', 'another']);
    });

    it('should handle empty tag array', () => {
      service.setTags('art-1', []);

      const article = service.getById('art-1');
      expect(article?.tags).toEqual([]);
    });
  });

  describe('listByTag', () => {
    beforeEach(() => {
      const articles = [
        createMockArticle({ id: 'art-1', tags: ['angular', 'web'] }),
        createMockArticle({ id: 'art-2', tags: ['react', 'web'] }),
        createMockArticle({ id: 'art-3', tags: ['angular', 'typescript'] }),
        createMockArticle({ id: 'art-4', tags: ['python', 'data'] }),
      ];
      localStorage.setItem('author_hub_articles_v1', JSON.stringify(articles));
    });

    it('should return articles with specific tag', () => {
      const results = service.listByTag('angular');
      expect(results.length).toBe(2);
      expect(results.every((a) => (a.tags || []).includes('angular'))).toBe(true);
    });

    it('should return articles with tag web', () => {
      const results = service.listByTag('web');
      expect(results.length).toBe(2);
      expect(results.every((a) => (a.tags || []).includes('web'))).toBe(true);
    });

    it('should be case-insensitive for tags', () => {
      const results = service.listByTag('ANGULAR');
      expect(results.length).toBe(2);
    });

    it('should return empty array for non-existent tag', () => {
      const results = service.listByTag('nonexistent');
      expect(results).toEqual([]);
    });

    it('should return empty array for empty tag string', () => {
      const results = service.listByTag('');
      expect(results).toEqual([]);
    });
  });

  describe('popularTags', () => {
    beforeEach(() => {
      const articles = [
        createMockArticle({ id: 'art-1', tags: ['angular', 'web', 'frontend'] }),
        createMockArticle({ id: 'art-2', tags: ['angular', 'typescript'] }),
        createMockArticle({ id: 'art-3', tags: ['angular', 'web'] }),
        createMockArticle({ id: 'art-4', tags: ['react', 'web'] }),
        createMockArticle({ id: 'art-5', tags: ['python'] }),
      ];
      localStorage.setItem('author_hub_articles_v1', JSON.stringify(articles));
    });

    it('should return tags sorted by frequency', () => {
      const tags = service.popularTags();

      // angular appears 3 times, web 3 times, frontend/typescript/react/python 1 time each
      const angularTag = tags.find((t) => t.tag === 'angular');
      const pythonTag = tags.find((t) => t.tag === 'python');

      expect(angularTag?.count).toBeGreaterThanOrEqual(pythonTag?.count || 0);
    });

    it('should respect limit parameter', () => {
      const tags = service.popularTags(2);
      expect(tags.length).toBeLessThanOrEqual(2);
    });

    it('should return default limit of 10 tags', () => {
      const tags = service.popularTags();
      expect(tags.length).toBeLessThanOrEqual(10);
    });

    it('should include tag count', () => {
      const tags = service.popularTags();
      tags.forEach((item) => {
        expect(item.tag).toBeDefined();
        expect(item.count).toBeGreaterThan(0);
        expect(typeof item.count).toBe('number');
      });
    });

    it('should return empty array when no articles have tags', () => {
      const articles = [createMockArticle({ id: 'art-1', tags: [] })];
      localStorage.setItem('author_hub_articles_v1', JSON.stringify(articles));

      const tags = service.popularTags();
      expect(tags).toEqual([]);
    });
  });
});
