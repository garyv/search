import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { blocker } from '../../shared/blocklist.ts';

const isBlocked = blocker('agentic, boogie, cringe, Dick Van Dyke', 'zinger');

describe('blocker', () => {
  it('blocks a term anywhere in the text, ignoring case', () => {
    assert.ok(isBlocked('The Dick Van Dyke Show'));
  });

  it('blocks a term written with or without its spaces, dots and dashes', () => {
    for (const text of ['dickvandyke', 'dick van dyke', 'dick. van dyke', 'Dick-Van-Dyke'])
      assert.ok(isBlocked(text), text);
  });

  it('blocks plurals and possessives', () => {
    assert.ok(isBlocked('boogies'));
    assert.ok(isBlocked("cringe's mood"));
  });

  it('blocks the terms of both secrets', () => {
    assert.ok(isBlocked('cringe'));
    assert.ok(isBlocked('zinger'));
  });

  it('blocks nothing without either secret', () => {
    for (const text of ['cringe', 'hello, world!', '']) assert.ok(!blocker()(text), text);
  });

  it('does NOT block a term inside a longer word', () => {
    for (const text of ['agentically', 'boogieman', 'cringey', 'zingerific', 'outzinger'])
      assert.ok(!isBlocked(text), text);
  });

  it('makes a mid-word capital and an apostrophe in a term optional', () => {
    const isSirBlocked = blocker('SirBoogie’s');
    for (const text of ['sirboogies', 'sir boogies', "sir boogie's", 'Sir Boogie’s menu'])
      assert.ok(isSirBlocked(text), text);
  });
});
