export function normalized(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replaceAll('đ', 'd')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const commonWords = new Set([
  'a',
  'an',
  'and',
  'can',
  'do',
  'for',
  'i',
  'is',
  'it',
  'my',
  'of',
  'the',
  'to',
  'bi',
  'co',
  'cua',
  'cho',
  'duoc',
  'gi',
  'khi',
  'khong',
  'la',
  'lam',
  'minh',
  'nao',
  'nay',
  'sao',
  'toi',
  'thi',
  've',
  'va',
]);

export function keywordScore(query: string, text: string): number {
  const terms = new Set(
    normalized(query)
      .split(' ')
      .filter((term) => term.length >= 2 && !commonWords.has(term)),
  );
  if (!terms.size) return 0;
  const words = new Set(normalized(text).split(' '));
  return [...terms].filter((term) => words.has(term)).length / terms.size;
}

export function cosine(left: number[], right: number[]): number {
  if (!left.length || left.length !== right.length) return 0;
  let dot = 0;
  let leftNorm = 0;
  let rightNorm = 0;
  for (let index = 0; index < left.length; index++) {
    dot += left[index] * right[index];
    leftNorm += left[index] ** 2;
    rightNorm += right[index] ** 2;
  }
  return leftNorm && rightNorm ? dot / Math.sqrt(leftNorm * rightNorm) : 0;
}
