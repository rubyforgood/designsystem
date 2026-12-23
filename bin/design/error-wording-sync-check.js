// AUDIT-READS: AUDITS
// COPY-018's list of framework-default and blaming phrasings is written in two audits, because each audit
// here is one self-contained file that is copied beside an adapter and run alone: form-flow-audit.js (which
// submits a form) and copy-audit.js (which reads the error text on any page, including a component story).
// This fails if the two lists stop being the same, so a phrase added to one cannot be missing from the other.
//
//   node bin/design/error-wording-sync-check.js
const fs = require("fs");
const path = require("path");

const take = (file, name) => {
  const src = fs.readFileSync(path.join(__dirname, file), "utf8");
  const m = src.match(new RegExp(`^const ${name} = (/.*/[a-z]*);$`, "m"));
  if (!m) { console.error(`${file}: no "const ${name} = /.../;" line found`); process.exit(2); }
  return m[1];
};

let bad = 0;
for (const name of ["FRAMEWORK_DEFAULT", "BLAMING"]) {
  const a = take("form-flow-audit.js", name);
  const b = take("copy-audit.js", name);
  if (a !== b) { console.error(`${name} differs between form-flow-audit.js and copy-audit.js:\n  ${a}\n  ${b}`); bad++; }
}
if (bad) process.exit(1);
console.log("error-wording lists match in form-flow-audit.js and copy-audit.js");
