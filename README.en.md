<p align="center">
  <img src="https://raw.githubusercontent.com/d-mails/dsh-chat-export/main/assets/icon-180.png" width="72" height="72" alt="DSH Chat Export icon">
</p>

<h1 align="center">DSH Chat Export</h1>

<p align="center"><a href="README.md">简体中文</a> | English</p>

<p align="center">
  <a href="https://www.npmjs.com/package/dsh-chat-export-kit"><img src="https://img.shields.io/npm/v/dsh-chat-export-kit?style=flat-square" alt="npm version"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue?style=flat-square" alt="License: MIT"></a>
  <a href="package.json"><img src="https://img.shields.io/badge/DSH-0.2.2--rc.5-blue?style=flat-square" alt="DSH 0.2.2-rc.5"></a>
  <a href="package.json"><img src="https://img.shields.io/badge/node-%3E%3D24.9-brightgreen?style=flat-square" alt="Node >= 24.9"></a>
</p>

Export the current conversation or any historical session as **Markdown, HTML, or PDF**. Everything runs locally in your browser, and nothing is uploaded.

## Screenshots

<img src="https://raw.githubusercontent.com/d-mails/dsh-chat-export/main/assets/screenshot-1.png" width="480" alt="Export icon in the DSH session header, highlighted by an arrow">

*The export action sits on the right side of the session header, next to Share and the other header buttons.*

<img src="https://raw.githubusercontent.com/d-mails/dsh-chat-export/main/assets/screenshot-2.png" width="720" alt="Export dialog with conversation, format, and content options">

*Choose the session, format, and content options, then tick the turns you want.*

<img src="https://raw.githubusercontent.com/d-mails/dsh-chat-export/main/assets/screenshot-3.png" width="720" alt="Exported PDF with cover page and page numbers">

*PDF output includes a cover page, running header, and “Page X of Y” footers. Images are arranged in a two-column grid instead of shrinking an entire message.*

<img src="https://raw.githubusercontent.com/d-mails/dsh-chat-export/main/assets/screenshot-4.png" width="720" alt="Exported HTML page">

*HTML output is a self-contained, styled page that you can open directly or share.*

## Features

- **Any conversation**: click the export icon in the session header to open the dialog. It defaults to the current session, and you can switch to any other historical session from the dropdown; the conversation list loads only when the dropdown is opened, so the dialog opens faster.
- **Three formats**: Markdown, a self-contained styled HTML page, and PDF generated in the browser (CJK-friendly, laid out for printing).
- **Typeset math**: HTML and PDF render TeX formulas as real mathematics with bundled KaTeX, supporting `$…$`, `\(…\)`, `$$…$$`, `\[…\]`, and `math` code fences. The stylesheet and math fonts are embedded only when the document contains math, so formulas work offline and non-math exports keep their original size. Unsupported formulas keep their source without failing the export. Markdown export normalizes valid `\(…\)` / `\[…\]` to the more portable `$…$` / `$$…$$`; whether those display as math depends on the Markdown viewer.
- **dsh-ui components as document elements**: DSH interactive components such as tables, charts, cards, steps, timelines, and diffs are rendered as real document elements in HTML and PDF. Unsupported types collapse into their raw JSON instead of being dropped.
- **Print-ready PDF**: an optional cover page (title, short session ID, export time, turn count), plus a running header and page numbers on every page. Multiple images are arranged in a two-column grid, long messages are paginated by paragraph, tables split by row with repeated headers, code blocks split by line and lists split by item; the current phase and percentage are shown during export.
- **Embedded images**: images from the conversation are embedded in HTML and PDF (up to 5 MB per image and 30 MB per export). Oversized images keep their name, dimensions, and other textual details. For PDF rasterization, images are downscaled to at most 1400px on the long edge; HTML keeps the originals.
- **Thinking optional**: reasoning is skipped by default; enable “Include thinking” to export it as collapsible blocks.
- **Tool calls optional**: tool calls and results are skipped by default; enable “Include tool calls” to keep each call’s arguments and result (long results are truncated).
- **Intermediate assistant messages optional**: each turn exports only its final reply by default; enable “Include intermediate assistant messages” to keep every assistant step in the turn.
- **Privacy masking**: by default, API keys/tokens, password fields, local paths, email addresses, phone numbers, IP addresses, and private-key blocks are replaced with labels such as `[API_KEY]` and `[PATH]` in all three formats. The conversation title is not masked, and the session on disk is never modified.
- **Turn selection**: lists every Q&A turn with all turns selected by default; tick individual turns, select all, or clear all.
- **Assistant replies only**: ignore user prompts and export only assistant replies (can be combined with the thinking and tool-call options).
- **Data stays on this machine**: the plugin reads `sessionQuery` through same-origin Host routes, and content moves only between the local Host process and the local browser.
- **Bilingual UI**: follows the DSH interface language; Simplified Chinese and English are both supported.

## Install

Requires DeepSeek Harness Web (desktop app or `dsh web`) and Node.js ≥ 24.9 (the Node floor of DSH 0.2.2).

From npm (recommended):

```bash
dsh plugin --profile web add dsh-chat-export-kit
```

From GitHub source:

```bash
dsh plugin --profile web add github:d-mails/dsh-chat-export
```

From a local checkout:

```bash
dsh plugin --profile web add ./dsh-chat-export
```

Replace `web` with your profile name (for example, `desktop`). Restart DSH or reopen the window, and the export icon appears on the right side of any conversation header.

## Usage

1. Open any conversation and click the **export icon** on the right side of the header.
2. Choose the session and format, and enable “Include thinking”, “Include tool calls”, “Include intermediate assistant messages”, or “Ignore questioner content” as needed.
3. Untick the turns you do not want (all turns are selected by default).
4. Click **Export**; the browser downloads `<title>--<short-session-id>.<md|html|pdf>`.

## Compatibility

| DSH | Platform | Status |
| --- | --- | --- |
| 0.2.2-rc.5 | Web (desktop app / `dsh web`) | tested |
| older 0.2.x | Web | not verified; `sessionQuery` / `webServer` shapes may differ |

Requires Node.js ≥ 24.9. DSH is evolving quickly and plugin APIs may change. If the plugin stops working after a DSH upgrade, check the current `sessionQuery` / `webServer` contracts.

## Notes and limitations

- Each PDF page is rendered as a full-page image, so PDF text is **not selectable or searchable** and files are larger. Long conversations can run to dozens of pages, and generation time grows with the content. The status line shows a percentage while generating, and generation can be cancelled at any time.
- If direct PDF generation fails (or the page limit is exceeded), the plugin opens a print view so you can “Save as PDF”; if the print view cannot open, it downloads HTML instead.
- By default, only user messages and each turn’s final assistant reply are exported; intermediate assistant steps are available through “Include intermediate assistant messages”.
- Image attachments are embedded as data URIs and limited to PNG/JPEG/WebP/GIF, up to 5 MB each and 30 MB per export. Other files and oversized images are shown as text labels (name, dimensions, byte size).
- `dsh-ui` block types that cannot be rendered as document elements (Mermaid, SVG, 3D scenes, unknown types) collapse into their raw JSON.
- Math is typeset locally with the KaTeX (MIT) copy bundled in the plugin; non-standard or unsupported TeX commands remain as authored. Markdown files are not rendered by the exporter and need a viewer with `$…$` / `$$…$$` math support. In PDF, formulas are part of the page images like all other text and are not selectable or searchable. A formula is capped at 20,000 characters and a message at 2,000 formulas; over-limit formulas stay as authored text. Wide display formulas scroll horizontally in HTML; in PDF, wide matrices are balanced into column groups (with a single pair of delimiters), long expressions wrap at top-level operators, and any remaining scaling is capped at 0.6.
- Deeply nested lists and some other advanced Markdown constructs may still be simplified.
- The session list shows at most 300 sessions and excludes subagent sessions.
- “Ignore questioner content” is a global toggle; it cannot be set per turn.

## Privacy

Export is fully local: the plugin makes no outbound internet requests, writes no remote storage, and has no telemetry. Conversation content moves only between the local Host process and the browser that requested the export, over same-origin routes.

## FAQ

- **The export button disappeared after upgrading.** 2.0.0 registered its client bundle under the old module id; install 2.0.1 or newer.
- **Why does the marketplace show a “network” capability?** The plugin calls only its own same-origin Host routes on the local machine; it makes no outbound internet requests and has no telemetry.
- **Why are the marketplace version and download count stale?** The catalog is regenerated daily, and npm download totals appear 24–72 hours after the first downloads.
- **How can I try a new release early?** Releases go to npm’s `next` tag first: `dsh plugin --profile <name> add dsh-chat-export-kit@next`. After verification they are promoted to `latest`.
- **Can I search text in the PDF?** No — PDF pages are images. Export HTML or Markdown when text search matters.
- **Why is an attachment missing?** Only PNG/JPEG/WebP/GIF up to 5 MB each and 30 MB per export are embedded; other files appear as readable labels.

## Development

Zero external runtime dependencies, pure ESM. Host code lives in `index.js` and `src/`; the browser half is `client.js`; the offline math stylesheet, fonts, and KaTeX runtime live in `vendor/katex/` (MIT).

```bash
npm test          # includes vendor SHA-256 verification
npm run coverage
```

## Acknowledgements

- Thanks to [@Alvin20350](https://github.com/Alvin20350) for contributing TeX math rendering in [PR #1](https://github.com/d-mails/dsh-chat-export/pull/1) (bundled KaTeX 0.18.7 with offline fonts).
- KaTeX is MIT licensed; see [vendor/katex/LICENSE](vendor/katex/LICENSE).

## License

[MIT](LICENSE)
