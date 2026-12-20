# Changelog

## Unreleased

- **Fix:** CLI `--version`/`-v` now prints the package version and exits 0 (previously rejected, printed help, or reported a stale version); guarded by `test/cli-version.test.*`.

## 1.3.0

- Fix: `flipCss` no longer swaps `flex-start`/`flex-end` (they are
  already direction-aware); only bare `start`/`end` are mirrored.
- Fix: `flipCss` mirrors 4-value shorthands that carry `!important`.
- Fix: declarations that contain `url()` or a string, such as
  `background: url(a.png) left top`, are now converted/mirrored as a
  whole instead of being skipped.
- `flipCss` also mirrors `cursor` resize directions and
  `background-position-x` percentages.
- `toLogicalCss` converts physical property names listed in
  `transition`, `transition-property` and `will-change`.
- `auditRtlCss` now also flags the `background` shorthand with
  left/right, `background-position-x`, `object-position`,
  `mask-position`, `perspective-origin`, `to left/right` gradients,
  directional resize cursors, and physical names in
  `transition`/`will-change`.
- CLI: `audit` accepts several files and `--json`.
- Tests: CLI tests now work in folders whose path contains spaces.

## 1.2.0

- **Renamed:** `rtl-css-kit` is now **ittijah** (اتجاه,
  "direction"). Install/import `ittijah`; the `ittijah` CLI is
  new and the old `rtl-css-kit` command remains as an alias. The
  GitHub repository keeps its original name.
- New: `toLogicalTailwind` (physical Tailwind classes to logical
  ones, variants/negatives/arbitrary values preserved),
  `toLogicalStyle` and `flipStyle` for React/CSS-in-JS style
  objects, and `physicalToLogicalProperty`.
- CLI: new `tailwind` command.

## 1.1.0

- `scroll-margin-left/right` and `scroll-padding-left/right` now
  convert to their logical equivalents (and audit catches them).
- New `convertDeclaration(property, value)` for CSS-in-JS single
  declarations, including shorthand expansion.
- Audit also flags `translate(...)` horizontal offsets, hard-coded
  `direction: ltr/rtl`, and non-zero shadow horizontal offsets.
- CLI: `--help` exits 0; `--version` flag added.

## 1.0.0

- `toLogicalCss`: convert physical properties (margin/padding/border
  sides, `left`/`right`, corner radii, `text-align`/`float`/`clear`
  keywords, asymmetric 4-value shorthands) to logical equivalents.
  Strings, comments and `url(...)` values are preserved.
- `auditRtlCss`: report RTL-breaking physical properties and values
  with line numbers and suggestions.
- `flipCss`: mirror a stylesheet left <-> right, including shorthands,
  radius corners, `translateX`, shadow offsets and
  `background-position` percentages.
- `isLogicalProperty`, `LOGICAL_MAP`, `cssDirectionForLocale`.
- CLI: `rtl-css-kit convert|audit|flip <file|->` (audit exits 1 on
  issues).
- TypeScript types, browser demo, English and Arabic READMEs.
