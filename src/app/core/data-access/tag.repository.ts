import { Observable } from 'rxjs';
import { Tag, TagId, TagInput } from '../models';

export abstract class TagRepository {
  abstract list(): Observable<Tag[]>;
  abstract getById(id: TagId): Observable<Tag | null>;
  abstract getBySlug(slug: string): Observable<Tag | null>;
  abstract create(input: TagInput): Observable<Tag>;
}
