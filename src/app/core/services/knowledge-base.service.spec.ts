import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { DataSnapshot } from '../data-access/local/storage-schema';
import { provideTestDataAccess } from '../data-access/testing/provide-test-data-access';
import { MathDocument } from '../models';
import { KnowledgeBaseService } from './knowledge-base.service';

const doc = (id: string, over: Partial<MathDocument>): MathDocument => ({
  id, slug: id, title: id, summary: '', content: 'text', categoryId: 'alg', tagIds: [], status: 'published',
  createdAt: '2025-01-01T00:00:00.000Z', updatedAt: '2025-01-01T00:00:00.000Z', ...over
});

const seed: DataSnapshot = {
  categories: [
    { id: 'alg', slug: 'algebra', name: 'Algebra', symbol: 'x²' },
    { id: 'geo', slug: 'geometry', name: 'Geometry' },
    { id: 'log', slug: 'logic', name: 'Logic' }
  ],
  tags: [
    { id: 't-thm', slug: 'theorem', name: 'theorem' },
    { id: 't-prf', slug: 'proof', name: 'proof' },
    { id: 't-lin', slug: 'linear-algebra', name: 'linear algebra' },
    { id: 't-unused', slug: 'unused', name: 'unused' }
  ],
  documents: [
    doc('a1', { title: 'Eigenvalues', tagIds: ['t-lin', 't-thm'], updatedAt: '2025-05-01T00:00:00.000Z' }),
    doc('a2', { title: 'Determinants', tagIds: ['t-lin', 't-thm', 't-prf'], updatedAt: '2025-04-01T00:00:00.000Z' }),
    doc('g1', { title: 'Pythagoras', categoryId: 'geo', tagIds: ['t-prf'], updatedAt: '2025-03-01T00:00:00.000Z' }),
    doc('g2', { title: 'Circles', categoryId: 'geo', updatedAt: '2025-06-01T00:00:00.000Z' }),
    doc('draft', { title: 'Secret draft', slug: 'secret', status: 'draft', tagIds: ['t-thm', 't-unused'], updatedAt: '2025-07-01T00:00:00.000Z' })
  ]
};

describe('KnowledgeBaseService', () => {
  let kb: KnowledgeBaseService;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: provideTestDataAccess({ seed }) });
    kb = TestBed.inject(KnowledgeBaseService);
  });

  describe('browse', () => {
    it('lists published documents only, newest first, joined with category and tags', async () => {
      const result = await firstValueFrom(kb.browse({}));
      expect(result.items.map(d => d.id)).toEqual(['g2', 'a1', 'a2', 'g1']);
      expect(result.items[1].category?.name).toBe('Algebra');
      expect(result.items[1].tags.map(t => t.name)).toEqual(['linear algebra', 'theorem']);
      expect(result).toMatchObject({ total: 4, category: null, tag: null, unknownFilter: false });
    });

    it('resolves category and tag slugs', async () => {
      const byCategory = await firstValueFrom(kb.browse({ categorySlug: 'geometry' }));
      expect(byCategory.items.map(d => d.id)).toEqual(['g2', 'g1']);
      expect(byCategory.category?.id).toBe('geo');
      const byTag = await firstValueFrom(kb.browse({ tagSlug: 'proof' }));
      expect(byTag.items.map(d => d.id)).toEqual(['a2', 'g1']);
      expect(byTag.tag?.id).toBe('t-prf');
    });

    it('returns nothing for an unknown slug instead of ignoring the filter', async () => {
      const result = await firstValueFrom(kb.browse({ categorySlug: 'nope' }));
      expect(result).toMatchObject({ items: [], total: 0, unknownFilter: true });
      expect((await firstValueFrom(kb.browse({ tagSlug: 'nope' }))).unknownFilter).toBe(true);
    });

    it('searches and sorts by relevance', async () => {
      const result = await firstValueFrom(kb.browse({ search: 'eigenvalues', sort: 'relevance' }));
      expect(result.items.map(d => d.id)).toEqual(['a1']);
      expect((await firstValueFrom(kb.browse({ search: 'secret' }))).total).toBe(0);
    });

    it('paginates', async () => {
      const result = await firstValueFrom(kb.browse({ page: 2, pageSize: 3 }));
      expect(result).toMatchObject({ page: 2, pageSize: 3, total: 4 });
      expect(result.items.map(d => d.id)).toEqual(['g1']);
    });
  });

  it('returns the latest published documents', async () => {
    expect((await firstValueFrom(kb.latest(2))).map(d => d.id)).toEqual(['g2', 'a1']);
  });

  describe('getArticle', () => {
    it('returns the article with category, tags and reading time', async () => {
      const view = await firstValueFrom(kb.getArticle('a2'));
      expect(view?.document.id).toBe('a2');
      expect(view?.category?.slug).toBe('algebra');
      expect(view?.tags.map(t => t.slug)).toEqual(['linear-algebra', 'theorem', 'proof']);
      expect(view?.readingMinutes).toBe(1);
    });

    it('returns null for unknown slugs and drafts', async () => {
      expect(await firstValueFrom(kb.getArticle('nope'))).toBeNull();
      expect(await firstValueFrom(kb.getArticle('secret'))).toBeNull();
    });
  });

  it('suggests related documents from the same category first', async () => {
    expect((await firstValueFrom(kb.relatedTo({ id: 'a1', categoryId: 'alg' }, 3))).map(d => d.id)).toEqual(['a2', 'g2', 'g1']);
    expect((await firstValueFrom(kb.relatedTo({ id: 'g1', categoryId: 'geo' }, 2))).map(d => d.id)).toEqual(['g2', 'a1']);
  });

  it('counts published documents per category, including empty ones', async () => {
    const counts = await firstValueFrom(kb.categoriesWithCounts());
    expect(counts.map(c => [c.slug, c.documentCount])).toEqual([['algebra', 2], ['geometry', 2], ['logic', 0]]);
    expect(counts[0].symbol).toBe('x²');
  });

  it('lists popular tags used by published documents', async () => {
    const tags = await firstValueFrom(kb.popularTags(10));
    expect(tags.map(t => [t.slug, t.documentCount])).toEqual([['linear-algebra', 2], ['proof', 2], ['theorem', 2]]);
    expect((await firstValueFrom(kb.popularTags(1))).length).toBe(1);
  });

  it('computes library statistics, counting proofs and theorems once per document', async () => {
    expect(await firstValueFrom(kb.stats())).toEqual({ articles: 4, categories: 3, tags: 3, proofsAndTheorems: 3 });
  });

  it('counts proofs and theorems beyond a single result page', async () => {
    const many: DataSnapshot = {
      ...seed,
      documents: Array.from({ length: 130 }, (_, i) => doc(`d${i}`, { tagIds: [i % 2 ? 't-thm' : 't-prf'] }))
    };
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: provideTestDataAccess({ seed: many }) });
    expect((await firstValueFrom(TestBed.inject(KnowledgeBaseService).stats())).proofsAndTheorems).toBe(130);
  });
});
