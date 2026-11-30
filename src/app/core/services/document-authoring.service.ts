import { Injectable, inject } from '@angular/core';
import { Observable, concatMap, from, map, of, switchMap, toArray } from 'rxjs';
import { CategoryRepository, DocumentRepository, TagRepository } from '../data-access';
import { Category, DocumentId, DocumentInput, DocumentStatus, MathDocument, Tag } from '../models';
import { DocumentDraft, EditableDocument } from './view-models';

@Injectable({ providedIn: 'root' })
export class DocumentAuthoringService {
  private readonly documents = inject(DocumentRepository);
  private readonly categories = inject(CategoryRepository);
  private readonly tags = inject(TagRepository);

  categoryOptions(): Observable<Category[]> {
    return this.categories.list();
  }

  load(id: DocumentId): Observable<EditableDocument | null> {
    return this.documents.getById(id).pipe(
      switchMap(document => {
        if (!document) return of(null);
        return this.tags.list().pipe(
          map(tags => ({
            document,
            tagNames: document.tagIds.map(tagId => tags.find(t => t.id === tagId)?.name).filter((n): n is string => !!n)
          }))
        );
      })
    );
  }

  saveDraft(id: DocumentId | null, draft: DocumentDraft): Observable<MathDocument> {
    return this.save(id, draft, 'draft');
  }

  publish(id: DocumentId | null, draft: DocumentDraft): Observable<MathDocument> {
    return this.save(id, draft, 'published');
  }

  private save(id: DocumentId | null, draft: DocumentDraft, status: DocumentStatus): Observable<MathDocument> {
    return this.resolveTags(draft.tagNames).pipe(
      map((tags): DocumentInput => ({
        title: draft.title,
        summary: draft.summary,
        content: draft.content,
        categoryId: draft.categoryId,
        tagIds: tags.map(t => t.id),
        symbol: draft.symbol
      })),
      switchMap(input => (id ? this.documents.update(id, input) : this.documents.create(input))),
      switchMap(saved => (saved.status === status ? of(saved) : this.documents.setStatus(saved.id, status)))
    );
  }

  private resolveTags(names: readonly string[]): Observable<Tag[]> {
    const distinct = [...new Set(names.map(n => n.trim()).filter(Boolean))];
    if (!distinct.length) return of([]);
    return from(distinct).pipe(
      concatMap(name => this.tags.create({ name })),
      toArray(),
      map(tags => tags.filter((t, i) => tags.findIndex(o => o.id === t.id) === i))
    );
  }
}
