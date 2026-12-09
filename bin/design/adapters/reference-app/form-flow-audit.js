// AUDIT-READS: RENDER
/*
 * Does a form behave the way the Patterns chapter's "Forms and validation" rules say, on a real page?
 *
 *   BASE_URL=http://127.0.0.1:3000 pw bin/design/form-flow-audit.js
 *   ONLY=/projects/new pw bin/design/form-flow-audit.js
 *
 * For each form it visits, it reads the form, leaves each field with the keyboard, fills the optional
 * text fields with a marker value, submits it with the required ones empty, and reads what came back.
 * Submitting with required fields empty is safe: it fails validation, so nothing is created. A form that
 * accepts the empty submit is reported as one the probe could not exercise, never as a pass.
 *
 * What it checks, rule by rule (spec/patterns.md):
 *
 *   PAT-001  the form carries `novalidate`, so the browser raises none of its own messages
 *   PAT-002  no error appears before the submit, after leaving every field
 *   PAT-003  the values entered are still in the form after a failed submit
 *   PAT-004  one failed submit raises one alert, not two
 *   PAT-006  every field marked required that was left empty is flagged invalid
 *
 * It reads only what any page exposes: `novalidate`, `aria-invalid`, `role=alert` (looking inside shadow
 * roots) and field values. It does not depend on a class name, so it runs unmodified against any adapter.
 * An adapter can export `FORMS`, a predicate on a target, to say which targets are forms to submit; without
 * it a target's action must be `new`, which is a Rails convention and the only one this file assumes. It can
 * also export `FORM_PAGES`, paths of forms that are not routes.
 */
const { chromium } = require("playwright");
const adapter = require("./targets");
const { signIn, targets, BASE, RUNS } = adapter;

const ONLY = process.env.ONLY ? process.env.ONLY.split(",") : null;
const isForm = adapter.FORMS || ((t) => t.action === "new");
// A form is not always a route (a modal never is), so an adapter can also list form pages by path, the way
// it lists modals: FORM_PAGES.
const TARGETS = [...targets().filter(isForm), ...(adapter.FORM_PAGES || []).map((path) => ({ path }))].filter(
  (t, i, all) => (!ONLY || ONLY.includes(t.path)) && all.findIndex((x) => x.path === t.path) === i,
);

// Handed to page.evaluate, which serializes it: nothing from this scope is visible inside.
const readForm = () => {
  const visible = (e) => e.offsetParent !== null || e.getClientRects().length > 0;
  const controls = (f) => [...f.querySelectorAll("input:not([type=hidden]):not([type=submit]):not([type=button]):not([type=image]), select, textarea")].filter(visible);
  const forms = [...document.querySelectorAll("form")].filter(visible).sort((a, b) => controls(b).length - controls(a).length);
  const form = forms[0];
  if (!form || !controls(form).length) return { noForm: true };
  const fields = controls(form).map((f, i) => ({
    key: f.name || f.id || `#${i}`,
    type: f.tagName === "TEXTAREA" ? "textarea" : f.type,
    required: !!(f.required || f.getAttribute("aria-required") === "true"),
    value: f.value,
  }));
  form.setAttribute("data-flow-probe", "1");
  return {
    novalidate: form.noValidate,
    blocks: !form.checkValidity(),
    fields,
    hasSubmit: !!form.querySelector("button[type=submit], button:not([type]), input[type=submit]"),
  };
};

const readAfter = () => {
  const visible = (e) => e.offsetParent !== null || e.getClientRects().length > 0;
  const controls = (f) => [...f.querySelectorAll("input:not([type=hidden]):not([type=submit]):not([type=button]):not([type=image]), select, textarea")].filter(visible);
  const forms = [...document.querySelectorAll("form")].filter(visible).sort((a, b) => controls(b).length - controls(a).length);
  const form = forms[0];
  // Alerts, looking inside shadow roots. Only the outermost counts: an alert inside an alert is one
  // announcement. An empty one (a placeholder region) announces nothing.
  const alerts = [];
  const walk = (root) => {
    for (const el of root.querySelectorAll("*")) {
      if (el.shadowRoot) walk(el.shadowRoot);
      if (!el.matches('[role="alert"], [aria-live="assertive"]')) continue;
      if (!visible(el) || !(el.textContent.trim() || (el.getRootNode().host && el.getRootNode().host.textContent.trim()))) continue;
      if (alerts.some((a) => a.contains(el))) continue;
      alerts.push(el);
    }
  };
  walk(document);
  return {
    replaced: !document.querySelector("[data-flow-probe]"),
    alerts: alerts.length,
    fields: form ? controls(form).map((f, i) => ({ key: f.name || f.id || `#${i}`, value: f.value, invalid: f.getAttribute("aria-invalid") === "true" })) : [],
  };
};

(async () => {
  const browser = await chromium.launch();
  const findings = [];
  const unexercised = [];
  let formsChecked = 0, fieldsRead = 0;

  for (const [email, belongs] of RUNS) {
    let page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    // A submit that asks "are you sure?" is accepted, or it reads as a form that did nothing.
    page.on("dialog", (d) => d.accept().catch(() => {}));
    await signIn(page, email).catch(() => {});
    for (const t of TARGETS) {
      if (!belongs(t.path)) continue;
      try {
        const r = await page.goto(BASE + t.path, { waitUntil: "domcontentloaded", timeout: 40000 });
        if (!r || r.status() >= 400) continue;
      } catch { continue; }
      await page.waitForTimeout(400);
      const form = await page.evaluate(readForm);
      if (form.noForm) continue;
      formsChecked++;
      fieldsRead += form.fields.length;
      const found = [];

      // CHECK form-novalidate
      if (!form.novalidate) found.push(`no novalidate: the browser can raise its own messages${form.blocks ? " (and would have blocked the submit)" : ""}`);

      // Leave every field with the keyboard, in order, and see whether anything complained.
      await page.evaluate(() => {
        const f = document.querySelector("[data-flow-probe]");
        const first = f.querySelector("input:not([type=hidden]):not([type=submit]):not([type=button]), select, textarea");
        first && first.focus();
      });
      for (let i = 0; i < form.fields.length; i++) await page.keyboard.press("Tab");
      await page.waitForTimeout(250);
      const early = await page.evaluate(readAfter);
      // CHECK errors-wait-for-submit
      if (early.alerts > 0 || early.fields.some((f) => f.invalid)) found.push("an error appeared before the form was submitted, after leaving each field");

      // Marker values in the optional text fields, then an empty submit of the rest.
      const sentinels = {};
      await page.evaluate(() => {
        const f = document.querySelector("[data-flow-probe]");
        const els = [...f.querySelectorAll("input:not([type=hidden]):not([type=submit]):not([type=button]), select, textarea")];
        els.forEach((el, i) => {
          const isText = el.tagName === "TEXTAREA" || ["text", "search"].includes(el.type);
          if (isText && !(el.required || el.getAttribute("aria-required") === "true") && !el.value) {
            el.value = `flowcheck-${i}`;
            el.dispatchEvent(new Event("input", { bubbles: true }));
            el.dispatchEvent(new Event("change", { bubbles: true }));
          }
        });
      });
      const filled = await page.evaluate(() => {
        const f = document.querySelector("[data-flow-probe]");
        return [...f.querySelectorAll("input:not([type=hidden]), textarea")].map((el, i) => ({ key: el.name || el.id || `#${i}`, value: el.value })).filter((x) => x.value.startsWith("flowcheck-"));
      });
      filled.forEach((x) => (sentinels[x.key] = x.value));

      const submit = await page.$("[data-flow-probe] button[type=submit], [data-flow-probe] button:not([type]), [data-flow-probe] input[type=submit]");
      if (!submit) { unexercised.push([t.path, "no submit control"]); if (found.length) findings.push({ path: t.path, found }); continue; }
      await submit.click().catch(() => {});
      await page.waitForTimeout(1200);
      const after = await page.evaluate(readAfter);
      const flagged = after.fields.some((f) => f.invalid) || after.alerts > 0;
      if (!after.replaced && !flagged) {
        unexercised.push([t.path, "the empty submit changed nothing"]);
        if (found.length) findings.push({ path: t.path, found });
        continue;
      }

      const kept = Object.entries(sentinels).filter(([k, v]) => after.fields.some((f) => f.key === k && f.value === v)).length;
      // CHECK values-kept
      if (Object.keys(sentinels).length && kept < Object.keys(sentinels).length) found.push(`the form came back without ${Object.keys(sentinels).length - kept} of ${Object.keys(sentinels).length} value(s) the person had entered`);

      const emptyRequired = form.fields.filter((f) => f.required && !f.value && f.type !== "checkbox" && f.type !== "radio");
      const notFlagged = emptyRequired.filter((f) => !after.fields.some((a) => a.key === f.key && a.invalid));
      // CHECK required-enforced
      if (emptyRequired.length && notFlagged.length) found.push(`${notFlagged.length} of ${emptyRequired.length} empty required field(s) not flagged invalid after the submit`);

      // CHECK one-alert
      if (after.alerts > 1) found.push(`${after.alerts} alerts for one failed submit`);

      if (found.length) findings.push({ path: t.path, found });
    }
    await page.close();
  }

  console.log(`${formsChecked} form(s) checked, ${fieldsRead} field(s) read`);
  if (unexercised.length) {
    // Always printed: a form the probe could not drive has not passed.
    console.log(`\n${unexercised.length} form(s) an empty submit does not exercise:`);
    unexercised.forEach(([p, why]) => console.log("   " + p.padEnd(40) + why));
  }
  if (!findings.length) { console.log("\nno findings"); await browser.close(); return; }
  const byProblem = {};
  for (const { path, found } of findings) for (const f of found) (byProblem[f] ||= []).push(path);
  console.log("");
  for (const [p, paths] of Object.entries(byProblem).sort((a, b) => b[1].length - a[1].length)) {
    console.log(`== ${p} — ${paths.length} form(s)`);
    paths.forEach((x) => console.log("   " + x));
  }
  console.log(`\n${findings.length} form(s) with findings`);
  await browser.close();
  process.exitCode = 1;
})();
