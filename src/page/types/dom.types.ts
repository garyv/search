// DOM types - What $.make takes and returns.

/** $.make: an element of a tag, with some of its properties set and children added */
export type Make = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props?: Partial<HTMLElementTagNameMap[K]>,
  ...children: (Node | string)[]
) => HTMLElementTagNameMap[K];
