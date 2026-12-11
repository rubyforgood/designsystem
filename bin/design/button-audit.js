// AUDIT-READS: RENDER
// Audits every page header against the rule design.md already settles:
//
//   "At most three actions, exactly one of them primary, primary last."
//   "A page has one place for its main action. If a fourth button appears, that is the signal
//    that something else is wrong -- usually a section of the page wanting an action of its own."
//
// That rule was written down and never enforced, which is how /requests came to carry four.
// design.md anticipated the audit -- "the actions container carries `data-page-header='actions'`
// so a spec can count what is in it" -- but nothing ever counted.
//
// A static check cannot do this. Half these actions are conditional on a role or on a count being
// above zero, so the number of buttons a header carries is only knowable once it is rendered with
// real data. /requests shows three to an ORG_USER and four to an ORG_ADMIN.
//
// Run against a seeded development server: bin/start, then `pw bin/design/button-audit.js`.
const chromium = require("playwright")[process.env.BROWSER || "chromium"]; // BROWSER=firefox or webkit runs the same audit in that engine


/*
 * **Every screen, in four passes where the adapter supports it.** The list here named 43 paths and
 * went stale -- `/users` was on it and has since been deleted.
 *
 * Four rather than the usual three: a plain organization user sees a different set of buttons from
 * an admin, and half the point of this audit is that the same action looks the same wherever it
 * appears -- for two *different* users of the same role, not just once. The module supplies the
 * three standard passes plus an optional `PRIMARY_ALT_EMAIL`: a second identity with PRIMARY's
 * role, for adapters that have one. An adapter that doesn't (the reference app has exactly one
 * PRIMARY-role user) simply doesn't export it, and this audit runs the three standard passes
 * instead of crashing trying to sign in as a user that doesn't exist.
 */
const adapter = require("./targets");
const { targets, signIn, visit, RUNS, PRIMARY, BASE, PRIMARY_ALT_EMAIL } = adapter;

// The element that holds a page header's actions. An adapter can export its own PAGE_ACTIONS selector;
// the default is the origin app's `data-page-header="actions"`. A page that has none reads as "a header
// carrying no action", which is not a finding here.
const PAGE_ACTIONS = adapter.PAGE_ACTIONS || '[data-page-header="actions"]';
// Which edge the header's actions are aligned to. The primary is the one nearest that edge: last in a
// right-aligned row (the default), first in a left-aligned one. An adapter says "left" in PAGE_ACTIONS_ALIGN.
const ALIGN = adapter.PAGE_ACTIONS_ALIGN === "left" ? "left" : "right";

// How to read a button's variant back from the page: [class it contains, variant], first match
// wins. An adapter can export its own BUTTON_VARIANTS; this default is the origin app's Tailwind
// strings. Without an adapter's own list, another app's buttons all read "unknown" (found running
// this against SkillRx, whose buttons are `.button-primary` and so on).
const BUTTON_VARIANTS = adapter.BUTTON_VARIANTS || [
  ["bg-brand-600", "primary"],
  ["bg-rose-600", "danger"],
  ["border-slate-300", "secondary"],
  ["hover:bg-rose-50", "ghost-danger"],
  ["hover:bg-slate-100", "ghost"],
];

const PASSES = PRIMARY_ALT_EMAIL ? [...RUNS, [PRIMARY_ALT_EMAIL, PRIMARY]] : RUNS;


async function auditPage(page, path) {
  const res = await page.goto(BASE + path, { waitUntil: "domcontentloaded", timeout: 25000 });
  if (!res || res.status() >= 400) return { path, skipped: `HTTP ${res && res.status()}` };
  await page.waitForTimeout(120);

  return {
    path,
    ...(await page.evaluate(({ variantClasses, actionsSelector }) => {
      // The container is only rendered when there are actions, so its absence means "a header
      // carrying none" rather than "no header" -- which is a different defect, and page-audit's.
      const box = document.querySelector(actionsSelector);
      if (!box) return { header: !!document.querySelector("h1"), noActions: true };

      // The variant survives only in the classes the helper emitted, so it is read back from them.
      const variantOf = (el) => {
        const c = ` ${el.className} `;
        const hit = variantClasses.find(([cls]) => c.includes(cls));
        return hit ? hit[1] : "unknown";
      };

      // A "More actions" trigger is one action however many items hang off it.
      const actions = [...box.querySelectorAll("a, button")].filter((el) => {
        if (el.closest('[role="menu"]')) return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      });

      // design.md fixes the control height at 38px. A variant without a border used to come out
      // 36, so a primary next to a secondary was 2px short -- invisible until a header had few
      // enough buttons to sit on one row.
      const offHeight = [...document.querySelectorAll("a, button")]
        .filter((el) => {
          const c = el.className.toString();
          return c.includes("inline-flex") && c.includes("rounded-lg") && c.includes("px-3.5");
        })
        .map((el) => Math.round(el.getBoundingClientRect().height))
        .filter((h) => h > 2 && h !== 38);

      // Anything in the container that is text and not a control: a status, a count, a note. The
      // container is for actions, and a word set among buttons reads as a button that is switched off.
      const strays = [];
      const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const text = n.textContent.replace(/\s+/g, " ").trim();
        if (!text) continue;
        if (n.parentElement.closest('a, button, [role="menu"], label, select, summary, script, style')) continue;
        strays.push(text.slice(0, 40));
      }

      return {
        header: true,
        strays,
        count: actions.length,
        variants: actions.map(variantOf),
        offHeight,
        labels: actions.map((el) => el.textContent.trim().replace(/\s+/g, " ").slice(0, 44))
      };
    }, { variantClasses: BUTTON_VARIANTS, actionsSelector: PAGE_ACTIONS }))
  };
}

(async () => {
  const browser = await chromium.launch();
  const results = [];
  for (const [email, wants] of PASSES) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    try {
      await signIn(page, email);
    } catch (e) {
      results.push({ role: email.split("@")[0], path: "(sign-in)", skipped: e.message.slice(0, 40) });
      await page.close();
      continue;
    }
    for (const { path } of targets().filter((t) => wants(t.path))) {
      try {
        results.push({ role: email.split("@")[0], ...(await auditPage(page, path)) });
      } catch (e) {
        results.push({ role: email.split("@")[0], path, skipped: e.message.slice(0, 40) });
      }
    }
    await page.close();
  }
  await browser.close();

  const seen = results.filter((r) => r.header && !r.noActions);
  // CHECK actions-at-most-three
  const tooMany = seen.filter((r) => r.count > 3);
  // CHECK one-primary
  const manyPrimary = seen.filter((r) => r.variants.filter((v) => v === "primary").length > 1);
  // CHECK primary-last
  const primaryNotLast = seen.filter(
    (r) => r.variants.includes("primary") && r.variants[ALIGN === "left" ? 0 : r.variants.length - 1] !== "primary"
  );
  // CHECK actions-only-actions
  const withStrays = seen.filter((r) => r.strays.length);
  const unknown = seen.filter((r) => r.variants.includes("unknown"));
  // design.md, "not every page needs a primary": with no primary, the most destructive action
  // must not inherit the last slot, where the main action belongs (/product_drives/:id had
  // [Export] [Make a correction] [Delete], read as the buttons being reversed).
  // CHECK destructive-not-last
  const destructiveLast = seen.filter((r) => /danger/.test(r.variants[r.variants.length - 1] || ""));
  const wrongHeight = results.filter((r) => r.offHeight && r.offHeight.length);

  const report = (title, rows, describe) => {
    console.log(`\n${title}: ${rows.length}`);
    rows.forEach((r) => console.log(`  ${r.role.padEnd(12)} ${r.path.padEnd(34)} ${describe(r)}`));
  };

  console.log(`page headers checked:      ${seen.length} across ${PASSES.length} roles`);
  console.log(`headers carrying no action: ${results.filter((r) => r.noActions && r.header).length}`);
  console.log(`pages with no h1 at all:   ${results.filter((r) => r.header === false).length}`);
  console.log(`skipped:                   ${results.filter((r) => r.skipped).length}`);

  report("more than three actions", tooMany, (r) => `${r.count}: ${r.labels.join(" | ")}`);
  report("more than one primary", manyPrimary, (r) => r.labels.join(" | "));
  report(ALIGN === "left" ? "primary is not first" : "primary is not last", primaryNotLast, (r) => `${r.variants.join(",")} -- ${r.labels.join(" | ")}`);
  report("a destructive action in the last slot", destructiveLast, (r) => `${r.variants.join(",")} -- ${r.labels.join(" | ")}`);
  report("text among the actions that is not an action", withStrays, (r) => r.strays.join(" | "));
  report("a variant the helper never emits", unknown, (r) => r.labels.join(" | "));
  report("not the 38px control height", wrongHeight, (r) => `${r.offHeight.join(", ")}px`);

  const bad = tooMany.length + manyPrimary.length + primaryNotLast.length + destructiveLast.length + withStrays.length + unknown.length +
    wrongHeight.length;
  console.log(`\n${bad} finding(s)`);
  process.exit(0);
})();
