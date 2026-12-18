import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  toLogicalCss, auditRtlCss, convertDeclaration, isLogicalProperty,
} from "../src/index.js";

test("scroll-margin/padding convert to logical", () => {
  assert.equal(
    toLogicalCss(".a{scroll-margin-left:1rem;scroll-padding-right:2rem}"),
    ".a{scroll-margin-inline-start:1rem;scroll-padding-inline-end:2rem}");
  assert.equal(isLogicalProperty("scroll-margin-inline-start"), true);
  assert.equal(isLogicalProperty("border-inline-start-width"), true);
});

test("convertDeclaration for CSS-in-JS", () => {
  assert.deepEqual(convertDeclaration("margin-left", "1rem"),
    { "margin-inline-start": "1rem" });
  assert.deepEqual(convertDeclaration("text-align", "right"),
    { "text-align": "end" });
  assert.deepEqual(convertDeclaration("margin", "0 1rem 0 2rem"),
    { "margin-block": "0", "margin-inline": "2rem 1rem" });
  assert.deepEqual(convertDeclaration("color", "red"), { color: "red" });
  assert.deepEqual(convertDeclaration("padding-right", "1rem !important"),
    { "padding-inline-end": "1rem !important" });
});

test("audit catches translate(), direction and shadow offsets", () => {
  const issues = auditRtlCss(
    ".a{transform:translate(-50%,0)} .b{direction:ltr} .c{box-shadow:4px 2px 8px #000} .d{box-shadow:0 2px 8px #000}");
  const props = issues.map((i) => i.property);
  assert.ok(props.includes("transform"));
  assert.ok(props.includes("direction"));
  assert.equal(props.filter((p) => p === "box-shadow").length, 1);
});

test("CLI --help exits 0, --version prints", () => {
  const bin = fileURLToPath(new URL("../bin/rtl-css-kit.js", import.meta.url));
  execFileSync(process.execPath, [bin, "--help"], { encoding: "utf8" });
  const out = execFileSync(process.execPath, [bin, "--version"], { encoding: "utf8" });
  assert.equal(out.trim(), JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).version);
});
