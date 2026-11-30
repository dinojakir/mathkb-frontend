import { Observable } from 'rxjs';
import { Category, CategoryId } from '../models';

export abstract class CategoryRepository {
  abstract list(): Observable<Category[]>;
  abstract getById(id: CategoryId): Observable<Category | null>;
  abstract getBySlug(slug: string): Observable<Category | null>;
}
