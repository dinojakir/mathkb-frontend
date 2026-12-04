import { Category, DocumentSummary, MathDocument, PagedResult, Tag } from '../models';

export interface DocumentListItem extends DocumentSummary {
  category: Category | null;
  tags: Tag[];
}

export interface CategoryWithCount extends Category {
  documentCount: number;
}

export interface TagWithCount extends Tag {
  documentCount: number;
}

export interface LibraryStats {
  branches: number;
  documents: number;
  definitions: number;
  theorems: number;
}

export interface BranchView {
  category: Category;
  documentCount: number;
  topics: TagWithCount[];
}

export interface ArticleView {
  document: MathDocument;
  category: Category | null;
  tags: Tag[];
  readingMinutes: number;
}

export type BrowseSort = 'newest' | 'relevance';

export interface BrowseCriteria {
  search?: string;
  categorySlug?: string;
  tagSlug?: string;
  sort?: BrowseSort;
  page?: number;
  pageSize?: number;
}

export interface BrowseResult extends PagedResult<DocumentListItem> {
  category: Category | null;
  tag: Tag | null;
  unknownFilter: boolean;
}

export interface DocumentDraft {
  title: string;
  summary: string;
  content: string;
  categoryId: string;
  tagNames: string[];
  symbol?: string;
}

export interface EditableDocument {
  document: MathDocument;
  tagNames: string[];
}
