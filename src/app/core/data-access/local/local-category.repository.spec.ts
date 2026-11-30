import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { CategoryRepository } from '../category.repository';
import { provideTestDataAccess } from '../testing/provide-test-data-access';

describe('LocalCategoryRepository', () => {
  let repo: CategoryRepository;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: provideTestDataAccess() });
    repo = TestBed.inject(CategoryRepository);
  });

  it('lists the seeded categories in order', async () => {
    const list = await firstValueFrom(repo.list());
    expect(list.map(c => c.slug)).toEqual([
      'analysis', 'algebra', 'geometry', 'topology', 'number-theory', 'probability', 'differential-equations', 'logic'
    ]);
    expect(list[0]).toEqual({ id: 'analysis', slug: 'analysis', name: 'Analysis', symbol: '∫' });
  });

  it('finds by id and slug', async () => {
    expect((await firstValueFrom(repo.getBySlug('number-theory')))?.name).toBe('Number Theory');
    expect((await firstValueFrom(repo.getById('logic')))?.symbol).toBe('∀');
    expect(await firstValueFrom(repo.getBySlug('nope'))).toBeNull();
  });

  it('returns copies', async () => {
    (await firstValueFrom(repo.list()))[0].name = 'changed';
    expect((await firstValueFrom(repo.getById('analysis')))?.name).toBe('Analysis');
  });
});
