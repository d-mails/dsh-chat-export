# Changelog

## 2.4.1 — 2026-12-29

### Changed

- PDF wide display formulas no longer shrink to unreadable sizes: matrices over 20 columns are split into column groups (0.70em split font) with only one left/right delimiter pair across the chunks, and long expressions are split at top-level operators; the remaining scale is capped at 0.6. HTML export keeps horizontal scrolling.
- Fixed PDF rasterization failing with “PDF rendering failed” on pages whose DOM serialization produced HTML `&nbsp;` entities (for example KaTeX output), which are invalid in the SVG XML used for rasterization; `xhtmlBody` now converts them to `&#160;`.
- PDF image attachments are downscaled to at most 1400px (JPEG) for rasterization, and the KaTeX stylesheet is only included on pages that contain formulas, keeping each page image under Chromium's data-URL limit.

## 2.4.0 — 2026-12-29

### Added

- HTML and PDF exports now typeset TeX math with a bundled offline KaTeX 0.18.7 runtime (MIT): `$…$`, `\(…\)`, `$$…$$`, `\[…\]`, and `math` fenced blocks. KaTeX styles and all 20 WOFF2 math fonts are embedded only when a document contains math, so no CDN or network access is required and non-math exports stay the same size.
- Math survives Markdown emphasis, links, HTML escaping, and PDF rasterization; code spans and ordinary code fences are never treated as math.
- Markdown exports normalize valid DSH-style `\(…\)` to `$…$` and `\[…\]` to `$$…$$` for more portable rendering, while leaving existing dollar math, code, invalid TeX, and ambiguous word-adjacent delimiters untouched.
- Thanks to [@Alvin20350](https://github.com/Alvin20350) for contributing the TeX math renderer in [#1](https://github.com/d-mails/dsh-chat-export/pull/1).
- Opening the export dialog now loads only the current conversation's turns. The full conversation list loads when the conversation dropdown is hovered, focused, or clicked, so opening the dialog no longer blocks on the session list.
- The conversation selector shows the current session's title while the full list is still loading, instead of showing “Untitled conversation”.
- The export button is available as soon as the current conversation's turns are ready, even if the conversation list has not been loaded.

### Changed

- PDF pagination waits for embedded fonts (`document.fonts.ready`, 3s timeout) before measuring and rendering pages, so KaTeX formulas keep their intended metrics.
- Wide display formulas scroll horizontally in HTML and are scaled to the page width in PDF.
- TeX formulas are capped at 20,000 characters, 1,000 macro expansions, and 2,000 formulas per message; over-limit formulas stay as authored text.
- Vendored KaTeX files are checked with SHA-256 in `npm test` and coverage runs.

### Fixed

- Exported HTML/PDF no longer shows raw `\[`, `\]`, `\(`, `\)`, or `$…$` TeX source when DSH itself displays the formula. Unsupported or malformed TeX degrades to the authored text without aborting the export.

## 2.3.0 — 2026-12-10

### Changed

- PDF pagination splits long tables by row (repeating the table header on each page), code blocks by line, and lists by item.
- Consecutive images use a two-column row layout; each row flows independently so image-heavy messages do not shrink a whole grid.
- Removed the page-level scaling fallback; only a single element that is taller than a page is scaled.
- Pagination now splits messages lazily only when a message does not fit, which keeps large sessions responsive instead of measuring thousands of blocks up front.
- PDF progress now shows the current phase (“Preparing content”, “Laying out pages”, “Rendering page X / Y”, “Assembling PDF”) together with the percentage.

## 2.2.0 — 2026-12-09

### Changed

- Release tags now publish to the npm `next` dist-tag and create a draft GitHub Release; a tested release is promoted to `latest` with the `promote` workflow (optionally gated by the `release` GitHub Environment).
- PDF pagination now flows content into per-page layouts instead of slicing one long raster image; message blocks, tables, code blocks and images are placed whole, and oversized blocks are scaled to fit until line-level splitting lands in the next step.
- Flow pagination waits for every image to load before measuring blocks, so messages with multiple images keep all of them instead of only the first.
- Consecutive images are grouped into a two-column grid (up to four per grid) so image-heavy messages flow across pages instead of being shrunk as one block.
- The dialog export button stays disabled until both the conversation list and the turn list finish loading.
- PDF export shows a visual progress bar with a percentage while generating, pinned in the dialog footer so it stays visible above long turn lists.

### Fixed

- PDF page cuts no longer split text lines when message cards have vertical borders: border pixels were making whitespace gaps look like content.
- Image page-break measurement falls back to the intrinsic image size when layout reports a zero height, keeping images whole across pages.

## 2.1.0 — 2026-12-08

### Changed

- PDF generation encodes each page slice to JPEG as it is cut and decodes one page at a time, instead of keeping every full-resolution page canvas in memory; long exports no longer risk tab OOM.
- PDF generation reports a percentage in the status line.
- Extraction no longer decodes or retains reasoning and tool payloads when those options are off.
- Print-view fallback now waits for the iframe to load and reports failure honestly instead of claiming the print dialog opened.
- Server-side request errors are localized in the Chinese UI.
- Remaining a11y work: modal background is inert/aria-hidden, the dialog is labelled by its heading, the cancel button shows a cancelling state, and the dialog no longer overflows the viewport.
- CI runs on Node 24 only (matching `engines`), release checks the coverage gate.
- Release workflow creates a draft GitHub Release first, publishes npm, then publishes the release, so a failed publish cannot leave a release without a package.
- README gained a compatibility matrix, FAQ and clarified the local-only/network wording.

## 2.0.1 — 2026-12-05

### Fixed

- The client bundle now registers itself under the package name `dsh-chat-export-kit`. DSH matches client modules by package name, so 2.0.0 installed from the marketplace loaded the host half but never mounted the session-header action.

## 2.0.0 — 2026-12-04

### Changed

- The npm package is now `dsh-chat-export-kit`; the name `dsh-chat-export` is owned by an unrelated project on npm. The repository, plugin id and module identifiers are unchanged.
- Published to npm and installable with `dsh plugin --profile web add dsh-chat-export-kit`.
- The release workflow publishes the npm package (with provenance) and still attaches the packed tarball to a GitHub Release.

## 1.9.0 — 2026-11-29

### Added

- `dsh-ui` blocks are rendered as real document elements (tables, charts, cards, steps, timelines, diffs and more) in HTML and PDF; unsupported block types fall back to a collapsible copy of their JSON source.
- Print-ready PDF layout: optional cover page (title, session id, export time, turn count), running header and `Page X of Y` footers.
- Image attachments are embedded into HTML and PDF exports (PNG/JPEG/WebP/GIF, up to 5 MB per image and 30 MB per export).
- “Include intermediate assistant messages” option; final reply per turn stays the default.
- Sensitive-data masking (on by default): API keys/tokens, password fields, local paths, emails, phone numbers, IPs and private-key blocks become type-labelled placeholders in every export format.
- `CHANGELOG.md`.

### Changed

- The session-header action is now a 28×28 icon button, matching the other header utilities.
- Node.js engine floor raised to `>=24.9.0`, matching DSH 0.2.2.
- README rebuilt around features and real limitations; install commands corrected to `dsh plugin --profile <name> add <spec>`.

### Fixed

- Cancel now aborts the build request instead of only stopping PDF rasterization.
- Dialog accessibility: live status announcements, a labelled conversation select, and `aria-pressed` on format buttons.
- Stale documentation claims about print dialogs, network access, and cancellation.

### Removed

- npm publishing from the release workflow; tags now produce a GitHub Release with the packed tarball instead.

## 1.8.0 — 2026-11-24

- Localized exported document labels to the DSH language (English / 简体中文).
- PDF generation in page chunks, canvas readback hints and cancel support.
