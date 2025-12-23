import { Author } from './author.model';

export interface Article {
  id: string;
  title: string;
  description: string;
  content: string;
  thumbnailUrl?: string;
  author: Author;
  publishedAt: string; // ISO string
  scheduledAt?: string; // ISO string for scheduled posts
  status: 'published' | 'draft' | 'scheduled'; // Article status
  views: number;
  likes: number;
  featured?: boolean;
  tags?: string[]; // normalized lowercase tags
}
