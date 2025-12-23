import { Component, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ArticleService } from '../../services/article.service';
import { Article } from '../../models/article.model';
import { NotificationService } from '../../services/notification.service';

@Component({
  selector: 'app-drafts',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatListModule,
    MatTooltipModule,
  ],
  templateUrl: './drafts.component.html',
  styleUrls: ['./drafts.component.scss'],
})
export class DraftsComponent {
  private articleService = inject(ArticleService);
  private router = inject(Router);
  private notification = inject(NotificationService);

  allArticles = computed(() => this.articleService.list());

  drafts = computed(() => this.allArticles().filter((a) => a.status === 'draft'));
  scheduled = computed(() => this.allArticles().filter((a) => a.status === 'scheduled'));

  editDraft(draftId: string): void {
    // Navigate to edit page with draft data
    this.router.navigate(['/new-article'], { queryParams: { draftId } });
  }

  deleteDraft(draftId: string, event: Event): void {
    event.stopPropagation();
    this.articleService.delete(draftId);
    this.notification.success('Draft deleted successfully');
  }

  publishNow(draft: Article, event: Event): void {
    event.stopPropagation();
    this.articleService.update(draft.id, {
      status: 'published',
      publishedAt: new Date().toISOString(),
    });
    this.notification.success('Article published successfully!');
  }

  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleString();
  }

  getCharCount(content: string): number {
    return content.length;
  }

  getWordCount(content: string): number {
    return content
      .trim()
      .split(/\s+/)
      .filter((w) => w.length > 0).length;
  }
}
