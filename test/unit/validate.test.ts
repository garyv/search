import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { checkSetting, nameError, urlError } from '@/app/settings/validate.js';

describe('checkSetting', () => {
  it('accepts a #rrggbb color and NOT a color name', () => {
    assert.equal(checkSetting('pageColor', '#3969ca'), '');
    assert.equal(checkSetting('pageColor', 'red'), 'not a color like #3969ca');
  });

  it('accepts only the layouts in its rule, and lists them', () => {
    assert.equal(checkSetting('layout', 'bottom'), '');
    assert.equal(checkSetting('layout', 'left'), 'not top, center or bottom');
  });

  it('accepts a whole number of suggestions within its range', () => {
    assert.equal(checkSetting('suggestionCount', 6), '');
    for (const count of [0, 11, 2.5, '6'])
      assert.equal(checkSetting('suggestionCount', count), 'not a whole number from 1 to 10');
  });

  it('turns suggestions on or off with true or false only', () => {
    assert.equal(checkSetting('suggestions', false), '');
    assert.equal(checkSetting('suggestions', 'no'), 'not true or false');
  });

  it('does NOT accept an empty title', () => {
    assert.equal(checkSetting('title', ''), 'not text');
  });

  it('says a key without a rule is not a setting', () => {
    for (const key of ['theme', 'engines', 'toString']) assert.equal(checkSetting(key, 'x'), 'not a setting');
  });
});

describe('engine checks', () => {
  it('needs a name that is not already used', () => {
    assert.equal(nameError('Maps', new Set(['Google'])), '');
    assert.equal(nameError('', new Set()), 'give it a name');
    assert.equal(nameError('Google', new Set(['Google'])), 'that name is already used');
  });

  it('needs a URL with http or https, and %s where the search goes', () => {
    assert.equal(urlError('https://example.com/?q=%s'), '');
    assert.equal(urlError('example.com/?q=%s'), 'the URL must start with http:// or https://');
    assert.equal(urlError('https://example.com/'), 'the URL needs %s where the search goes');
  });
});
