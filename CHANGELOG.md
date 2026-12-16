# Changelog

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
