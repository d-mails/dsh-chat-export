/**
 * Offline TeX math for exported documents.
 *
 * Exports are rendered by the host and opened on machines that may be offline,
 * so the renderer and its fonts are vendored rather than fetched from a CDN.
 * KaTeX is called with `trust: false`; authored TeX can never inject markup or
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
