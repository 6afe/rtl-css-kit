# rtl-css-kit

Dependency-free CSS tools for RTL and i18n: convert physical properties
to logical properties, audit a stylesheet for RTL problems, and mirror
CSS left ↔ right when you maintain a manual RTL stylesheet.

Logical properties (`margin-inline-start`, `inset-inline-end`,
`text-align: start`) follow the document direction automatically, so
one stylesheet serves both LTR and RTL locales — no flipped copy.

## Install

```bash
npm install rtl-css-kit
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
  from "rtl-css-kit";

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

Conversion assumes the input was authored for LTR (`left` = inline-start).

## CLI

```bash
npx rtl-css-kit convert styles.css > styles.logical.css
npx rtl-css-kit audit styles.css     # exit code 1 when issues are found
npx rtl-css-kit flip styles.css > styles.rtl.css
cat styles.css | npx rtl-css-kit convert -
```

## Demo

Serve the folder (`npx serve .`) and open `examples/demo.html` to paste
CSS and see the converted output plus the audit report live.

## Development

```bash
npm test   # node --test, no dependencies to install
```

## License

[MIT](LICENSE)

## What's new in 1.1.0

`scroll-margin-*`/`scroll-padding-*` convert to logical properties,
`convertDeclaration("margin-left", "1rem")` converts single
CSS-in-JS declarations, and the audit also flags `translate(...)`
offsets, hard-coded `direction`, and shadow horizontal offsets.
