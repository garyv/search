// DOM - $, for finding and making elements.
//
// $ only looks for elements the page is known to have, so it never returns null.

/**
 * finds the first element a CSS selector matches
 * @param {string} selector
 */
export const $ = (selector) => /** @type {HTMLElement} */ (document.querySelector(selector));

/**
 * finds every element a selector matches
 * @param {string} selector
 */
$.all = (selector) => /** @type {HTMLElement[]} */ ([...document.querySelectorAll(selector)]);

/** @type {import('./types/dom.types.ts').Make} */
$.make = (tag, props = {}, ...children) => {
  const element = Object.assign(document.createElement(tag), props);
  element.append(...children);
  return element;
};

/**
 * checks the body for a class: options (open), customizing (the settings view) or editing (the title)
 * @param {string} name
 */
$.is = (name) => document.body.classList.contains(name);
