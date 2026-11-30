import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { ValidationError } from '../data-access-error';
import { TagRepository } from '../tag.repository';
import { provideTestDataAccess } from '../testing/provide-test-data-access';

describe('LocalTagRepository', () => {
  let repo: TagRepository;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: provideTestDataAccess() });
    repo = TestBed.inject(TagRepository);
  });

  it('lists tags sorted by name', async () => {
    const names = (await firstValueFrom(repo.list())).map(t => t.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
    expect(names).toContain('linear algebra');
  });

  it('finds by slug and id', async () => {
    expect((await firstValueFrom(repo.getBySlug('linear-algebra')))?.name).toBe('linear algebra');
    expect((await firstValueFrom(repo.getById('proof')))?.slug).toBe('proof');
    expect(await firstValueFrom(repo.getBySlug('nope'))).toBeNull();
  });

  it('creates a tag with a normalised name', async () => {
    const tag = await firstValueFrom(repo.create({ name: '  Group   Theory ' }));
    expect(tag).toEqual({ id: 'id-1', slug: 'group-theory', name: 'Group Theory' });
    expect(await firstValueFrom(repo.getBySlug('group-theory'))).toEqual(tag);
  });

  it('returns the existing tag instead of creating a duplicate', async () => {
    const before = (await firstValueFrom(repo.list())).length;
    expect(await firstValueFrom(repo.create({ name: 'Linear Algebra' }))).toEqual({ id: 'linear-algebra', slug: 'linear-algebra', name: 'linear algebra' });
    expect((await firstValueFrom(repo.list())).length).toBe(before);
  });

  it('rejects names without letters or digits', async () => {
    await expect(firstValueFrom(repo.create({ name: ' ∑ ' }))).rejects.toBeInstanceOf(ValidationError);
  });
});
