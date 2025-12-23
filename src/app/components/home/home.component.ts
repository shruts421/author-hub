import { Component, computed, effect, inject, signal, OnDestroy } from '@angular/core';
import { ArticleService } from '../../services/article.service';
import { ArticleFilterWorkerService } from '../../services/article-filter-worker.service';
import { NgFor, NgIf, DatePipe, TitleCasePipe, SlicePipe } from '@angular/common';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatCardModule } from '@angular/material/card';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { Article } from '../../models/article.model';
import { RouterLink } from '@angular/router';
import { SortOption } from '../../models/sort-option.model';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    NgFor,
    NgIf,
    DatePipe,
    MatToolbarModule,
    MatCardModule,
    MatPaginatorModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatIconModule,
    MatButtonModule,
    RouterLink,
    TitleCasePipe,
    SlicePipe,
  ],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss'],
})
export class HomeComponent implements OnDestroy {
  private svc = inject(ArticleService);
  private workerSvc = inject(ArticleFilterWorkerService);
  private subscriptions = new Subscription();

  // UI state
  query = signal('');
  authorQuery = signal('');
  sort = signal<SortOption>('latest');
  selectedTag = signal<string>('');
  pageIndex = signal(0);
  pageSize = signal(10);

  // Data
  all = signal<Article[]>([]);
  filtered = signal<Article[]>([]);
  popularTagsList = signal<Array<{ tag: string; count: number }>>([]);

  pageSlice = computed(() => {
    const start = this.pageIndex() * this.pageSize();
    const end = start + this.pageSize();
    return this.filtered().slice(start, end);
  });

  featured = computed(() =>
    this.all()
      .filter((a) => a.featured)
      .slice(0, 5)
  );

  constructor() {
    this.svc.seedIfEmpty();
    const articles = this.svc.list();
    this.all.set(articles);

    // Initial filter with Web Worker
    this.updateFiltered();

    // Calculate popular tags with Web Worker
    this.updatePopularTags();

    // Watch for filter changes
    effect(() => {
      const q = this.query();
      const a = this.authorQuery();
      const tag = this.selectedTag();
      const sortOpt = this.sort();

      // Trigger filtering with Web Worker
      this.updateFiltered();
      this.pageIndex.set(0);
    });
  }

  private updateFiltered(): void {
    const sub = this.workerSvc
      .filterArticles(this.all(), this.query(), this.authorQuery(), this.selectedTag(), this.sort())
      .subscribe((result) => {
        this.filtered.set(result);
      });
    this.subscriptions.add(sub);
  }

  private updatePopularTags(): void {
    const sub = this.workerSvc.calculatePopularTags(this.all(), 12).subscribe((result) => {
      this.popularTagsList.set(result);
    });
    this.subscriptions.add(sub);
  }

  onPage(event: PageEvent) {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
  }

  setTag(tag: string) {
    this.selectedTag.set(tag);
  }

  clearTag() {
    this.selectedTag.set('');
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }
}
