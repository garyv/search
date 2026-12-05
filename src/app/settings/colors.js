// Colors - Turns the colors the browser computes into the #rrggbb a color input shows.

/**
 * reads the numbers in a computed color: rgb(r, g, b) or rgba(r, g, b, a)
 * @type {(color: string) => number[]}
 */
const numbers = (color) => (color.match(/[\d.]+/g) ?? []).map(Number);

/**
 * turns a computed color into #rrggbb; a see-through one as it looks on the page color
 * @param {string} color
 * @param {string} pageColor the page's computed background color
 */
export function hex(color, pageColor) {
  const [r, g, b, alpha = 1] = numbers(color);
  const page = numbers(pageColor);
  const mixed = [r, g, b].map((n, i) => Math.round(n * alpha + page[i] * (1 - alpha)));
  return '#' + mixed.map((n) => n.toString(16).padStart(2, '0')).join('');
}
