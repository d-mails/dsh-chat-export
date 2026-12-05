# Changelog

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
