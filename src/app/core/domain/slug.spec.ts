import { slugify, uniqueSlug } from './slug';

describe('slugify', () => {
  it('lowercases and hyphenates', () => expect(slugify('The Fundamental Theorem of Calculus')).toBe('the-fundamental-theorem-of-calculus'));
  it('strips diacritics and apostrophes', () => expect(slugify('Bayes’ Théorème')).toBe('bayes-theoreme'));
  it('collapses symbols and trims hyphens', () => expect(slugify('  --Linear  algebra!! (II)--  ')).toBe('linear-algebra-ii'));
  it('returns an empty string for symbol-only input', () => expect(slugify('∑∫')).toBe(''));
});

describe('uniqueSlug', () => {
  it('returns the base when free', () => expect(uniqueSlug('a', new Set())).toBe('a'));
  it('appends the first free numeric suffix', () => expect(uniqueSlug('a', new Set(['a', 'a-2']))).toBe('a-3'));
  it('uses a fallback for an empty base', () => expect(uniqueSlug('', new Set())).toBe('untitled'));
});
