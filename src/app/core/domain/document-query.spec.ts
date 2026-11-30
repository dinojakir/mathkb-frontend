import { MathDocument } from '../models';
import { matchesQuery, paginate, relevanceScore, sortDocuments, tagNameLookup, totalPages } from './document-query';

const doc = (over: Partial<MathDocument>): MathDocument => ({
  id: 'id', slug: 's', title: 'T', summary: '', content: '', categoryId: 'c1', tagIds: [],
  status: 'published', createdAt: '2025-01-01T00:00:00.000Z', updatedAt: '2025-01-01T00:00:00.000Z', ...over
});
const tags = tagNameLookup([{ id: 't1', slug: 'linear-algebra', name: 'linear algebra' }, { id: 't2', slug: 'proof', name: 'proof' }]);

describe('matchesQuery', () => {
  const d = doc({ title: 'Eigenvalues', summary: 'Vectors', content: 'Body text', categoryId: 'alg', tagIds: ['t1'], status: 'draft' });
  it('matches with an empty query', () => expect(matchesQuery(d, {}, tags)).toBe(true));
  it('filters by status', () => {
    expect(matchesQuery(d, { status: 'published' }, tags)).toBe(false);
    expect(matchesQuery(d, { status: 'draft' }, tags)).toBe(true);
  });
  it('filters by category and tag', () => {
    expect(matchesQuery(d, { categoryId: 'geo' }, tags)).toBe(false);
    expect(matchesQuery(d, { tagId: 't2' }, tags)).toBe(false);
    expect(matchesQuery(d, { categoryId: 'alg', tagId: 't1' }, tags)).toBe(true);
  });
  it('searches title, summary, body and tag names case-insensitively', () => {
    for (const s of ['EIGEN', 'vectors', 'body', 'linear']) expect(matchesQuery(d, { search: s }, tags)).toBe(true);
    expect(matchesQuery(d, { search: 'topology' }, tags)).toBe(false);
  });
  it('requires every term to match', () => {
    expect(matchesQuery(d, { search: 'eigen body' }, tags)).toBe(true);
    expect(matchesQuery(d, { search: 'eigen topology' }, tags)).toBe(false);
  });
  it('treats whitespace-only search as no search', () => expect(matchesQuery(d, { search: '   ' }, tags)).toBe(true));
});

describe('sortDocuments', () => {
  const a = doc({ id: 'a', title: 'Beta', content: 'limit', updatedAt: '2025-03-01T00:00:00.000Z' });
  const b = doc({ id: 'b', title: 'Limit of a sequence', updatedAt: '2025-01-01T00:00:00.000Z' });
  const c = doc({ id: 'c', title: 'Alpha', updatedAt: '2025-02-01T00:00:00.000Z' });
  it('defaults to newest first', () => expect(sortDocuments([b, a, c], undefined, undefined, tags).map(d => d.id)).toEqual(['a', 'c', 'b']));
  it('sorts by title', () => expect(sortDocuments([a, b, c], 'title-asc', undefined, tags).map(d => d.id)).toEqual(['c', 'a', 'b']));
  it('sorts by relevance, title matches first', () => expect(sortDocuments([a, b, c], 'relevance', 'limit', tags).map(d => d.id)).toEqual(['b', 'a', 'c']));
  it('falls back to newest first for relevance without a term', () => expect(sortDocuments([b, a, c], 'relevance', '', tags).map(d => d.id)).toEqual(['a', 'c', 'b']));
  it('does not mutate the input', () => {
    const input = [b, a];
    sortDocuments(input, 'updated-desc', undefined, tags);
    expect(input.map(d => d.id)).toEqual(['b', 'a']);
  });
  it('scores tag matches above body matches', () => {
    expect(relevanceScore(doc({ tagIds: ['t2'] }), 'proof', tags)).toBeGreaterThan(relevanceScore(doc({ content: 'proof' }), 'proof', tags));
  });
});

describe('paginate', () => {
  const items = Array.from({ length: 25 }, (_, i) => i);
  it('defaults to page 1 of size 10', () => expect(paginate(items)).toEqual({ items: items.slice(0, 10), total: 25, page: 1, pageSize: 10 }));
  it('returns the last partial page', () => expect(paginate(items, 3, 10).items).toEqual([20, 21, 22, 23, 24]));
  it('returns no items past the end but keeps the total', () => expect(paginate(items, 9, 10)).toMatchObject({ items: [], total: 25, page: 9 }));
  it('clamps invalid values', () => {
    expect(paginate(items, 0, 0)).toMatchObject({ page: 1, pageSize: 1, items: [0] });
    expect(paginate(items, -4, 1000).pageSize).toBe(100);
    expect(paginate(items, Number.NaN, Number.NaN)).toMatchObject({ page: 1, pageSize: 10 });
  });
  it('computes total pages with a minimum of one', () => {
    expect(totalPages({ total: 25, pageSize: 10 })).toBe(3);
    expect(totalPages({ total: 0, pageSize: 10 })).toBe(1);
  });
});
