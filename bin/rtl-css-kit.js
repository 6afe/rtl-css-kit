#!/usr/bin/env node
/**
 * rtl-css-kit CLI
 *
 *   rtl-css-kit convert styles.css > styles.logical.css
 *   rtl-css-kit audit styles.css        (exit 1 when issues are found)
 *   rtl-css-kit flip styles.css > styles.rtl.css
 *   cat styles.css | rtl-css-kit convert -
 */
import { readFileSync } from "node:fs";
import { toLogicalCss, auditRtlCss, flipCss } from "../src/index.js";

const [command, file] = process.argv.slice(2);
if (command === "--version" || command === "-v") {
  console.log("1.1.0");
  process.exit(0);
}
const COMMANDS = ["convert", "audit", "flip"];

if (!command || command === "--help" || command === "-h" || !COMMANDS.includes(command)) {
  console.log(`rtl-css-kit — physical CSS to logical properties, RTL audit, mirroring

Usage: rtl-css-kit <convert|audit|flip> <file|->
       cat styles.css | rtl-css-kit convert -

  convert   Rewrite physical properties to logical equivalents
  audit     Report RTL-breaking physical properties (exit 1 if found)
  flip      Mirror left<->right for a manual RTL stylesheet`);
  process.exit(command && command !== "--help" && command !== "-h" && !COMMANDS.includes(command) ? 1 : 0);
}

let css;
if (!file || file === "-") {
  css = readFileSync(0, "utf8");
} else {
  try {
    css = readFileSync(file, "utf8");
  } catch (error) {
    console.error(`rtl-css-kit: cannot read ${file}: ${error.message}`);
    process.exit(2);
  }
}

if (command === "convert") {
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
