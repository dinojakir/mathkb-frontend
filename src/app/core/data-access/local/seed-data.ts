import { Category, MathDocument, Tag } from '../../models';
import { DataSnapshot } from './storage-schema';

const categories: Category[] = [
  { id: 'analysis', slug: 'analysis', name: 'Analysis', symbol: '∫' },
  { id: 'algebra', slug: 'algebra', name: 'Algebra', symbol: 'x²' },
  { id: 'geometry', slug: 'geometry', name: 'Geometry', symbol: '△' },
  { id: 'topology', slug: 'topology', name: 'Topology', symbol: '∞' },
  { id: 'number-theory', slug: 'number-theory', name: 'Number Theory', symbol: 'ℕ' },
  { id: 'probability', slug: 'probability', name: 'Probability', symbol: 'P' },
  { id: 'differential-equations', slug: 'differential-equations', name: 'Differential Equations', symbol: '∂' },
  { id: 'logic', slug: 'logic', name: 'Logic', symbol: '∀' }
];

const tagNames = [
  'calculus', 'theorem', 'sequences', 'convergence', 'triangles', 'proof', 'real analysis', 'number systems',
  'linear algebra', 'matrices', 'probability', 'statistics'
];
const tags: Tag[] = tagNames.map(name => {
  const slug = name.replace(/\s+/g, '-');
  return { id: slug, slug, name };
});

const at = (date: string) => `${date}T09:00:00.000Z`;

const published = (doc: Omit<MathDocument, 'status' | 'createdAt' | 'publishedAt'>): MathDocument => ({
  ...doc,
  status: 'published',
  createdAt: doc.updatedAt,
  publishedAt: doc.updatedAt
});

const documents: MathDocument[] = [
  published({
    id: 'seed-1',
    slug: 'fundamental-theorem-calculus',
    title: 'The Fundamental Theorem of Calculus',
    summary: 'If f is continuous on [a, b] and F(x) is an antiderivative of f, then differentiation and integration are inverse processes.',
    categoryId: 'analysis',
    tagIds: ['calculus', 'theorem'],
    symbol: '∫',
    updatedAt: at('2025-11-29'),
    content: String.raw`## Statement

If \(f\) is continuous on \([a,b]\) and \(F(x)=\int_a^x f(t)\,dt\), then \(F\) is differentiable on \([a,b]\) and

$$F'(x)=f(x).$$

Moreover, if \(f\) is continuous on \([a,b]\) and \(F\) is an antiderivative of \(f\), then

$$\int_a^b f(x)\,dx=F(b)-F(a).$$

## Proof

The proof follows from the definition of the derivative and the Fundamental Theorem of Calculus. For the first part, let

$$F(x)=\int_a^x f(t)\,dt.$$

For \(h\ne 0\), we have

$$\frac{F(x+h)-F(x)}{h}=\frac{1}{h}\int_x^{x+h}f(t)\,dt.$$

By the mean value theorem for integrals, there exists \(c_h\) between \(x\) and \(x+h\) such that

$$\frac{F(x+h)-F(x)}{h}=f(c_h).$$

As \(h\to 0\), continuity gives \(c_h\to x\), and therefore \(F'(x)=f(x)\).

## Consequences

The theorem provides the bridge between differentiation and integration. It allows definite integrals to be evaluated using antiderivatives, and it establishes that accumulation functions inherit regularity from their integrands.

> The hypotheses matter: continuity is a sufficient condition, though more general versions hold under weaker assumptions.

## See also

- The Mean Value Theorem
- Riemann Integral
- Integration by Parts`
  }),
  published({
    id: 'seed-2',
    slug: 'limit-of-a-sequence',
    title: 'The Limit of a Sequence',
    summary: 'A sequence (aₙ) converges to a if for every ε > 0 there exists N such that…',
    categoryId: 'analysis',
    tagIds: ['sequences', 'convergence'],
    symbol: 'lim',
    updatedAt: at('2025-11-28'),
    content: String.raw`## Definition

A sequence \((a_n)\) of real numbers **converges** to \(a\in\mathbb{R}\) if for every \(\varepsilon>0\) there exists \(N\in\mathbb{N}\) such that

$$|a_n-a|<\varepsilon \quad\text{for all } n\ge N.$$

We then write \(\lim_{n\to\infty}a_n=a\).

## Uniqueness

If \(a_n\to a\) and \(a_n\to b\), then for every \(\varepsilon>0\) and all sufficiently large \(n\),

$$|a-b|\le|a-a_n|+|a_n-b|<2\varepsilon,$$

so \(a=b\).

## Example

The sequence \(a_n=1/n\) converges to \(0\): given \(\varepsilon>0\), choose \(N>1/\varepsilon\).

## See also

- Cauchy Sequences
- The Real Numbers`
  }),
  published({
    id: 'seed-3',
    slug: 'pythagorean-theorem',
    title: 'Pythagorean Theorem',
    summary: 'In a right triangle, the square of the hypotenuse equals the sum of the squares of the other two sides.',
    categoryId: 'geometry',
    tagIds: ['triangles', 'proof'],
    symbol: '△',
    updatedAt: at('2025-11-27'),
    content: String.raw`## Statement

In a right triangle with legs \(a\), \(b\) and hypotenuse \(c\),

$$a^2+b^2=c^2.$$

## Proof

Arrange four copies of the triangle inside a square of side \(a+b\), leaving a tilted square of side \(c\) in the middle. Comparing areas,

$$(a+b)^2 = 4\cdot\tfrac{1}{2}ab + c^2,$$

which simplifies to \(a^2+b^2=c^2\).

## Converse

If the side lengths of a triangle satisfy \(a^2+b^2=c^2\), then the angle opposite \(c\) is a right angle.

## See also

- Law of Cosines
- Euclidean Distance`
  }),
  published({
    id: 'seed-4',
    slug: 'real-numbers',
    title: 'The Real Numbers',
    summary: 'The set ℝ is the completion of the rational numbers with respect to the usual metric.',
    categoryId: 'number-theory',
    tagIds: ['real-analysis', 'number-systems'],
    symbol: 'ℝ',
    updatedAt: at('2025-11-25'),
    content: String.raw`## Overview

The rational numbers \(\mathbb{Q}\) have gaps: the sequence of decimal approximations of \(\sqrt{2}\) is Cauchy in \(\mathbb{Q}\) but has no rational limit. The real numbers \(\mathbb{R}\) fill these gaps.

## Completeness

\(\mathbb{R}\) is a complete ordered field: every non-empty subset that is bounded above has a least upper bound. Equivalently, every Cauchy sequence of real numbers converges.

## Constructions

- **Dedekind cuts**: a real number is a partition of \(\mathbb{Q}\) into a lower and an upper set.
- **Cauchy sequences**: a real number is an equivalence class of rational Cauchy sequences, where

$$(a_n)\sim(b_n) \iff \lim_{n\to\infty}|a_n-b_n|=0.$$

## See also

- The Limit of a Sequence`
  }),
  published({
    id: 'seed-5',
    slug: 'eigenvalues-eigenvectors',
    title: 'Eigenvalues and Eigenvectors',
    summary: 'A nonzero vector whose direction is unchanged by a linear transformation is an eigenvector.',
    categoryId: 'algebra',
    tagIds: ['linear-algebra', 'matrices'],
    symbol: 'λ',
    updatedAt: at('2025-11-24'),
    content: String.raw`## Definition

Let \(A\) be an \(n\times n\) matrix. A nonzero vector \(v\) is an **eigenvector** of \(A\) with **eigenvalue** \(\lambda\) if

$$Av=\lambda v.$$

## Characteristic polynomial

\(\lambda\) is an eigenvalue exactly when \(A-\lambda I\) is singular, that is, when

$$\det(A-\lambda I)=0.$$

## Example

For \(A=\begin{pmatrix}2&1\\1&2\end{pmatrix}\), the characteristic polynomial is \((2-\lambda)^2-1\), with roots \(\lambda=1\) and \(\lambda=3\).

## See also

- Diagonalisation
- Spectral Theorem`
  }),
  published({
    id: 'seed-6',
    slug: 'bayes-theorem',
    title: 'Bayes’ Theorem',
    summary: 'A foundational identity for updating probabilities in light of observed evidence.',
    categoryId: 'probability',
    tagIds: ['probability', 'statistics'],
    symbol: 'P',
    updatedAt: at('2025-11-22'),
    content: String.raw`## Statement

For events \(A\) and \(B\) with \(P(B)>0\),

$$P(A\mid B)=\frac{P(B\mid A)\,P(A)}{P(B)}.$$

## Derivation

Both sides of the identity \(P(A\cap B)=P(A\mid B)P(B)=P(B\mid A)P(A)\) express the same joint probability; dividing by \(P(B)\) gives the theorem.

## Interpretation

\(P(A)\) is the **prior**, \(P(B\mid A)\) the **likelihood**, and \(P(A\mid B)\) the **posterior**: the belief in \(A\) after observing \(B\).

## See also

- Conditional Probability
- Law of Total Probability`
  })
];

export const SEED_SNAPSHOT: DataSnapshot = { documents, categories, tags };
