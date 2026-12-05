import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readSettings } from '@/app/settings/read-settings.js';

const read = (data: unknown) => readSettings(JSON.stringify(data));

describe('readSettings', () => {
  it('reads the changed settings, leaving out values that equal the defaults', () => {
    const result = read({ version: 1, title: 'Gary', layout: 'center', pageColor: '#000000', theme: 'dark' });
    assert.deepEqual(result?.settings, { title: 'Gary', pageColor: '#000000' });
    assert.deepEqual(result?.skipped, []);
  });

  it("skips a value that can't be used, and says why", () => {
    assert.deepEqual(read({ layout: 'left' })?.skipped, ['Skipped layout: not top, center or bottom.']);
  });

  it('keeps the usable engines and skips the rest', () => {
    const result = read({
      engines: [
        { name: 'Maps', url: 'https://maps.example/?q=%s' },
        { name: 'Maps', url: 'https://other.example/?q=%s' },
        { name: 'Broken', url: 'https://example.com/' },
      ],
    });
    assert.deepEqual(result?.engines, [['Maps', 'https://maps.example/?q=%s']]);
    assert.equal(result?.skipped.length, 2);
  });

  it('chooses the first engine when the chosen one is NOT among them', () => {
    const result = read({ search: 'Nowhere' });
    assert.equal(result?.search, 'Google');
    assert.deepEqual(result?.skipped, ['Skipped search: not one of the searches.']);
  });

  it("returns null for a file that isn't settings", () => {
    assert.equal(readSettings('not json'), null);
    assert.equal(readSettings('[1, 2]'), null);
  });
});
