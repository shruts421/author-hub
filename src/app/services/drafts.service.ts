import { Injectable, signal } from '@angular/core';

export interface DraftPost {
  id: string;
  title: string;
  html: string;
  coverImage?: string;
  createdAt: string; // ISO
  scheduleAt?: string; // ISO
  status: 'draft' | 'scheduled' | 'published';
}

const KEY = 'author_hub_drafts_v1';

@Injectable({ providedIn: 'root' })
export class DraftsService {
  posts = signal<DraftPost[]>(this.load());

  generateId() {
    return Math.random().toString(36).slice(2, 10);
  }

  saveDraft(post: DraftPost) {
    const next = [post, ...this.posts()];
    this.posts.set(next);
    this.persist(next);
  }

  schedule(post: DraftPost) {
    post.status = 'scheduled';
    this.saveDraft(post);
  }

  publish(post: DraftPost) {
    post.status = 'published';
    const next = [post, ...this.posts()];
    this.posts.set(next);
    this.persist(next);
    // Optionally also push into ArticleService for feed
  }

  private load(): DraftPost[] {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  private persist(list: DraftPost[]) {
    localStorage.setItem(KEY, JSON.stringify(list));
  }
}
