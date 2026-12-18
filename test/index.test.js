import { fileURLToPath } from "node:url";
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  toLogicalCss,
  auditRtlCss,
  flipCss,
  isLogicalProperty,
  cssDirectionForLocale,
  LOGICAL_MAP,
} from "../src/index.js";

test("converts margin and padding sides", () => {
  assert.equal(
    toLogicalCss(".a { margin-left: 1rem; padding-right: 2rem; }"),
    ".a { margin-inline-start: 1rem; padding-inline-end: 2rem; }",
  );
});

test("converts left/right positioning", () => {
  assert.equal(
    toLogicalCss(".a { left: 0; right: 10px; }"),
    ".a { inset-inline-start: 0; inset-inline-end: 10px; }",
  );
});

test("converts border sides and their longhands", () => {
  const out = toLogicalCss(
    ".a { border-left: 1px solid red; border-right-color: blue; border-left-width: 2px; }",
  );
  assert.match(out, /border-inline-start: 1px solid red/);
  assert.match(out, /border-inline-end-color: blue/);
  assert.match(out, /border-inline-start-width: 2px/);
});

test("converts corner radii", () => {
  const out = toLogicalCss(
    ".a { border-top-left-radius: 4px; border-bottom-right-radius: 8px; }",
  );
  assert.match(out, /border-start-start-radius: 4px/);
  assert.match(out, /border-end-end-radius: 8px/);
});

test("converts text-align and float/clear keywords", () => {
  const out = toLogicalCss(
    ".a { text-align: left; float: right; clear: left; }",
  );
  assert.match(out, /text-align: start/);
  assert.match(out, /float: inline-end/);
  assert.match(out, /clear: inline-start/);
});

test("converts asymmetric margin shorthand to block/inline", () => {
  assert.equal(
    toLogicalCss(".a { margin: 1px 2px 3px 4px; }"),
    ".a { margin-block: 1px 3px; margin-inline: 4px 2px; }",
  );
});

test("keeps symmetric shorthand untouched", () => {
  assert.equal(
    toLogicalCss(".a { margin: 1px 2px 1px 2px; }"),
    ".a { margin: 1px 2px 1px 2px; }",
  );
});

test("converts asymmetric border-radius to logical corners", () => {
  const out = toLogicalCss(".a { border-radius: 4px 8px; }");
  assert.match(out, /border-start-start-radius: 4px/);
  assert.match(out, /border-start-end-radius: 8px/);
});

test("preserves comments", () => {
  const css = "/* margin-left: 9px; text-align: left */ .a { margin-left: 1px; }";
  assert.equal(
    toLogicalCss(css),
    "/* margin-left: 9px; text-align: left */ .a { margin-inline-start: 1px; }",
  );
});

test("preserves strings", () => {
  const css = '.a::before { content: "margin-left: 1px; left"; margin-right: 2px; }';
  const out = toLogicalCss(css);
  assert.match(out, /content: "margin-left: 1px; left"/);
  assert.match(out, /margin-inline-end: 2px/);
});

test("preserves url() values", () => {
  const css = ".a { background: url(left-arrow.png); left: 0; }";
  assert.equal(
    toLogicalCss(css),
    ".a { background: url(left-arrow.png); inset-inline-start: 0; }",
  );
});

test("does not rename classes containing left/right", () => {
  assert.equal(
    toLogicalCss(".margin-left { color: red; } .left:hover { top: 0; }"),
    ".margin-left { color: red; } .left:hover { top: 0; }",
  );
});

test("keeps !important on converted shorthands", () => {
  assert.match(
    toLogicalCss(".a { padding: 0 1px 0 2px !important; }"),
    /padding-inline: 2px 1px !important/,
  );
});

test("audit reports physical properties with line numbers", () => {
  const issues = auditRtlCss(".a {\n  margin-left: 1rem;\n  color: red;\n}");
  assert.equal(issues.length, 1);
  assert.deepEqual(issues[0], {
    property: "margin-left",
    value: "1rem",
    suggestion: "Use margin-inline-start instead of margin-left",
    line: 2,
  });
});

test("audit reports text-align left", () => {
  const issues = auditRtlCss(".a { text-align: right; }");
  assert.equal(issues.length, 1);
  assert.match(issues[0].suggestion, /text-align: end/);
});

test("audit ignores comments and strings", () => {
  const css = '/* margin-left: 1px */ .a::after { content: "left: 0"; }';
  assert.equal(auditRtlCss(css).length, 0);
});

test("audit passes clean logical CSS", () => {
  const css = ".a { margin-inline-start: 1rem; text-align: start; inset-inline-end: 0; }";
  assert.equal(auditRtlCss(css).length, 0);
});

test("audit flags asymmetric shorthand and background-position", () => {
  const issues = auditRtlCss(
    ".a { margin: 0 1px 0 2px; background-position: left top; }",
  );
  assert.equal(issues.length, 2);
});

test("audit flags translateX", () => {
  const issues = auditRtlCss(".a { transform: translateX(10px); }");
  assert.equal(issues.length, 1);
  assert.match(issues[0].suggestion, /translateX/);
});

test("flip mirrors property names", () => {
  assert.equal(
    flipCss(".a { margin-left: 1px; border-right: 0; left: 5px; }"),
    ".a { margin-right: 1px; border-left: 0; right: 5px; }",
  );
});

test("flip mirrors keyword values without double-flipping", () => {
  assert.equal(
    flipCss(".a { text-align: left; float: right; }"),
    ".a { text-align: right; float: left; }",
  );
});

test("flip mirrors 4-value shorthand", () => {
  assert.equal(
    flipCss(".a { margin: 1px 2px 3px 4px; }"),
    ".a { margin: 1px 4px 3px 2px; }",
  );
});

test("flip mirrors border-radius corners", () => {
  assert.equal(
    flipCss(".a { border-radius: 1px 2px 3px 4px; }"),
    ".a { border-radius: 2px 1px 4px 3px; }",
  );
});

test("flip negates translateX", () => {
  assert.match(flipCss(".a { transform: translateX(10px); }"), /translateX\(-10px\)/);
  assert.match(flipCss(".a { transform: translateX(-2rem); }"), /translateX\(2rem\)/);
});

test("flip negates shadow offset and mirrors background-position %", () => {
  assert.match(flipCss(".a { box-shadow: 4px 2px 8px #000; }"), /box-shadow: -4px/);
  assert.match(
    flipCss(".a { background-position: 20% 50%; }"),
    /background-position: 80% 50%/,
  );
});

test("flip preserves strings and comments", () => {
  const css = '/* left */ .a::before { content: "right"; margin-left: 1px; }';
  assert.equal(
    flipCss(css),
    '/* left */ .a::before { content: "right"; margin-right: 1px; }',
  );
});

test("flip is its own inverse", () => {
  const css = ".a { margin-left: 1px; text-align: left; transform: translateX(5px); }";
  assert.equal(flipCss(flipCss(css)), css);
});

test("isLogicalProperty recognises logical and physical", () => {
  assert.equal(isLogicalProperty("margin-inline-start"), true);
  assert.equal(isLogicalProperty("inset-inline-end"), true);
  assert.equal(isLogicalProperty("margin-left"), false);
  assert.equal(isLogicalProperty("color"), false);
});

test("LOGICAL_MAP covers the core physical properties", () => {
  assert.equal(LOGICAL_MAP["margin-left"], "margin-inline-start");
  assert.equal(LOGICAL_MAP.left, "inset-inline-start");
  assert.equal(LOGICAL_MAP["border-top-right-radius"], "border-start-end-radius");
});

test("cssDirectionForLocale detects RTL locales", () => {
  assert.equal(cssDirectionForLocale("ar-SA"), "rtl");
  assert.equal(cssDirectionForLocale("he"), "rtl");
  assert.equal(cssDirectionForLocale("fa-IR"), "rtl");
  assert.equal(cssDirectionForLocale("ur-PK"), "rtl");
});

test("cssDirectionForLocale detects LTR locales", () => {
  assert.equal(cssDirectionForLocale("en-US"), "ltr");
  assert.equal(cssDirectionForLocale("fr"), "ltr");
  assert.equal(cssDirectionForLocale("ar-Latn"), "ltr");
});

test("invalid input throws TypeError", () => {
  assert.throws(() => toLogicalCss(42), TypeError);
  assert.throws(() => auditRtlCss(null), TypeError);
  assert.throws(() => flipCss(undefined), TypeError);
});

const cli = fileURLToPath(new URL("../bin/rtl-css-kit.js", import.meta.url));

test("CLI convert reads stdin", () => {
  const out = execFileSync("node", [cli, "convert", "-"], {
    input: ".a { margin-left: 1px; }",
    encoding: "utf8",
  });
  assert.equal(out, ".a { margin-inline-start: 1px; }");
});

test("CLI audit exits 1 when issues are found", () => {
  const dir = mkdtempSync(join(tmpdir(), "rtl-css-kit-"));
  const file = join(dir, "styles.css");
  writeFileSync(file, ".a { left: 0; }\n");
  const result = spawnSync("node", [cli, "audit", file], { encoding: "utf8" });
  assert.equal(result.status, 1);
  assert.match(result.stdout, /inset-inline-start/);
});

test("CLI audit exits 0 on clean CSS", () => {
  const result = spawnSync("node", [cli, "audit", "-"], {
    input: ".a { margin-inline-start: 1px; }",
    encoding: "utf8",
  });
  assert.equal(result.status, 0);
  assert.match(result.stdout, /No RTL issues/);
});

test("CLI flip mirrors a file", () => {
  const dir = mkdtempSync(join(tmpdir(), "rtl-css-kit-"));
  const file = join(dir, "styles.css");
  writeFileSync(file, ".a { padding-right: 3px; }");
  const out = execFileSync("node", [cli, "flip", file], { encoding: "utf8" });
  assert.equal(out, ".a { padding-left: 3px; }");
});
