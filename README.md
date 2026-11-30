# MathKB frontend

A responsive Angular single-page application for the MathKB mathematics knowledge base. It includes a public landing page, searchable document browser, category/tag filtering, a LaTeX-capable article reader, and an administrator Markdown editor with live preview.

## Stack

- Angular 22, standalone components, TypeScript, Router
- Reactive-ready forms (template bindings for the current editor/login UI)
- KaTeX for display and inline mathematics
- Marked + DOMPurify for Markdown parsing and HTML sanitization
- Roboto typography and a tokenized charcoal/navy + electric-blue visual system
- `HttpClient` service layer prepared for the ASP.NET Core .NET 10 API

## Run locally

Requirements: Node.js 22+ and npm.

```bash
npm install
npm start
```

Open <http://localhost:4200>.

Production build:

```bash
npm run build:production
```

## Demo data and API integration

The app currently starts in **demo mode** so the UI can be explored before the API is deployed. Demo content is in `src/app/core/demo-data.ts`; `DocumentService` returns this local sample data when `demo` is `true`.

When the .NET API is ready, change `private readonly demo = true` to `false` in `src/app/core/document.service.ts`. The service then calls the same-origin endpoints below. The Nginx configuration proxies `/api/` to the `api` service on port `8080` (adjust this upstream to match the backend container).

### Expected API contract

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/auth/login` | Accept `{ email, password }`, return `{ accessToken, expiresAt? }` |
| `GET` | `/api/categories` | List categories |
| `GET` | `/api/documents?search=&category=&tag=&page=&pageSize=` | Search published documents; return `{ items, total, page, pageSize }` |
| `GET` | `/api/documents/{slug}` | Read a published document |
| `GET` | `/api/admin/documents/{id}` | Load a document for administrator editing |
| `POST` | `/api/admin/documents` | Create a draft or published document |
| `PUT` | `/api/admin/documents/{id}` | Update a document |
| `POST` | `/api/admin/documents/{id}/publish` | Publish a document |
| `DELETE` | `/api/admin/documents/{id}` | Delete a document |

Document fields used by the UI: `id`, `slug`, `title`, `excerpt`, `category`, `tags`, `updatedAt`, `readingMinutes`, `symbol`, `content`, and `status` (`draft` or `published`). Dates should be serialized as display-ready strings or adapted in the API layer.

**Security note:** the sample auth service stores a bearer token in `localStorage` for straightforward API wiring. For production, prefer a secure, HttpOnly, SameSite cookie (or another threat-modelled token strategy), implement CSRF protection as applicable, enforce administrator authorization on every `/api/admin/*` endpoint, and add refresh/revocation handling. Client-side route guards are only a UX feature; they are not authorization.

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

- Connect the real API and replace the demo data toggle.
- Implement the backend's authorization, validation, publication workflow, and audit logging.
- Replace demo statistics with API-backed values.
- Add unit/e2e tests and CI checks; verify keyboard navigation and screen-reader labels.
- Configure a restrictive Content Security Policy and production security headers at the edge proxy.
- Review token storage strategy as described above.
