import { Injectable, inject } from '@angular/core';
import { EMPTY, Observable, combineLatest, expand, map, of, reduce, switchMap } from 'rxjs';
import { CategoryRepository, DocumentRepository, TagRepository } from '../data-access';
import { MAX_PAGE_SIZE, readingMinutes } from '../domain';
import { Category, DocumentSummary, MathDocument, Tag } from '../models';
import {
  ArticleView, BrowseCriteria, BrowseResult, CategoryWithCount, DocumentListItem, LibraryStats, TagWithCount
} from './view-models';

export const PROOF_TAG_SLUGS: readonly string[] = ['theorem', 'proof'];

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

  latest(limit: number): Observable<DocumentListItem[]> {
    return this.documents
      .search({ status: 'published', sort: 'updated-desc', pageSize: limit })
      .pipe(switchMap(result => this.toListItems(result.items)));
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
      map(([categories, counts]) => categories.map(c => ({ ...c, documentCount: counts[c.id] ?? 0 })))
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
      this.documents.search({ status: 'published', pageSize: 1 }),
      this.categories.list(),
      this.tags.list(),
      this.documents.countByTag('published')
    ]).pipe(
      switchMap(([published, categories, tags, tagCounts]) => {
        const proofTagIds = tags.filter(t => PROOF_TAG_SLUGS.includes(t.slug)).map(t => t.id);
        const proofs$ = proofTagIds.length
          ? combineLatest(proofTagIds.map(tagId => this.publishedIdsWithTag(tagId))).pipe(
              map(idLists => new Set(idLists.flat()).size)
            )
          : of(0);
        return proofs$.pipe(
          map(proofsAndTheorems => ({
            articles: published.total,
            categories: categories.length,
            tags: tags.filter(t => (tagCounts[t.id] ?? 0) > 0).length,
            proofsAndTheorems
          }))
        );
      })
    );
  }

  private publishedIdsWithTag(tagId: string): Observable<string[]> {
    const pageSize = MAX_PAGE_SIZE;
    const fetch = (page: number) => this.documents.search({ status: 'published', tagId, page, pageSize });
    return fetch(1).pipe(
      expand(result => (result.page * result.pageSize < result.total ? fetch(result.page + 1) : EMPTY)),
      reduce((ids, result) => ids.concat(result.items.map(d => d.id)), [] as string[])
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
