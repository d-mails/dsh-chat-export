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

Export the current conversation — or any historical session — to **Markdown / HTML / PDF**. Everything runs locally in your browser; nothing is uploaded.

## Screenshots

<img src="https://raw.githubusercontent.com/d-mails/dsh-chat-export/main/assets/screenshot-1.png" width="480" alt="Export icon in the DSH session header, highlighted by an arrow">

*The export icon in the session header (highlighted).*

<img src="https://raw.githubusercontent.com/d-mails/dsh-chat-export/main/assets/screenshot-2.png" width="720" alt="Export dialog with conversation, format and content options">

*Pick any conversation, format, content options and turns.*

<img src="https://raw.githubusercontent.com/d-mails/dsh-chat-export/main/assets/screenshot-3.png" width="720" alt="Exported PDF with cover page and page numbers">

*PDF output with a cover page, running header and page numbers.*

<img src="https://raw.githubusercontent.com/d-mails/dsh-chat-export/main/assets/screenshot-4.png" width="720" alt="Exported HTML page">

*HTML output keeps the same styling as a self-contained page.*

## Features

- **Pick any conversation**: the export icon in the session header opens a dialog; it defaults to the current session and lets you choose any other session from a dropdown.
- **Three formats**: Markdown, HTML (a self-contained styled page), and PDF (rasterized in the browser, CJK-friendly, print-ready).
- **dsh-ui aware**: DSH's interactive `dsh-ui` blocks (tables, charts, cards, steps, timelines, diffs and more) are rendered as real document elements in HTML and PDF instead of being flattened or dropped; unsupported block types fall back to a collapsible copy of their source.
- **Print-ready PDF**: an optional cover page with the conversation title, session id, export time and turn count, plus a running header and `Page X of Y` footers on every page.
- **Image attachments**: images referenced by the conversation are embedded into HTML and PDF (up to 5 MB per image and 30 MB per export); larger images stay as readable labels.
- **Thinking optional**: reasoning is skipped by default; enable “Include thinking” to export it in collapsible blocks.
- **Tool calls optional**: tool calls and results are skipped by default; enable “Include tool calls” to export each call’s arguments and result (long results are truncated).
- **Intermediate steps optional**: by default each turn exports only its final assistant reply; enable “Include intermediate assistant messages” to keep every assistant step of the turn.
- **Privacy masking**: by default, API keys/tokens, password fields, local paths, email addresses, phone numbers, IP addresses and private-key blocks are replaced with type labels (`[API_KEY]`, `[PATH]`, …) in every format. The conversation title is left untouched, and the source session is never modified.
- **Turn selection**: lists every Q&A turn, all selected by default; tick/untick individual turns or select all/clear.
- **Ignore the questioner**: option to export only assistant replies, dropping user prompts (composable with thinking/tools).
- **Local-only security**: the plugin reads `sessionQuery` through same-origin host routes; data moves only between the local host process and the local browser.
- **Bilingual UI**: follows the DSH locale — English and 简体中文, for both the interface and the exported labels.

## Install

Requires DeepSeek Harness Web (desktop app or `dsh web`) and Node.js ≥ 24.9 (the Node floor of DSH 0.2.2).

From npm:

```bash
dsh plugin --profile web add dsh-chat-export-kit
```

From GitHub (source install):

```bash
dsh plugin --profile web add github:d-mails/dsh-chat-export
```

From a local checkout:

```bash
dsh plugin --profile web add ./dsh-chat-export
```

Restart `dsh web` (or reopen DSH) after installing; the export icon appears at the right of the session header.

## Usage

1. Open any conversation and click the **export icon** (downward arrow) in the header.
2. Choose the conversation and format; toggle “Include thinking”, “Include tool calls”, “Include intermediate assistant messages” and “Ignore questioner content” as needed.
3. Untick the turns you do not want (all are selected by default).
4. Click **Export**; the browser downloads `<title>--<short-session-id>.<md|html|pdf>`.

## Compatibility

| DSH | Platform | Status |
| --- | --- | --- |
| 0.2.2-rc.5 | Web (desktop app / `dsh web`) | tested |
| older 0.2.x | Web | not verified; `sessionQuery` / `webServer` shapes may differ |

Requires Node.js ≥ 24.9 (the Node floor of DSH 0.2.2). DSH evolves quickly and plugin APIs may change. If the plugin breaks after a DSH upgrade, check the current `sessionQuery` / `webServer` contracts.

## Notes and limitations

- PDF export lays content out into fixed-height pages and renders each page to an image before assembling the PDF. Message blocks, images, tables and code blocks are placed whole; consecutive images use a two-column grid, and only a single element taller than a page is scaled down. Because pages are images, PDF text is **not selectable/searchable** and files are larger; generation time grows with conversation length (long chats can be dozens of pages). A Cancel button aborts the request and the rasterization, and the status line shows a percentage.
- If the environment cannot generate the PDF directly (or the conversation is too long), it opens a print view so you can “Save as PDF”; if the print view itself cannot open, it downloads HTML instead.
- Only human messages and each turn’s final assistant reply are exported by default; intermediate assistant steps are available through the “Include intermediate assistant messages” option.
- Image attachments are embedded as data URIs, limited to PNG/JPEG/WebP/GIF up to 5 MB each and 30 MB per export; other files and oversized images are represented as readable labels (name, dimensions, size).
- `dsh-ui` block types that cannot be rendered as document markup (Mermaid, SVG, 3D scenes, unknown types) fall back to a collapsed copy of their JSON source.
- The Markdown converter does not support math, deeply nested lists, or other advanced syntax.
- The session list shows at most 300 sessions and excludes subagent sessions.
- “Ignore questioner content” is a global toggle, not a per-turn option.

## Privacy

Export is fully local: the plugin makes no outbound internet requests, writes no remote storage, and has no telemetry. Conversation content moves only between the local host process and the local browser that requested it, over same-origin routes.

## FAQ

- **The export button disappeared after upgrading.** 2.0.0 registered its client bundle under the old module id; install 2.0.1 or newer.
- **Why does the marketplace show a “network” capability?** The plugin calls only its own same-origin host routes on the local machine; it makes no outbound internet requests and has no telemetry.
- **Why are the marketplace version and download count stale?** The catalog rebuilds daily, and npm download totals appear 24–72 hours after the first downloads.
- **How can I try a new release early?** Release tags publish to npm’s `next` tag first: `dsh plugin --profile <name> add dsh-chat-export-kit@next`. Stable releases are promoted to `latest` after verification.
- **Can I search text in the PDF?** No — PDF pages are rendered images. Use HTML or Markdown when text search matters.
- **Why is an attachment missing?** Only PNG/JPEG/WebP/GIF up to 5 MB each and 30 MB per export are embedded; other files are shown as readable labels.

## Development

Zero runtime dependencies, pure ESM. Host code lives in `index.js` and `src/`; the browser half is `client.js`.

```bash
node --test test/core.test.js test/client.test.js test/handlers.test.js test/features.test.js
```

## License

[MIT](LICENSE)
