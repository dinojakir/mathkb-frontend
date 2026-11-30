# MathKB frontend

A responsive Angular single-page application for the MathKB mathematics knowledge base. It includes a public landing page, searchable document browser, category/tag filtering, a LaTeX-capable article reader, and an administrator Markdown editor with live preview.

## Stack

- Angular 22, standalone components, TypeScript, Router
- Reactive-ready forms (template bindings for the current editor/login UI)
- KaTeX for display and inline mathematics
- Marked + DOMPurify for Markdown parsing and HTML sanitization
- Roboto typography and a tokenized charcoal/navy + electric-blue visual system
- Repository-based data-access layer with a browser-local implementation (no backend yet)

## Run locally

Requirements: Node.js 22+ and npm.

```bash
npm install
npm start
```

Open <http://localhost:4200>.

Unit tests (Vitest via the Angular CLI):

```bash
npm test
```

Production build:

```bash
npm run build:production
```

## Architecture

MathKB is currently frontend-only. Data lives in the browser; a backend will be introduced in a future phase.

```
src/app/core/
  models/        Domain types (MathDocument, Category, Tag, queries). No Angular imports.
  domain/        Pure business rules: slugs, reading time, search/filter/sort/pagination.
  data-access/   Abstract repository contracts (DocumentRepository, CategoryRepository, TagRepository).
    local/       The current implementation, backed by localStorage, plus seed data and migrations.
  services/      Application services used by components (KnowledgeBaseService, DocumentAuthoringService).
  auth/          AuthService, AuthGateway contract and admin route guard.
    dev/         Development-only mock authentication.
  storage/       Safe key/value storage adapters (localStorage with in-memory fallback).
src/app/features/  Pages. They depend only on application services and models.
```

`provideLocalDataAccess()` in `src/main.ts` is the only place that decides where data lives. Components never touch storage or repositories directly.

### Backend integration

Backend integration is planned for a future phase. **API contracts have not yet been defined**, and this frontend makes no HTTP requests. When a backend exists, new implementations of the repository and `AuthGateway` contracts will be provided in `main.ts` in place of the local and mock ones; the UI components are not expected to change.

### Local storage

- All data is stored as one JSON envelope under the versioned key `mathkb:data:v1`.
- Seed data (`core/data-access/local/seed-data.ts`) is written **only when nothing is stored**. Existing data is never overwritten by seed data.
- Unreadable or invalid stored data is copied to `mathkb:data:v1:corrupt:<timestamp>` before the library is re-seeded.
- If localStorage is unavailable (private mode, blocked site data, quota), the app runs on in-memory data and changes last until reload.
- Schema changes: bump `CURRENT_SCHEMA_VERSION`, add a step in `core/data-access/local/migrations.ts`. Older keys are upgraded on load and left in place as a backup.
- To reset local data during development, remove the `mathkb:data:v1` key in the browser's developer tools.

### Development-only authentication

> **Warning: this provides no real security.** The credentials are compiled into the JavaScript bundle and checked in the browser.

Until backend authentication exists, the administrator area uses a mock sign-in (`core/auth/dev/`):

- Email: `admin@mathkb.local`
- Password: `MathKB-Dev-Only`

Frontend route guards are navigation conveniences, **not security boundaries**: anything in the browser can be bypassed. Authorization must be enforced by the backend. The mock is registered with `provideMockAuth()` in `main.ts` and must be replaced by a real `AuthGateway` implementation before any production use.

## Routes

- `/` — public homepage
- `/browse` — document search and filters
- `/categories/:slug` — category-filtered results
- `/tags/:slug` — tag-filtered results
- `/article/:slug` — article reader
- `/admin/login` — administrator sign-in
- `/admin/documents/new` — create document
- `/admin/documents/:id/edit` — edit document

## Markdown and mathematics

Use `$...$` or `\\(...\\)` for inline mathematics and `$$...$$` for display mathematics. Markdown output is sanitized with DOMPurify before being inserted into the page; KaTeX renders the formula fragments.

## Deployment

The included Dockerfile builds the Angular app and serves the production output through Nginx. `nginx.conf` includes SPA fallback routing, immutable caching for fingerprinted static assets, and an `/api/` reverse proxy. Add this frontend service to the existing Docker Compose stack and ensure the backend service is named `api`, or update the upstream hostname.

The existing project deployment plan (Hetzner VPS, Docker Compose, Nginx/TLS, GitHub Actions, PostgreSQL and .NET 10 API) remains the intended production environment. TLS termination is expected at the edge Nginx/reverse proxy.

## Before production

- Define the backend API and provide HTTP implementations of the repository and `AuthGateway` contracts.
- Replace the development-only mock authentication.
- Implement the backend's authorization, validation, publication workflow, and audit logging.
- Add e2e tests and CI checks; verify keyboard navigation and screen-reader labels.
- Configure a restrictive Content Security Policy and production security headers at the edge proxy.
- Review token storage strategy as described above.
