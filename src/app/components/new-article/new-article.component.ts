import { Component, inject, signal, computed, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormsModule,
  ReactiveFormsModule,
  FormBuilder,
  Validators,
  FormGroup,
  AbstractControl,
} from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { Router, ActivatedRoute } from '@angular/router';
import { QuillModule } from 'ngx-quill';
import { ArticleService } from '../../services/article.service';
import { Article } from '../../models/article.model';
import { NotificationService } from '../../services/notification.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-new-article',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatIconModule,
    MatChipsModule,
    QuillModule,
  ],
  templateUrl: './new-article.component.html',
  styleUrls: ['./new-article.component.scss'],
})
export class NewArticleComponent implements OnInit, OnDestroy {
  private fb = inject(FormBuilder);
  private articleService = inject(ArticleService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private notification = inject(NotificationService);
  private auth = inject(AuthService);

  form: FormGroup;
  editorContent = '';
  editorContentParsed = '';
  draftId = signal<string | null>(null);
  saving = signal<boolean>(false);
  lastSaved = signal<Date | null>(null);
  isScheduling = signal<boolean>(false);
  minDate = new Date();

  // Tags
  tagsText = signal<string>('');
  tagsList = computed(() => this.parseTags(this.tagsText()));

  currentStatus = computed(() => {
    const scheduledAt = this.form.get('scheduledAt')?.value;
    const scheduleTime = this.form.get('scheduleTime')?.value;
    if (scheduledAt && scheduleTime) {
      return 'scheduled';
    }
    return 'draft';
  });

  scheduledAtDisplay = computed(() => {
    const date = this.form.get('scheduledAt')?.value;
    const time = this.form.get('scheduleTime')?.value;
    if (date && time) {
      const [hours, minutes] = time.split(':');
      const fullDate = new Date(date);
      fullDate.setHours(parseInt(hours), parseInt(minutes));
      return fullDate.toLocaleString();
    }
    return '';
  });

  timeAgo = computed(() => {
    const saved = this.lastSaved();
    if (!saved) return '';
    const now = new Date();
    const diff = now.getTime() - saved.getTime();
    if (diff < 60000) return 'now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    return `${Math.floor(diff / 3600000)}h ago`;
  });

  constructor() {
    this.form = this.fb.group(
      {
        title: ['', [Validators.required, Validators.maxLength(100)]],
        description: ['', [Validators.required, Validators.maxLength(300)]],
        thumbnailUrl: [''],
        scheduledAt: [new Date()],
        scheduleTime: ['12:00'],
        tagsText: ['', [this.tagsValidator]],
      },
      { validators: this.dateTimeValidator }
    );
  }

  ngOnInit(): void {
    // Check if editing an existing draft
    this.route.queryParams.subscribe((params) => {
      const draftId = params['draftId'];
      if (draftId) {
        this.loadDraft(draftId);
      }
    });
  }

  ngOnDestroy(): void {}

  loadDraft(id: string): void {
    const draft = this.articleService.getById(id);
    if (draft) {
      this.draftId.set(id);
      this.form.patchValue({
        title: draft.title,
        description: draft.description,
        thumbnailUrl: draft.thumbnailUrl || '',
        scheduledAt: draft.scheduledAt ? new Date(draft.scheduledAt) : null,
        scheduleTime: draft.scheduledAt
          ? new Date(draft.scheduledAt).toTimeString().slice(0, 5)
          : '12:00',
        tagsText: (draft.tags || []).join(', '),
      });
      this.editorContent = draft.content;
      this.editorContentParsed = draft.content;
    }
  }

  autoSaveDraft(): void {
    this.saving.set(true);
    const now = new Date().toISOString();
    const u = this.auth.user();
    if (!u) return; // safety guard

    const currentDraftId = this.draftId() || `draft-${Date.now()}`;

    const article: Article = {
      id: currentDraftId,
      title: this.form.get('title')?.value || 'Untitled',
      description: this.form.get('description')?.value || '',
      content: this.editorContentParsed || '',
      thumbnailUrl: this.form.get('thumbnailUrl')?.value || 'https://picsum.photos/seed/3/400/240',
      author: {
        id: u.uid,
        name: u.displayName || u.email || 'You',
        bio: 'Article author',
      },
      publishedAt: now,
      status: 'draft' as const,
      views: 0,
      likes: 0,
      tags: this.parseTags(this.form.get('tagsText')?.value || ''),
    };

    // If we have a draftId, update the existing draft
    if (this.draftId()) {
      this.articleService.update(this.draftId()!, article);
    } else {
      // Otherwise, create a new draft and save its ID
      this.articleService.add(article);
      this.draftId.set(currentDraftId);
    }

    this.lastSaved.set(new Date());
    this.saving.set(false);
  }

  saveDraft(): void {
    // Drafts can be saved even with incomplete data
    if (!this.form.valid || !(this.editorContentParsed || '')?.trim()) {
      this.notification.warning('Please add at least a title or content to save as draft');
      return;
    }
    this.autoSaveDraft();
    this.notification.success('Draft saved successfully!');
  }

  publishNow(): void {
    if (!this.form.valid) {
      this.notification.warning('Please fill in all required fields');
      return;
    }

    this.saving.set(true);
    const now = new Date().toISOString();
    const u = this.auth.user();
    if (!u) return; // safety guard

    const articleId = this.draftId() || `art-${Date.now()}`;

    const article: Article = {
      id: articleId,
      title: this.form.get('title')?.value || 'Untitled',
      description: this.form.get('description')?.value || '',
      content: this.editorContentParsed || '',
      thumbnailUrl: this.form.get('thumbnailUrl')?.value || 'https://picsum.photos/seed/3/400/240',
      author: {
        id: u.uid,
        name: u.displayName || u.email || 'You',
        bio: 'Article author',
      },
      publishedAt: now,
      status: 'published' as const,
      views: 0,
      likes: 0,
      tags: this.parseTags(this.form.get('tagsText')?.value || ''),
    };

    if (this.draftId()) {
      // Update existing draft to published
      this.articleService.update(this.draftId()!, article);
    } else {
      // Create new article
      this.articleService.add(article);
    }

    this.saving.set(false);
    this.notification.success('Article published successfully!');
    this.router.navigateByUrl('/');
  }

  schedulePost(): void {
    if (!this.form.valid) {
      this.notification.warning('Please fill in all required fields');
      return;
    }

    const scheduledAt = this.form.get('scheduledAt')?.value;
    const scheduleTime = this.form.get('scheduleTime')?.value;

    if (!scheduledAt || !scheduleTime) {
      this.notification.warning('Please select a date and time');
      return;
    }

    this.saving.set(true);
    const [hours, minutes] = scheduleTime.split(':');
    const fullDate = new Date(scheduledAt);
    fullDate.setHours(parseInt(hours), parseInt(minutes));

    const u = this.auth.user();
    if (!u) return; // safety guard

    const articleId = this.draftId() || `art-${Date.now()}`;

    const article: Article = {
      id: articleId,
      title: this.form.get('title')?.value,
      description: this.form.get('description')?.value,
      content: this.editorContentParsed || '',
      thumbnailUrl: this.form.get('thumbnailUrl')?.value || 'https://picsum.photos/seed/3/400/240',
      author: {
        id: u.uid,
        name: u.displayName || u.email || 'You',
        bio: 'Article author',
      },
      publishedAt: new Date().toISOString(),
      scheduledAt: fullDate.toISOString(),
      status: 'scheduled' as const,
      views: 0,
      likes: 0,
      tags: this.parseTags(this.form.get('tagsText')?.value || ''),
    };

    if (this.draftId()) {
      // Update existing draft to scheduled
      this.articleService.update(this.draftId()!, article);
    } else {
      // Create new scheduled article
      this.articleService.add(article);
    }

    this.saving.set(false);
    this.notification.success(`Article scheduled for ${fullDate.toLocaleString()}!`);
    this.router.navigateByUrl('/');
  }

  toggleSchedule(): void {
    this.isScheduling.update((v) => !v);
    if (!this.isScheduling()) {
      this.form.patchValue({
        scheduledAt: null,
        scheduleTime: '12:00',
      });
    }
  }

  onScheduleChange(): void {
    // Trigger computed update
    this.scheduledAtDisplay();
  }

  getWordCount(): number {
    return this.editorContent
      ? this.editorContent
          .trim()
          .split(/\s+/)
          .filter((w) => w.length > 0).length
      : 0;
  }

  getCharacterCount(): number {
    return this.editorContent ? this.editorContent.length : 0;
  }

  getReadingTime(): number {
    const words = this.getWordCount();
    const avgWordsPerMinute = 200;
    return Math.max(1, Math.ceil(words / avgWordsPerMinute));
  }

  parseTags(text: string): string[] {
    return (text || '')
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter((t) => t.length)
      .filter((v, i, arr) => arr.indexOf(v) === i);
  }

  // Custom validator for tags
  tagsValidator(control: AbstractControl): { [key: string]: any } | null {
    if (!control.value) {
      return null;
    }

    const tags = control.value.split(',').map((t: string) => t.trim());
    const validTagPattern = /^[a-zA-Z\s]+$/;

    for (const tag of tags) {
      if (tag && !validTagPattern.test(tag)) {
        return { invalidTags: true };
      }
    }

    return null;
  }

  // Custom validator for date/time combination
  dateTimeValidator(group: AbstractControl): { [key: string]: any } | null {
    const scheduledAt = group.get('scheduledAt')?.value;
    const scheduleTime = group.get('scheduleTime')?.value;

    if (!scheduledAt || !scheduleTime) {
      return null;
    }

    const [hours, minutes] = scheduleTime.split(':');
    const scheduledDate = new Date(scheduledAt);
    scheduledDate.setHours(parseInt(hours), parseInt(minutes), 0, 0);

    const now = new Date();

    if (scheduledDate <= now) {
      return { pastDateTime: true };
    }

    return null;
  }

  onEditorChange($event: any): void {
    // Editor content change handler
    if ($event && $event.html) {
      this.editorContentParsed = $event.html || '';
    } else {
      this.editorContentParsed = '';
    }
  }

  viewDrafts(): void {
    this.router.navigateByUrl('/drafts');
  }
}
