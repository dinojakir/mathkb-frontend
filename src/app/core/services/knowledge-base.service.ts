import { Injectable, inject } from '@angular/core';
import { EMPTY, Observable, combineLatest, expand, map, of, reduce, switchMap } from 'rxjs';
import { CategoryRepository, DocumentRepository, TagRepository } from '../data-access';
import { MAX_PAGE_SIZE, readingMinutes } from '../domain';
import { Category, DocumentQuery, DocumentSummary, MathDocument, Tag } from '../models';
import {
  ArticleView, BranchView, BrowseCriteria, BrowseResult, CategoryWithCount, DocumentListItem, LibraryStats, TagWithCount
} from './view-models';

export const DEFINITION_TAG_SLUGS: readonly string[] = ['definition'];
export const THEOREM_TAG_SLUGS: readonly string[] = ['theorem'];

@Injectable({ providedIn: 'root' })
export class KnowledgeBaseService {
  private readonly documents = inject(DocumentRepository);
  private readonly categories = inject(CategoryRepository);
  private readonly tags = inject(TagRepository);

  browse(criteria: BrowseCriteria): Observable<BrowseResult> {
    const category$ = criteria.categorySlug ? this.categories.getBySlug(criteria.categorySlug) : of(null);
    const tag$ = criteria.tagSlug ? this.tags.getBySlug(criteria.tagSlug) : of(null);
    return combineLatest([category$, tag$]).pipe(
      switchMap(([category, tag]) => {
        const page = criteria.page ?? 1;
        const pageSize = criteria.pageSize ?? 10;
        const unknownFilter = (!!criteria.categorySlug && !category) || (!!criteria.tagSlug && !tag);
        if (unknownFilter) return of<BrowseResult>({ items: [], total: 0, page, pageSize, category, tag, unknownFilter });
        return this.documents
          .search({
            status: 'published',
            search: criteria.search,
            categoryId: category?.id,
            tagId: tag?.id,
            sort: criteria.sort === 'relevance' ? 'relevance' : 'updated-desc',
            page,
            pageSize
          })
          .pipe(
            switchMap(result => this.toListItems(result.items).pipe(map(items => ({ ...result, items })))),
            map(result => ({ ...result, category, tag, unknownFilter }))
          );
      })
    );
  }

  branch(slug: string): Observable<BranchView | null> {
    return this.categories.getBySlug(slug).pipe(
      switchMap(category => {
        if (!category) return of(null);
        return combineLatest([this.allPublished({ categoryId: category.id }), this.tags.list()]).pipe(
          map(([documents, tags]) => {
            const counts = new Map<string, number>();
            for (const doc of documents) for (const id of doc.tagIds) counts.set(id, (counts.get(id) ?? 0) + 1);
            const topics = tags
              .filter(t => counts.has(t.id))
              .map(t => ({ ...t, documentCount: counts.get(t.id) ?? 0 }))
              .sort((a, b) => b.documentCount - a.documentCount || a.name.localeCompare(b.name));
            return { category, documentCount: documents.length, topics };
          })
        );
      })
    );
  }

  getArticle(slug: string): Observable<ArticleView | null> {
    return this.documents.getPublishedBySlug(slug).pipe(
      switchMap(document => {
        if (!document) return of(null);
        return this.lookups().pipe(
          map(({ categories, tags }) => ({
            document,
            category: categories.get(document.categoryId) ?? null,
            tags: resolveTags(document.tagIds, tags),
            readingMinutes: readingMinutes(document.content)
          }))
        );
      })
    );
  }

  relatedTo(document: Pick<MathDocument, 'id' | 'categoryId'>, limit: number): Observable<DocumentListItem[]> {
    return combineLatest([
      this.documents.search({ status: 'published', categoryId: document.categoryId, pageSize: limit + 1 }),
      this.documents.search({ status: 'published', pageSize: limit + 1 })
    ]).pipe(
      map(([sameCategory, recent]) => {
        const seen = new Set<string>([document.id]);
        const picked: DocumentSummary[] = [];
        for (const doc of [...sameCategory.items, ...recent.items]) {
          if (picked.length === limit) break;
          if (seen.has(doc.id)) continue;
          seen.add(doc.id);
          picked.push(doc);
        }
        return picked;
      }),
      switchMap(items => this.toListItems(items))
    );
  }

  categoriesWithCounts(): Observable<CategoryWithCount[]> {
    return combineLatest([this.categories.list(), this.documents.countByCategory('published')]).pipe(
      map(([categories, counts]) =>
        categories
          .map(c => ({ ...c, documentCount: counts[c.id] ?? 0 }))
          .sort((a, b) => a.name.localeCompare(b.name))
      )
    );
  }

  popularTags(limit: number): Observable<TagWithCount[]> {
    return combineLatest([this.tags.list(), this.documents.countByTag('published')]).pipe(
      map(([tags, counts]) =>
        tags
          .map(t => ({ ...t, documentCount: counts[t.id] ?? 0 }))
          .filter(t => t.documentCount > 0)
          .sort((a, b) => b.documentCount - a.documentCount || a.name.localeCompare(b.name))
          .slice(0, limit)
      )
    );
  }

  stats(): Observable<LibraryStats> {
    return combineLatest([
      this.categories.list(),
      this.documents.search({ status: 'published', pageSize: 1 }),
      this.tags.list()
    ]).pipe(
      switchMap(([categories, published, tags]) =>
        combineLatest([
          this.countPublishedWithTags(tags, DEFINITION_TAG_SLUGS),
          this.countPublishedWithTags(tags, THEOREM_TAG_SLUGS)
        ]).pipe(
          map(([definitions, theorems]) => ({
            branches: categories.length,
            documents: published.total,
            definitions,
            theorems
          }))
        )
      )
    );
  }

  private countPublishedWithTags(tags: Tag[], slugs: readonly string[]): Observable<number> {
    const tagIds = tags.filter(t => slugs.includes(t.slug)).map(t => t.id);
    if (!tagIds.length) return of(0);
    return combineLatest(tagIds.map(tagId => this.publishedIdsWithTag(tagId))).pipe(
      map(idLists => new Set(idLists.flat()).size)
    );
  }

  private publishedIdsWithTag(tagId: string): Observable<string[]> {
    return this.allPublished({ tagId }).pipe(map(documents => documents.map(d => d.id)));
  }

  private allPublished(filter: Pick<DocumentQuery, 'categoryId' | 'tagId'>): Observable<DocumentSummary[]> {
    const pageSize = MAX_PAGE_SIZE;
    const fetch = (page: number) => this.documents.search({ ...filter, status: 'published', page, pageSize });
    return fetch(1).pipe(
      expand(result => (result.page * result.pageSize < result.total ? fetch(result.page + 1) : EMPTY)),
      reduce((documents, result) => documents.concat(result.items), [] as DocumentSummary[])
    );
  }

  private lookups(): Observable<{ categories: Map<string, Category>; tags: Map<string, Tag> }> {
    return combineLatest([this.categories.list(), this.tags.list()]).pipe(
      map(([categories, tags]) => ({
        categories: new Map(categories.map(c => [c.id, c])),
        tags: new Map(tags.map(t => [t.id, t]))
      }))
    );
  }

  private toListItems(items: DocumentSummary[]): Observable<DocumentListItem[]> {
    if (!items.length) return of([]);
    return this.lookups().pipe(
      map(({ categories, tags }) =>
        items.map(item => ({ ...item, category: categories.get(item.categoryId) ?? null, tags: resolveTags(item.tagIds, tags) }))
      )
    );
  }
}

function resolveTags(ids: readonly string[], tags: ReadonlyMap<string, Tag>): Tag[] {
  return ids.map(id => tags.get(id)).filter((t): t is Tag => !!t);
}
