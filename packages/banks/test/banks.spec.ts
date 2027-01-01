import { expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { banks, createConnectors } from '../src';

it('gives every bank its own id and code, and connects only known banks', () => {
  const ids = banks.map(({ id }) => id);
  expect(new Set(ids).size).toBe(banks.length);
  expect(new Set(banks.map(({ code }) => code)).size).toBe(banks.length);
  expect(ids).toEqual(expect.arrayContaining(Object.keys(createConnectors(fetch))));
});

it('has a logo for every bank code except the card companies', () => {
  const missing = banks.filter(({ code }) => !existsSync(`apps/web/public/bank-logos/${code}.jpg`)).map(({ code }) => code);
  expect(missing).toEqual(['960', '975']);
});
