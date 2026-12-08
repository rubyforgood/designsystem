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
  // The Components chapter's checks (CMP-001 to CMP-007).
  { check: "variant-fill", file: "components/button.js", only: "button",
    from: "    background: var(--color-brand-600);\n    color: white;", to: "    background: var(--color-brand-700);\n    color: white;",
    name: "the primary variant has its token fill" },
  { check: "native-element", file: "components/button.js", only: "button",
    from: "<button class=\"control\" type=${this.type} ?disabled=${this.disabled}>${icon}${label}</button>",
    to: "<div class=\"control\" type=${this.type}>${icon}${label}</div>",
    name: "renders a native <button type=\"button\">" },
  { check: "submits-form", file: "components/button.js", only: "button",
    from: "<button class=\"control\" type=${this.type} ?disabled", to: "<button class=\"control\" type=\"button\" ?disabled",
    name: "a type=\"submit\" button submits its ancestor form" },
  { check: "not-focusable", file: "components/status-pill.js", only: "status-pill",
    from: '<span class="pill">', to: '<span class="pill" tabindex="0">',
    name: "pill is never focusable" },
  { check: "label-text", file: "components/status-pill.js", only: "status-pill",
    from: "        <slot></slot>", to: "",
    name: "the pill carries a text label, not only a tint" },
  { check: "icon-decorative", file: "components/status-pill.js", only: "status-pill",
    from: '<span class="icon-slot" aria-hidden="true">', to: '<span class="icon-slot">',
    name: "icon slot is hidden from assistive tech" },
  // Components chapter, second increment (CMP-009 to CMP-015).
  { check: "live-role", file: "components/flash-message.js", only: "flash-message",
    from: 'role=${assertive ? "alert" : "status"}', to: 'role="status"',
    name: 'a warning message is role="alert", assertive' },
  { check: "no-default-timer", file: "components/flash-message.js", only: "flash-message",
    from: "this.dismissAfter = undefined;", to: "this.dismissAfter = 8000;",
    name: "a message with no dismiss-after arms no timer" },
  { check: "pause-on-hover", file: "components/flash-message.js", only: "flash-message",
    from: "        @mouseenter=${this._pause}\n", to: "",
    name: "hovering pauses the auto-dismiss timer" },
  { check: "pause-on-focus", file: "components/flash-message.js", only: "flash-message",
    from: "        @focusin=${this._pause}\n", to: "",
    name: "focusing pauses the auto-dismiss timer" },
  { check: "message-shown", file: "components/empty-state.js", only: "empty-state",
    from: '${this.heading ? html`<p class="heading">${this.heading}</p>` : null}', to: "",
    name: "heading shows" },
  // The callout default this chapter changed: no live-region role unless the caller sets one.
  { check: "static-by-default", file: "components/callout.js", only: "callout",
    from: 'if (!this.role || this.role === "none") return nothing;\n    return this.role;',
    to: 'if (this.role === "none") return nothing;\n    if (this.role) return this.role;\n    return this.tone === "warning" || this.tone === "danger" ? "alert" : "status";',
    name: "a warning callout with no role is not a live region (no role attribute at all)" },
  // Components chapter, third increment (CMP-016 onward).
  { check: "dt-before-dd", file: "components/stats.js", only: "stats",
    from: "              <dt>${f.label}</dt>\n              <dd>${f.value}</dd>", to: "              <dd>${f.value}</dd>\n              <dt>${f.label}</dt>",
    name: "each group puts its <dt> label before its <dd> value" },
  { check: "not-a-heading", file: "components/stats.js", only: "stats",
    from: "              <dd>${f.value}</dd>", to: "              <dd><h3>${f.value}</h3></dd>",
    name: "no figure or title is marked up as a heading" },
  { check: "no-orphan", file: "components/stats.js", only: "stats",
    from: '      :host([count="3"]) dl {\n        grid-template-columns: repeat(3, 1fr);', to: '      :host([count="3"]) dl {\n        grid-template-columns: repeat(2, 1fr);',
    name: "no count of 2 to 6 figures leaves one alone in the last row at any width" },
  { check: "disc-hidden", file: "components/numbered-step.js", only: "numbered-step",
    from: '<span class="disc" aria-hidden="true">', to: '<span class="disc">',
    name: "every disc is hidden from assistive tech" },
  { check: "tile-hidden", file: "components/icon-tile.js", only: "icon-tile",
    from: '<span class="tile" aria-hidden="true">', to: '<span class="tile">',
    name: "tile is hidden from assistive tech" },
  { check: "avatar-named", file: "components/avatar.js", only: "avatar",
    from: '      el.setAttribute("aria-label", label);\n      el.setAttribute("role", "img");', to: '      el.removeAttribute("aria-label");\n      el.setAttribute("role", "img");',
    name: "avatar is announced as an image named after the person" },
  { check: "back-link", file: "components/page-header.js", only: "page-header",
    from: '<a class="back" href=${this.backHref}>', to: '<a class="back" href="#">',
    name: "back link is a real link to back-href, labeled back-label" },
  // Navigation group (CMP-025 onward).
  { check: "tab-semantics", file: "components/tabs.js", only: "tabs",
    from: '                aria-controls="${this._idBase()}-panel-${i}"\n', to: "",
    name: "each tab's aria-controls names its own panel, which is labeled by it" },
  { check: "tab-keys", file: "components/tabs.js", only: "tabs",
    from: 'if (e.key === "ArrowRight") this._select(i === last ? 0 : i + 1);', to: 'if (e.key === "ArrowRightX") this._select(i === last ? 0 : i + 1);',
    name: "ArrowRight selects, focuses and shows the next tab" },
  { check: "strip-stays-put", file: "components/tabs.js", only: "tabs",
    from: '  .rfg-tabs .tab[aria-selected="true"] {\n    color: var(--color-brand-700);', to: '  .rfg-tabs .tab[aria-selected="true"]:not(:first-child) {\n    padding-top: 1rem;\n  }\n  .rfg-tabs .tab[aria-selected="true"] {\n    color: var(--color-brand-700);',
    name: "the tab strip keeps its position and height on every tab" },
  { check: "no-tab-roles", file: "components/page-tabs.js", only: "page-tabs",
    from: "<nav aria-label=${this.label", to: '<nav role="tablist" aria-label=${this.label',
    name: "page tabs are links in a nav, with no tab, tablist or tabpanel roles" },
  { check: "breadcrumb-structure", file: "components/breadcrumbs.js", only: "breadcrumbs",
    from: '<nav aria-label=${this.label || "Breadcrumb"}>', to: "<nav>",
    name: 'a nav named by label (default "Breadcrumb") holds an ordered list' },
  { check: "no-self-link", file: "components/breadcrumbs.js", only: "breadcrumbs",
    from: 'html`<span class="current" aria-current="page">${item.label}</span>`', to: 'html`<a class="current" aria-current="page" href="#">${item.label}</a>`',
    name: "linked entries are links; the entry without href is aria-current" },
  { check: "pager-nav", file: "components/pagination.js", only: "pagination",
    from: 'aria-current=${current ? "page" : nothing}', to: "",
    name: "exactly the current page number is aria-current" },
  { check: "gap-not-link", file: "components/pagination.js", only: "pagination",
    from: '<span class="gap">…</span>', to: '<a class="gap" href="#">…</a>',
    name: "each … gap is plain text, not a link" },
  { check: "range-label", file: "components/pagination.js", only: "pagination",
    from: "Showing <strong>${start}–${end}</strong> of", to: "Page <strong>${this.page}</strong> of",
    name: "the range label matches total, page and page-size" },
  { check: "disabled-not-live", file: "components/pagination.js", only: "pagination",
    from: 'aria-disabled=${disabled ? "true" : nothing}', to: "",
    name: "First/Prev are disabled only on page 1" },
  { check: "radio-semantics", file: "components/segmented-control.js", only: "segmented-control",
    from: 'button.setAttribute("role", "radio");', to: 'button.setAttribute("role", "button");',
    name: "the row is a labeled radiogroup of role=radio segments" },
  { check: "arrow-keys", file: "components/segmented-control.js", only: "segmented-control",
    from: "{ ArrowRight: 1, ArrowDown: 1,", to: "{ ArrowRight: 0, ArrowDown: 1,",
    name: "ArrowRight checks and focuses the next segment" },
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
    return text;
  } finally { server.kill(); }
};
// A check can run in several stories (the first and last page both exercise "disabled ends"), and it
// has failed if it failed in any of them, not only in the first story that names it.
const status = (text, name) => {
  const lines = text.split("\n").filter((l) => l.includes(name));
  if (!lines.length) return "missing";
  return lines.every((l) => l.trim().startsWith("ok")) ? "pass" : "fail";
};

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "rfg-mutants-"));
  let bad = 0;
  const baseline = {};
  for (const m of MUTANTS) {
    const file = path.join(ROOT, m.file);
    const original = fs.readFileSync(file, "utf8");
    if (!original.includes(m.from)) { console.log(`FAIL ${m.check}: mutation target not found in ${m.file}`); bad++; continue; }
    try {
      // The unmutated build is the same for every mutant of one component, so build and run it once.
      const baseText = (baseline[m.only] ||= await run(m, path.join(tmp, "base-" + m.only)));
      const before = status(baseText, m.name);
      fs.writeFileSync(file, original.replace(m.from, m.to));
      const after = status(await run(m, path.join(tmp, "mut-" + m.check)), m.name);
      const ok = before === "pass" && after === "fail";
      console.log(`${ok ? "ok  " : "FAIL"} ${m.check}: unmutated ${before}, mutated ${after}`);
      if (!ok) bad++;
    } finally { fs.writeFileSync(file, original); }
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(bad ? `${bad} component mutant(s) not noticed` : `all ${MUTANTS.length} component mutants were noticed`);
  process.exit(bad ? 1 : 0);
})();
