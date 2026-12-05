import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { moveAppScript, removeCssComments, removeHtmlComments, tidyScript } from '../../build/tidy.ts';

const style = { singleQuote: true, printWidth: 120 };

describe('removeCssComments', () => {
  it('removes comments, and the lines they leave empty', () => {
    const css = '/* header\n   two lines */\n\na {\n  /* why */\n  color: red; /* note */\n}\n';
    assert.equal(removeCssComments(css), 'a {\n  color: red;\n}\n');
  });

  it('does NOT touch comment marks inside strings', () => {
    const css = "a::before { content: \"/* kept */\"; } b::after { content: '\\'/*'; }";
    assert.equal(removeCssComments(css), css);
  });
});

describe('removeHtmlComments', () => {
  it('removes comments, and the lines they leave empty', () => {
    const html = '<head>\n  <!-- one\n       two -->\n  <title>Search</title><!-- x -->\n</head>';
    assert.equal(removeHtmlComments(html), '<head>\n  <title>Search</title>\n</head>');
  });
});

describe('moveAppScript', () => {
  it('moves the script Vite puts in <head> to the end of <body>', () => {
    const html =
      '<head>\n<style></style>\n  <script type="module" crossorigin src="/page2.js"></script>\n</head>\n' +
      '<body>\n<main></main>\n<script>\n</script>\n</body>';
    assert.equal(
      moveAppScript(html),
      '<head>\n<style></style>\n</head>\n' +
        '<body>\n<main></main>\n<script>\n</script>\n<script type="module" src="/page2.js"></script>\n</body>',
    );
  });
});

describe('tidyScript', () => {
  it('removes comments and blank lines, and formats the rest in the given style', async () => {
    const code = '// header\n/** doc */\nconst a = "x"; // why\n\n\tfunction b() {\n\t\treturn a;\n\t}\n';
    assert.equal(await tidyScript(code, style), "const a = 'x';\nfunction b() {\n  return a;\n}\n");
  });

  it('does NOT touch comment marks inside strings and regular expressions', async () => {
    const code = "const url = 'https://example.com/?q=%s';\nconst re = /\\/\\*x/;\n";
    assert.equal(await tidyScript(code, style), code);
  });

  it('keeps const and undefined as written', async () => {
    const code = 'const a = undefined;\n';
    assert.equal(await tidyScript(code, style), code);
  });
});
