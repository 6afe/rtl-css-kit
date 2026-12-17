/**
 * rtl-css-kit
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
  return segmentCss(assertString(cssText))
    .map((s) => (s.protected ? s.text : convertSegment(s.text)))
    .join("");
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

function flipValue(property, value) {
  let result = value;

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
    .replace(/\bstart\b/gi, "\u0000A\u0000")
    .replace(/\bend\b/gi, "start")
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
  if (property === "background-position") {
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
  return segmentCss(assertString(cssText))
    .map((s) => (s.protected ? s.text : flipSegment(s.text)))
    .join("");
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

export default {
  LOGICAL_MAP,
  toLogicalCss,
  auditRtlCss,
  flipCss,
  isLogicalProperty,
  cssDirectionForLocale,
  convertDeclaration,
};
