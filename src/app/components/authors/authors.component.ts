import { Component, computed, inject, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { ArticleService } from '../../services/article.service';
import { NgFor, NgIf, SlicePipe } from '@angular/common';

interface AuthorStat {
  id: string;
  name: string;
  bio: string;
  profilePicture?: string;
  articles: number;
  views: number;
  likes: number;
}

@Component({
  selector: 'app-authors',
  standalone: true,
  imports: [
    NgFor,
    NgIf,
    SlicePipe,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
  ],
  templateUrl: './authors.component.html',
  styleUrls: ['./authors.component.scss'],
})
export class AuthorsComponent {
  private articles = inject(ArticleService);
  query = signal('');

  all = computed<AuthorStat[]>(() => {
    const map = new Map<string, AuthorStat>();
    for (const a of this.articles.list()) {
      const existing = map.get(a.author.id);
      if (!existing) {
        map.set(a.author.id, {
          id: a.author.id,
          name: a.author.name,
          bio: a.author.bio,
          profilePicture: a.author.profilePicture,
          articles: 1,
          views: a.views,
          likes: a.likes,
        });
      } else {
        existing.articles += 1;
        existing.views += a.views;
        existing.likes += a.likes;
      }
    }
    return Array.from(map.values());
  });

  filtered = computed(() => {
    const q = this.query().toLowerCase();
    return this.all().filter((a) => !q || a.name.toLowerCase().includes(q));
  });

  readersChoice = computed(() =>
    [...this.filtered()].sort((a, b) => b.likes + b.views - (a.likes + a.views)).slice(0, 6)
  );

  risingAuthors = computed(() =>
    [...this.filtered()]
      .sort((a, b) => b.articles - a.articles || (new Date().getTime() % 10) - Math.random())
      .slice(0, 6)
  );
}
