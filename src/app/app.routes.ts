import { Routes } from '@angular/router';
import { AuthGuard } from './guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./components/home/home.component').then((m) => m.HomeComponent),
  },
  {
    path: 'new-article',
    loadComponent: () =>
      import('./components/new-article/new-article.component').then((m) => m.NewArticleComponent),
    canActivate: [AuthGuard],
  },
  {
    path: 'drafts',
    loadComponent: () =>
      import('./components/drafts/drafts.component').then((m) => m.DraftsComponent),
    canActivate: [AuthGuard],
  },
  {
    path: 'article/:id',
    loadComponent: () =>
      import('./components/article-detail/article-detail.component').then(
        (m) => m.ArticleDetailComponent
      ),
  },
  {
    path: 'authors',
    loadComponent: () =>
      import('./components/authors/authors.component').then((m) => m.AuthorsComponent),
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./components/auth/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'signup',
    loadComponent: () =>
      import('./components/auth/signup/signup.component').then((m) => m.SignupComponent),
  },
  {
    path: 'home',
    redirectTo: '',
  },
  {
    path: '**',
    redirectTo: '',
  },
];
