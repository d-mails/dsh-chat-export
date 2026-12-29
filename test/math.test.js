import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_FORMULAS_PER_MESSAGE, markdownToHtml, normalizeMarkdownMath } from '../src/md-html.js';
import { MAX_TEX_LENGTH } from '../src/math.js';
import { renderHtmlDocument, renderHtmlFragment, renderMarkdown, HTML_STYLE } from '../src/render.js';

function count(html, marker) {
  return html.split(marker).length - 1;
}

test('renders the reported \\[...\\] display formula as typeset math', () => {
  const source = '其范围为 `10～90`，随时间变化；尾焰点云用\n\\[\nL_{\\rm plume}(s)=120e^{-0.05s}\n\\]';
  const html = markdownToHtml(source, 'zh');
  assert.ok(html.includes('<code>10～90</code>'));
  assert.equal(count(html, 'class="katex-display"'), 1);
  assert.ok(html.includes('annotation encoding="application/x-tex"'));
  assert.ok(html.includes('L_{\\rm plume}(s)=120e^{-0.05s}'));
  assert.ok(!html.includes('\\['));
  assert.ok(!html.includes('\\]'));
  assert.ok(!html.includes('class="katex-error"'));
});

test('renders inline dollar, parenthesized, and same-line double-dollar math together', () => {
  const html = markdownToHtml('质能方程 $E=mc^2$；勾股定理 \\(a^2+b^2=c^2\\)；行内 $$\\alpha+\\beta$$ 结束。');
  assert.equal(count(html, 'class="katex"'), 3);
  assert.ok(!html.includes('class="katex-display"'));
  assert.ok(html.includes('<mi>E</mi>'));
  assert.ok(html.includes('<mi>α</mi>'));
  assert.ok(!html.includes('$E'));
  assert.ok(!html.includes('\\('));
});

test('TeX punctuation survives Markdown rules untouched', () => {
  const tex = 'x_1 * y_2 + a_{i,j} \\text{<tag>} \\; [a](b)';
  const html = markdownToHtml(`公式 \\(${tex}\\)`);
  assert.ok(html.includes('class="katex"'));
  assert.ok(!html.includes('<em>'));
  assert.ok(!html.includes('<a '));
  assert.ok(!html.includes('<tag>'));
  assert.ok(html.includes('&lt;tag&gt;'));
});

test('display dollar math spans lines, blank lines, and supports aligned and matrix environments', () => {
  const html = markdownToHtml('$$\n\\begin{aligned}\nA &= \\begin{pmatrix}1&2\\\\3&4\\end{pmatrix} \\\\\n\\det(A) &= -2\n\\end{aligned}\n$$\n\n\\[ \\frac{a}{b} \\]');
  assert.equal(count(html, 'class="katex-display"'), 2);
  assert.ok(html.includes('<mtable'));
  assert.ok(html.includes('<mtd'));
  assert.ok(!html.includes('<p>$$'));
});

test('math fences typeset but ordinary code fences stay literal', () => {
  const html = markdownToHtml('```math\n\\sum_{i=1}^n i = \\frac{n(n+1)}{2}\n```\n\n```tex\n$$x^2$$\n```\n\n~~~js\nconst x = "$y$";\n~~~');
  assert.equal(count(html, 'class="katex-display"'), 1);
  assert.equal(count(html, '<pre class="dsh-code">'), 2);
  assert.ok(html.includes('<code class="language-tex">$$x^2$$</code>'));
  assert.ok(html.includes('const x = "$y$";'));
});

test('invalid, unclosed, and empty formulas do not abort export', () => {
  const source = 'Invalid $\\notacommand$ and \\(\\frac{1}\\) and $$ no close\n\nAn unmatched \\[ stays text.\n\n$$   $$';
  const html = markdownToHtml(source);
  assert.ok(!html.includes('class="katex'));
  assert.ok(html.includes('$\\notacommand$'));
  assert.ok(html.includes('\\(\\frac{1}\\)'));
  assert.ok(html.includes('An unmatched \\['));
  assert.ok(html.includes('$$   $$'));
});

test('currency amounts, shell variables, escaped dollars, and code spans are not math', () => {
  const source = 'Costs $5 and $10; shell `$HOME`; literal `$x$`; escaped \\$20; snake_case_name and 2 * 3 * 4 stay text; $x$ works.';
  const html = markdownToHtml(source);
  assert.equal(count(html, 'class="katex"'), 1);
  assert.ok(html.includes('$5 and $10'));
  assert.ok(html.includes('<code>$HOME</code>'));
  assert.ok(html.includes('<code>$x$</code>'));
  assert.ok(html.includes('\\$20'));
  assert.ok(html.includes('snake_case_name'));
});

test('math inside headings, tables, lists, and blockquotes is typeset', () => {
  const html = markdownToHtml('# Energy $E=mc^2$\n\n| Formula | Result |\n|---|---|\n| $a^2+b^2$ | yes |\n\n- item \\(x_1+x_2\\)\n\n> \\[\n> E=h\\nu\n> \\]');
  assert.equal(count(html, 'class="katex"'), 4);
  assert.ok(html.includes('<h1>Energy <span class="katex">'));
  assert.ok(html.includes('<td><span class="katex">'));
  assert.ok(html.includes('<li>item <span class="katex">'));
  assert.ok(html.includes('<blockquote>'));
  assert.ok(html.includes('E=h\\nu') || html.includes('<mi>ν</mi>'));
});

test('math and Markdown links keep their own delimiters and destinations', () => {
  const html = markdownToHtml('Read [$x^2$ docs](https://example.com/a?price=$9&expr=$x$) and $f(x)=[a](b)$ or [plain](https://example.com/$literal$).');
  assert.equal(count(html, 'class="katex"'), 2);
  assert.ok(html.includes('href="https://example.com/a?price=$9&amp;expr=$x$"'));
  assert.ok(html.includes('href="https://example.com/$literal$"'));
  assert.ok(/<a[^>]+><span class="katex">/u.test(html));
  assert.equal(count(html, '<a '), 2);
  assert.ok(html.includes('annotation encoding="application/x-tex">f(x)=[a](b)</annotation>'));
  assert.ok(!/<[a-z][^>]*="[^"]*<span/u.test(html));
});

test('table cells may contain math with unescaped pipes and norm bars', () => {
  const html = markdownToHtml('| Expression | Meaning |\n|---|---|\n| $|x|$ | absolute value |\n| \\(\\|v\\|_2\\) | norm |');
  const cells = [...html.matchAll(/<td>([\s\S]*?)<\/td>/gu)].map((match) => match[1]);
  assert.equal(cells.length, 4);
  assert.ok(cells[0].includes('class="katex"'));
  assert.ok(cells[2].includes('class="katex"'));
  assert.equal(cells[1], 'absolute value');
  assert.equal(cells[3], 'norm');
});

test('untrusted TeX cannot inject markup, scripts, links, or remote resources', () => {
  const inputs = [
    '$\\href{javascript:alert(1)}{click}$',
    '$\\htmlId{x}{<img src=x onerror=alert(1)>}$',
    '$<script>globalThis.pwned=true</script>$',
    '\\(\\includegraphics{https://attacker.invalid/pixel.png}\\)',
    '\\[\\url{javascript:alert(1)}\\]',
  ];
  for (const input of inputs) {
    const html = markdownToHtml(input);
    assert.ok(!/<script/iu.test(html));
    assert.ok(!/<img/iu.test(html));
    assert.ok(!/<iframe/iu.test(html));
    assert.ok(!/href="javascript:/iu.test(html));
    assert.ok(!/<link/iu.test(html));
  }
  assert.ok(markdownToHtml('$<script>x</script>$').includes('&lt;script&gt;'));
});

test('offline math styles embed every KaTeX font and reference no relative or network resources', () => {
  const html = renderHtmlFragment([{ turn: 1, humans: [], assistant: '$\\frac{a}{b}$', reasoning: null, tools: [] }], 'T');
  assert.equal(count(html.style, '@font-face'), 20);
  assert.equal(count(html.style, 'data:font/woff2;base64,'), 20);
  assert.ok(!html.style.includes('url(fonts/'));
  assert.ok(!/https?:\/\//u.test(html.style));
  assert.ok(HTML_STYLE.includes('.katex-display'));
  assert.ok(html.bodyHtml.includes('class="katex"'));
});

test('Markdown export uses portable dollar delimiters for valid DSH-style math', () => {
  const source = '正文 \\(a^2+b^2=c^2\\)，以及 \\(x_1 * y_2\\)。\n\n\\[\nL_{\\rm plume}(s)=120e^{-0.05s}\n\\]\n\n$$\nE=mc^2\n$$\n\n`\\(code\\)` and \\(\\notacommand\\) and \\(x\\)s stay as authored.';
  const normalized = normalizeMarkdownMath(source);
  assert.ok(normalized.includes('正文 $a^2+b^2=c^2$，以及 $x_1 * y_2$。'));
  assert.ok(normalized.includes('$$\nL_{\\rm plume}(s)=120e^{-0.05s}\n$$'));
  assert.ok(normalized.includes('$$\nE=mc^2\n$$'));
  assert.ok(normalized.includes('`\\(code\\)`'));
  assert.ok(normalized.includes('\\(\\notacommand\\)'));
  assert.ok(normalized.includes('\\(x\\)s'));
});

test('Markdown export normalization leaves fenced code, inline code and existing dollar math untouched', () => {
  const source = '```tex\n\\(a\\)\n\\[b\\]\n```\n\nInline `\\(c\\)` and $\\frac{1}{2}$ and $$\\sqrt{x}$$.\n\n~~~\n\\[d\\]\n~~~';
  assert.equal(normalizeMarkdownMath(source), source);
});

test('Markdown export renders the reported formula with standard delimiters while HTML stays typeset', () => {
  const entries = [{
    turn: 1,
    humans: ['公式？'],
    assistant: '其范围为 `10～90`，随时间变化；尾焰点云用\n\\[\nL_{\\rm plume}(s)=120e^{-0.05s}\n\\]',
    reasoning: '使用 \\(e^{-0.05s}\\) 衰减。',
    tools: [],
  }];
  const markdown = renderMarkdown(entries, '模型', { lang: 'zh' });
  assert.ok(markdown.includes('使用 $e^{-0.05s}$ 衰减。'));
  assert.ok(markdown.includes('$$\nL_{\\rm plume}(s)=120e^{-0.05s}\n$$'));
  assert.ok(!markdown.includes('\\[\nL_'));
  const html = renderHtmlFragment(entries, '模型', { lang: 'zh' });
  assert.equal(count(html.bodyHtml, 'class="katex-display"'), 1);
  assert.equal(count(html.bodyHtml, 'class="katex"'), 2);
});

test('math styles are embedded only when the document contains math', () => {
  const entries = [{ turn: 1, humans: [], assistant: 'plain text', reasoning: null, tools: [] }];
  const plain = renderHtmlFragment(entries, 'T');
  assert.ok(!plain.style.includes('@font-face'));
  assert.ok(!renderHtmlDocument(entries, 'T').includes('@font-face'));
  assert.ok(plain.style.includes('overflow-x: auto'));
  const mathEntries = [{ turn: 1, humans: [], assistant: '$x$', reasoning: null, tools: [] }];
  assert.equal(count(renderHtmlFragment(mathEntries, 'T').style, '@font-face'), 20);
  assert.equal(count(renderHtmlDocument(mathEntries, 'T'), '@font-face'), 20);
});

test('oversized TeX falls back to authored text', () => {
  const source = '$' + 'x'.repeat(MAX_TEX_LENGTH + 1) + '$';
  const html = markdownToHtml(source);
  assert.ok(!html.includes('class="katex"'));
  assert.ok(html.includes('$'));
});

test('recursive macro expansion is capped', () => {
  const html = markdownToHtml('$\\def\\a{\\a\\a}\\a$');
  assert.ok(!html.includes('class="katex"'));
  assert.ok(html.includes('\\def'));
});

test('a message is limited to MAX_FORMULAS_PER_MESSAGE formulas', () => {
  const source = Array.from({ length: MAX_FORMULAS_PER_MESSAGE + 1 }, () => '$x$').join(' ');
  const html = markdownToHtml(source);
  assert.equal(count(html, 'class="katex"'), MAX_FORMULAS_PER_MESSAGE);
  assert.ok(html.includes('$x$'));
  assert.equal(count(markdownToHtml('$y$'), 'class="katex"'), 1);
});

test('PDF layout splits wide matrices while HTML keeps one display', () => {
  const cols = 84;
  const row = (r) => Array.from({ length: cols }, (_, i) => 'a_{' + r + ',' + (i + 1) + '}').join(' & ');
  const source = '$$\n\\begin{pmatrix}\n' + row(1) + ' \\\\\n' + row(2) + '\n\\end{pmatrix}\n$$';
  const entries = [{ turn: 1, humans: [], assistant: source, reasoning: null, tools: [] }];
  const fragment = renderHtmlFragment(entries, 'T');
  const document = renderHtmlDocument(entries, 'T');
  assert.equal(count(fragment.bodyHtml, 'class="katex-display"'), 5);
  assert.equal(count(document, 'class="katex-display"'), 1);
});

test('PDF layout splits a long display expression at top-level operators', () => {
  const source = '$$' + Array.from({ length: 30 }, (_, i) => 'term_' + i).join(' + ') + '$$';
  const entries = [{ turn: 1, humans: [], assistant: source, reasoning: null, tools: [] }];
  assert.ok(count(renderHtmlFragment(entries, 'T').bodyHtml, 'class="katex-display"') > 1);
  assert.equal(count(renderHtmlDocument(entries, 'T'), 'class="katex-display"'), 1);
});
