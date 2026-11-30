import { Injectable, inject } from '@angular/core';
import { Observable, defer, of } from 'rxjs';
import {
  CategoryId, DocumentId, DocumentInput, DocumentQuery, DocumentStatus, DocumentSummary, MathDocument, PagedResult, TagId
} from '../../models';
import { matchesQuery, paginate, readingMinutes, slugify, sortDocuments, tagNameLookup, uniqueSlug } from '../../domain';
import { ConflictError, NotFoundError, ValidationError } from '../data-access-error';
import { DocumentRepository } from '../document.repository';
import { LocalDataStore } from './local-data-store';
import { DataSnapshot } from './storage-schema';
import { CLOCK, ID_GENERATOR } from './tokens';

@Injectable()
export class LocalDocumentRepository extends DocumentRepository {
  private readonly store = inject(LocalDataStore);
  private readonly clock = inject(CLOCK);
  private readonly newId = inject(ID_GENERATOR);

  search(query: DocumentQuery): Observable<PagedResult<DocumentSummary>> {
    return defer(() => {
      const { documents, tags } = this.store.read();
      const names = tagNameLookup(tags);
      const matching = documents.filter(d => matchesQuery(d, query, names));
      const sorted = sortDocuments(matching, query.sort, query.search, names);
      const page = paginate(sorted, query.page, query.pageSize);
      return of({ ...page, items: page.items.map(toSummary) });
    });
  }

  getById(id: DocumentId): Observable<MathDocument | null> {
    return defer(() => of(clone(this.store.read().documents.find(d => d.id === id))));
  }

  getPublishedBySlug(slug: string): Observable<MathDocument | null> {
    return defer(() => of(clone(this.store.read().documents.find(d => d.slug === slug && d.status === 'published'))));
  }

  create(input: DocumentInput): Observable<MathDocument> {
    return defer(() =>
      of(
        this.store.write(data => {
          const fields = validate(input, data);
          const now = this.clock().toISOString();
          const doc: MathDocument = {
            id: this.newId(),
            slug: resolveSlug(input, data, null),
            ...fields,
            status: 'draft',
            createdAt: now,
            updatedAt: now
          };
          data.documents.push(doc);
          return clone(doc)!;
        })
      )
    );
  }

  update(id: DocumentId, input: DocumentInput): Observable<MathDocument> {
    return defer(() =>
      of(
        this.store.write(data => {
          const doc = findOrThrow(data, id);
          const fields = validate(input, data);
          Object.assign(doc, fields, { slug: resolveSlug(input, data, doc), updatedAt: this.clock().toISOString() });
          if (fields.symbol === undefined) delete doc.symbol;
          return clone(doc)!;
        })
      )
    );
  }

  setStatus(id: DocumentId, status: DocumentStatus): Observable<MathDocument> {
    return defer(() =>
      of(
        this.store.write(data => {
          const doc = findOrThrow(data, id);
          if (doc.status !== status) {
            const now = this.clock().toISOString();
            doc.status = status;
            doc.updatedAt = now;
            if (status === 'published') doc.publishedAt = now;
            else delete doc.publishedAt;
          }
          return clone(doc)!;
        })
      )
    );
  }

  delete(id: DocumentId): Observable<void> {
    return defer(() =>
      of(
        this.store.write(data => {
          findOrThrow(data, id);
          data.documents = data.documents.filter(d => d.id !== id);
        })
      )
    );
  }

  countByCategory(status?: DocumentStatus): Observable<Record<CategoryId, number>> {
    return defer(() => of(count(this.store.read().documents, status, d => [d.categoryId])));
  }

  countByTag(status?: DocumentStatus): Observable<Record<TagId, number>> {
    return defer(() => of(count(this.store.read().documents, status, d => d.tagIds)));
  }
}

type ValidatedFields = Pick<MathDocument, 'title' | 'summary' | 'content' | 'categoryId' | 'tagIds' | 'symbol'>;

function validate(input: DocumentInput, data: DataSnapshot): ValidatedFields {
  const title = input.title?.trim() ?? '';
  if (!title) throw new ValidationError('title', 'A title is required.');
  if (!data.categories.some(c => c.id === input.categoryId)) {
    throw new ValidationError('categoryId', `Category "${input.categoryId}" does not exist.`);
  }
  const tagIds = [...new Set(input.tagIds ?? [])];
  const unknown = tagIds.find(id => !data.tags.some(t => t.id === id));
  if (unknown !== undefined) throw new ValidationError('tagIds', `Tag "${unknown}" does not exist.`);
  const symbol = input.symbol?.trim() || undefined;
  return { title, summary: input.summary?.trim() ?? '', content: input.content ?? '', categoryId: input.categoryId, tagIds, symbol };
}

function resolveSlug(input: DocumentInput, data: DataSnapshot, existing: MathDocument | null): string {
  const taken = new Set(data.documents.filter(d => d.id !== existing?.id).map(d => d.slug));
  if (input.slug !== undefined && input.slug.trim() !== '') {
    const slug = slugify(input.slug);
    if (!slug) throw new ValidationError('slug', 'The slug must contain letters or digits.');
    if (taken.has(slug)) throw new ConflictError('slug', `The slug "${slug}" is already in use.`);
    return slug;
  }
  return existing ? existing.slug : uniqueSlug(slugify(input.title), taken);
}

function findOrThrow(data: DataSnapshot, id: DocumentId): MathDocument {
  const doc = data.documents.find(d => d.id === id);
  if (!doc) throw new NotFoundError('Document', id);
  return doc;
}

function toSummary(doc: MathDocument): DocumentSummary {
  const { content, ...rest } = structuredClone(doc);
  return { ...rest, readingMinutes: readingMinutes(content) };
}

function clone<T>(value: T | undefined): T | null {
  return value === undefined ? null : structuredClone(value);
}

function count(docs: readonly MathDocument[], status: DocumentStatus | undefined, keys: (d: MathDocument) => string[]) {
  const result: Record<string, number> = {};
  for (const doc of docs) {
    if (status && doc.status !== status) continue;
    for (const key of keys(doc)) result[key] = (result[key] ?? 0) + 1;
  }
  return result;
}
