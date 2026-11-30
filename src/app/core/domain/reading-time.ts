const WORDS_PER_MINUTE = 200;
const DISPLAY_MATH_WORD_WEIGHT = 15;

export function readingMinutes(markdown: string): number {
  let displayBlocks = 0;
  const prose = markdown.replace(/\$\$[\s\S]+?\$\$/g, () => {
    displayBlocks++;
    return ' ';
  });
  const words = prose.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round((words + displayBlocks * DISPLAY_MATH_WORD_WEIGHT) / WORDS_PER_MINUTE));
}
