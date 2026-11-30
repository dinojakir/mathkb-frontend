import { Injectable, inject } from '@angular/core';
import { Observable, defer, of } from 'rxjs';
import { Category, CategoryId } from '../../models';
import { CategoryRepository } from '../category.repository';
import { LocalDataStore } from './local-data-store';

@Injectable()
export class LocalCategoryRepository extends CategoryRepository {
  private readonly store = inject(LocalDataStore);

  list(): Observable<Category[]> {
    return defer(() => of(structuredClone(this.store.read().categories)));
  }

  getById(id: CategoryId): Observable<Category | null> {
    return defer(() => of(cloneOrNull(this.store.read().categories.find(c => c.id === id))));
  }

  getBySlug(slug: string): Observable<Category | null> {
    return defer(() => of(cloneOrNull(this.store.read().categories.find(c => c.slug === slug))));
  }
}

function cloneOrNull<T>(value: T | undefined): T | null {
  return value === undefined ? null : structuredClone(value);
}
