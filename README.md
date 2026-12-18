# 🧭 ittijah

> **ittijah** (اتجاه — "direction", the thing logical CSS follows)
> is the new name of **rtl-css-kit**. Same library, sharper name:
> install `ittijah` instead of `rtl-css-kit`, and import from
> `"ittijah"`. The old `rtl-css-kit` CLI command still works as
> an alias.

Dependency-free CSS tools for RTL and i18n: convert physical properties
to logical properties, audit a stylesheet for RTL problems, and mirror
CSS left ↔ right when you maintain a manual RTL stylesheet.

Logical properties (`margin-inline-start`, `inset-inline-end`,
`text-align: start`) follow the document direction automatically, so
one stylesheet serves both LTR and RTL locales — no flipped copy.

## Install

```bash
npm install ittijah
```

## Before / after

```css
/* before: breaks in RTL */
.card {
  margin-left: 1rem;
  padding: 0.5rem 1rem 0.5rem 2rem;
  border-left: 3px solid teal;
  text-align: left;
  float: right;
}
```

```css
/* after toLogicalCss(): works in both directions */
.card {
  margin-inline-start: 1rem;
  padding-block: 0.5rem;
  padding-inline: 2rem 1rem;
  border-inline-start: 3px solid teal;
  text-align: start;
  float: inline-end;
}
```

## Usage

```js
import { toLogicalCss, auditRtlCss, flipCss, cssDirectionForLocale }
  from "ittijah";

const css = ".card { margin-left: 1rem; text-align: left; }";
toLogicalCss(css);   // physical -> logical (LTR-authored input)
auditRtlCss(css);    // [{ property, value, suggestion, line }, ...]
flipCss(css);        // mirror left <-> right for a manual RTL sheet
cssDirectionForLocale("ar-SA"); // "rtl"
cssDirectionForLocale("en-US"); // "ltr"
```

Strings, comments and `url(...)` values are never rewritten.

## API

| Function | Description |
| --- | --- |
| `toLogicalCss(css)` | Convert margin/padding/border sides, `left`/`right`, corner radii, `text-align`/`float`/`clear` keywords, and asymmetric 4-value shorthands to logical equivalents |
| `auditRtlCss(css)` | Report physical properties/values that break in RTL, with line numbers and suggestions |
| `flipCss(css)` | Mirror a stylesheet: property names, keyword values, shorthands, radius corners, `translateX`, shadow offsets, `background-position` % |
| `isLogicalProperty(prop)` | Whether a property is already logical |
| `LOGICAL_MAP` | The physical → logical property map |
| `convertDeclaration(prop, value)` | Convert one CSS-in-JS declaration to logical form |
| `cssDirectionForLocale(locale)` | `"rtl"` / `"ltr"` via `Intl.Locale` with a language fallback |
| `toLogicalTailwind(classes)` | Physical Tailwind classes → logical: `ml-4 text-left md:pr-2` → `ms-4 text-start md:pe-2` (string or array) |
| `toLogicalStyle(style)` | React/CSS-in-JS style object → logical properties (`marginLeft` → `marginInlineStart`) |
| `flipStyle(style)` | Mirror a style object left ↔ right |
| `physicalToLogicalProperty(prop)` | One property, kebab or camelCase, or `null` when not physical |

Conversion assumes the input was authored for LTR (`left` = inline-start).

## CLI

```bash
npx ittijah convert styles.css > styles.logical.css
npx ittijah audit styles.css     # exit code 1 when issues are found
npx ittijah audit --json a.css b.css   # several files, machine-readable
npx ittijah flip styles.css > styles.rtl.css
cat styles.css | npx ittijah convert -
echo "ml-4 text-left" | npx ittijah tailwind -
```

The former `rtl-css-kit` command name is kept as an alias.

## Demo

Serve the folder (`npx serve .`) and open `examples/demo.html` to paste
CSS and see the converted output plus the audit report live.

## Development

```bash
npm test   # node --test, no dependencies to install
```

## License

[MIT](LICENSE)

## What's new in 1.2.0

**Renamed:** `rtl-css-kit` is now **ittijah** (اتجاه,
"direction"). Update your install/import to `ittijah`; the
`ittijah` CLI is new, with `rtl-css-kit` kept as a command alias.

New: `toLogicalTailwind()` converts physical Tailwind classes to
logical ones (`ml-4` → `ms-4`, `text-left` → `text-start`,
variants/negatives/arbitrary values preserved; `rtl:`/`ltr:`
classes untouched), `toLogicalStyle()` / `flipStyle()` do the
same for React style objects, and `physicalToLogicalProperty()`
maps a single property. CLI: new `tailwind` command.
