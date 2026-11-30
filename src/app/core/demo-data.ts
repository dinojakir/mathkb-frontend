import { Category, DocumentSummary, MathDocument } from './models';
export const CATEGORIES: Category[] = [
  {id:'analysis',name:'Analysis',slug:'analysis',documentCount:312},
  {id:'algebra',name:'Algebra',slug:'algebra',documentCount:278},
  {id:'geometry',name:'Geometry',slug:'geometry',documentCount:241},
  {id:'topology',name:'Topology',slug:'topology',documentCount:189},
  {id:'number-theory',name:'Number Theory',slug:'number-theory',documentCount:176},
  {id:'probability',name:'Probability',slug:'probability',documentCount:142},
  {id:'differential-equations',name:'Differential Equations',slug:'differential-equations',documentCount:121},
  {id:'logic',name:'Logic',slug:'logic',documentCount:87}
];
export const DOCUMENTS: DocumentSummary[] = [
 {id:'1',slug:'fundamental-theorem-calculus',title:'The Fundamental Theorem of Calculus',excerpt:'If f is continuous on [a, b] and F(x) is an antiderivative of f, then differentiation and integration are inverse processes.',category:'Analysis',tags:['calculus','theorem'],updatedAt:'Nov 29, 2025',readingMinutes:8,symbol:'∫'},
 {id:'2',slug:'limit-of-a-sequence',title:'The Limit of a Sequence',excerpt:'A sequence (aₙ) converges to a if for every ε > 0 there exists N such that…',category:'Analysis',tags:['sequences','convergence'],updatedAt:'Nov 28, 2025',readingMinutes:6,symbol:'lim'},
 {id:'3',slug:'pythagorean-theorem',title:'Pythagorean Theorem',excerpt:'In a right triangle, the square of the hypotenuse equals the sum of the squares of the other two sides.',category:'Geometry',tags:['triangles','proof'],updatedAt:'Nov 27, 2025',readingMinutes:5,symbol:'△'},
 {id:'4',slug:'real-numbers',title:'The Real Numbers',excerpt:'The set ℝ is the completion of the rational numbers with respect to the usual metric.',category:'Number Theory',tags:['real analysis','number systems'],updatedAt:'Nov 25, 2025',readingMinutes:11,symbol:'ℝ'},
 {id:'5',slug:'eigenvalues-eigenvectors',title:'Eigenvalues and Eigenvectors',excerpt:'A nonzero vector whose direction is unchanged by a linear transformation is an eigenvector.',category:'Algebra',tags:['linear algebra','matrices'],updatedAt:'Nov 24, 2025',readingMinutes:9,symbol:'λ'},
 {id:'6',slug:'bayes-theorem',title:'Bayes’ Theorem',excerpt:'A foundational identity for updating probabilities in light of observed evidence.',category:'Probability',tags:['probability','statistics'],updatedAt:'Nov 22, 2025',readingMinutes:7,symbol:'P'}
];
export const FEATURED_DOCUMENT: MathDocument = {
 ...DOCUMENTS[0], status:'published',
 content:`## Statement\n\nIf \\(f\\) is continuous on \\([a,b]\\) and \\(F(x)=\\int_a^x f(t)\\,dt\\), then \\(F\\) is differentiable on \\([a,b]\\) and\n\n$$F'(x)=f(x).$$\n\nMoreover, if \\(f\\) is continuous on \\([a,b]\\) and \\(F\\) is an antiderivative of \\(f\\), then\n\n$$\\int_a^b f(x)\\,dx=F(b)-F(a).$$\n\n## Proof\n\nThe proof follows from the definition of the derivative and the Fundamental Theorem of Calculus. For the first part, let\n\n$$F(x)=\\int_a^x f(t)\\,dt.$$\n\nFor \\(h\\ne 0\\), we have\n\n$$\\frac{F(x+h)-F(x)}{h}=\\frac{1}{h}\\int_x^{x+h}f(t)\\,dt.$$\n\nBy the mean value theorem for integrals, there exists \\(c_h\\) between \\(x\\) and \\(x+h\\) such that\n\n$$\\frac{F(x+h)-F(x)}{h}=f(c_h).$$\n\nAs \\(h\\to 0\\), continuity gives \\(c_h\\to x\\), and therefore \\(F'(x)=f(x)\\).\n\n## Consequences\n\nThe theorem provides the bridge between differentiation and integration. It allows definite integrals to be evaluated using antiderivatives, and it establishes that accumulation functions inherit regularity from their integrands.\n\n> The hypotheses matter: continuity is a sufficient condition, though more general versions hold under weaker assumptions.\n\n## See also\n\n- The Mean Value Theorem\n- Riemann Integral\n- Integration by Parts`
};
