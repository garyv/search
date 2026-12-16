// Engines editor types - A row of the engines editor.

/** a row of the editor, with the last version of it that could be saved */
export interface Draft {
  saved: { name: string; url: string } | null;
  row: HTMLDivElement;
  name: HTMLInputElement;
  url: HTMLInputElement;
  remove: HTMLButtonElement;
  error: HTMLParagraphElement;
}
