// JSX types - Lets .jsx and .tsx files type-check, where JSX is a string of HTML.
//
// Tags and attributes come from the DOM's own types, which name an element's attributes as its
// properties: lowercased for HTML, as they are for SVG. Names with a dash, like aria-label and
// data-keys, go unchecked.
type Html = HTMLElementTagNameMap;
type Svg = Omit<SVGElementTagNameMap, keyof Html>;
type HtmlAttributes<E> = { [K in keyof E as Lowercase<K & string>]?: string | number | boolean } & {
  class?: string;
  for?: string;
};
type SvgAttributes<E> = { [K in keyof E]?: string } & { class?: string; d?: string };
type Newer = { input: { switch?: boolean } };
type NewerAttributes<Tag> = Tag extends keyof Newer ? Newer[Tag] : {};

declare global {
  namespace JSX {
    type Element = string;
    type IntrinsicElements = { [Tag in keyof Html]: HtmlAttributes<Html[Tag]> & NewerAttributes<Tag> } & {
      [Tag in keyof Svg]: SvgAttributes<Svg[Tag]>;
    };
  }
}

/** a node of the parse tree that build/jsx.ts walks */
export type Node = { type: string; start: number; end: number; [key: string]: any };
