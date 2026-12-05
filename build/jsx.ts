// JSX - Turns .jsx and .tsx files into .js files with functions that return HTML
//
// Before:
//   const row = (id, name) => (
//     <div class="row">
//       <label for={id}>{name}</label>
//     </div>
//   );
//
// After:
//   const row = (id, name) => (
//     `<div class="row">
//       <label for="${id}">${name}</label>
//     </div>`
//   );
import { parseSync, type Plugin } from 'vite-plus';
import type { Node } from './types/jsx.types.ts';

export const jsx = (): Plugin => ({
  name: 'jsx',
  enforce: 'pre', // before the bundler's own JSX transform, which would make React calls
  transform: { filter: { id: /\.[jt]sx$/ }, handler: toJS },
});

function toJS(jsx: string, filePath: string): string {
  const edits: [from: number, to: number, text: string][] = [];
  const visit = (node: Node, parent: Node) => {
    if (node.type === 'JSXElement' && parent.type !== 'JSXElement')
      edits.push([node.start, node.start, '`'], [node.end, node.end, '`']);
    if (node.type === 'JSXText') edits.push([node.start, node.end, node.raw.replace(/[`\\]|\$\{/g, '\\$&')]);
    if (node.type === 'JSXExpressionContainer') {
      const quote = parent.type === 'JSXAttribute' ? '"' : '';
      edits.push([node.start, node.start + 1, quote + '${'], [node.end - 1, node.end, '}' + quote]);
    }
    for (const child of Object.values(node).flat()) if (typeof child?.type === 'string') visit(child, node);
  };
  const { program } = parseSync(filePath, jsx);
  visit(program, program);
  // made from the end back, so each edit's positions still hold
  edits.sort((a, b) => b[0] - a[0] || b[1] - a[1]);
  return edits.reduce((code, [from, to, text]) => code.slice(0, from) + text + code.slice(to), jsx);
}
