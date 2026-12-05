import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { suggest } from '@/app/suggest.js';
import { lists } from '../support/suggest-lists.ts';

const popular = [
  'cat',
  'car',
  'dog',
  'cake',
  'cats',
  'pokémon go',
  'london',
  'lonely',
  'the',
  'theatre',
  'grand canyon',
];

describe('suggest', () => {
  it('offers entries that start with the text, most popular first', () => {
    assert.deepEqual(suggest('ca', lists(popular)), ['cat', 'car', 'cake', 'cats']);
  });

  it('puts trending searches before the lists', () => {
    assert.deepEqual(suggest('ca', lists(popular, { trending: ['cats in hats'] })).slice(0, 2), [
      'cats in hats',
      'cat',
    ]);
  });

  it('ignores case, accents and repeated spaces', () => {
    assert.deepEqual(suggest('POKEMON  g', lists(popular)), ['pokémon go']);
  });

  it('does NOT offer the text itself', () => {
    assert.deepEqual(suggest('cats', lists(popular)), []);
  });

  it('finishes the last word from single words', () => {
    assert.deepEqual(suggest('cheap flights to lond', lists(popular)), ['cheap flights to london']);
  });

  it('does NOT finish a last word of one letter', () => {
    assert.deepEqual(suggest('grand t', lists(popular)), []);
  });

  it('stops at the number of suggestions asked for', () => {
    assert.deepEqual(suggest('ca', lists(popular, { most: 2 })), ['cat', 'car']);
  });
});
