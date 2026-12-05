// Look - Applies the settings that change how the page looks, before it's first drawn.
//
// They go on <html> as custom properties and attributes, and the stylesheet does the rest.
import { byEngine, cssBackground, defaults, state } from './settings.js';

/**
 * picks black or white, whichever stands out more against a #rrggbb color (WCAG contrast)
 * @param {string} color
 */
function contrast(color) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(color.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return (luminance + 0.05) / 0.05 > 1.05 / (luminance + 0.05) ? '#000' : '#fff';
}

// A font with a digit in it is a whole font (bold 1.2em Georgia), and without one a family. A
// page color sets light or dark mode, whichever its text contrasts with.
export function applyLook() {
  const { settings, engines } = state;
  const root = document.documentElement;
  /** @type {(name: string, value: string | false | undefined) => void} */
  const set = (name, value) => (value ? root.style.setProperty(name, value) : root.style.removeProperty(name));
  const wholeTitleFont = /\d/.test(settings.titleFont ?? '');
  const wholeBodyFont = /\d/.test(settings.bodyFont ?? '');
  const background = cssBackground(settings.background ?? '');
  const ink = settings.pageColor && contrast(settings.pageColor);
  set('--title-color', settings.titleColor);
  set('--title-font', wholeTitleFont && settings.titleFont);
  set('--title-family', !wholeTitleFont && settings.titleFont);
  set('--body-font', wholeBodyFont && settings.bodyFont);
  set('--body-family', !wholeBodyFont && settings.bodyFont);
  set('--background', background);
  set('--page', settings.pageColor);
  set('--ink', ink);
  set('color-scheme', ink && (ink === '#000' ? 'light' : 'dark'));
  set('--tone', ink && (ink === '#000' ? '0 0 0' : '255 255 255')); // for browsers before light-dark()
  set('--accent', settings.buttonColor);
  set('--accent-ink', settings.buttonColor && contrast(settings.buttonColor));
  root.toggleAttribute('data-background', Boolean(background));
  root.toggleAttribute('data-image', /url\(|image-set\(/i.test(background));
  root.dataset.layout = settings.layout ?? defaults.layout;
  // the options: a row per site, with as many columns as the longest row
  if (!Map.groupBy) return; // an older browser, until the app brings in legacy.js
  const rows = byEngine(engines.keys());
  set('--rows', String(rows.length));
  set('--cols', String(Math.max(...rows.map(([, searches]) => searches.length))));
}

applyLook();
