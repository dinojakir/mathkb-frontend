import { readingMinutes } from './reading-time';

describe('readingMinutes', () => {
  it('is at least one minute', () => expect(readingMinutes('')).toBe(1));
  it('scales with word count', () => expect(readingMinutes(Array(1000).fill('word').join(' '))).toBe(5));
  it('weights display math blocks', () => {
    const prose = Array(200).fill('w').join(' ');
    const math = Array(20).fill('$$x^2 + y^2 = z^2$$').join('\n');
    expect(readingMinutes(`${prose}\n${math}`)).toBe(3);
  });
});
