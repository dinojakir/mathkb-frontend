import { DocumentQuery, DocumentSort, MathDocument, PagedResult, Tag, TagId } from '../models';

export const DEFAULT_PAGE_SIZE = 10;
export const MAX_PAGE_SIZE = 100;

export type TagNameLookup = ReadonlyMap<TagId, string>;

export function tagNameLookup(tags: readonly Tag[]): TagNameLookup {
  return new Map(tags.map(t => [t.id, t.name]));
}

function normalise(value: string): string {
  return value.trim().toLowerCase();
}

function searchTerms(search: string | undefined): string[] {
  return normalise(search ?? '').split(/\s+/).filter(Boolean);
}

export function matchesQuery(doc: MathDocument, query: DocumentQuery, tagNames: TagNameLookup): boolean {
  if (query.status && doc.status !== query.status) return false;
  if (query.categoryId && doc.categoryId !== query.categoryId) return false;
  if (query.tagId && !doc.tagIds.includes(query.tagId)) return false;
  const terms = searchTerms(query.search);
  if (!terms.length) return true;
  const haystack = normalise(
    [doc.title, doc.summary, doc.content, ...doc.tagIds.map(id => tagNames.get(id) ?? '')].join(' ')
  );
  return terms.every(term => haystack.includes(term));
}

export function relevanceScore(doc: MathDocument, search: string | undefined, tagNames: TagNameLookup): number {
  const terms = searchTerms(search);
  const title = normalise(doc.title);
  const tags = normalise(doc.tagIds.map(id => tagNames.get(id) ?? '').join(' '));
  const summary = normalise(doc.summary);
  const content = normalise(doc.content);
  return terms.reduce(
    (score, term) =>
      score +
      (title.includes(term) ? 8 : 0) +
      (tags.includes(term) ? 4 : 0) +
      (summary.includes(term) ? 2 : 0) +
      (content.includes(term) ? 1 : 0),
    0
  );
}

const byUpdatedDesc = (a: MathDocument, b: MathDocument) =>
  b.updatedAt.localeCompare(a.updatedAt) || a.title.localeCompare(b.title);

export function sortDocuments(
  docs: readonly MathDocument[],
  sort: DocumentSort = 'updated-desc',
  search: string | undefined,
  tagNames: TagNameLookup
): MathDocument[] {
  const copy = [...docs];
  if (sort === 'title-asc') return copy.sort((a, b) => a.title.localeCompare(b.title) || a.id.localeCompare(b.id));
  if (sort === 'relevance' && searchTerms(search).length) {
    const scores = new Map(copy.map(d => [d.id, relevanceScore(d, search, tagNames)]));
    return copy.sort((a, b) => scores.get(b.id)! - scores.get(a.id)! || byUpdatedDesc(a, b));
  }
  return copy.sort(byUpdatedDesc);
}

function finiteOr(value: number | undefined, fallback: number): number {
  return value !== undefined && Number.isFinite(value) ? value : fallback;
}

export function paginate<T>(items: readonly T[], page?: number, pageSize?: number): PagedResult<T> {
  const size = Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(finiteOr(pageSize, DEFAULT_PAGE_SIZE))));
  const current = Math.max(1, Math.floor(finiteOr(page, 1)));
  const start = (current - 1) * size;
  return { items: items.slice(start, start + size), total: items.length, page: current, pageSize: size };
}

export function totalPages(result: Pick<PagedResult<unknown>, 'total' | 'pageSize'>): number {
  return Math.max(1, Math.ceil(result.total / result.pageSize));
}
