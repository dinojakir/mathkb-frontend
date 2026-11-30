import { createAppHarness, el, settle, text } from '../../testing/app-test-harness';
import { SEED_SNAPSHOT } from '../../core/data-access/local/seed-data';
import { DataSnapshot } from '../../core/data-access/local/storage-schema';
import { ArticleComponent } from './article.component';

describe('ArticleComponent', () => {
  it('renders the article for its own slug', async () => {
    const harness = await createAppHarness();
    await harness.navigateByUrl('/article/pythagorean-theorem', ArticleComponent);
    await settle(harness);
    expect(text(harness, 'h1')).toEqual(['Pythagorean Theorem']);
    expect(text(harness, '.article-kicker span')).toEqual(['Geometry', 'triangles', 'proof']);
    expect(text(harness, '.article-meta span')).toContain('Updated Nov 27, 2025');
    expect(el(harness, '.article-breadcrumb a:nth-of-type(2)').getAttribute('href')).toBe('/categories/geometry');
    const body = el(harness, '.markdown-body');
    expect(body.textContent).toContain('Arrange four copies of the triangle');
    expect(body.querySelector('.katex')).not.toBeNull();
  });

  it('lists concepts in the sidebar linking to tag pages', async () => {
    const harness = await createAppHarness();
    await harness.navigateByUrl('/article/pythagorean-theorem', ArticleComponent);
    await settle(harness);
    const links = Array.from(el(harness, '.article-aside .tag-cloud').querySelectorAll('a'));
    expect(links.length).toBeGreaterThan(0);
    expect(links.length).toBeLessThanOrEqual(8);
    expect(links.every(a => a.getAttribute('href')?.startsWith('/tags/'))).toBe(true);
    expect(text(harness, '.aside-heading')).toContain('CONCEPTS');
  });

  it('suggests related articles, excluding the current one', async () => {
    const harness = await createAppHarness();
    await harness.navigateByUrl('/article/fundamental-theorem-calculus', ArticleComponent);
    await settle(harness);
    const related = text(harness, '.related-card');
    expect(related).toHaveLength(3);
    expect(related[0]).toContain('The Limit of a Sequence');
    expect(related.some(r => r.includes('Fundamental Theorem'))).toBe(false);
  });

  it('shows a not-found state for unknown slugs', async () => {
    const harness = await createAppHarness();
    await harness.navigateByUrl('/article/does-not-exist', ArticleComponent);
    await settle(harness);
    expect(text(harness, 'h1')).toEqual(['Article not found']);
    expect(el(harness, '.loading-state a').getAttribute('href')).toBe('/browse');
  });

  it('does not show drafts', async () => {
    const seed: DataSnapshot = {
      ...SEED_SNAPSHOT,
      documents: SEED_SNAPSHOT.documents.map(d => (d.slug === 'bayes-theorem' ? { ...d, status: 'draft' as const } : d))
    };
    const harness = await createAppHarness({ seed });
    await harness.navigateByUrl('/article/bayes-theorem', ArticleComponent);
    await settle(harness);
    expect(text(harness, 'h1')).toEqual(['Article not found']);
  });

  it('switches articles when the slug changes', async () => {
    const harness = await createAppHarness();
    await harness.navigateByUrl('/article/pythagorean-theorem', ArticleComponent);
    await settle(harness);
    await harness.navigateByUrl('/article/bayes-theorem', ArticleComponent);
    await settle(harness);
    expect(text(harness, 'h1')).toEqual(['Bayes’ Theorem']);
    expect(el(harness, '.markdown-body').textContent).toContain('prior');
  });
});
