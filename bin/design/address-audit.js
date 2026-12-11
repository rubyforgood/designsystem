// AUDIT-READS: RENDER
// Checks that every screen collecting an address asks for it the same way, and in a way a browser can fill.
//
// Per address field:
//
//   1. AUTOCOMPLETE  it has the token for its role (PAT-012), or says `off` on purpose.
//   2. POSTAL        a postal code is text, never `type="number"` (PAT-013), and says it is numeric if it is.
//   3. NAMED         it has an accessible name at all, from a label or an aria-label.
//
// and four the adapter opts into, because they are a project's own decisions and not a portable rule:
//
//   ADDRESS_LABELS        { street, line1, line2, city, state, zip }: the one word the project uses for each
//                         part. A label may carry a qualifier in front ("Guardian ZIP code") but must end in it.
//   ADDRESS_STATE_SELECT  true: a state or region is chosen from a list, never typed.
//   ADDRESS_PARTS_ONLY    true: a single freeform `address` box is itself a finding.
//   ADDRESS_POSTAL_NUMERIC false: the postal code can hold letters (a UK postcode), so no numeric inputmode.
//
// Roles are read off the field's *name* rather than a list of screens, so a form that adds an address field is
// audited the day it is written. That is the lesson from `tooltip-audit.js`, which carried a hardcoded page
// list and reported zero while there were fourteen.
//
// Usage: pw bin/design/address-audit.js  (with an adapter in ./targets.js)
const chromium = require("playwright")[process.env.BROWSER || "chromium"]; // BROWSER=firefox or webkit runs the same audit in that engine
const fs = require("fs");
const adapter = require("./targets");
const { signIn, targets, BASE, RUNS } = adapter;
const LABELS = adapter.ADDRESS_LABELS || null;
const STATE_SELECT = !!adapter.ADDRESS_STATE_SELECT;
// A postal code that is numeric (a US ZIP) asks for the numeric keypad; one that is not (a UK postcode) does not.
const NUMERIC_POSTAL = adapter.ADDRESS_POSTAL_NUMERIC !== false;
const PARTS_ONLY = !!adapter.ADDRESS_PARTS_ONLY;

// Targets come from the seam, which regenerates the list when it is older than the routes
// file *or* the generator. Reading /tmp/targets.json directly meant a stale list silently, or
// ENOENT on a machine that had never run another audit.
// Pages that hold an address form but are not routes are listed by the adapter, the way a modal is.
const TARGETS = [...targets(), ...(adapter.ADDRESS_PAGES || []).map((p) => ({ path: p }))];

// The WHATWG autofill token for each part of an address. `street-address` is a multi-line whole address (for a
// textarea); a form with two street lines uses `address-line1` and `address-line2` instead. A single one-line
// street box takes either: it is the whole street address, and it is also the first line.
const ROLES = {
  street: { key: "street", token: "street-address", alsoOneLine: "address-line1" },
  line1: { key: "line1", token: "address-line1" },
  line2: { key: "line2", token: "address-line2" },
  city: { key: "city", token: "address-level2" },
  state: { key: "state", token: "address-level1" },
  zip: { key: "zip", token: "postal-code" },
  // One box holding the whole address; it takes the multi-line token.
  whole: { key: "whole", token: "street-address" }
};

const COLLECT = () => [...document.querySelectorAll("main input, main select, main textarea")]
  .filter((el) => el.type !== "hidden")
  .map((el) => {
    const key = (el.name || el.id || "").toLowerCase();
    // Read the role off the field name. Order matters: `program_address1` must match line1 before
    // the bare `address` rule claims it, and `zips_served` is a list of ZIPs rather than this
    // record's own, so it is not an address field and gets no token.
    let role = null;
    if (/zips_served|zip_codes_served/.test(key)) role = null;
    else if (/address_?1\b|address\[1\]|addressline1/.test(key)) role = "line1";
    else if (/address_?2\b|address\[2\]|addressline2/.test(key)) role = "line2";
    else if (/\bstreet\b/.test(key)) role = "street";
    else if (/\bcity\b/.test(key)) role = "city";
    else if (/\bstate\b/.test(key) && !/united_states/.test(key)) role = "state";
    else if (/zip|postal|post_?code/.test(key)) role = "zip";
    else if (/address/.test(key) && !/email/.test(key)) role = "whole";
    if (!role) return null;

    return {
      name: el.name || el.id, role,
      tag: el.tagName.toLowerCase(), type: el.type,
      options: el.tagName === "SELECT" ? el.options.length : null,
      label: (el.labels?.[0]?.textContent || "").replace(/\s+/g, " ").replace(/\s*\*$/, "").trim(),
      aria: el.getAttribute("aria-label") || "",
      autocomplete: el.getAttribute("autocomplete") || "",
      inputmode: el.getAttribute("inputmode") || ""
    };
  })
  .filter(Boolean);

(async () => {
  const browser = await chromium.launch();
  let fields = 0;
  let screens = 0;
  const findings = [];
  const thirdParty = [];

  for (const [email, wants] of RUNS) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    const page = await ctx.newPage();
    await signIn(page, email);

    for (const { path } of TARGETS.filter((t) => wants(t.path))) {
      await page.goto(BASE + path, { waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {});
      await page.waitForTimeout(120);
      const found = await page.evaluate(COLLECT).catch(() => []);
      if (!found.length) continue;
      screens++;

      const bad = [];
      for (const f of found) {
        fields++;
        const want = ROLES[f.role];
        const named = f.label || f.aria;

        // CHECK address-named
        if (!named) bad.push(`${f.name} has no accessible name`);
        if (PARTS_ONLY && f.role === "whole") {
          bad.push(`${f.name} is one freeform box; an address is street, city, state and ZIP`);
        }
        // `off` is a declaration, not an omission: this address belongs to someone other than the
        // person filling the form in, so autofilling it would put the wrong address in the record.
        // WCAG 1.3.5 asks for a token on fields collecting the *user's own* information. Counted
        // and printed rather than waved through, so the exemption stays visible.
        if (f.autocomplete === "off") {
          thirdParty.push(`${path}: ${f.name}`);
        } else {
          // CHECK address-autocomplete
          if (f.autocomplete !== want.token && !(want.alsoOneLine && f.tag === "input" && f.autocomplete === want.alsoOneLine)) bad.push(`${f.name} autocomplete=${f.autocomplete || "(none)"}, wanted ${want.token}`);
        }
        if (STATE_SELECT && f.role === "state" && f.tag !== "select") {
          bad.push(`${f.name} is a ${f.tag}, not a list of states`);
        }
        // CHECK postal-not-number
        if (f.role === "zip" && f.type === "number") {
          bad.push(`${f.name} is type=number, which can be incremented by accident and gives no feedback on a wrong character`);
        }
        // CHECK postal-inputmode
        if (f.role === "zip" && f.type !== "number" && f.inputmode !== "numeric" && NUMERIC_POSTAL) {
          bad.push(`${f.name} has no numeric inputmode`);
        }
        // The words for the part are the project's; a screen may put a qualifier in front of them.
        // "Guardian ZIP code" is right, it says *whose*; what this catches is the same part spelled
        // differently from one screen to the next ("Zip code", "Zipcode", "ZIP code"): the qualifier
        // is free, the part is not.
        if (LABELS && named && LABELS[want.key] && !named.endsWith(LABELS[want.key])) {
          bad.push(`${f.name} is labeled "${named}", which does not end in "${LABELS[want.key]}"`);
        }
      }

      const unique = [...new Set(bad)];
      console.log(`  ${unique.length ? "FAIL" : "ok  "} ${path.padEnd(38)} ${found.length} address field(s)`);
      unique.forEach((b) => { console.log(`       ${b}`); findings.push(`${path}: ${b}`); });
    }
    await ctx.close();
  }
  await browser.close();

  if (thirdParty.length) {
    console.log("\nautocomplete=off -- somebody else's address, so the browser must not fill it:");
    [...new Set(thirdParty)].forEach((t) => console.log(`  ${t}`));
  }

  console.log(`\n${screens} screen(s) with address fields, ${fields} address fields, ${findings.length} finding(s).`);
  process.exit(findings.length ? 1 : 0);
})();
