import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { blocker } from '../../shared/blocklist.ts';
import { buildSuggestionLists } from '../../tools/suggestion-lists.ts';
import { readLines } from '../support/data.ts';

const files = buildSuggestionLists(readLines('words.txt'), readLines('titles.txt'), blocker('Trump'), {
  words: 50000,
  top: 2,
});
const list = (name: string) => files.get(name)?.split('\n');

describe('suggestion lists', () => {
  it('writes a file for every two-character start, empty ones too, and top.txt', () => {
    assert.equal(files.size, 37 * 37 + 1);
    assert.equal(files.get('zz.txt'), '');
  });

  it('files entries by their first two characters, in normal form, with anything else as _', () => {
    assert.deepEqual(list('ca.txt'), ['café', 'cats']);
    assert.deepEqual(list('20.txt'), ['2001: a space odyssey']);
    assert.deepEqual(list('o_.txt'), ["o'neill"]);
  });

  it('keeps the more popular of two entries with the same normal form', () => {
    assert.deepEqual(list('po.txt'), ['pokémon']);
  });

  it('leaves out blocked entries, non-words and one-letter titles', () => {
    const all = [...files.values()].join('\n');
    for (const entry of ['trump', 'u.s', '42', 'x']) assert.ok(!all.split('\n').includes(entry), entry);
  });

  it('puts the top words and titles in top.txt, interleaved by rank', () => {
    assert.deepEqual(list('top.txt'), ['the', 'pokémon', 'café', '2001: a space odyssey']);
  });
});
