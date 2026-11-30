import { CategoryId, DocumentId, TagId } from './ids';

export type DocumentStatus = 'draft' | 'published';

export interface MathDocument {
  id: DocumentId;
  slug: string;
  title: string;
  summary: string;
  content: string;
  categoryId: CategoryId;
  tagIds: TagId[];
  status: DocumentStatus;
  symbol?: string;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
}

export interface DocumentSummary extends Omit<MathDocument, 'content'> {
  readingMinutes: number;
}

export interface DocumentInput {
  title: string;
  slug?: string;
  summary: string;
  content: string;
  categoryId: CategoryId;
  tagIds: TagId[];
  symbol?: string;
}
