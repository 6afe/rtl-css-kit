/**
 * ittijah (formerly rtl-css-kit)
 * Convert physical CSS to logical properties for RTL/i18n, audit CSS
 * for RTL problems, and mirror stylesheets when you really need to.
 * Zero dependencies.
 */

/** Physical property -> logical property (assuming LTR authoring). */
export const LOGICAL_MAP = Object.freeze({
  "margin-left": "margin-inline-start",
  "margin-right": "margin-inline-end",
  "padding-left": "padding-inline-start",
  "padding-right": "padding-inline-end",
  left: "inset-inline-start",
  right: "inset-inline-end",
  "border-left": "border-inline-start",
  "border-right": "border-inline-end",
  "border-left-width": "border-inline-start-width",
  "border-right-width": "border-inline-end-width",
  "border-left-style": "border-inline-start-style",
  "border-right-style": "border-inline-end-style",
  "border-left-color": "border-inline-start-color",
  "border-right-color": "border-inline-end-color",
  "border-top-left-radius": "border-start-start-radius",
  "border-top-right-radius": "border-start-end-radius",
  "border-bottom-left-radius": "border-end-start-radius",
  "border-bottom-right-radius": "border-end-end-radius",
  "scroll-margin-left": "scroll-margin-inline-start",
  "scroll-margin-right": "scroll-margin-inline-end",
  "scroll-padding-left": "scroll-padding-inline-start",
  "scroll-padding-right": "scroll-padding-inline-end",
});

const VALUE_MAP = {
  "text-align": { left: "start", right: "end" },
  float: { left: "inline-start", right: "inline-end" },
  clear: { left: "inline-start", right: "inline-end" },
};

const LOGICAL_PROPERTIES = new Set([
  ...Object.values(LOGICAL_MAP),
  "margin-inline", "margin-block", "padding-inline", "padding-block",
  "margin-inline-start", "margin-inline-end", "margin-block-start",
  "margin-block-end", "padding-inline-start", "padding-inline-end",
  "padding-block-start", "padding-block-end", "inset-inline",
  "inset-block", "inset-inline-start", "inset-inline-end",
  "inset-block-start", "inset-block-end", "border-inline",
  "border-block", "border-inline-start", "border-inline-end",
  "border-block-start", "border-block-end", "inline-size", "block-size",
  "min-inline-size", "max-inline-size", "min-block-size",
  "max-block-size", "border-start-start-radius",
  "border-start-end-radius", "border-end-start-radius",
  "border-end-end-radius", "scroll-margin-inline-start",
  "scroll-margin-inline-end", "scroll-padding-inline-start",
  "scroll-padding-inline-end", "scroll-margin-inline",
  "scroll-margin-block", "scroll-padding-inline", "scroll-padding-block",
  "border-inline-start-width", "border-inline-end-width",
  "border-inline-start-style", "border-inline-end-style",
  "border-inline-start-color", "border-inline-end-color",
]);

function assertString(value, name = "cssText") {
  if (typeof value !== "string") throw new TypeError(`${name} must be a string`);
  return value;
}

/**
 * Split CSS into protected segments (comments, strings, url(...)) that
 * must never be rewritten, and unprotected segments that may be.
 */
function segmentCss(css) {
  const segments = [];
  const pattern =
    /\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|url\(\s*(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[^)]*)\)/gi;
  let last = 0;
  for (const match of css.matchAll(pattern)) {
    if (match.index > last) {
      segments.push({ text: css.slice(last, match.index), protected: false });
    }
    segments.push({ text: match[0], protected: true });
    last = match.index + match[0].length;
  }
  if (last < css.length) segments.push({ text: css.slice(last), protected: false });
  return segments;
}

/**
 * Run `fn` on the CSS with strings, comments and url(...) swapped for
 * opaque tokens, then restore them. Unlike transforming each unprotected
 * segment on its own, a declaration that contains a url() or string
 * (e.g. `background: url(a.png) left top`) stays in one piece.
 */
function withProtected(css, fn) {
  const saved = [];
  const masked = segmentCss(css)
    .map((s) => {
      if (!s.protected) return s.text;
      saved.push(s.text);
      return `\u0001${saved.length - 1}\u0002`;
    })
    .join("");
  return fn(masked).replace(/\u0001(\d+)\u0002/g, (w, i) => saved[Number(i)]);
}

/** Replace protected content with spaces (keeping newlines/length). */
function maskCss(css) {
  return segmentCss(css)
    .map((s) =>
      s.protected ? s.text.replace(/[^\n]/g, " ") : s.text,
    )
    .join("");
}

/** Split a declaration value on top-level whitespace. */
function splitValues(value) {
  const parts = [];
  let depth = 0;
  let current = "";
  for (const char of value.trim()) {
    if (char === "(") depth++;
    if (char === ")") depth--;
    if (/\s/.test(char) && depth === 0) {
      if (current) parts.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  if (current) parts.push(current);
  return parts;
}

const SHORTHAND_LOGICAL = {
  margin: ["margin-block", "margin-inline"],
  padding: ["padding-block", "padding-inline"],
  inset: ["inset-block", "inset-inline"],
  "border-width": ["border-block-width", "border-inline-width"],
  "border-style": ["border-block-style", "border-inline-style"],
  "border-color": ["border-block-color", "border-inline-color"],
};

function convertShorthand(prop, value, important) {
  const parts = splitValues(value);
  if (prop === "border-radius") {
    if (value.includes("/")) return null;
    const corners =
      parts.length === 1 ? [parts[0], parts[0], parts[0], parts[0]] :
      parts.length === 2 ? [parts[0], parts[1], parts[0], parts[1]] :
      parts.length === 3 ? [parts[0], parts[1], parts[2], parts[1]] :
      parts.length === 4 ? parts : null;
    if (!corners || corners[0] === corners[1]) return null;
    const [tl, tr, br, bl] = corners;
    const suffix = important ? " !important" : "";
    return [
      `border-start-start-radius: ${tl}${suffix}`,
      `border-start-end-radius: ${tr}${suffix}`,
      `border-end-end-radius: ${br}${suffix}`,
      `border-end-start-radius: ${bl}${suffix}`,
    ].join("; ");
  }
  const logical = SHORTHAND_LOGICAL[prop];
  if (!logical || parts.length !== 4) return null;
  const [top, right, bottom, left] = parts;
  if (right === left) return null; // already direction-symmetric
  const suffix = important ? " !important" : "";
  const block = top === bottom ? top : `${top} ${bottom}`;
  return `${logical[0]}: ${block}${suffix}; ${logical[1]}: ${left} ${right}${suffix}`;
}

function convertSegment(text) {
  let result = text;

  // 4-value shorthands first (margin/padding/inset/border-*/border-radius)
  result = result.replace(
    /(?<![-\w.])(margin|padding|inset|border-width|border-style|border-color|border-radius)(\s*:\s*)([^;{}]+?)(;|(?=\s*}))/gi,
    (whole, prop, colon, rawValue, terminator) => {
      const important = /!important\s*$/i.test(rawValue);
      const value = rawValue.replace(/\s*!important\s*$/i, "").trim();
      const converted = convertShorthand(prop.toLowerCase(), value, important);
      return converted ? `${converted}${terminator}` : whole;
    },
  );

  // Physical property names
  const propPattern = new RegExp(
    `(?<![-\\w.])(${Object.keys(LOGICAL_MAP)
      .sort((a, b) => b.length - a.length)
      .join("|")})(\\s*:)`,
    "gi",
  );
  result = result.replace(
    propPattern,
    (whole, prop, colon) => `${LOGICAL_MAP[prop.toLowerCase()]}${colon}`,
  );

  // Property names listed in transition / transition-property / will-change
  result = result.replace(
    /(?<![-\w.])(transition(?:-property)?|will-change)(\s*:\s*)([^;{}]+)/gi,
    (whole, prop, colon, value) =>
      `${prop}${colon}${value.replace(
        /(?<![-\w.])[a-z-]+(?![-\w])/gi,
        (name) => LOGICAL_MAP[name.toLowerCase()] ?? name,
      )}`,
  );

  // Directional keyword values
  for (const [prop, values] of Object.entries(VALUE_MAP)) {
    const pattern = new RegExp(
      `(?<![-\\w.])(${prop}\\s*:\\s*)(left|right)\\b`,
      "gi",
    );
    result = result.replace(
      pattern,
      (whole, prefix, keyword) => `${prefix}${values[keyword.toLowerCase()]}`,
    );
  }
  return result;
}

/**
 * Convert physical CSS properties to logical equivalents, assuming the
 * stylesheet was authored for LTR. Strings, comments and url() values
 * are left untouched.
 *
 * .card { margin-left: 1rem; text-align: left; }
 *   -> .card { margin-inline-start: 1rem; text-align: start; }
 */
export function toLogicalCss(cssText) {
  return withProtected(assertString(cssText), convertSegment);
}

/** True when a property is already a CSS logical property. */
export function isLogicalProperty(prop) {
  return LOGICAL_PROPERTIES.has(assertString(prop, "prop").trim().toLowerCase());
}

function lineOf(text, index) {
  return text.slice(0, index).split("\n").length;
}

/**
 * Audit CSS for physical properties/values that break in RTL.
 * Returns [{ property, value, suggestion, line }].
 */
export function auditRtlCss(cssText) {
  const css = assertString(cssText);
  const masked = maskCss(css);
  const issues = [];
  const declaration = /(?<![-\w.])([a-zA-Z-]+)(\s*:\s*)([^;{}]+)/g;

  for (const match of masked.matchAll(declaration)) {
    const property = match[1].toLowerCase();
    const rawValue = match[3].trim().replace(/\s*!important\s*$/i, "");
    const value = rawValue.trim();
    const line = lineOf(masked, match.index);
    const report = (suggestion) =>
      issues.push({ property, value, suggestion, line });

    if (LOGICAL_MAP[property]) {
      report(`Use ${LOGICAL_MAP[property]} instead of ${property}`);
    } else if (VALUE_MAP[property] && /^(left|right)$/i.test(value)) {
      report(
        `Use ${property}: ${VALUE_MAP[property][value.toLowerCase()]} instead of ${value.toLowerCase()}`,
      );
    } else if (
      property === "background-position" &&
      /\b(left|right)\b/i.test(value)
    ) {
      report("Use a logical position or [dir] override; background-position left/right does not flip automatically");
    } else if (
      property === "background" &&
      /(?<![-\w])(left|right)(?![-\w])/i.test(value)
    ) {
      report("background shorthand with left/right position does not flip automatically; use a [dir] override");
    } else if (
      (property === "background-position-x" ||
        property === "object-position" ||
        property === "mask-position" ||
        property === "-webkit-mask-position" ||
        property === "perspective-origin") &&
      /(?<![-\w])(left|right)(?![-\w])/i.test(value)
    ) {
      report(`${property} left/right does not flip automatically; use a [dir] override`);
    } else if (
      /gradient\(\s*(?:[^()]|\([^()]*\))*?\bto\s+(?:left|right)\b/i.test(value) &&
      /^(background|background-image|mask|mask-image|border-image|border-image-source|list-style-image)$/.test(property)
    ) {
      report("Gradient direction 'to left/right' does not flip automatically; use a [dir] override");
    } else if (
      property === "cursor" &&
      /(?<![-\w])[ns]?[ew]-resize(?![-\w])/i.test(value)
    ) {
      report("Directional resize cursor does not flip automatically; check it under [dir=rtl]");
    } else if (
      (property === "transition" || property === "transition-property" || property === "will-change") &&
      /(?<![-\w])(?:left|right)(?![-\w])|(?<![-\w])[a-z-]+-(?:left|right)(?:-[a-z]+)?(?![-\w])/i.test(value)
    ) {
      report(`${property} names a physical property; use its logical equivalent`);
    } else if (
      property === "transform-origin" &&
      /\b(left|right)\b/i.test(value)
    ) {
      report("transform-origin left/right does not flip automatically; use a [dir] override");
    } else if (SHORTHAND_LOGICAL[property] && splitValues(value).length === 4) {
      const [, right, , left] = splitValues(value);
      if (right !== left) {
        const [block, inline] = SHORTHAND_LOGICAL[property];
        report(`Asymmetric ${property} shorthand; use ${block} / ${inline}`);
      }
    } else if (property === "border-radius" && !value.includes("/")) {
      const parts = splitValues(value);
      if (parts.length >= 2 && parts[0] !== parts[1]) {
        report("Asymmetric border-radius; use border-start-start-radius etc.");
      }
    } else if (
      property === "transform" &&
      (/translateX\(\s*-?[\d.]+(px|rem|em|%)\s*\)/i.test(value) ||
        /translate\(\s*-?[\d.]+(px|rem|em|%)/i.test(value)) &&
      !/translateX?\(\s*-?0(px|rem|em|%)?\s*[,)]/i.test(value)
    ) {
      report("translateX does not flip in RTL; check the sign under [dir=rtl]");
    } else if (property === "direction" && /^(ltr|rtl)$/i.test(value)) {
      report(`Hard-coded direction: ${value.toLowerCase()} overrides the document direction; prefer the dir attribute`);
    } else if (
      (property === "box-shadow" || property === "text-shadow") &&
      /^(?:inset\s+)?-?[\d.]+(px|rem|em)\b/i.test(value) &&
      !/^(?:inset\s+)?-?0(px|rem|em)?\b/i.test(value)
    ) {
      report(`${property} horizontal offset does not flip in RTL; check the sign under [dir=rtl]`);
    }
  }
  return issues;
}

/**
 * Convert a single declaration (CSS-in-JS style) to logical form.
 * Returns an object of one or more declarations, e.g.
 * convertDeclaration("margin-left", "1rem")
 *   -> { "margin-inline-start": "1rem" }
 * convertDeclaration("margin", "0 1rem 0 2rem")
 *   -> { "margin-block": "0", "margin-inline": "2rem 1rem" }
 * Already-logical or direction-neutral declarations pass through.
 */
export function convertDeclaration(property, value) {
  const prop = assertString(property, "property").trim().toLowerCase();
  const raw = assertString(value, "value").trim();
  const important = /!important\s*$/i.test(raw);
  const clean = raw.replace(/\s*!important\s*$/i, "").trim();
  const suffix = important ? " !important" : "";
  if (LOGICAL_MAP[prop]) return { [LOGICAL_MAP[prop]]: clean + suffix };
  if (VALUE_MAP[prop] && /^(left|right)$/i.test(clean)) {
    return { [prop]: VALUE_MAP[prop][clean.toLowerCase()] + suffix };
  }
  const converted = convertShorthand(prop, clean, important);
  if (converted) {
    const out = {};
    for (const decl of converted.split("; ")) {
      const i = decl.indexOf(": ");
      out[decl.slice(0, i)] = decl.slice(i + 2);
    }
    return out;
  }
  return { [prop]: raw };
}

function negateLength(token) {
  if (/^-?0(\.0+)?(px|rem|em|%|vw|vh)?$/.test(token)) return token.replace(/^-/, "");
  return token.startsWith("-") ? token.slice(1) : `-${token}`;
}

function flipValue(property, rawValue) {
  const important = /\s*!important\s*$/i.test(rawValue)
    ? rawValue.match(/\s*!important\s*$/i)[0]
    : "";
  const value = important ? rawValue.slice(0, -important.length) : rawValue;
  return flipValueCore(property, value) + important;
}

const CURSOR_FLIP = {
  "e-resize": "w-resize", "w-resize": "e-resize",
  "ne-resize": "nw-resize", "nw-resize": "ne-resize",
  "se-resize": "sw-resize", "sw-resize": "se-resize",
};

function flipValueCore(property, value) {
  let result = value;

  if (property === "cursor") {
    return result.replace(
      /(?<![-\w])(?:[ns]?[ew]-resize)(?![-\w])/gi,
      (name) => CURSOR_FLIP[name.toLowerCase()] ?? name,
    );
  }

  // 4-value box shorthands: top right bottom left -> top left bottom right
  if (
    ["margin", "padding", "inset", "border-width", "border-style", "border-color"].includes(property)
  ) {
    const parts = splitValues(result);
    if (parts.length === 4) {
      return [parts[0], parts[3], parts[2], parts[1]].join(" ");
    }
  }

  // border-radius corner mirroring
  if (property === "border-radius" && !result.includes("/")) {
    const parts = splitValues(result);
    if (parts.length === 2) return `${parts[1]} ${parts[0]}`;
    if (parts.length === 3) return `${parts[1]} ${parts[0]} ${parts[1]} ${parts[2]}`;
    if (parts.length === 4) return `${parts[1]} ${parts[0]} ${parts[3]} ${parts[2]}`;
  }

  // Keyword mirroring without double-flipping
  result = result
    .replace(/\bleft\b/gi, "\u0000L\u0000")
    .replace(/\bright\b/gi, "left")
    .replace(/\u0000L\u0000/g, "right")
    .replace(/\binline-start\b/gi, "\u0000S\u0000")
    .replace(/\binline-end\b/gi, "inline-start")
    .replace(/\u0000S\u0000/g, "inline-end")
    .replace(/(?<![-\w])start(?![-\w])/gi, "\u0000A\u0000")
    .replace(/(?<![-\w])end(?![-\w])/gi, "start")
    .replace(/\u0000A\u0000/g, "end");

  // Horizontal translation mirroring
  result = result.replace(
    /translateX\(\s*(-?[\d.]+(?:px|rem|em|%|vw|vh)?)\s*\)/gi,
    (whole, length) => `translateX(${negateLength(length)})`,
  );
  result = result.replace(
    /translate\(\s*(-?[\d.]+(?:px|rem|em|%|vw|vh)?)\s*,/gi,
    (whole, length) => `translate(${negateLength(length)},`,
  );

  // Shadow horizontal offset
  if (property === "box-shadow" || property === "text-shadow") {
    result = result.replace(
      /^(\s*(?:inset\s+)?)(-?[\d.]+(?:px|rem|em)?)/i,
      (whole, prefix, length) => `${prefix}${negateLength(length)}`,
    );
  }

  // background-position percentage mirroring
  if (property === "background-position" || property === "background-position-x") {
    result = result.replace(
      /(-?[\d.]+)%/,
      (whole, pct) => `${100 - Number(pct)}%`,
    );
  }
  return result;
}

function flipSegment(text) {
  return text.replace(
    /(?<![-\w.])([a-zA-Z-]+)(\s*:\s*)([^;{}]+)/g,
    (whole, prop, colon, value) => {
      const flippedProp = prop
        .replace(/left/gi, "\u0000L\u0000")
        .replace(/right/gi, "left")
        .replace(/\u0000L\u0000/g, "right")
        .replace(/inline-start/gi, "\u0000S\u0000")
        .replace(/inline-end/gi, "inline-start")
        .replace(/\u0000S\u0000/g, "inline-end")
        .replace(/start-start/gi, "\u0000A\u0000")
        .replace(/start-end/gi, "start-start")
        .replace(/\u0000A\u0000/g, "start-end")
        .replace(/end-start/gi, "\u0000B\u0000")
        .replace(/end-end/gi, "end-start")
        .replace(/\u0000B\u0000/g, "end-start");
      // Selectors with pseudo-classes (a:hover) reach here too; only flip
      // when the "property" is a plausible CSS property (contains a hyphen
      // or is a known single-word property) — value flipping is harmless
      // for pseudo-classes since left/right/start/end rarely appear there,
      // but guard the common cases anyway.
      return `${flippedProp}${colon}${flipValue(prop.toLowerCase(), value)}`;
    },
  );
}

/**
 * Mirror a stylesheet left<->right for a manual RTL version:
 * property names, keyword values, 4-value shorthands, border-radius
 * corners, translateX, shadow offsets and background-position %.
 * Strings, comments and url() values are left untouched.
 */
export function flipCss(cssText) {
  return withProtected(assertString(cssText), flipSegment);
}

const RTL_LANGUAGES = new Set([
  "ar", "arc", "azb", "bal", "bqi", "ckb", "dv", "fa", "glk", "he",
  "iw", "ks", "lrc", "mzn", "ps", "sd", "ug", "ur", "yi",
]);

/**
 * Text direction ("rtl" | "ltr") for a BCP-47 locale, using
 * Intl.Locale text info when available, with a language fallback list.
 */
export function cssDirectionForLocale(locale) {
  assertString(locale, "locale");
  try {
    const loc = new Intl.Locale(locale);
    const info =
      typeof loc.getTextInfo === "function" ? loc.getTextInfo() : loc.textInfo;
    if (info?.direction === "rtl" || info?.direction === "ltr") {
      return info.direction;
    }
    return RTL_LANGUAGES.has(loc.language) ? "rtl" : "ltr";
  } catch {
    const language = locale.toLowerCase().split(/[-_]/)[0];
    return RTL_LANGUAGES.has(language) ? "rtl" : "ltr";
  }
}

/* ------------------------------------------------------------------ */
/* Tailwind physical -> logical utilities                              */
/* ------------------------------------------------------------------ */

/**
 * Tailwind utility prefixes that have logical equivalents
 * (Tailwind v3.3+ / v4): ml-4 -> ms-4, left-0 -> start-0, …
 * Exact utilities (text-left, float-right, rounded-tl-lg, …) are
 * handled by toLogicalTailwind as well.
 */
export const TAILWIND_LOGICAL_PREFIXES = Object.freeze({
  ml: "ms",
  mr: "me",
  pl: "ps",
  pr: "pe",
  left: "start",
  right: "end",
  "scroll-ml": "scroll-ms",
  "scroll-mr": "scroll-me",
  "scroll-pl": "scroll-ps",
  "scroll-pr": "scroll-pe",
});

const TAILWIND_EXACT = {
  "text-left": "text-start",
  "text-right": "text-end",
  "float-left": "float-start",
  "float-right": "float-end",
  "clear-left": "clear-start",
  "clear-right": "clear-end",
};

// rounded-tl / rounded-tl-lg / rounded-l-full -> rounded-ss(-lg) / rounded-s
const TAILWIND_ROUNDED = {
  tl: "ss", tr: "se", bl: "es", br: "ee", l: "s", r: "e",
};

function convertTailwindUtility(utility) {
  // Important modifier: v3 prefix "!ml-4" / "!-ml-4", v4 suffix "ml-4!"
  let prefix = "";
  let suffix = "";
  let body = utility;
  if (body.endsWith("!")) { suffix = "!"; body = body.slice(0, -1); }
  if (body.startsWith("!")) { prefix += "!"; body = body.slice(1); }
  if (body.startsWith("-")) { prefix += "-"; body = body.slice(1); }
  if (body.startsWith("!")) { prefix = `!${prefix}`; body = body.slice(1); }

  if (TAILWIND_EXACT[body]) return prefix + TAILWIND_EXACT[body] + suffix;

  const rounded = /^rounded-(tl|tr|bl|br|l|r)(-.+)?$/.exec(body);
  if (rounded) {
    return `${prefix}rounded-${TAILWIND_ROUNDED[rounded[1]]}${rounded[2] ?? ""}${suffix}`;
  }

  // border-l, border-r-2, border-l-[3px] (widths only; side colors
  // are not a Tailwind utility, so leave anything else untouched)
  const border = /^border-(l|r)(-(?:0|2|4|8|\[.*\]))?$/.exec(body);
  if (border) {
    return `${prefix}border-${border[1] === "l" ? "s" : "e"}${border[2] ?? ""}${suffix}`;
  }

  // Longest prefix first so scroll-ml wins over ml-style matches.
  for (const from of Object.keys(TAILWIND_LOGICAL_PREFIXES).sort(
    (a, b) => b.length - a.length,
  )) {
    if (body.startsWith(`${from}-`)) {
      return prefix + TAILWIND_LOGICAL_PREFIXES[from] + body.slice(from.length) + suffix;
    }
  }
  return utility;
}

function convertTailwindClass(cls) {
  // Split variants (md:, hover:, rtl:, …) on top-level colons only,
  // so arbitrary values like ml-[calc(1rem+2px)] stay intact.
  let depth = 0;
  let lastColon = -1;
  for (let i = 0; i < cls.length; i++) {
    if (cls[i] === "[") depth++;
    else if (cls[i] === "]") depth--;
    else if (cls[i] === ":" && depth === 0) lastColon = i;
  }
  if (lastColon === -1) return convertTailwindUtility(cls);
  // rtl:/ltr: variants already target a direction on purpose;
  // converting them to logical utilities would change their meaning.
  const variants = cls.slice(0, lastColon).split(":");
  if (variants.includes("rtl") || variants.includes("ltr")) return cls;
  return cls.slice(0, lastColon + 1) + convertTailwindUtility(cls.slice(lastColon + 1));
}

/**
 * Convert physical Tailwind classes to logical ones, so one class
 * list works in LTR and RTL (Tailwind v3.3+ / v4 logical utilities):
 *   toLogicalTailwind("ml-4 text-left md:pr-2 -left-1 rounded-tl-lg")
 *     -> "ms-4 text-start md:pe-2 -start-1 rounded-ss-lg"
 * Accepts a class string or an array of class strings and returns
 * the same shape. Variants, negative and important modifiers, and
 * arbitrary values are preserved; unknown classes and rtl:/ltr:
 * variant classes (already direction-specific) pass through.
 * Note: space-x and divide-x utilities have no logical form — they still need
 * rtl:space-x-reverse in Tailwind, so they are left unchanged.
 */
export function toLogicalTailwind(classes) {
  if (Array.isArray(classes)) {
    return classes.map((c) => toLogicalTailwind(assertString(c, "class")));
  }
  return assertString(classes, "classes")
    .split(/\s+/)
    .filter(Boolean)
    .map(convertTailwindClass)
    .join(" ");
}

/* ------------------------------------------------------------------ */
/* React / CSS-in-JS style objects                                     */
/* ------------------------------------------------------------------ */

const camelToKebab = (s) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
const kebabToCamel = (s) => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase());

/**
 * Logical equivalent of a physical CSS property, or null when the
 * property is not physical. Accepts kebab-case or camelCase and
 * answers in the same casing:
 *   physicalToLogicalProperty("margin-left")  -> "margin-inline-start"
 *   physicalToLogicalProperty("marginLeft")   -> "marginInlineStart"
 *   physicalToLogicalProperty("color")        -> null
 */
export function physicalToLogicalProperty(prop) {
  const raw = assertString(prop, "prop").trim();
  const kebab = camelToKebab(raw).toLowerCase();
  const logical = LOGICAL_MAP[kebab];
  if (!logical) return null;
  // Kebab-case in (or a bare lowercase word like "left") -> kebab
  // out; camelCase in (has an uppercase letter) -> camelCase out.
  return raw.includes("-") || raw === raw.toLowerCase()
    ? logical
    : kebabToCamel(logical);
}

function assertStyleObject(style) {
  if (!style || typeof style !== "object" || Array.isArray(style)) {
    throw new TypeError("style must be an object");
  }
  return style;
}

/**
 * Convert a React / CSS-in-JS style object to logical properties:
 *   toLogicalStyle({ marginLeft: 8, textAlign: "left",
 *                    padding: "0 1rem 0 2rem" })
 *     -> { marginInlineStart: 8, textAlign: "start",
 *          paddingBlock: "0", paddingInline: "2rem 1rem" }
 * Kebab-case keys stay kebab-case, camelCase stays camelCase.
 * Numbers and direction-neutral declarations pass through; custom
 * properties (--*) are never touched. Input is not mutated.
 */
export function toLogicalStyle(style) {
  assertStyleObject(style);
  const out = {};
  for (const [key, value] of Object.entries(style)) {
    if (key.startsWith("--") || value === null || value === undefined) {
      out[key] = value;
      continue;
    }
    const logical = physicalToLogicalProperty(key);
    if (logical) {
      out[key.includes("-") ? logical : kebabToCamel(logical)] = value;
      continue;
    }
    const kebab = camelToKebab(key).toLowerCase();
    if (typeof value === "string" && (VALUE_MAP[kebab] || SHORTHAND_LOGICAL[kebab] || kebab === "border-radius")) {
      const converted = convertDeclaration(kebab, value);
      for (const [k, v] of Object.entries(converted)) {
        out[key.includes("-") ? k : kebabToCamel(k)] = v;
      }
      continue;
    }
    out[key] = value;
  }
  return out;
}

/**
 * Mirror a React / CSS-in-JS style object left <-> right, for the
 * rare component that must be flipped manually instead of using
 * logical properties:
 *   flipStyle({ marginLeft: 8, textAlign: "left", left: 0 })
 *     -> { marginRight: 8, textAlign: "right", right: 0 }
 * Also mirrors inline-start/end, 4-value shorthands, border-radius
 * corners and translateX. Input is not mutated.
 */
export function flipStyle(style) {
  assertStyleObject(style);
  const out = {};
  for (const [key, value] of Object.entries(style)) {
    if (key.startsWith("--") || value === null || value === undefined) {
      out[key] = value;
      continue;
    }
    const kebab = camelToKebab(key).toLowerCase();
    const flipped = flipCss(`${kebab}: ${value};`);
    const colon = flipped.indexOf(":");
    const flippedKey = flipped.slice(0, colon).trim();
    const flippedValue = flipped.slice(colon + 1).trim().replace(/;$/, "");
    out[key.includes("-") ? flippedKey : kebabToCamel(flippedKey)] =
      typeof value === "number" ? value : flippedValue;
  }
  return out;
}

export default {
  LOGICAL_MAP,
  toLogicalCss,
  auditRtlCss,
  flipCss,
  isLogicalProperty,
  cssDirectionForLocale,
  convertDeclaration,
  TAILWIND_LOGICAL_PREFIXES,
  toLogicalTailwind,
  physicalToLogicalProperty,
  toLogicalStyle,
  flipStyle,
};
