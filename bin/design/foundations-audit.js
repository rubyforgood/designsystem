// AUDIT-READS: RENDER
/*
 * Foundations, read off the rendered page: type, case, elevation, radius, inline styles, and the
 * dark color scheme. Rules FND-001, 004, 007, 011, 012 and 013 in spec/foundations.md.
 *
 *   BASE_URL=http://127.0.0.1:3000 node bin/design/foundations-audit.js
 *   ONLY=/items node bin/design/foundations-audit.js
 *
 * Nothing here knows which typeface, which radius or which shadow is right: those are the adopting
 * team's decisions (the rules' **Decide** field). What it knows is what the rules require of
 * whatever was decided, and it reads *computed* values, so a class that never compiled and a
 * `text-transform` applied from a stylesheet are both seen. An adapter declares its decisions with
 * an optional `FOUNDATIONS` export; a check that needs a decision does nothing until it is made,
 * and says so, rather than guessing a threshold.
 *
 *   FOUNDATIONS = {
 *     maxShadows,      // FND-011: at most this many distinct box-shadows (the named elevations). Unset: skipped.
 *     maxRadii,        // FND-012: at most this many distinct corner radii. Unset: skipped.
 *     darkScheme,      // FND-007: true if the product supports a dark scheme (default false)
 *     allowedFonts,    // FND-001: extra families that may appear beside the one typeface, lowercase
 *     allowTransform,  // FND-004: a CSS selector for text that may be uppercase or capitalized
 *   }
 *
 * Checks, each marked `// CHECK <id>` where it is made:
 *   inline-declaration  FND-013  a `style` attribute with a declaration that is not a custom property
 *   one-typeface        FND-001  more than one font family across the text on a screen
 *   font-origin         FND-001  a font or stylesheet requested from another origin (aborted, so a
 *                                third party is never actually fetched by this audit)
 *   text-transform      FND-004  text that is uppercased or capitalized by CSS
 *   elevation-set       FND-011  more distinct shadows than the named set (needs maxShadows)
 *   radius-set          FND-012  more distinct corner radii than the named set (needs maxRadii)
 *   dark-scheme-live    FND-007  styles change under prefers-color-scheme: dark, and no dark scheme is declared
 *   dark-scheme-contrast FND-007 axe's color-contrast rule, run under the dark scheme, when one is declared
 *
 * Exit 0 when nothing is found, 1 when something is.
 */
const chromium = require("playwright")[process.env.BROWSER || "chromium"]; // BROWSER=firefox or webkit runs the same audit in that engine
const fs = require("fs");
const adapter = require("./targets");
const { signIn, targets, visit, RUNS, BASE } = adapter;

const ONLY = process.env.ONLY ? process.env.ONLY.split(",") : null;
const OPTS = { maxShadows: null, maxRadii: null, darkScheme: false, allowedFonts: [], allowTransform: null, ...(adapter.FOUNDATIONS || {}) };
const AXE = process.env.AXE_PATH || "/tmp/axe/node_modules/axe-core/axe.min.js";
const ORIGIN = new URL(BASE).origin;

// Run in the page. Returns what the screen's own computed styles say, and a color signature used to
// see whether the dark scheme changes anything.
const inspect = (opts) => {
  const visible = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden";
  const label = (el) => `${el.tagName.toLowerCase()}${el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/)[0] : ""}`;
  const els = [...document.body.querySelectorAll("*")].filter(visible);
  const hasText = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
  const textEls = els.filter(hasText);

  // CHECK inline-declaration
  const inline = [];
  for (const el of document.querySelectorAll("[style]")) {
    for (let i = 0; i < el.style.length; i++) {
      const prop = el.style[i];
      if (!prop.startsWith("--")) { inline.push(`${label(el)}[style ${prop}]`); break; }
    }
  }

  // CHECK one-typeface
  const family = (el) => getComputedStyle(el).fontFamily.split(",")[0].trim().replace(/^["']|["']$/g, "").toLowerCase();
  const families = new Map();
  for (const el of textEls) {
    if (el.closest("code, kbd, samp, pre")) continue;
    const f = family(el);
    if (opts.allowedFonts.includes(f)) continue;
    if (!families.has(f)) families.set(f, label(el));
  }

  // CHECK text-transform
  const transformed = textEls
    .filter((el) => ["uppercase", "capitalize"].includes(getComputedStyle(el).textTransform))
    .filter((el) => !(opts.allowTransform && el.matches(opts.allowTransform)))
    .map((el) => `${label(el)} "${(el.textContent || "").trim().slice(0, 24)}"`);

  // A shadow made only of transparent layers (a framework's reset ring) draws nothing.
  const layers = (v) => v.split(/,(?![^(]*\))/).map((s) => s.trim()).filter((s) => s && !/rgba\(\s*0,\s*0,\s*0,\s*0\s*\)/.test(s));
  const shadows = new Map();
  const radii = new Map();
  for (const el of els) {
    const cs = getComputedStyle(el);
    if (cs.boxShadow && cs.boxShadow !== "none") {
      const v = layers(cs.boxShadow).join(", ");
      if (v && !shadows.has(v)) shadows.set(v, label(el));
    }
    const corners = [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius]
      .map((r) => (r.endsWith("%") ? r : parseFloat(r) >= 1000 ? "pill" : `${parseFloat(r)}px`));
    if (corners.every((c) => c === "0px")) continue;
    const key = corners.every((c) => c === corners[0]) ? corners[0] : corners.join(" ");
    if (!radii.has(key)) radii.set(key, label(el));
  }

  const signature = els.map((el) => { const cs = getComputedStyle(el); return cs.color + "|" + cs.backgroundColor + "|" + cs.borderTopColor; });
  return {
    read: textEls.length,
    inline: [...new Set(inline)],
    families: [...families],
    transformed: [...new Set(transformed)],
    shadows: [...shadows],
    radii: [...radii],
    signature,
  };
};

(async () => {
  const browser = await chromium.launch();
  const all = targets().filter((t) => !ONLY || ONLY.includes(t.path));
  const findings = [];
  let checked = 0, read = 0;
  const skipped = [];
  if (OPTS.maxShadows == null) skipped.push("elevation-set (FOUNDATIONS.maxShadows is not declared)");
  if (OPTS.maxRadii == null) skipped.push("radius-set (FOUNDATIONS.maxRadii is not declared)");

  for (const [email, wants] of RUNS) {
    const mine = all.filter((t) => wants(t.path));
    if (!mine.length) continue;
    const page = await browser.newPage();
    await signIn(page, email).catch(() => {});
    let foreign = [];
    // CHECK font-origin
    await page.route("**/*", (route) => {
      const req = route.request();
      const type = req.resourceType();
      if ((type === "font" || type === "stylesheet") && !req.url().startsWith("data:") && new URL(req.url()).origin !== ORIGIN) {
        foreign.push(`${type} from ${new URL(req.url()).origin}`);
        return route.abort();
      }
      return route.continue();
    });
    for (const t of mine) {
      foreign = [];
      await page.emulateMedia({ colorScheme: "light" });
      const res = await visit(page, t.path).catch(() => null);
      if (!res) continue;
      checked++;
      const m = await page.evaluate(inspect, OPTS);
      read += m.read;
      const problems = [];
      if (m.inline.length) problems.push("FND-013 inline declaration: " + m.inline.slice(0, 3).join(", "));
      if (m.families.length > 1) problems.push("FND-001 more than one typeface: " + m.families.map(([f, where]) => `${f} (${where})`).join(", "));
      for (const f of new Set(foreign)) problems.push("FND-001 third-party request: " + f);
      if (m.transformed.length) problems.push("FND-004 text-transform: " + m.transformed.slice(0, 3).join(", "));
      // CHECK elevation-set
      if (OPTS.maxShadows != null && m.shadows.length > OPTS.maxShadows) problems.push(`FND-011 ${m.shadows.length} shadows, the named set is ${OPTS.maxShadows}: ${m.shadows.map(([v, w]) => w).join(", ")}`);
      // CHECK radius-set
      if (OPTS.maxRadii != null && m.radii.length > OPTS.maxRadii) problems.push(`FND-012 ${m.radii.length} corner radii, the named set is ${OPTS.maxRadii}: ${m.radii.map(([v, w]) => `${v} (${w})`).join(", ")}`);

      await page.emulateMedia({ colorScheme: "dark" });
      const dark = await page.evaluate(inspect, OPTS);
      if (!OPTS.darkScheme) {
        // CHECK dark-scheme-live
        const changed = m.signature.reduce((n, s, i) => n + (dark.signature[i] !== undefined && dark.signature[i] !== s ? 1 : 0), 0);
        if (changed) problems.push(`FND-007 ${changed} element(s) change under prefers-color-scheme: dark, and this product declares no dark scheme`);
      } else {
        if (!fs.existsSync(AXE)) { console.log(`AXE_PATH ${AXE} does not exist, so the dark-scheme contrast check cannot run`); process.exit(1); }
        await page.addScriptTag({ path: AXE });
        // CHECK dark-scheme-contrast
        const bad = await page.evaluate(async () => {
          const r = await axe.run(document, { runOnly: { type: "rule", values: ["color-contrast"] }, resultTypes: ["violations"] });
          return r.violations.flatMap((v) => v.nodes.map((n) => n.target.join(" ")));
        });
        if (bad.length) problems.push(`FND-007 ${bad.length} contrast failure(s) in the dark scheme: ${bad.slice(0, 3).join(", ")}`);
      }
      await page.emulateMedia({ colorScheme: "light" });
      if (problems.length) findings.push({ path: t.path, problems });
    }
    await page.close();
  }
  await browser.close();

  console.log(`${checked} screens checked, ${read} text elements read`);
  skipped.forEach((s) => console.log(`skipped: ${s}`));
  console.log("");
  if (!findings.length) { console.log("no foundations findings"); return; }
  const byProblem = {};
  for (const { path, problems } of findings) for (const p of problems) (byProblem[p] ||= []).push(path);
  for (const [p, paths] of Object.entries(byProblem).sort((a, b) => b[1].length - a[1].length)) {
    console.log(`== ${p} — ${paths.length} screen(s)`);
    paths.slice(0, 8).forEach((x) => console.log("   " + x));
    if (paths.length > 8) console.log(`   …and ${paths.length - 8} more`);
    console.log("");
  }
  console.log(`${findings.length} screen(s) with findings`);
  process.exit(1);
})();
