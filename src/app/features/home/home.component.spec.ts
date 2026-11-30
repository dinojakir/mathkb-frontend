import { buttonByText, createAppHarness, currentUrl, el, settle, text, typeInto } from '../../testing/app-test-harness';
import { HomeComponent } from './home.component';

describe('HomeComponent', () => {
  it('renders statistics, topics, latest documents and popular tags from the data layer', async () => {
    const harness = await createAppHarness();
    await harness.navigateByUrl('/', HomeComponent);
    await settle(harness);

    expect(text(harness, '.stat-card')).toEqual(['▤6Articles', '▦8Categories', '◇12Tags', '♧2Proofs & theorems']);
    const topics = text(harness, '.topic-card');
    expect(topics).toHaveLength(8);
    expect(topics[0]).toBe('∫Analysis2 articles↗');
    expect(topics[7]).toBe('∀Logic0 articles↗');
    expect(text(harness, '.latest-card h3')).toEqual(['The Fundamental Theorem of Calculus', 'The Limit of a Sequence', 'Pythagorean Theorem']);
    expect(text(harness, '.latest-card .category-pill')[0]).toBe('Analysis');
    expect(text(harness, '.latest-meta span:nth-child(2)')[0]).toBe('Nov 29, 2025');
    const hints = Array.from(el(harness, '.hero-hints').querySelectorAll('a'));
    expect(hints).toHaveLength(4);
    expect(hints.every(a => a.getAttribute('href')?.startsWith('/tags/'))).toBe(true);
  });

  it('searches through the router', async () => {
    const harness = await createAppHarness();
    await harness.navigateByUrl('/', HomeComponent);
    await settle(harness);
    typeInto(el<HTMLInputElement>(harness, '.hero-search input'), 'bayes');
    buttonByText(harness, 'Search').click();
    await settle(harness);
    expect(currentUrl()).toBe('/browse?q=bayes');
    expect(text(harness, '.document-row h3')).toEqual(['Bayes’ Theorem']);
  });
});
