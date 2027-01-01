const blank = 0;
const digitIndexes = [6749, 4410, 78, 7721, 5806, 6977, 5961, 409, 6979, 2879];
const candidates = [blank, ...digitIndexes];

export function decodeDigits(scores: Float32Array, classes: number) {
  let digits = '';
  let previous = blank;
  for (let start = 0; start + classes <= scores.length; start += classes) {
    const best = candidates.reduce((top, index) => (scores[start + index] > scores[start + top] ? index : top));
    if (best !== blank && best !== previous) digits += digitIndexes.indexOf(best);
    previous = best;
  }
  return digits;
}
