import { Injectable } from '@angular/core';

export interface CommentNode {
  id: string;
  articleId: string;
  author: { id: string; name: string };
  content: string;
  createdAt: string; // ISO
  likes: number;
  parentId?: string;
}

const COMMENTS_KEY = 'author_hub_comments_v1';

@Injectable({ providedIn: 'root' })
export class CommentsService {
  private load(): CommentNode[] {
    const raw = localStorage.getItem(COMMENTS_KEY);
    return raw ? (JSON.parse(raw) as CommentNode[]) : [];
  }

  private save(all: CommentNode[]): void {
    localStorage.setItem(COMMENTS_KEY, JSON.stringify(all));
  }

  listForArticle(articleId: string, sort: 'newest' | 'oldest' | 'liked' = 'newest'): CommentNode[] {
    const items = this.load().filter((c) => c.articleId === articleId);
    switch (sort) {
      case 'oldest':
        return items.sort(
          (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );
      case 'liked':
        return items.sort((a, b) => b.likes - a.likes);
      default:
        return items.sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
    }
  }

  add(
    articleId: string,
    content: string,
    author: { id: string; name: string },
    parentId?: string
  ): CommentNode {
    const node: CommentNode = {
      id: `c-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      articleId,
      author,
      content,
      createdAt: new Date().toISOString(),
      likes: 0,
      parentId,
    };
    const all = this.load();
    all.push(node);
    this.save(all);
    return node;
  }

  like(id: string): void {
    const all = this.load();
    const found = all.find((c) => c.id === id);
    if (found) {
      found.likes += 1;
      this.save(all);
    }
  }
}
