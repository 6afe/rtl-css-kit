# Changelog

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
