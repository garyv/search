// Suggestion list types - How many entries the built suggestion lists take from each source.

export interface ListSizes {
  /** how many words from the source make it in */
  words: number;
  /** how many words and titles go in top.txt, from each */
  top: number;
}
