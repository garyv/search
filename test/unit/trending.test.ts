import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { blocker } from '../../shared/blocklist.ts';
import { DECAY, KEEP, merge, score, topTerms } from '../../worker/trending.ts';
import type { State } from '../../worker/types/trending.types.ts';

const isBlocked = blocker('Trump');

describe('score', () => {
  it('gives 1 point to the top term down to 1/n for the last', () => {
    assert.deepEqual(score(['a1', 'b2', 'c3', 'd4'], isBlocked), [
      { term: 'a1', points: 1 },
      { term: 'b2', points: 0.75 },
      { term: 'c3', points: 0.5 },
      { term: 'd4', points: 0.25 },
    ]);
  });

  it('lowercases and tidies terms, and drops blocked, empty and one-letter ones', () => {
    assert.deepEqual(
      score(['  New   York ', 'Trump', undefined, 'x', 'new york'], isBlocked).map((f) => f.term),
      ['new york'],
    );
  });

  it('stops at the limit', () => {
    assert.equal(score(['aa', 'bb', 'cc'], isBlocked, 2).length, 2);
  });
});

describe('merge', () => {
  const start = merge(null, [{ term: 'eclipse', points: 1 }], 0);

  it('halves old scores every 12 hours', () => {
    assert.deepEqual(merge(start, [], DECAY).terms.eclipse, [0.5, 0]);
  });

  it('adds points to a term found again', () => {
    assert.deepEqual(merge(start, [{ term: 'eclipse', points: 1 }], DECAY).terms.eclipse, [1.5, DECAY]);
  });

  it('drops a term unseen for 72 hours', () => {
    assert.deepEqual(merge(start, [], KEEP).terms, {});
  });
});

describe('topTerms', () => {
  it('lists the best scoring terms first, up to the count', () => {
    const state: State = { at: 0, terms: { low: [1, 0], high: [3, 0], mid: [2, 0] } };
    assert.deepEqual(topTerms(state, 2), ['high', 'mid']);
  });

  it('lists nothing before the first run', () => {
    assert.deepEqual(topTerms(null, 500), []);
  });
});
