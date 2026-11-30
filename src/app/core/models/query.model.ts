import { DocumentStatus } from './document.model';
import { CategoryId, TagId } from './ids';

export type DocumentSort = 'updated-desc' | 'relevance' | 'title-asc';

export interface DocumentQuery {
  search?: string;
  categoryId?: CategoryId;
  tagId?: TagId;
  status?: DocumentStatus;
  sort?: DocumentSort;
  page?: number;
  pageSize?: number;
}

export interface PagedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
