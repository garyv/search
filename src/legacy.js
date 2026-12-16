// Legacy - Fills in what older browsers lack.
//
// app/state.js imports this only when something is missing, so current browsers never fetch
// it. Each fill is guarded, so it only adds what the browser doesn't have.

// @ts-nocheck

Map.groupBy ??= (items, key) => {
  const groups = new Map();
  let i = 0;
  for (const item of items) {
    const k = key(item, i++);
    if (groups.has(k)) groups.get(k).push(item);
    else groups.set(k, [item]);
  }
  return groups;
};

// the ARIA properties the app sets, as their attributes (Firefox before 119)
for (const name of ['ariaAutoComplete', 'ariaExpanded', 'ariaInvalid', 'ariaLabel', 'ariaPressed', 'ariaSelected']) {
  if (name in Element.prototype) continue;
  const attribute = `aria-${name.slice(4).toLowerCase()}`;
  Object.defineProperty(Element.prototype, name, {
    get() {
      return this.getAttribute(attribute);
    },
    set(value) {
      if (value === null) this.removeAttribute(attribute);
      else this.setAttribute(attribute, value);
    },
  });
}

// the search box grows to fit its text, also when a script sets it
if (!CSS.supports('field-sizing', 'content')) {
  const box = document.querySelector('textarea');
  const fit = () => {
    box.style.height = 'auto';
    box.style.height = `${box.scrollHeight}px`;
  };
  const value = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value');
  Object.defineProperty(box, 'value', {
    get: () => value.get.call(box),
    set(text) {
      value.set.call(box, text);
      fit();
    },
  });
  box.addEventListener('input', fit);
  addEventListener('resize', fit);
  addEventListener('pageshow', fit); // also when coming back to a search the browser kept
  fit();
}
