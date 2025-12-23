# AuthorHub

A modern, feature-rich Angular application for managing and publishing articles. AuthorHub allows users to create, edit, schedule, and publish articles with advanced filtering, Web Worker optimization, and comprehensive testing.

## Table of Contents

- [Features](#features)
- [Local Setup](#local-setup)
- [Running the Application](#running-the-application)
- [Testing](#testing)
- [Web Workers](#web-workers)
- [Project Structure](#project-structure)
- [Bonus: Tags Functionality](#bonus-tags-functionality)
- [Sample Credentials](#sample-credentials)
- [Links](#links)

## Features

- ✅ Create, edit, and publish articles
- ✅ Rich text editor with Quill
- ✅ Schedule articles for future publication
- ✅ Save drafts
- ✅ Advanced filtering and sorting
- ✅ Web Worker for background article processing
- ✅ Responsive design (mobile & desktop)
- ✅ Firebase Authentication (Google, Facebook)
- ✅ LocalStorage persistence

## Local Setup

### Prerequisites

- Node.js (v18 or higher)
- npm (v9 or higher)
- Angular CLI 21.x

### Installation

1. **Clone the repository:**

```bash
git clone https://github.com/shruts421/author-hub.git
cd author-hub
```

2. **Install dependencies:**

```bash
npm install
```

3. **Install Angular CLI (if not already installed):**

```bash
npm install -g @angular/cli@21
```

## Running the Application

### Development Server

To start a local development server, run:

```bash
npm start
```

or

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

### Production Build

To build the project for production:

```bash
ng build --configuration production
```

This will compile your project and store the build artifacts in the `dist/` directory with optimizations for performance and speed.

## Testing

### Unit Tests

To execute unit tests:

```bash
npm test
```

or

```bash
ng test
```

This runs all test suites using Jasmine/Karma.

### Test Files Coverage

The project includes comprehensive test coverage for 1 component and 1 service as below:

| File                                             | Tests    | Coverage                                                  |
| ------------------------------------------------ | -------- | --------------------------------------------------------- |
| `src/app/services/article.service.spec.ts`       | 54 tests | Article service CRUD operations, filtering, sorting, tags |
| `src/app/components/home/home.component.spec.ts` | 36 tests | Article filtering, pagination, Web Worker integration     |

**Key test scenarios:**

- Service methods (create, read, update, delete)
- Sorting (newest, oldest, most liked)
- Pagination logic
- Web Worker message handling
- Form validations
- Component lifecycle hooks

## Web Workers

### Purpose

Web Workers offload heavy article filtering and sorting operations to a background thread, keeping the UI responsive.

### Files

| File                                                | Purpose                                              |
| --------------------------------------------------- | ---------------------------------------------------- |
| `src/workers/article-filter.worker.ts`              | Worker script for filtering and sorting articles     |
| `src/app/services/article-filter-worker.service.ts` | Service to manage worker lifecycle and communication |

### Worker Operations

1. **Filter & Sort** - Filters articles by search query and tags, then sorts by specified criteria
2. **Calculate Popular Tags** - Analyzes articles to determine trending tags

### Usage Example

```typescript
this.workerService
  .filterArticles(articles, searchQuery, selectedTags, sortBy)
  .subscribe((filtered) => {
    // Use filtered results
  });
```

## Project Structure

```
src/
├── app/
│   ├── components/
│   │   ├── article-detail/        # Article detail page
│   │   ├── auth/                  # Login & signup pages
│   │   ├── drafts/                # Drafts management
│   │   ├── home/                  # Home page with filtering
│   │   ├── new-article/           # Article creation & editing
│   │   ├── authors/               # Authors listing
│   │   ├── shared/                # Header & footer
│   │   └── **/                    # Component tests (*.spec.ts)
│   ├── guards/
│   │   └── auth.guard.ts          # Route protection
│   ├── models/
│   │   ├── article.model.ts
│   │   ├── author.model.ts
│   │   └── sort-option.model.ts
│   ├── services/
│   │   ├── article.service.ts     # Article CRUD
│   │   ├── article.service.spec.ts
│   │   ├── article-filter-worker.service.ts
│   │   ├── auth.service.ts
│   │   ├── comments.service.ts
│   │   ├── drafts.service.ts
│   │   └── notification.service.ts
│   ├── app.routes.ts
│   ├── app.config.ts
│   └── app.ts
├── workers/
│   └── article-filter.worker.ts   # Web Worker implementation
├── styles.scss
└── main.ts
```

## Bonus: Tags Functionality

### Implementation Details

Tags provide a powerful way to categorize and discover articles.

#### Features

- **Comma-separated input** - Users enter tags as comma-separated values
- **Auto-normalization** - Tags are automatically converted to lowercase and trimmed
- **Duplicate removal** - Duplicate tags are automatically filtered out
- **Validation** - Tags must contain only letters and spaces (no numbers/special characters)

#### Features in Different Sections

- **Creation/Editing** - Add tags while creating articles
- **Filtering** - Filter articles by multiple tags
- **Popular Tags** - Web Worker calculates trending tags
- **Display** - Tags shown in article cards and detail pages

## Sample Credentials

Use the following credentials for testing:

### Test User

```
Email: testuser@gmail.com
Password: 123456
```

### Google Account

- **Method:** Click "Sign in with Google" on login page
- **Note:** Any valid Google account can be used to sign up and test the application

**Features available after login:**

- ✅ Create and edit articles
- ✅ Save drafts
- ✅ Schedule publications
- ✅ Manage drafts
- ✅ Add comments on articles

## Links

| Resource              | URL                                                                            |
| --------------------- | ------------------------------------------------------------------------------ |
| **GitHub Repository** | [github.com/shruts421/author-hub](https://github.com/shruts421/author-hub.git) |
| **Live Application**  | [author-hub-ten.vercel.app](https://author-hub-ten.vercel.app/)                |
| **Local Development** | `http://localhost:4200`                                                        |

## Technology Stack

- **Frontend:** Angular 21, TypeScript
- **UI Components:** Angular Material
- **Editor:** Quill (Rich Text Editor)
- **Authentication:** Firebase Auth
- **Storage:** LocalStorage
- **Testing:** Jasmine, Karma
- **Web Workers:** JavaScript Workers API
- **Styling/CSS Pre Processor:** SCSS

**Last Updated:** December 2025
