import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NgIf, NgFor, DatePipe, SlicePipe, NgTemplateOutlet } from '@angular/common';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatListModule } from '@angular/material/list';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ArticleService } from '../../services/article.service';
import { CommentsService, CommentNode } from '../../services/comments.service';
import { AuthService } from '../../services/auth.service';
import { NotificationService } from '../../services/notification.service';

@Component({
  selector: 'app-article-detail',
  standalone: true,
  imports: [
    NgIf,
    NgFor,
    DatePipe,
    SlicePipe,
    NgTemplateOutlet,
    RouterLink,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatListModule,
    MatFormFieldModule,
    MatInputModule,
  ],
  templateUrl: './article-detail.component.html',
  styleUrls: ['./article-detail.component.scss'],
})
export class ArticleDetailComponent {
  private route = inject(ActivatedRoute);
  private articles = inject(ArticleService);
  private comments = inject(CommentsService);
  private auth = inject(AuthService);
  private notification = inject(NotificationService);
  private sanitizer = inject(DomSanitizer);

  id = signal<string>('');
  sort = signal<'newest' | 'oldest' | 'liked'>('newest');
  replyTo = signal<string | undefined>(undefined);
  inlineReplyTo = signal<string | undefined>(undefined); // Track inline reply box
  commentsUpdated = signal<number>(0); // Trigger for comments refresh

  article = computed(() => this.articles.getById(this.id()!));
  authorArticles = computed(() => {
    const a = this.article();
    return a ? this.articles.byAuthor(a.author.id, a.id) : [];
  });
  related = computed(() => {
    const a = this.article();
    return a ? this.articles.related(a) : [];
  });

  thread = computed(() => {
    this.commentsUpdated(); // Subscribe to updates
    return this.comments.listForArticle(this.id(), this.sort());
  });

  // Top-level comments follow the selected sort order
  parents = computed(() => {
    const list = this.comments.listForArticle(this.id(), this.sort());
    return list.filter((c) => !c.parentId);
  });

  // Replies to a comment always in oldest-first order (first reply first)
  childrenOf(id: string): CommentNode[] {
    const allOldest = this.comments.listForArticle(this.id(), 'oldest');
    return allOldest.filter((c) => c.parentId === id);
  }

  get isAuthenticated() {
    return this.auth.user();
  }

  constructor() {
    this.route.paramMap.subscribe((params) => {
      this.id.set(params.get('id') || '');
    });
  }

  submitComment(input: HTMLInputElement | HTMLTextAreaElement) {
    if (!this.isAuthenticated) {
      this.notification.warning('Please sign in to post a comment');
      return;
    }

    const a = this.article();
    const content = input.value.trim();
    if (!a || !content) return;
    // Use inlineReplyTo if set, otherwise use replyTo (for backward compatibility)
    const parentId = this.inlineReplyTo() || this.replyTo();

    const u = this.auth.user();
    if (!u) return; // safety guard
    const author = {
      id: u.uid,
      name: u.displayName || u.email || 'You',
    };

    this.comments.add(a.id, content, author, parentId);
    input.value = '';
    this.replyTo.set(undefined);
    this.inlineReplyTo.set(undefined);
    this.commentsUpdated.update((v) => v + 1); // Trigger UI update
  }

  startReply(parentId: string) {
    // Only allow replying to top-level comments (no parentId)
    const all = this.comments.listForArticle(this.id(), 'newest');
    const target = all.find((c) => c.id === parentId);
    if (target?.parentId) {
      this.notification.warning('Replying to a reply is not allowed');
      return;
    }
    this.inlineReplyTo.set(parentId);
  }

  cancelReply() {
    this.inlineReplyTo.set(undefined);
  }

  getSafeHtml(html: string): SafeHtml {
    return this.sanitizer.bypassSecurityTrustHtml(html);
  }

  initials(name: string): string {
    const parts = (name || '').trim().split(/\s+/);
    const letters = (parts[0]?.[0] || '') + (parts[1]?.[0] || '');
    const fallback = (name || '').trim()[0] || '?';
    return (letters || fallback).toUpperCase();
  }

  likeComment(id: string) {
    this.comments.like(id);
    this.commentsUpdated.update((v) => v + 1); // Trigger UI update
  }
}
