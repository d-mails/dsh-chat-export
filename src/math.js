/**
 * Offline TeX math for exported documents.
 *
 * Exports are rendered by the host and opened on machines that may be offline,
 * so the renderer and its fonts are vendored rather than fetched from a CDN.
 * KaTeX is called with \`trust: false\`; authored TeX can never inject markup or
 * request remote resources. Invalid TeX returns null so callers can preserve
 * the original text instead of failing the whole export.
 */

import { readFileSync } from 'node:fs';
import katex from '../vendor/katex/katex.mjs';

const KATEX_CSS = readFileSync(new URL('../vendor/katex/katex.woff2.css', import.meta.url), 'utf8');
export const MAX_TEX_LENGTH = 20000;
export const MAX_MACRO_EXPANSIONS = 1000;

/**
 * Typeset one TeX formula to KaTeX's accessible HTML + MathML markup.
 * @param {string} source TeX without its surrounding math delimiters.
 * @param {boolean} displayMode Whether to lay the formula out as display math.
 * @returns {string|null} Safe rendered markup, or null when KaTeX cannot parse it.
 */
export function renderTexToHtml(source, displayMode = false) {
  if (typeof source !== 'string' || source.trim() === '' || source.length > MAX_TEX_LENGTH) return null;
  try {
    return katex.renderToString(source, {
      displayMode,
      throwOnError: true,
      strict: 'ignore',
      trust: false,
      maxExpand: MAX_MACRO_EXPANSIONS,
      output: 'htmlAndMathml',
    });
  } catch {
    // Unsupported or incomplete TeX stays readable as authored Markdown.
    return null;
  }
}

export const MATH_STYLE = KATEX_CSS;

const MATRIX_ENVIRONMENTS = ['pmatrix', 'bmatrix', 'Bmatrix', 'vmatrix', 'Vmatrix', 'matrix', 'smallmatrix'];
const MAX_MATRIX_COLUMNS = 20;
const MAX_EXPRESSION_CHARS = 90;

function splitTopLevel(text, separator) {
  const parts = [];
  let start = 0;
  let brace = 0;
  let env = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '\\') {
      if (text.startsWith('\\begin{', i)) env++;
      else if (text.startsWith('\\end{', i)) env = Math.max(0, env - 1);
      if (separator === '\\\\' && text[i + 1] === '\\' && brace === 0 && env === 0) {
        parts.push(text.slice(start, i));
        start = i + 2;
        i++;
        continue;
      }
      i++;
      continue;
    }
    if (ch === '{') brace++;
    else if (ch === '}') brace = Math.max(0, brace - 1);
    else if (separator === '&' && ch === '&' && brace === 0 && env === 0) {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(text.slice(start));
  return parts;
}

function splitMatrixSource(source) {
  const delimiters = {
    pmatrix: ['(', ')'],
    bmatrix: ['[', ']'],
    Bmatrix: ['\\{', '\\}'],
    vmatrix: ['|', '|'],
    Vmatrix: ['\\|', '\\|'],
  };
  for (const env of MATRIX_ENVIRONMENTS) {
    const begin = '\\begin{' + env + '}';
    const start = source.indexOf(begin);
    if (start < 0) continue;
    const endToken = '\\end{' + env + '}';
    const end = source.indexOf(endToken, start + begin.length);
    if (end < 0) continue;
    const body = source.slice(start + begin.length, end);
    const rows = splitTopLevel(body, '\\\\');
    if (rows.length === 0) return null;
    const cells = rows.map((row) => splitTopLevel(row, '&'));
    const columns = Math.max(...cells.map((row) => row.length));
    if (columns <= MAX_MATRIX_COLUMNS) return null;
    const count = Math.ceil(columns / MAX_MATRIX_COLUMNS);
    const perChunk = Math.ceil(columns / count);
    const parts = [];
    for (let c = 0; c < columns; c += perChunk) {
      const chunkRows = cells.map((row) => row.slice(c, c + perChunk).join(' & '));
      const body = chunkRows.join(' \\\\ ');
      const isFirst = c === 0;
      const isLast = c + perChunk >= columns;
      const pair = delimiters[env];
      if (pair === undefined) {
        parts.push('\\begin{' + env + '}' + body + '\\end{' + env + '}');
      } else {
        const left = isFirst ? '\\left' + pair[0] : '\\left.';
        const right = isLast ? '\\right' + pair[1] : '\\right.';
        parts.push(left + '\\begin{matrix}' + body + '\\end{matrix}' + right);
      }
    }
    const prefix = source.slice(0, start);
    const suffix = source.slice(end + endToken.length);
    return parts.map((part, i) => (i === 0 ? prefix : '') + part + (i === parts.length - 1 ? suffix : ''));
  }
  return null;
}
function splitExpressionSource(source) {
  if (source.length <= MAX_EXPRESSION_CHARS || source.includes('\\begin{')) return null;
  const parts = [];
  let start = 0;
  let brace = 0;
  let paren = 0;
  let env = 0;
  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    if (ch === '\\') {
      if (source.startsWith('\\begin{', i)) env++;
      else if (source.startsWith('\\end{', i)) env = Math.max(0, env - 1);
      i++;
      continue;
    }
    if (ch === '{') brace++;
    else if (ch === '}') brace = Math.max(0, brace - 1);
    else if (ch === '(') paren++;
    else if (ch === ')') paren = Math.max(0, paren - 1);
    if (brace === 0 && paren === 0 && env === 0 && (ch === '+' || ch === '-' || ch === '=' || ch === ',')) {
      if (i - start >= 60) {
        parts.push(source.slice(start, i));
        start = i;
      }
    }
  }
  if (parts.length === 0) return null;
  parts.push(source.slice(start));
  return parts;
}

/** Split an over-wide display formula into readable lines (PDF layout only). */
export function splitWideTex(source) {
  if (typeof source !== 'string') return null;
  const matrix = splitMatrixSource(source);
  if (matrix !== null) return matrix;
  return splitExpressionSource(source);
}

export function renderDisplayTexToHtml(source, pdfLayout = false) {
  if (!pdfLayout) return renderTexToHtml(source, true);
  const pieces = splitWideTex(source);
  if (pieces === null || pieces.length <= 1) return renderTexToHtml(source, true);
  const rendered = pieces.map((piece) => renderTexToHtml(piece, true));
  if (rendered.some((html) => html === null)) return renderTexToHtml(source, true);
  return rendered.map((html) => '<div class="dsh-math-split">' + html + '</div>').join('\n');
}
