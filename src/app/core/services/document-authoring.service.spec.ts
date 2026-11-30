import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { MemoryStorage } from '../storage/key-value-storage';
import { DocumentRepository, TagRepository, ValidationError } from '../data-access';
import { provideTestDataAccess } from '../data-access/testing/provide-test-data-access';
import { DocumentAuthoringService } from './document-authoring.service';
import { KnowledgeBaseService } from './knowledge-base.service';
import { DocumentDraft } from './view-models';

const draft = (over: Partial<DocumentDraft> = {}): DocumentDraft => ({
  title: 'Group Theory Basics', summary: 'Groups', content: '## Definition\n\nA group…', categoryId: 'algebra',
  tagNames: ['theorem', 'Group Theory'], ...over
});

describe('DocumentAuthoringService', () => {
  let authoring: DocumentAuthoringService;
  let storage: MemoryStorage;
  const setup = (idPrefix = 'id') => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: provideTestDataAccess({ storage, idPrefix }) });
    authoring = TestBed.inject(DocumentAuthoringService);
  };
  beforeEach(() => {
    storage = new MemoryStorage(true);
    setup();
  });

  it('saves a new draft, reusing existing tags and creating new ones', async () => {
    const saved = await firstValueFrom(authoring.saveDraft(null, draft()));
    expect(saved.status).toBe('draft');
    const tags = TestBed.inject(TagRepository);
    expect(await firstValueFrom(tags.getBySlug('group-theory'))).toMatchObject({ name: 'Group Theory' });
    expect(saved.tagIds).toEqual(['theorem', (await firstValueFrom(tags.getBySlug('group-theory')))!.id]);
  });

  it('ignores blank and duplicate tag names', async () => {
    const saved = await firstValueFrom(authoring.saveDraft(null, draft({ tagNames: [' ', 'proof', 'Proof', 'proof '] })));
    expect(saved.tagIds).toEqual(['proof']);
    expect((await firstValueFrom(authoring.saveDraft(null, draft({ tagNames: [] })))).tagIds).toEqual([]);
  });

  it('loads a document for editing with tag names', async () => {
    const saved = await firstValueFrom(authoring.saveDraft(null, draft()));
    const loaded = await firstValueFrom(authoring.load(saved.id));
    expect(loaded?.document.title).toBe('Group Theory Basics');
    expect(loaded?.tagNames).toEqual(['theorem', 'Group Theory']);
    expect(await firstValueFrom(authoring.load('missing'))).toBeNull();
  });

  it('publishes so the document becomes publicly visible', async () => {
    const published = await firstValueFrom(authoring.publish(null, draft()));
    expect(published.status).toBe('published');
    expect((await firstValueFrom(TestBed.inject(KnowledgeBaseService).getArticle(published.slug)))?.document.id).toBe(published.id);
  });

  it('updates an existing document and saving as draft unpublishes it', async () => {
    const published = await firstValueFrom(authoring.publish(null, draft()));
    const updated = await firstValueFrom(authoring.saveDraft(published.id, draft({ title: 'Renamed' })));
    expect(updated).toMatchObject({ id: published.id, title: 'Renamed', status: 'draft', slug: published.slug });
    expect(await firstValueFrom(TestBed.inject(KnowledgeBaseService).getArticle(published.slug))).toBeNull();
  });

  it('keeps saved documents across a reload', async () => {
    const saved = await firstValueFrom(authoring.saveDraft(null, draft()));
    setup('after-reload');
    expect((await firstValueFrom(authoring.load(saved.id)))?.tagNames).toEqual(['theorem', 'Group Theory']);
  });

  it('propagates validation errors without saving', async () => {
    await expect(firstValueFrom(authoring.saveDraft(null, draft({ categoryId: 'missing' })))).rejects.toBeInstanceOf(ValidationError);
    expect((await firstValueFrom(TestBed.inject(DocumentRepository).search({ status: 'draft' }))).total).toBe(0);
  });
});
