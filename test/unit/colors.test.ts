import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { hex } from '@/app/settings/colors.js';

describe('hex', () => {
  it('turns a computed color into #rrggbb', () => {
    assert.equal(hex('rgb(57, 105, 202)', 'rgb(255, 255, 255)'), '#3969ca');
  });

  it('shows a see-through color as it looks on the page color', () => {
    assert.equal(hex('rgba(0, 0, 0, 0.5)', 'rgb(255, 255, 255)'), '#808080');
  });
});
