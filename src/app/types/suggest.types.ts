// Suggest types - The suggestion lists' entries, and the lists suggest() picks from.

/** a list item, with its normal form for matching */
export type Entry = [normal: string, shown: string];

export interface Lists {
  trending: Entry[];
  /** finds the entries starting like text in normal form */
  entriesFor: (normal: string) => Entry[];
  /** how many suggestions to offer at most */
  most: number;
}

/** toNormal: text in, its normal form out */
export type ToNormal = (text: string) => string;

/** tidyQuery: the search box's text in, the text as it's matched out */
export type TidyQuery = (text: string) => string;

/** toEntries: the list's lines in, their entries out */
export type ToEntries = (list: string[]) => Entry[];

/** listFile: text in normal form in, the name of the list file it's in out */
export type ListFile = (normal: string) => string;

/** suggest: a tidied query and the lists to pick from in, the suggestions to show out */
export type Suggest = (text: string, lists: Lists) => string[];
