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

const [command, file] = process.argv.slice(2);
if (command === "--version" || command === "-v") {
  console.log("1.2.0");
  process.exit(0);
}
const COMMANDS = ["convert", "audit", "flip", "tailwind"];

if (!command || command === "--help" || command === "-h" || !COMMANDS.includes(command)) {
  console.log(`ittijah — physical CSS to logical properties, RTL audit, mirroring

Usage: ittijah <convert|audit|flip|tailwind> <file|->
       cat styles.css | ittijah convert -

  convert   Rewrite physical properties to logical equivalents
  audit     Report RTL-breaking physical properties (exit 1 if found)
  flip      Mirror left<->right for a manual RTL stylesheet
  tailwind  Convert physical Tailwind classes to logical ones
            (input is a whitespace-separated class list)

Formerly rtl-css-kit; the old command name still works as an alias.`);
  process.exit(command && command !== "--help" && command !== "-h" && !COMMANDS.includes(command) ? 1 : 0);
}

let css;
if (!file || file === "-") {
  css = readFileSync(0, "utf8");
} else {
  try {
    css = readFileSync(file, "utf8");
  } catch (error) {
    console.error(`ittijah: cannot read ${file}: ${error.message}`);
    process.exit(2);
  }
}

if (command === "tailwind") {
  console.log(toLogicalTailwind(css));
} else if (command === "convert") {
  process.stdout.write(toLogicalCss(css));
} else if (command === "flip") {
  process.stdout.write(flipCss(css));
} else {
  const issues = auditRtlCss(css);
  if (issues.length === 0) {
    console.log("No RTL issues found.");
  } else {
    for (const issue of issues) {
      console.log(
        `${file && file !== "-" ? `${file}:` : ""}${issue.line}: ${issue.property}: ${issue.value} — ${issue.suggestion}`,
      );
    }
    console.log(`\n${issues.length} RTL issue${issues.length === 1 ? "" : "s"} found.`);
    process.exit(1);
  }
}
