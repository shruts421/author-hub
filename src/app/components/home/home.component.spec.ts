import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HomeComponent } from './home.component';
import { ArticleService } from '../../services/article.service';
import { By } from '@angular/platform-browser';
import { PageEvent } from '@angular/material/paginator';
import { Article } from '../../models/article.model';
import { Author } from '../../models/author.model';
import { provideRouter } from '@angular/router';

describe('HomeComponent', () => {
  let component: HomeComponent;
  let fixture: ComponentFixture<HomeComponent>;
  let articleService: ArticleService;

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

  beforeEach(async () => {
    localStorage.clear();

    await TestBed.configureTestingModule({
      imports: [HomeComponent],
      providers: [ArticleService, provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(HomeComponent);
    component = fixture.componentInstance;
    articleService = TestBed.inject(ArticleService);
  });

  afterEach(() => {
    localStorage.clear();
  });

  describe('Component Initialization', () => {
    it('should create the component', () => {
      expect(component).toBeTruthy();
    });

    it('should initialize with default signal values', () => {
      expect(component.query()).toBe('');
      expect(component.authorQuery()).toBe('');
      expect(component.sort()).toBe('latest');
      expect(component.selectedTag()).toBe('');
      expect(component.pageIndex()).toBe(0);
      expect(component.pageSize()).toBe(10);
    });

    it('should seed data on component creation', () => {
      const all = component.all();
      expect(all.length).toBeGreaterThan(0);
    });

    it('should load articles from service on init', () => {
      fixture.detectChanges();
      const articles = component.all();
      expect(articles.length).toBeGreaterThan(0);
    });
  });

  describe('Featured Articles', () => {
    beforeEach(() => {
      const articles = Array.from({ length: 10 }).map((_, i) =>
        createMockArticle({
          id: `art-${i}`,
          featured: i % 3 === 0,
        })
      );
      localStorage.setItem('author_hub_articles_v1', JSON.stringify(articles));
      component.all.set(articles);
    });

    it('should show featured articles section when featured articles exist', () => {
      fixture.detectChanges();
      const featured = component.featured();
      expect(featured.length).toBeGreaterThan(0);
    });

    it('should return maximum 5 featured articles', () => {
      const articles = Array.from({ length: 20 }).map((_, i) =>
        createMockArticle({ id: `art-${i}`, featured: true })
      );
      component.all.set(articles);
      const featured = component.featured();
      expect(featured.length).toBeLessThanOrEqual(5);
    });

    it('should only include articles with featured flag set to true', () => {
      const featured = component.featured();
      expect(featured.every((a) => a.featured)).toBe(true);
    });
  });

  describe('Search and Filtering', () => {
    beforeEach(() => {
      const articles = [
        createMockArticle({
          id: 'art-1',
          title: 'Angular Best Practices',
          author: { ...mockAuthor, name: 'John Developer' },
        }),
        createMockArticle({
          id: 'art-2',
          title: 'React Guide',
          author: { ...mockAuthor, name: 'Jane Coder' },
        }),
        createMockArticle({
          id: 'art-3',
          title: 'TypeScript Handbook',
          author: { ...mockAuthor, name: 'John Developer' },
          tags: ['typescript', 'guide'],
        }),
      ];
      localStorage.setItem('author_hub_articles_v1', JSON.stringify(articles));
      component.all.set(articles);
    });

    it('should filter articles by search query', () => {
      component.query.set('Angular');
      fixture.detectChanges();
      const filtered = component.filtered();
      expect(filtered.length).toBe(1);
      expect(filtered[0].title).toContain('Angular');
    });

    it('should filter articles by author name', () => {
      component.authorQuery.set('John Developer');
      fixture.detectChanges();
      const filtered = component.filtered();
      expect(filtered.length).toBe(2);
      expect(filtered.every((a) => a.author.name === 'John Developer')).toBe(true);
    });

    it('should combine query and author filters', () => {
      component.query.set('TypeScript');
      component.authorQuery.set('John Developer');
      fixture.detectChanges();
      const filtered = component.filtered();
      expect(filtered.length).toBe(1);
      expect(filtered[0].id).toBe('art-3');
    });

    it('should return empty array when no results match filters', () => {
      component.query.set('NonExistent');
      fixture.detectChanges();
      const filtered = component.filtered();
      expect(filtered.length).toBe(0);
    });
  });

  describe('Tag Filtering', () => {
    beforeEach(() => {
      const articles = [
        createMockArticle({
          id: 'art-1',
          title: 'Angular Basics',
          tags: ['angular', 'web'],
        }),
        createMockArticle({
          id: 'art-2',
          title: 'React Tutorial',
          tags: ['react', 'web'],
        }),
        createMockArticle({
          id: 'art-3',
          title: 'TypeScript Guide',
          tags: ['angular', 'typescript'],
        }),
        createMockArticle({
          id: 'art-4',
          title: 'Python Intro',
          tags: ['python'],
        }),
      ];
      localStorage.setItem('author_hub_articles_v1', JSON.stringify(articles));
      component.all.set(articles);
    });

    it('should filter articles by selected tag', () => {
      component.selectedTag.set('angular');
      fixture.detectChanges();
      const filtered = component.filtered();
      expect(filtered.length).toBe(2);
      expect(filtered.every((a) => (a.tags || []).includes('angular'))).toBe(true);
    });

    it('should combine tag filter with search query', () => {
      component.query.set('TypeScript');
      component.selectedTag.set('angular');
      fixture.detectChanges();
      const filtered = component.filtered();
      expect(filtered.length).toBe(1);
      expect(filtered[0].id).toBe('art-3');
    });

    it('should setTag method update selectedTag signal', () => {
      component.setTag('test-tag');
      expect(component.selectedTag()).toBe('test-tag');
    });

    it('should clearTag method reset selectedTag to empty string', () => {
      component.selectedTag.set('some-tag');
      component.clearTag();
      expect(component.selectedTag()).toBe('');
    });
  });

  describe('Sorting', () => {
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
      component.all.set(articles);
    });

    it('should sort articles by popular (most views)', () => {
      component.sort.set('popular');
      fixture.detectChanges();
      const filtered = component.filtered();
      expect(filtered[0].views).toBe(200);
      expect(filtered[2].views).toBe(50);
    });

    it('should sort articles by editors pick (featured)', () => {
      component.sort.set('editors');
      fixture.detectChanges();
      const filtered = component.filtered();
      expect(filtered[0].featured).toBe(true);
    });
  });

  describe('Pagination', () => {
    beforeEach(() => {
      const articles = Array.from({ length: 25 }).map((_, i) =>
        createMockArticle({
          id: `art-${i}`,
          title: `Article ${i}`,
          publishedAt: new Date(2024, 0, 25 - i).toISOString(), // Reverse order so art-0 is latest
        })
      );
      localStorage.setItem('author_hub_articles_v1', JSON.stringify(articles));
      component.all.set(articles);
    });

    it('should slice articles for current page', () => {
      component.pageIndex.set(0);
      component.pageSize.set(10);
      fixture.detectChanges();
      const slice = component.pageSlice();
      expect(slice.length).toBe(10);
      expect(slice[0].id).toBe('art-0');
    });

    it('should update pageSlice when pageSize changes', () => {
      component.pageIndex.set(0);
      component.pageSize.set(5);
      fixture.detectChanges();
      const slice = component.pageSlice();
      expect(slice.length).toBe(5);
    });

    it('should handle last page with fewer items', () => {
      const filtered = component.filtered();
      component.pageSize.set(10);
      component.pageIndex.set(Math.floor(filtered.length / 10)); // Last page
      fixture.detectChanges();
      const slice = component.pageSlice();
      expect(slice.length).toBeLessThanOrEqual(10);
      expect(slice.length).toBeGreaterThan(0);
    });

    it('should call onPage handler when paginator changes', () => {
      const pageEvent: PageEvent = {
        previousPageIndex: 0,
        pageIndex: 1,
        pageSize: 20,
        length: 100,
      };
      component.onPage(pageEvent);
      expect(component.pageIndex()).toBe(1);
      expect(component.pageSize()).toBe(20);
    });

    it('should reset to first page on filter change', () => {
      component.pageIndex.set(2);
      expect(component.pageIndex()).toBe(2);
      component.query.set('Angular');
      fixture.detectChanges();
      expect(component.pageIndex()).toBe(0);
    });
  });

  describe('Template Rendering', () => {
    beforeEach(() => {
      const articles = [
        createMockArticle({
          id: 'art-1',
          featured: true,
          title: 'Featured Article',
        }),
        createMockArticle({
          id: 'art-2',
          featured: false,
          title: 'Regular Article',
        }),
      ];
      localStorage.setItem('author_hub_articles_v1', JSON.stringify(articles));
      component.all.set(articles);
    });

    it('should render article cards for pageSlice', () => {
      fixture.detectChanges();
      const cards = fixture.debugElement.queryAll(By.css('mat-card.article-card'));
      expect(cards.length).toBeGreaterThan(0);
    });

    it('should render featured section when featured articles exist', () => {
      fixture.detectChanges();
      const featured = fixture.debugElement.query(By.css('section.featured'));
      expect(featured).toBeTruthy();
    });

    it('should render popular tags section', () => {
      fixture.detectChanges();
      const tagsSection = fixture.debugElement.query(By.css('section.popular-tags'));
      expect(tagsSection).toBeTruthy();
    });

    it('should render filters section with search and author fields', () => {
      fixture.detectChanges();
      const searchInput = fixture.debugElement.query(By.css('input[placeholder="Keywords"]'));
      const authorInput = fixture.debugElement.query(By.css('input[placeholder="Author name"]'));
      expect(searchInput).toBeTruthy();
      expect(authorInput).toBeTruthy();
    });

    it('should render paginator', () => {
      fixture.detectChanges();
      const paginator = fixture.debugElement.query(By.css('mat-paginator'));
      expect(paginator).toBeTruthy();
    });

    it('should display article title in card', () => {
      fixture.detectChanges();
      const titles = fixture.debugElement.queryAll(By.css('mat-card-title'));
      const titleTexts = titles.map((t) => t.nativeElement.textContent.trim());
      expect(
        titleTexts.some(
          (text) => text.includes('Featured Article') || text.includes('Regular Article')
        )
      ).toBe(true);
    });
  });

  describe('Search Input Binding', () => {
    beforeEach(() => {
      const articles = [createMockArticle({ id: 'art-1' })];
      localStorage.setItem('author_hub_articles_v1', JSON.stringify(articles));
      component.all.set(articles);
    });

    it('should update query signal when search input changes', () => {
      fixture.detectChanges();
      const input: HTMLInputElement = fixture.debugElement.query(
        By.css('input[placeholder="Keywords"]')
      ).nativeElement;

      input.value = 'test query';
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();

      expect(component.query()).toBe('test query');
    });

    it('should update authorQuery signal when author input changes', () => {
      fixture.detectChanges();
      const input: HTMLInputElement = fixture.debugElement.query(
        By.css('input[placeholder="Author name"]')
      ).nativeElement;

      input.value = 'John Doe';
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();

      expect(component.authorQuery()).toBe('John Doe');
    });
  });

  describe('Sort Selection', () => {
    beforeEach(() => {
      const articles = [
        createMockArticle({
          id: 'art-1',
          views: 100,
          publishedAt: new Date('2024-01-01').toISOString(),
        }),
        createMockArticle({
          id: 'art-2',
          views: 200,
          publishedAt: new Date('2024-01-02').toISOString(),
        }),
      ];
      localStorage.setItem('author_hub_articles_v1', JSON.stringify(articles));
      component.all.set(articles);
    });

    it('should update sort signal when sort option changes', () => {
      component.sort.set('popular');
      expect(component.sort()).toBe('popular');
    });

    it('should reflect sort changes in filtered articles', () => {
      component.sort.set('popular');
      fixture.detectChanges();
      const filtered = component.filtered();
      expect(filtered[0].views).toBe(200);
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty articles list', () => {
      localStorage.setItem('author_hub_articles_v1', JSON.stringify([]));
      component.all.set([]);
      fixture.detectChanges();
      const featured = component.featured();
      const filtered = component.filtered();
      expect(featured.length).toBe(0);
      expect(filtered.length).toBe(0);
    });

    it('should handle articles with missing tags', () => {
      const articleWithoutTags = createMockArticle({ id: 'art-1', tags: [] });
      localStorage.setItem('author_hub_articles_v1', JSON.stringify([articleWithoutTags]));
      component.all.set([articleWithoutTags]);
      fixture.detectChanges();
      const filtered = component.filtered();
      expect(filtered.length).toBe(1);
    });

    it('should handle multiple simultaneous filters', () => {
      const articles = [
        createMockArticle({
          id: 'art-1',
          title: 'Angular Guide',
          author: { ...mockAuthor, name: 'John' },
          tags: ['angular'],
        }),
        createMockArticle({
          id: 'art-2',
          title: 'React Guide',
          author: { ...mockAuthor, name: 'Jane' },
          tags: ['react'],
        }),
      ];
      localStorage.setItem('author_hub_articles_v1', JSON.stringify(articles));
      component.all.set(articles);
      component.query.set('Guide');
      component.authorQuery.set('John');
      component.selectedTag.set('angular');
      fixture.detectChanges();
      const filtered = component.filtered();
      expect(filtered.length).toBe(1);
      expect(filtered[0].id).toBe('art-1');
    });

    it('should maintain pageIndex=0 when no results', () => {
      component.query.set('NonExistent');
      fixture.detectChanges();
      expect(component.pageIndex()).toBe(0);
    });
  });
});
