# Coding Style

How I want code, comments and docs written. Each section says what I'm after and why. Use judgment on the method; the goal is what matters.

## Prose

Covers comments, docs and Markdown.

- **Write for the code as it stands, not the moment of writing.** A reader arrives at an unknown later time, so "today", "now", "currently" and dates quietly turn false. Name the behavior that holds; reach for a time word only when the code itself reads a clock.
- **Name the behavior, not a vague contrast.** "whatever the client sends" or "no matter what" frames the code against a hypothetical the reader has to rule out, and overclaims from one case. State the concrete rule; for a negative, name the exact input it rejects.

## Comments

Comments exist to save a competent reader time. If one takes longer to read than the code under it, delete it.

- Keep them short and sparse: 1 or 2 lines, with an occasional 3 or 4 line note at the top of a block that needs framing.
- Capture what the code can't say: units, invariants, gotchas, why an odd approach was chosen. Skip what the code or a good name already says, and don't narrate planning history.
- A few words make a good section header in a long file.
- No ticket numbers, except in `TODO` comments so planned work stays traceable.
- Style: lowercase prose, short sentences, plain punctuation. File headers are the exception (below).
- When a name alone misses the meaning, a one-line jsdoc is the lightest fix:

```js
/** what each setting's value may be, checked when it's typed in or uploaded */
export const settingRules = …

/** puts suggestion i in the box, or what was typed for -1 */
function pick(i) { … }
```

### File headers

When a file's name doesn't say enough, open it with a header comment, so a reader knows what the file is for and the terms it uses before reading any code. It's the one comment written as normal prose with normal capitalization.

- Lead with a short title, then one sentence on what the file does.
- Add only what helps after that: a few sentences, a bullet list, or a list of terms with short definitions when the code leans on named concepts.
- Keep it plain text that reads well in any editor. A heading is a short line on its own, and a list or table lines up with spaces. No backticks, bold or `#` headings.
- Detail about one function goes next to that function.

```js
// Search box - Searches with the chosen engine.
//
// It's a textarea so long searches wrap, but Enter searches rather than starting a new line.
// It all works before the app loads; the app adds suggestions.
```

## Guard clauses

A guard whose body fits on one line stays on one line, without braces. Add braces once it needs a second statement or would wrap.

```js
if (!li) return;
if (!shown.length || event.isComposing) return;
```

## Markdown line breaks

Write each paragraph or list item as one full line and let the editor wrap it. Break only at structural boundaries (headings, list items, paragraphs), never at 80 columns.
