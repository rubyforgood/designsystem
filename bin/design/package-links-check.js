// AUDIT-READS: DOCS, spec/, package.json, bin/design/
// An installed copy of the package has to contain what design.md and the spec chapters link to.
//
//     node bin/design/package-links-check.js            # pack (dry run), then check design.md and spec/*.md
//     node bin/design/package-links-check.js --selftest # the resolver against a planted file list, nothing packed
//
// Why this exists: for the 0.1.x packages `package.json` `files` left out `spec/`, so an installed
// design.md, an index of nine chapters, linked to nothing it shipped with. Nothing noticed, because
// doc-link-audit.rb reads the repository, which has every file. This reads what `npm pack` would
// publish. It checks the files a reader of an installed copy starts from (design.md and spec/*.md),
// and every relative link in them must name a file the package contains (a fragment is ignored; the
// doc-link audit holds the anchors).
//
// KNOWN_OUTSIDE is what those files link to that the package leaves out on purpose or has not yet
// resolved. Each works on GitHub and not from an installed copy. The list is a ratchet: a link
// that is missing and not named here fails, and a name here that is no longer missing also fails,
// so the list cannot outlive the problem.
//
// Exit codes: 0 every link resolves or is named, 1 a link does not resolve or a name is stale.
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.resolve(__dirname, "../..");

const KNOWN_OUTSIDE = new Map([
  ["archive/human-essentials/design.md", "the archive is excluded on purpose (ADR 17); design.md still links it"],
  ["plugin/skills", "the plugin is a separate install"],
  ["plugin/skills/wcag-conformance/SKILL.md", "the plugin is a separate install"],
  ["plugin/skills/audit-suite/SKILL.md", "the plugin is a separate install"],
  ["docs/todo.md", "a maintainer's list, not shipped"],
  ["components/patterns/autosave.stories.js", "Storybook stories are not shipped"],
]);

const LINK = /\]\(([^)\s]+)\)/g;

// The relative links in one markdown file, resolved from the package root, with fragment and
// query dropped and any trailing slash removed. Absolute URLs, mailto and bare fragments are not
// package links. Fenced and inline code is skipped, so a link written as an example is not read.
function linksOf(relPath, text) {
  const out = [];
  const body = text.replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]*`/g, "");
  for (const m of body.matchAll(LINK)) {
    const raw = m[1];
    if (/^([a-z][a-z0-9+.-]*:|#|\/\/)/i.test(raw)) continue;
    const target = raw.split("#")[0].split("?")[0];
    if (!target) continue;
    const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(relPath), target)).replace(/\/$/, "");
    out.push({ raw, resolved });
  }
  return out;
}

// Which links in `docs` fail to resolve against `packed` (a Set of file paths), less `known`.
function missing(packed, docs, known) {
  const dirs = new Set();
  for (const f of packed) { let d = path.posix.dirname(f); while (d && d !== ".") { dirs.add(d); d = path.posix.dirname(d); } }
  const bad = new Map();
  const seenMissing = new Set();
  for (const [rel, text] of docs) {
    for (const { raw, resolved } of linksOf(rel, text)) {
      if (packed.has(resolved) || dirs.has(resolved)) continue;
      seenMissing.add(resolved);
      if (!known.has(resolved)) bad.set(`${rel} -> ${raw}`, resolved);
    }
  }
  const stale = [...known.keys()].filter((k) => !seenMissing.has(k));
  return { bad, stale };
}

if (process.argv.includes("--selftest")) {
  // Planted names sit under "zz/", which is no directory of this repository, so doc-link-audit.rb does not read them as links.
  const packed = new Set(["zz/index.md", "zz/chapters/a.md", "zz/notes/there.md"]);
  const docs = new Map([
    ["zz/chapters/a.md", "[ok](../index.md#x) [also ok](../notes/there.md) [url](https://x.test/y.md) `[code](nope.md)` [gone](../notes/gone.md#h) [named](../notes/named.md)"],
  ]);
  const r = missing(packed, docs, new Map([["zz/notes/named.md", "x"], ["zz/notes/never-linked.md", "x"]]));
  const got = [...r.bad.keys()];
  const fine = got.length === 1 && got[0] === "zz/chapters/a.md -> ../notes/gone.md#h" && r.stale.length === 1 && r.stale[0] === "zz/notes/never-linked.md";
  console.log(fine
    ? "selftest ok: a missing target fails, a live one, an absolute URL, a code span and a named exception do not, and a stale name fails"
    : `selftest FAILED: bad=${JSON.stringify(got)} stale=${JSON.stringify(r.stale)}`);
  process.exit(fine ? 0 : 1);
}

const packList = JSON.parse(execFileSync("npm", ["pack", "--dry-run", "--json"], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }));
const packed = new Set(packList[0].files.map((f) => f.path));
const starts = [...packed].filter((f) => f === "design.md" || (f.startsWith("spec/") && f.endsWith(".md") && !f.startsWith("spec/fixtures/")));
const docs = new Map(starts.map((f) => [f, fs.readFileSync(path.join(ROOT, f), "utf8")]));

// CHECK spec-packed
if (!packed.has("design.md") || !starts.some((f) => f.startsWith("spec/"))) {
  console.error("design.md or spec/ is not in the package: check package.json `files`");
  process.exit(1);
}

const { bad, stale } = missing(packed, docs, KNOWN_OUTSIDE);
for (const [where, target] of bad) console.error(`  not in the package: ${where}   (${target})`);
for (const name of stale) console.error(`  KNOWN_OUTSIDE names ${name}, which is no longer missing: remove it`);
console.log(`${starts.length} packed document(s) checked against ${packed.size} packed file(s); ${bad.size} unresolved link(s), ${stale.length} stale exception(s).`);
process.exit(bad.size || stale.length ? 1 : 0);
