import { describe, expect, it } from 'vitest';
import { decodeDigits } from '../src/platform/code-reader/decode-digits';

const classes = 8210;
const indexes = { blank: 0, one: 4410, two: 78, other: 1 };

const scoresFor = (...steps: number[]) => {
  const scores = new Float32Array(steps.length * classes);
  steps.forEach((index, step) => (scores[step * classes + index] = 1));
  return scores;
};

describe('decodeDigits', () => {
  it('merges repeated steps and keeps digits split by a blank', () => {
    const { blank, one, two } = indexes;
    expect(decodeDigits(scoresFor(one, one, blank, one, two, blank), classes)).toBe('112');
  });

  it('ignores characters that are not digits', () => {
    expect(decodeDigits(scoresFor(indexes.other, indexes.two), classes)).toBe('2');
  });
});
