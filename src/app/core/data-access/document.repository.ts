import { Observable } from 'rxjs';
import {
  CategoryId, DocumentId, DocumentInput, DocumentQuery, DocumentStatus, DocumentSummary, MathDocument, PagedResult, TagId
} from '../models';

export abstract class DocumentRepository {
  abstract search(query: DocumentQuery): Observable<PagedResult<DocumentSummary>>;
  abstract getById(id: DocumentId): Observable<MathDocument | null>;
  abstract getPublishedBySlug(slug: string): Observable<MathDocument | null>;
  abstract create(input: DocumentInput): Observable<MathDocument>;
  abstract update(id: DocumentId, input: DocumentInput): Observable<MathDocument>;
  abstract setStatus(id: DocumentId, status: DocumentStatus): Observable<MathDocument>;
  abstract delete(id: DocumentId): Observable<void>;
  abstract countByCategory(status?: DocumentStatus): Observable<Record<CategoryId, number>>;
  abstract countByTag(status?: DocumentStatus): Observable<Record<TagId, number>>;
}
