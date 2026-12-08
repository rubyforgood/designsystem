// Negative controls for the component behavior checks that a spec rule names (spec-lint requires the
// `// CHECK` marker, which proves the check exists, not that it can fail). Each mutant breaks one
// behavior in a component's source, rebuilds Storybook into a scratch directory, runs that component's
// behavior checks, and requires the named check to FAIL. The unmutated build must pass it first, so a
// check that always fails cannot pass as "noticed". The source file is restored in a `finally`.
//
// Usage: node bin/design/adapters/storybook/component-mutants.js   (from anywhere; needs `npm ci`)
const { chromium } = require("playwright"); // fail fast if missing
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execSync, spawn } = require("child_process");

const ROOT = path.resolve(__dirname, "../../../..");
const PORT = 4311;
const MUTANTS = [
  { check: "aria-disabled-link", file: "components/button.js", only: "button",
    from: 'role="link" aria-disabled="true" tabindex="0"', to: 'role="link" tabindex="0"',
    name: "a disabled link is a focusable role=link, aria-disabled, with no href" },
  { check: "label-for", file: "components/field.js", only: "field",
    from: '<label for=${this._control?.id || ""}>', to: "<label>",
    name: "each label is the control's own <label> (label.for = control.id)" },
  { check: "aria-expanded-tracks", file: "components/disclosure.js", only: "disclosure",
    from: "aria-expanded=${this.open}", to: 'aria-expanded="false"',
    name: "clicking shows the content and sets aria-expanded true" },
  // The warning tone's icon at its fill step (the defect these checks were added for), and, for the
  // callout, whose 6% tint is gentle enough that the fill step barely passes, a plainly pale color.
  { check: "icon-contrast", file: "components/icon-tile.js", only: "icon-tile",
    from: "color: var(--color-warning-text);", to: "color: var(--color-warning);",
    name: "warning tile's icon is 3:1 or better against its background" },
  { check: "icon-contrast", file: "components/callout.js", only: "callout",
    from: "color: var(--color-warning-text);", to: "color: var(--color-neutral-200);",
    name: "warning callout's icon is 3:1 or better against its background" },
  { check: "icon-contrast", file: "components/flash-message.js", only: "flash-message",
    from: "color: var(--color-warning-text);", to: "color: var(--color-warning);",
    name: "the warning message's icon is 3:1 or better against its background" },
];

const run = async (mutant, out) => {
  execSync(`npm run build-storybook -- -o ${out}`, { cwd: ROOT, stdio: "ignore" });
  const server = spawn("node", [path.join(__dirname, "serve.js"), String(PORT)], { env: { ...process.env, STORYBOOK_DIR: out }, stdio: "ignore" });
  try {
    await new Promise((r) => setTimeout(r, 1500));
    let text = "";
    try {
      text = execSync(`node component-behavior-audit.js`, { cwd: __dirname, env: { ...process.env, BASE_URL: `http://127.0.0.1:${PORT}`, ONLY: mutant.only }, encoding: "utf8" });
    } catch (e) { text = String(e.stdout || ""); }
    const line = text.split("\n").find((l) => l.includes(mutant.name));
    return line ? line.trim().startsWith("ok") ? "pass" : "fail" : "missing";
  } finally { server.kill(); }
};

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "rfg-mutants-"));
  let bad = 0;
  for (const m of MUTANTS) {
    const file = path.join(ROOT, m.file);
    const original = fs.readFileSync(file, "utf8");
    if (!original.includes(m.from)) { console.log(`FAIL ${m.check}: mutation target not found in ${m.file}`); bad++; continue; }
    try {
      const before = await run(m, path.join(tmp, "base-" + m.check));
      fs.writeFileSync(file, original.replace(m.from, m.to));
      const after = await run(m, path.join(tmp, "mut-" + m.check));
      const ok = before === "pass" && after === "fail";
      console.log(`${ok ? "ok  " : "FAIL"} ${m.check}: unmutated ${before}, mutated ${after}`);
      if (!ok) bad++;
    } finally { fs.writeFileSync(file, original); }
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(bad ? `${bad} component mutant(s) not noticed` : `all ${MUTANTS.length} component mutants were noticed`);
  process.exit(bad ? 1 : 0);
})();
