import { fileURLToPath } from "node:url";
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  toLogicalTailwind, physicalToLogicalProperty, toLogicalStyle, flipStyle,
  TAILWIND_LOGICAL_PREFIXES,
} from "../src/index.js";

test("toLogicalTailwind converts spacing, inset and text utilities", () => {
  assert.equal(
    toLogicalTailwind("ml-4 mr-2 pl-1 pr-3 left-0 right-4 text-left float-right clear-left"),
    "ms-4 me-2 ps-1 pe-3 start-0 end-4 text-start float-end clear-start",
  );
  assert.equal(toLogicalTailwind("scroll-ml-4 scroll-pr-2"), "scroll-ms-4 scroll-pe-2");
  assert.equal(toLogicalTailwind("mx-4 px-2 inset-x-0 text-center"), "mx-4 px-2 inset-x-0 text-center");
});

test("toLogicalTailwind keeps variants, negatives, important, arbitrary values", () => {
  assert.equal(
    toLogicalTailwind("md:ml-4 hover:pr-[2rem] -left-1/2 !pl-4 mr-2!"),
    "md:ms-4 hover:pe-[2rem] -start-1/2 !ps-4 me-2!",
  );
  // rtl:/ltr: classes are already direction-specific: untouched
  assert.equal(toLogicalTailwind("rtl:ml-2 ltr:text-left"), "rtl:ml-2 ltr:text-left");
  // no logical form in Tailwind: untouched
  assert.equal(toLogicalTailwind("space-x-4 divide-x"), "space-x-4 divide-x");
});

test("toLogicalTailwind rounded and border sides", () => {
  assert.equal(
    toLogicalTailwind("rounded-tl-lg rounded-tr rounded-bl-full rounded-br-sm rounded-l rounded-r-md"),
    "rounded-ss-lg rounded-se rounded-es-full rounded-ee-sm rounded-s rounded-e-md",
  );
  assert.equal(toLogicalTailwind("border-l border-r-2 border-l-[3px] border-t"),
    "border-s border-e-2 border-s-[3px] border-t");
});

test("toLogicalTailwind accepts arrays and validates input", () => {
  assert.deepEqual(toLogicalTailwind(["ml-4", "text-right flex"]),
    ["ms-4", "text-end flex"]);
  assert.equal(toLogicalTailwind(""), "");
  assert.throws(() => toLogicalTailwind(4), TypeError);
  assert.equal(TAILWIND_LOGICAL_PREFIXES.ml, "ms");
});

test("physicalToLogicalProperty in both casings", () => {
  assert.equal(physicalToLogicalProperty("margin-left"), "margin-inline-start");
  assert.equal(physicalToLogicalProperty("marginLeft"), "marginInlineStart");
  assert.equal(physicalToLogicalProperty("borderTopLeftRadius"),
    "borderStartStartRadius");
  assert.equal(physicalToLogicalProperty("left"), "inset-inline-start");
  assert.equal(physicalToLogicalProperty("color"), null);
  assert.equal(physicalToLogicalProperty("margin-inline-start"), null);
});

test("toLogicalStyle converts React style objects", () => {
  const input = {
    marginLeft: 8, paddingRight: "1rem", textAlign: "left", float: "right",
    padding: "0 1rem 0 2rem", borderTopLeftRadius: 4, color: "red",
    "--brand": "1px", left: 0,
  };
  assert.deepEqual(toLogicalStyle(input), {
    marginInlineStart: 8, paddingInlineEnd: "1rem", textAlign: "start",
    float: "inline-end", paddingBlock: "0", paddingInline: "2rem 1rem",
    borderStartStartRadius: 4, color: "red", "--brand": "1px",
    insetInlineStart: 0,
  });
  assert.equal(input.marginLeft, 8); // not mutated
  assert.deepEqual(toLogicalStyle({ "margin-left": "1rem" }),
    { "margin-inline-start": "1rem" });
  assert.throws(() => toLogicalStyle(null), TypeError);
});

test("flipStyle mirrors style objects", () => {
  assert.deepEqual(
    flipStyle({ marginLeft: 8, textAlign: "left", left: 0, color: "red" }),
    { marginRight: 8, textAlign: "right", right: 0, color: "red" },
  );
  assert.deepEqual(
    flipStyle({ marginInlineStart: "1rem", transform: "translateX(4px)" }),
    { marginInlineEnd: "1rem", transform: "translateX(-4px)" },
  );
  assert.deepEqual(flipStyle({ padding: "0 1rem 0 2rem" }),
    { padding: "0 2rem 0 1rem" });
  assert.throws(() => flipStyle([]), TypeError);
});

test("CLI tailwind command", () => {
  const bin = fileURLToPath(new URL("../bin/rtl-css-kit.js", import.meta.url));
  const out = execFileSync(process.execPath, [bin, "tailwind", "-"],
    { input: "ml-4 text-left md:pr-2\n", encoding: "utf8" });
  assert.equal(out.trim(), "ms-4 text-start md:pe-2");
});
