import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { DocumentInput, MathDocument } from '../../models';
import { ConflictError, NotFoundError, StorageWriteError, ValidationError } from '../data-access-error';
import { DocumentRepository } from '../document.repository';
import { TagRepository } from '../tag.repository';
import { TEST_NOW, provideTestDataAccess } from '../testing/provide-test-data-access';
import { KeyValueStorage, MemoryStorage } from '../../storage/key-value-storage';
import { DataSnapshot } from './storage-schema';

const doc = (id: string, over: Partial<MathDocument> = {}): MathDocument => ({
  id, slug: id, title: id, summary: '', content: '', categoryId: 'alg', tagIds: [], status: 'published',
  createdAt: '2025-01-01T00:00:00.000Z', updatedAt: '2025-01-01T00:00:00.000Z', ...over
});

const seed: DataSnapshot = {
  categories: [{ id: 'alg', slug: 'algebra', name: 'Algebra' }, { id: 'geo', slug: 'geometry', name: 'Geometry' }],
  tags: [{ id: 't-proof', slug: 'proof', name: 'proof' }, { id: 't-lin', slug: 'linear-algebra', name: 'linear algebra' }],
  documents: [
    doc('d1', { title: 'Eigenvalues', slug: 'eigenvalues', tagIds: ['t-lin'], updatedAt: '2025-03-01T00:00:00.000Z' }),
    doc('d2', { title: 'Pythagoras', slug: 'pythagoras', categoryId: 'geo', tagIds: ['t-proof'], updatedAt: '2025-02-01T00:00:00.000Z' }),
    doc('d3', { title: 'Draft on matrices', slug: 'draft', status: 'draft', tagIds: ['t-lin', 't-proof'], updatedAt: '2025-04-01T00:00:00.000Z' })
  ]
};

const input = (over: Partial<DocumentInput> = {}): DocumentInput => ({
  title: 'Cauchy Sequences', summary: '  A summary  ', content: '## Body\n\n$$x$$', categoryId: 'alg', tagIds: ['t-proof'], ...over
});

function setup(storage: KeyValueStorage = new MemoryStorage(true), idPrefix = 'id') {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({ providers: provideTestDataAccess({ storage, seed, idPrefix }) });
  return TestBed.inject(DocumentRepository);
}

describe('LocalDocumentRepository', () => {
  let repo: DocumentRepository;
  beforeEach(() => (repo = setup()));

  describe('create', () => {
    it('creates a draft with generated id, slug and timestamps', async () => {
      const created = await firstValueFrom(repo.create(input()));
      expect(created).toEqual({
        id: 'id-1', slug: 'cauchy-sequences', title: 'Cauchy Sequences', summary: 'A summary', content: '## Body\n\n$$x$$',
        categoryId: 'alg', tagIds: ['t-proof'], status: 'draft', createdAt: TEST_NOW.toISOString(), updatedAt: TEST_NOW.toISOString()
      });
      expect(await firstValueFrom(repo.getById('id-1'))).toEqual(created);
    });

    it('makes generated slugs unique', async () => {
      const a = await firstValueFrom(repo.create(input({ title: 'Eigenvalues' })));
      const b = await firstValueFrom(repo.create(input({ title: 'Eigenvalues' })));
      expect([a.slug, b.slug]).toEqual(['eigenvalues-2', 'eigenvalues-3']);
    });

    it('uses and normalises an explicit slug', async () => {
      expect((await firstValueFrom(repo.create(input({ slug: 'My Custom Slug' })))).slug).toBe('my-custom-slug');
    });

    it('rejects an explicit slug that is taken', async () => {
      await expect(firstValueFrom(repo.create(input({ slug: 'eigenvalues' })))).rejects.toBeInstanceOf(ConflictError);
    });

    it('removes duplicate tags', async () => {
      expect((await firstValueFrom(repo.create(input({ tagIds: ['t-proof', 't-proof'] })))).tagIds).toEqual(['t-proof']);
    });

    it.each([
      ['title', { title: '   ' }],
      ['categoryId', { categoryId: 'missing' }],
      ['tagIds', { tagIds: ['missing'] }],
      ['slug', { slug: '∑∑' }]
    ])('validates %s', async (field, over) => {
      const error = await firstValueFrom(repo.create(input(over))).catch(e => e);
      expect(error).toBeInstanceOf(ValidationError);
      expect(error.field).toBe(field);
      expect((await firstValueFrom(repo.search({}))).total).toBe(3);
    });
  });

  describe('read', () => {
    it('returns null for unknown ids and slugs', async () => {
      expect(await firstValueFrom(repo.getById('nope'))).toBeNull();
      expect(await firstValueFrom(repo.getPublishedBySlug('nope'))).toBeNull();
    });

    it('never returns drafts by slug', async () => {
      expect(await firstValueFrom(repo.getPublishedBySlug('draft'))).toBeNull();
      expect((await firstValueFrom(repo.getPublishedBySlug('eigenvalues')))?.id).toBe('d1');
    });

    it('returns copies that cannot change stored data', async () => {
      const first = (await firstValueFrom(repo.getById('d1')))!;
      first.title = 'mutated';
      first.tagIds.push('x');
      const page = await firstValueFrom(repo.search({}));
      page.items[0].tagIds.push('y');
      expect(await firstValueFrom(repo.getById('d1'))).toMatchObject({ title: 'Eigenvalues', tagIds: ['t-lin'] });
    });
  });

  describe('update', () => {
    it('updates fields and timestamp but keeps id, slug, status and createdAt', async () => {
      const updated = await firstValueFrom(repo.update('d1', input({ title: 'Renamed', symbol: ' λ ' })));
      expect(updated).toMatchObject({
        id: 'd1', slug: 'eigenvalues', title: 'Renamed', status: 'published', symbol: 'λ',
        createdAt: '2025-01-01T00:00:00.000Z', updatedAt: TEST_NOW.toISOString()
      });
    });

    it('allows keeping the document’s own slug explicitly', async () => {
      expect((await firstValueFrom(repo.update('d1', input({ slug: 'eigenvalues' })))).slug).toBe('eigenvalues');
    });

    it('rejects a slug used by another document', async () => {
      await expect(firstValueFrom(repo.update('d1', input({ slug: 'pythagoras' })))).rejects.toBeInstanceOf(ConflictError);
    });

    it('removes a cleared symbol', async () => {
      await firstValueFrom(repo.update('d1', input({ symbol: 'λ' })));
      expect('symbol' in (await firstValueFrom(repo.update('d1', input({ symbol: '' }))))).toBe(false);
    });

    it('fails for unknown documents', async () => {
      await expect(firstValueFrom(repo.update('nope', input()))).rejects.toBeInstanceOf(NotFoundError);
    });
  });

  describe('setStatus', () => {
    it('publishes and unpublishes', async () => {
      const published = await firstValueFrom(repo.setStatus('d3', 'published'));
      expect(published).toMatchObject({ status: 'published', publishedAt: TEST_NOW.toISOString(), updatedAt: TEST_NOW.toISOString() });
      expect((await firstValueFrom(repo.getPublishedBySlug('draft')))?.id).toBe('d3');
      const draft = await firstValueFrom(repo.setStatus('d3', 'draft'));
      expect(draft.status).toBe('draft');
      expect(draft.publishedAt).toBeUndefined();
    });

    it('leaves the document untouched when the status is unchanged', async () => {
      expect((await firstValueFrom(repo.setStatus('d1', 'published'))).updatedAt).toBe('2025-03-01T00:00:00.000Z');
    });

    it('fails for unknown documents', async () => {
      await expect(firstValueFrom(repo.setStatus('nope', 'draft'))).rejects.toBeInstanceOf(NotFoundError);
    });
  });

  describe('delete', () => {
    it('removes the document', async () => {
      await firstValueFrom(repo.delete('d1'));
      expect(await firstValueFrom(repo.getById('d1'))).toBeNull();
      expect((await firstValueFrom(repo.search({}))).total).toBe(2);
    });

    it('fails for unknown documents', async () => {
      await expect(firstValueFrom(repo.delete('nope'))).rejects.toBeInstanceOf(NotFoundError);
    });
  });

  describe('search', () => {
    const ids = async (query: Parameters<DocumentRepository['search']>[0]) =>
      (await firstValueFrom(repo.search(query))).items.map(d => d.id);

    it('returns summaries without content, with reading time', async () => {
      const [first] = (await firstValueFrom(repo.search({}))).items;
      expect('content' in first).toBe(false);
      expect(first.readingMinutes).toBe(1);
    });

    it('filters by status, category, tag and text', async () => {
      expect(await ids({ status: 'published' })).toEqual(['d1', 'd2']);
      expect(await ids({ categoryId: 'geo' })).toEqual(['d2']);
      expect(await ids({ tagId: 't-proof' })).toEqual(['d3', 'd2']);
      expect(await ids({ search: 'linear' })).toEqual(['d3', 'd1']);
      expect(await ids({ search: 'matrices', status: 'published' })).toEqual([]);
    });

    it('combines filters', async () => {
      expect(await ids({ tagId: 't-lin', status: 'published', categoryId: 'alg' })).toEqual(['d1']);
    });

    it('sorts newest first by default, by title, and by relevance', async () => {
      expect(await ids({})).toEqual(['d3', 'd1', 'd2']);
      expect(await ids({ sort: 'title-asc' })).toEqual(['d3', 'd1', 'd2']);
      expect(await ids({ sort: 'title-asc', status: 'published' })).toEqual(['d1', 'd2']);
      expect(await ids({ sort: 'relevance', search: 'eigenvalues' })).toEqual(['d1']);
    });

    it('paginates', async () => {
      const page = await firstValueFrom(repo.search({ page: 2, pageSize: 2 }));
      expect(page).toMatchObject({ total: 3, page: 2, pageSize: 2 });
      expect(page.items.map(d => d.id)).toEqual(['d2']);
      expect((await firstValueFrom(repo.search({ page: 5, pageSize: 2 }))).items).toEqual([]);
    });
  });

  describe('counts', () => {
    it('counts by category and tag, optionally by status', async () => {
      expect(await firstValueFrom(repo.countByCategory())).toEqual({ alg: 2, geo: 1 });
      expect(await firstValueFrom(repo.countByCategory('published'))).toEqual({ alg: 1, geo: 1 });
      expect(await firstValueFrom(repo.countByTag('published'))).toEqual({ 't-lin': 1, 't-proof': 1 });
      expect(await firstValueFrom(repo.countByTag())).toEqual({ 't-lin': 2, 't-proof': 2 });
    });
  });

  describe('persistence across reloads', () => {
    it('keeps created, edited, published and deleted state', async () => {
      const storage = new MemoryStorage(true);
      repo = setup(storage, 'first');
      const created = await firstValueFrom(repo.create(input()));
      await firstValueFrom(repo.update('d1', input({ title: 'Edited' })));
      await firstValueFrom(repo.setStatus(created.id, 'published'));
      await firstValueFrom(repo.delete('d2'));

      repo = setup(storage, 'second');
      expect((await firstValueFrom(repo.getById(created.id)))?.status).toBe('published');
      expect((await firstValueFrom(repo.getById('d1')))?.title).toBe('Edited');
      expect(await firstValueFrom(repo.getById('d2'))).toBeNull();
      expect((await firstValueFrom(repo.search({}))).total).toBe(3);
    });

    it('keeps tags created before the reload', async () => {
      const storage = new MemoryStorage(true);
      setup(storage);
      await firstValueFrom(TestBed.inject(TagRepository).create({ name: 'Group Theory' }));
      setup(storage, 'second');
      expect(await firstValueFrom(TestBed.inject(TagRepository).getBySlug('group-theory'))).toMatchObject({ name: 'Group Theory' });
    });

    it('reports failed writes and keeps the previous state', async () => {
      const storage = new MemoryStorage(true);
      repo = setup(storage);
      vi.spyOn(storage, 'setItem').mockImplementation(() => { throw new DOMException('full', 'QuotaExceededError'); });
      await expect(firstValueFrom(repo.create(input()))).rejects.toBeInstanceOf(StorageWriteError);
      expect((await firstValueFrom(repo.search({}))).total).toBe(3);
    });
  });
});
