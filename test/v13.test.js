import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { toLogicalCss, flipCss, auditRtlCss } from "../src/index.js";

const bin = fileURLToPath(new URL("../bin/rtl-css-kit.js", import.meta.url));

test("flipCss mirrors a 4-value shorthand carrying !important", () => {
  assert.equal(
    flipCss(".a{margin:1px 2px 3px 4px !important}"),
    ".a{margin:1px 4px 3px 2px !important}",
  );
});

test("flipCss leaves flex-start/flex-end alone (already direction-aware)", () => {
  const css = ".a{justify-content:flex-start;align-items:flex-end}";
  assert.equal(flipCss(css), css);
});

test("flipCss mirrors background shorthand that contains url()", () => {
  assert.equal(
    flipCss(".a{background:url(a.png) left top no-repeat}"),
    ".a{background:url(a.png) right top no-repeat}",
  );
  assert.equal(
    flipCss('.a{background:#fff url("x.svg") right 10px center}'),
    '.a{background:#fff url("x.svg") left 10px center}',
  );
});

test("flipCss mirrors resize cursors and background-position-x %", () => {
  assert.equal(flipCss(".a{cursor:w-resize}"), ".a{cursor:e-resize}");
  assert.equal(flipCss(".a{cursor:ne-resize}"), ".a{cursor:nw-resize}");
  assert.equal(flipCss(".a{cursor:ns-resize}"), ".a{cursor:ns-resize}");
  assert.equal(flipCss(".a{background-position-x:20%}"), ".a{background-position-x:80%}");
});

test("toLogicalCss converts physical names inside transition and will-change", () => {
  assert.equal(
    toLogicalCss(".a{transition:margin-left .3s, opacity 1s;will-change:left}"),
    ".a{transition:margin-inline-start .3s, opacity 1s;will-change:inset-inline-start}",
  );
  assert.equal(
    toLogicalCss(".a{transition-property:padding-right,color}"),
    ".a{transition-property:padding-inline-end,color}",
  );
});

test("toLogicalCss keeps url()/strings intact next to converted declarations", () => {
  const out = toLogicalCss('.a{margin-left:1px;background:url("a b.png") left top;content:"margin-left:1px"}');
  assert.equal(
    out,
    '.a{margin-inline-start:1px;background:url("a b.png") left top;content:"margin-left:1px"}',
  );
});

test("auditRtlCss flags background shorthand, gradients, cursors, transitions", () => {
  const props = auditRtlCss(`
.a{background:url(a.png) left top}
.b{background-image:linear-gradient(to right, red, blue)}
.c{cursor:e-resize}
.d{transition:margin-left .3s}
.e{will-change:right}
.f{object-position:left top}
.g{background-position-x:left}
`).map((i) => `${i.line}:${i.property}`);
  assert.deepEqual(props, [
    "2:background", "3:background-image", "4:cursor", "5:transition",
    "6:will-change", "7:object-position", "8:background-position-x",
  ]);
});

test("auditRtlCss does not flag neutral look-alikes", () => {
  assert.deepEqual(
    auditRtlCss(".a{cursor:ns-resize;transition:opacity 1s;background:url(left.png) center;background-image:linear-gradient(to bottom, red, blue)}"),
    [],
  );
});

test("CLI audit accepts several files and --json", () => {
  const dir = mkdtempSync(join(tmpdir(), "ittijah-"));
  const a = join(dir, "a.css");
  const b = join(dir, "b.css");
  writeFileSync(a, ".a{margin-left:1px}\n");
  writeFileSync(b, ".b{color:red}\n.c{float:right}\n");
  const text = spawnSync(process.execPath, [bin, "audit", a, b], { encoding: "utf8" });
  assert.equal(text.status, 1);
  assert.match(text.stdout, /a\.css:1: margin-left/);
  assert.match(text.stdout, /b\.css:2: float/);
  assert.match(text.stdout, /2 RTL issues found/);
  const json = spawnSync(process.execPath, [bin, "audit", "--json", a, b], { encoding: "utf8" });
  assert.equal(json.status, 1);
  const data = JSON.parse(json.stdout);
  assert.equal(data.length, 2);
  assert.equal(data[0].file, a);
  assert.equal(data[1].line, 2);
  const clean = spawnSync(process.execPath, [bin, "audit", "--json"], { input: ".a{color:red}", encoding: "utf8" });
  assert.equal(clean.status, 0);
  assert.deepEqual(JSON.parse(clean.stdout), []);
});
