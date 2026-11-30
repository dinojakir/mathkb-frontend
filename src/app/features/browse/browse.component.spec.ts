import { delay } from 'rxjs';
import { CategoryRepository } from '../../core/data-access';
import { LocalCategoryRepository } from '../../core/data-access/local/local-category.repository';
import { SEED_SNAPSHOT } from '../../core/data-access/local/seed-data';
import { DataSnapshot } from '../../core/data-access/local/storage-schema';
import { MathDocument } from '../../core/models';
import { buttonByText, createAppHarness, el, settle, text, typeInto } from '../../testing/app-test-harness';
import { BrowseComponent } from './browse.component';

const titles = (harness: Awaited<ReturnType<typeof createAppHarness>>) => text(harness, '.document-row h3');

describe('BrowseComponent', () => {
  it('lists published documents with real totals', async () => {
    const harness = await createAppHarness();
    await harness.navigateByUrl('/browse', BrowseComponent);
    await settle(harness);
    expect(titles(harness)).toHaveLength(6);
    expect(text(harness, '.results-caption span')[0]).toBe('Showing 6 of 6 results');
    expect(text(harness, '.filter-item small')[0]).toBe('6');
    expect(text(harness, '.pagination > span')).toEqual(['Page 1 of 1']);
  });

  it('filters by category route', async () => {
    const harness = await createAppHarness();
    await harness.navigateByUrl('/categories/analysis', BrowseComponent);
    await settle(harness);
    expect(titles(harness)).toEqual(['The Fundamental Theorem of Calculus', 'The Limit of a Sequence']);
    expect(text(harness, '.filter-item.selected')[0]).toContain('Analysis');
    expect(text(harness, '.results-caption span')[1]).toContain('Analysis');
  });

  it('filters by tag route', async () => {
    const harness = await createAppHarness();
    await harness.navigateByUrl('/tags/proof', BrowseComponent);
    await settle(harness);
    expect(titles(harness)).toEqual(['Pythagorean Theorem']);
    expect(text(harness, '.tag-cloud .tag-active')).toEqual(['proof']);
  });

  it('shows the empty state for an unknown category', async () => {
    const harness = await createAppHarness();
    await harness.navigateByUrl('/categories/nope', BrowseComponent);
    await settle(harness);
    expect(titles(harness)).toEqual([]);
    expect(text(harness, '.empty-state h3')).toEqual(['No documents found']);
    expect(text(harness, '.results-caption span')[1]).toContain('Unknown category');
  });

  it('applies the search query parameter and live search', async () => {
    const harness = await createAppHarness();
    await harness.navigateByUrl('/browse?q=eigen', BrowseComponent);
    await settle(harness);
    expect(titles(harness)).toEqual(['Eigenvalues and Eigenvectors']);
    typeInto(el<HTMLInputElement>(harness, '.search-field input'), 'theorem');
    await settle(harness);
    expect(titles(harness)).toEqual(['The Fundamental Theorem of Calculus', 'Pythagorean Theorem', 'Eigenvalues and Eigenvectors', 'Bayes’ Theorem']);
  });

  it('toggles between newest first and relevance', async () => {
    const harness = await createAppHarness();
    await harness.navigateByUrl('/browse?q=theorem', BrowseComponent);
    await settle(harness);
    buttonByText(harness, '↕').click();
    await settle(harness);
    expect(text(harness, '.sort-button span')).toEqual(['Relevance']);
    expect(titles(harness)[0]).toBe('The Fundamental Theorem of Calculus');
  });

  it('filters through the sidebar and clears filters', async () => {
    const harness = await createAppHarness();
    await harness.navigateByUrl('/browse', BrowseComponent);
    await settle(harness);
    buttonByText(harness, '▧Geometry').click();
    await settle(harness);
    expect(titles(harness)).toEqual(['Pythagorean Theorem']);
    buttonByText(harness, 'Clear all filters').click();
    await settle(harness);
    expect(titles(harness)).toHaveLength(6);
  });

  it('paginates with previous and next', async () => {
    const extra: MathDocument[] = Array.from({ length: 6 }, (_, i) => ({
      ...SEED_SNAPSHOT.documents[0], id: `extra-${i}`, slug: `extra-${i}`, title: `Extra ${i}`, updatedAt: `2024-01-0${i + 1}T00:00:00.000Z`
    }));
    const seed: DataSnapshot = { ...SEED_SNAPSHOT, documents: [...SEED_SNAPSHOT.documents, ...extra] };
    const harness = await createAppHarness({ seed });
    await harness.navigateByUrl('/browse', BrowseComponent);
    await settle(harness);
    expect(text(harness, '.pagination > span')).toEqual(['Page 1 of 2']);
    expect(titles(harness)).toHaveLength(10);
    expect(buttonByText(harness, '← Previous').disabled).toBe(true);
    buttonByText(harness, 'Next →').click();
    await settle(harness);
    expect(text(harness, '.pagination > span')).toEqual(['Page 2 of 2']);
    expect(titles(harness)).toEqual(['Extra 1', 'Extra 0']);
    expect(buttonByText(harness, 'Next →').disabled).toBe(true);
    expect(text(harness, '.pagination .page-current')).toEqual(['2']);
  });

  it('resolves category routes when categories load asynchronously', async () => {
    const slowCategories = () => {
      const inner = new LocalCategoryRepository();
      return {
        list: () => inner.list().pipe(delay(30)),
        getById: (id: string) => inner.getById(id).pipe(delay(30)),
        getBySlug: (slug: string) => inner.getBySlug(slug).pipe(delay(30))
      } as CategoryRepository;
    };
    const harness = await createAppHarness({ providers: [{ provide: CategoryRepository, useFactory: slowCategories }] });
    await harness.navigateByUrl('/categories/geometry', BrowseComponent);
    await settle(harness, 60);
    expect(titles(harness)).toEqual(['Pythagorean Theorem']);
    expect(text(harness, '.results-caption span')[1]).toContain('Geometry');
  });
});
