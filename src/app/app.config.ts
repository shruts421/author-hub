import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideAnimations } from '@angular/platform-browser/animations';
import { ArticleService } from './services/article.service';
import { provideFirebaseApp, initializeApp } from '@angular/fire/app';
import { provideAuth, getAuth } from '@angular/fire/auth';
import { environment } from './env';
import { MatIconRegistry } from '@angular/material/icon';
import { DomSanitizer } from '@angular/platform-browser';

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideAnimations(),
    {
      provide: 'APP_INIT_SEED',
      useFactory: (svc: ArticleService) => () => svc.seedIfEmpty(),
      deps: [ArticleService],
    },
    provideFirebaseApp(() => initializeApp(environment.firebase)),
    provideAuth(() => getAuth()),
    {
      provide: 'APP_INIT_ICONS',
      useFactory: (registry: MatIconRegistry, sanitizer: DomSanitizer) => () => {},
      deps: [MatIconRegistry, DomSanitizer],
    },
  ],
};
