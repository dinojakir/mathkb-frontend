export interface Category { id: string; name: string; slug: string; documentCount: number; }
export interface Tag { id: string; name: string; slug: string; }
export interface DocumentSummary {
  id: string; slug: string; title: string; excerpt: string; category: string; tags: string[];
  updatedAt: string; readingMinutes: number; symbol?: string;
}
export interface MathDocument extends DocumentSummary { content: string; status: 'draft' | 'published'; }
export interface AuthResponse { accessToken: string; expiresAt?: string; }
export interface DocumentQuery { search?: string; category?: string; tag?: string; page?: number; pageSize?: number; }
export interface PagedResult<T> { items: T[]; total: number; page: number; pageSize: number; }
