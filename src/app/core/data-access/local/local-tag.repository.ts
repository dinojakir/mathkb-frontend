import { Injectable, inject } from '@angular/core';
import { Observable, defer, of } from 'rxjs';
import { Tag, TagId, TagInput } from '../../models';
import { slugify } from '../../domain';
import { ValidationError } from '../data-access-error';
import { TagRepository } from '../tag.repository';
import { LocalDataStore } from './local-data-store';
import { ID_GENERATOR } from './tokens';

@Injectable()
export class LocalTagRepository extends TagRepository {
  private readonly store = inject(LocalDataStore);
  private readonly newId = inject(ID_GENERATOR);

  list(): Observable<Tag[]> {
    return defer(() => of(structuredClone(this.store.read().tags).sort((a, b) => a.name.localeCompare(b.name))));
  }

  getById(id: TagId): Observable<Tag | null> {
    return defer(() => of(cloneOrNull(this.store.read().tags.find(t => t.id === id))));
  }

  getBySlug(slug: string): Observable<Tag | null> {
    return defer(() => of(cloneOrNull(this.store.read().tags.find(t => t.slug === slug))));
  }

  create(input: TagInput): Observable<Tag> {
    return defer(() => {
      const name = input.name?.trim().replace(/\s+/g, ' ') ?? '';
      const slug = slugify(name);
      if (!slug) throw new ValidationError('name', 'A tag name must contain letters or digits.');
      const existing = this.store.read().tags.find(t => t.slug === slug);
      if (existing) return of(structuredClone(existing));
      return of(
        this.store.write(data => {
          const tag: Tag = { id: this.newId(), slug, name };
          data.tags.push(tag);
          return structuredClone(tag);
        })
      );
    });
  }
}

function cloneOrNull<T>(value: T | undefined): T | null {
  return value === undefined ? null : structuredClone(value);
}
