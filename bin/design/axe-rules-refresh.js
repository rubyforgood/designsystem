// Regenerates bin/design/axe-rules.json from an installed axe-core: every rule id and its tags.
//
// spec-lint.py validates the `axe:` entries in a rule's Verify field against this list, so a rule
// cannot name an axe rule that does not exist, and so it can tell whether this suite's own axe
// runs (the tag set in wcag-audit.js) would execute it. Axe tags some rules `best-practice` and
// the WCAG 2.2 target-size rule `wcag22aa`; a run limited to wcag2a/wcag2aa/wcag21a/wcag21aa never
// executes those, however correct the rule is.
//
// Usage:  npm install --no-save --prefix /tmp/axe axe-core
//         node bin/design/axe-rules-refresh.js [/tmp/axe/node_modules/axe-core]
const fs = require("fs");
const path = require("path");
const dir = process.argv[2] || "/tmp/axe/node_modules/axe-core";
const axe = require(dir);
const rules = {};
for (const r of axe.getRules().sort((a, b) => a.ruleId.localeCompare(b.ruleId))) rules[r.ruleId] = [...r.tags].sort();
fs.writeFileSync(path.join(__dirname, "axe-rules.json"), JSON.stringify({ axeVersion: axe.version, rules }, null, 2) + "\n");
console.log(`axe-core ${axe.version}: wrote ${Object.keys(rules).length} rules to bin/design/axe-rules.json`);
