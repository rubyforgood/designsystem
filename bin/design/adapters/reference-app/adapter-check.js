// AUDIT-READS: AUDITS
// Checks an adapter before any audit is run against it: does it carry the contract, and does the contract describe an app
// the audits could actually walk?
//
// What goes wrong, and who it fails: an audit run against a half-written adapter does not fail, it reports on whatever the
// adapter happened to give it. An empty screen list gives "0 pages, 0 defects", a role that visits nothing gives a run with
// nothing in it, and a screen no role claims is never visited by any audit at all. The team adopting the system reads a green
// suite that looked at nothing. This is the first audit to run on a new adapter, and the check that the rest can be trusted.
//
// What it checks, by static inspection of what the adapter exports:
//   adapter-exports   the nine contract exports exist and have the right shape: BASE and PASSWORD strings, targets, signIn
//                     and visit functions, RUNS a non-empty list of [email, predicate], and the SECONDARY, ADMIN and PRIMARY
//                     predicates.
//   adapter-targets   targets() returns a non-empty list of { path } entries, each an absolute path, none repeated.
//   adapter-roles     every screen is claimed by at least one run in RUNS, and every run claims at least one screen. A screen
//                     no run visits is named, because no audit will ever look at it.
//   adapter-signin    signs in as the first run (needs the app running) and visits the first screen it claims. Skipped, and
//                     said to be skipped, with --static.
//
//   node adapter-check.js              all four, against ./targets (or ADAPTER=path)
//   node adapter-check.js --static     the first three, with no browser and no running app
//   node adapter-check.js --selftest   the controls: broken adapters that must be reported, and a sound one that must not
const path = require("path");

const REQUIRED_STRINGS = ["BASE", "PASSWORD"];
const REQUIRED_FUNCTIONS = ["targets", "signIn", "visit", "SECONDARY", "ADMIN", "PRIMARY"];

// Returns { findings: [{ check, text }], notes: [text] } for one adapter object. Pure: no browser, so the selftest can feed it
// adapters written inline.
function inspect(adapter) {
  const findings = [];
  const notes = [];
  const add = (check, text) => findings.push({ check, text });

  // CHECK adapter-exports
  for (const k of REQUIRED_STRINGS) {
    if (typeof adapter[k] !== "string" || !adapter[k]) add("adapter-exports", `${k} is not a non-empty string`);
  }
  for (const k of REQUIRED_FUNCTIONS) {
    if (typeof adapter[k] !== "function") add("adapter-exports", `${k} is not a function`);
  }
  const runs = adapter.RUNS;
  if (!Array.isArray(runs) || runs.length === 0) add("adapter-exports", "RUNS is not a non-empty list of [email, predicate]");
  else {
    runs.forEach((r, i) => {
      if (!Array.isArray(r) || typeof r[0] !== "string" || typeof r[1] !== "function") add("adapter-exports", `RUNS[${i}] is not [email, predicate]`);
    });
  }
  if (typeof adapter.BASE === "string" && adapter.BASE) {
    try { new URL(adapter.BASE); } catch { add("adapter-exports", `BASE ${JSON.stringify(adapter.BASE)} is not a URL`); }
  }
  if (findings.length) return { findings, notes: ["the contract is incomplete, so the remaining checks were not run"] };

  // CHECK adapter-targets
  let list;
  try { list = adapter.targets(); } catch (e) { add("adapter-targets", `targets() threw: ${e.message}`); return { findings, notes }; }
  if (!Array.isArray(list) || list.length === 0) {
    add("adapter-targets", "targets() returned no screens, so every audit would report on nothing");
    return { findings, notes };
  }
  const seen = new Set();
  for (const t of list) {
    if (!t || typeof t.path !== "string" || !t.path.startsWith("/")) { add("adapter-targets", `entry ${JSON.stringify(t)} has no absolute path`); continue; }
    if (seen.has(t.path)) add("adapter-targets", `${t.path} is listed twice`);
    seen.add(t.path);
  }
  notes.push(`${list.length} screen(s) listed`);

  // CHECK adapter-roles
  const claimed = new Set();
  for (const [email, wants] of runs) {
    const mine = list.filter((t) => wants(t.path));
    mine.forEach((t) => claimed.add(t.path));
    notes.push(`${email} visits ${mine.length}`);
    if (mine.length === 0) add("adapter-roles", `${email} claims no screen, so that run audits nothing`);
  }
  const orphans = list.filter((t) => !claimed.has(t.path));
  if (orphans.length) add("adapter-roles", `${orphans.length} screen(s) no run visits, so no audit will see them: ${orphans.slice(0, 5).map((t) => t.path).join(", ")}${orphans.length > 5 ? ", ..." : ""}`);
  return { findings, notes };
}

async function trySignIn(adapter) {
  const { chromium } = require("playwright");
  const browser = await chromium.launch();
  const findings = [];
  const notes = [];
  try {
    const page = await (await browser.newContext()).newPage();
    const [email, wants] = adapter.RUNS[0];
    // CHECK adapter-signin
    try { await adapter.signIn(page, email); } catch (e) { findings.push({ check: "adapter-signin", text: `signing in as ${email} failed: ${String(e.message).split("\n")[0]}` }); return { findings, notes }; }
    const first = adapter.targets().find((t) => wants(t.path));
    if (!first) { findings.push({ check: "adapter-signin", text: `${email} claims no screen to visit after signing in` }); return { findings, notes }; }
    const res = await adapter.visit(page, first.path);
    if (!res) findings.push({ check: "adapter-signin", text: `signed in as ${email}, but ${first.path} did not load` });
    else notes.push(`signed in as ${email} and loaded ${first.path}`);
  } finally { await browser.close(); }
  return { findings, notes };
}

// The controls. Every broken adapter must produce a finding of the named check; the sound one must produce none. A control that
// is silent on a broken adapter, or loud on a sound one, fails the selftest.
function selftest() {
  const ok = () => true;
  const sound = () => ({
    BASE: "http://127.0.0.1:1", PASSWORD: "x", targets: () => [{ path: "/a" }, { path: "/admin/b" }],
    signIn: async () => {}, visit: async () => ({}),
    ADMIN: (p) => p.startsWith("/admin"), SECONDARY: () => false, PRIMARY: (p) => !p.startsWith("/admin"),
    RUNS: [["u@x.org", (p) => !p.startsWith("/admin")], ["a@x.org", (p) => p.startsWith("/admin")]],
  });
  const cases = [
    ["a sound adapter", sound(), null],
    ["no signIn", { ...sound(), signIn: undefined }, "adapter-exports"],
    ["PASSWORD empty", { ...sound(), PASSWORD: "" }, "adapter-exports"],
    ["BASE is not a URL", { ...sound(), BASE: "localhost" }, "adapter-exports"],
    ["RUNS empty", { ...sound(), RUNS: [] }, "adapter-exports"],
    ["a run without a predicate", { ...sound(), RUNS: [["u@x.org"]] }, "adapter-exports"],
    ["no screens", { ...sound(), targets: () => [] }, "adapter-targets"],
    ["a relative path", { ...sound(), targets: () => [{ path: "a" }] }, "adapter-targets"],
    ["a repeated path", { ...sound(), targets: () => [{ path: "/a" }, { path: "/a" }] }, "adapter-targets"],
    ["targets throws", { ...sound(), targets: () => { throw new Error("no routes file"); } }, "adapter-targets"],
    ["a role that visits nothing", { ...sound(), RUNS: [["u@x.org", (p) => !p.startsWith("/admin")], ["a@x.org", () => false]] }, "adapter-roles"],
    ["a screen no role visits", { ...sound(), targets: () => [{ path: "/a" }, { path: "/admin/b" }, { path: "/orphan-but-claimed-by-none" }], RUNS: [["u@x.org", (p) => p === "/a"], ["a@x.org", (p) => p.startsWith("/admin")]] }, "adapter-roles"],
    ["a benign look-alike: one run claims everything", { ...sound(), RUNS: [["a@x.org", ok]] }, null],
    ["a benign look-alike: SECONDARY claims nothing but is not in RUNS", { ...sound(), SECONDARY: () => false }, null],
  ];
  let bad = 0;
  for (const [name, a, wants] of cases) {
    const got = inspect(a).findings.map((f) => f.check);
    const pass = wants === null ? got.length === 0 : got.includes(wants);
    console.log(`${pass ? "  ok " : "FAIL "} ${name}: ${wants === null ? "silent" : "reports " + wants}${pass ? "" : " -- got " + JSON.stringify(got)}`);
    if (!pass) bad++;
  }
  console.log(bad ? `\nSELFTEST FAILED: ${bad}/${cases.length}` : `\nselftest ok: ${cases.length} controls behaved as intended`);
  process.exit(bad ? 1 : 0);
}

(async () => {
  if (process.argv.includes("--selftest")) return selftest();
  const adapter = require(process.env.ADAPTER ? path.resolve(process.env.ADAPTER) : "./targets");
  const result = inspect(adapter);
  if (!process.argv.includes("--static") && result.findings.length === 0) {
    const live = await trySignIn(adapter);
    result.findings.push(...live.findings);
    result.notes.push(...live.notes);
  } else if (process.argv.includes("--static")) result.notes.push("adapter-signin not run (--static)");
  for (const n of result.notes) console.log(`  ${n}`);
  for (const f of result.findings) console.log(`FAIL ${f.check}: ${f.text}`);
  const checks = process.argv.includes("--static") ? 3 : 4;
  console.log(result.findings.length ? `\n${result.findings.length} finding(s) in ${checks} checks` : `\nadapter ok: ${checks} checks, no findings`);
  process.exit(result.findings.length ? 1 : 0);
})();
