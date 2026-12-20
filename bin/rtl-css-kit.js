#!/usr/bin/env node
/**
 * ittijah CLI
 *
 *   ittijah convert styles.css > styles.logical.css
 *   ittijah audit styles.css        (exit 1 when issues are found)
 *   ittijah flip styles.css > styles.rtl.css
 *   cat styles.css | ittijah convert -
 */
import { readFileSync } from "node:fs";
import { toLogicalCss, auditRtlCss, flipCss, toLogicalTailwind } from "../src/index.js";

const [command, ...rest] = process.argv.slice(2);
const json = rest.includes("--json");
const files = rest.filter((a) => a !== "--json");
const file = files[0];
if (command === "--version" || command === "-v") {
  console.log(JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).version);
  process.exit(0);
}
const COMMANDS = ["convert", "audit", "flip", "tailwind"];

if (!command || command === "--help" || command === "-h" || !COMMANDS.includes(command)) {
  console.log(`ittijah — physical CSS to logical properties, RTL audit, mirroring

Usage: ittijah <convert|audit|flip|tailwind> <file|->
       ittijah audit [--json] <file...>   (several files allowed)
       cat styles.css | ittijah convert -

  convert   Rewrite physical properties to logical equivalents
  audit     Report RTL-breaking physical properties (exit 1 if found)
  flip      Mirror left<->right for a manual RTL stylesheet
  tailwind  Convert physical Tailwind classes to logical ones
            (input is a whitespace-separated class list)

Formerly rtl-css-kit; the old command name still works as an alias.`);
  process.exit(command && command !== "--help" && command !== "-h" && !COMMANDS.includes(command) ? 1 : 0);
}

function read(path) {
  if (!path || path === "-") return readFileSync(0, "utf8");
  try {
    return readFileSync(path, "utf8");
  } catch (error) {
    console.error(`ittijah: cannot read ${path}: ${error.message}`);
    process.exit(2);
  }
}

if (command === "audit") {
  const targets = files.length ? files : ["-"];
  const all = [];
  for (const target of targets) {
    for (const issue of auditRtlCss(read(target))) {
      all.push({ file: target === "-" ? null : target, ...issue });
    }
  }
  if (json) {
    console.log(JSON.stringify(all, null, 2));
  } else if (all.length === 0) {
    console.log("No RTL issues found.");
  } else {
    for (const i of all) {
      console.log(`${i.file ? `${i.file}:` : ""}${i.line}: ${i.property}: ${i.value} — ${i.suggestion}`);
    }
    console.log(`\n${all.length} RTL issue${all.length === 1 ? "" : "s"} found.`);
  }
  process.exit(all.length ? 1 : 0);
}

const css = read(file);

if (command === "tailwind") {
  console.log(toLogicalTailwind(css));
} else if (command === "convert") {
  process.stdout.write(toLogicalCss(css));
} else if (command === "flip") {
  process.stdout.write(flipCss(css));
}
