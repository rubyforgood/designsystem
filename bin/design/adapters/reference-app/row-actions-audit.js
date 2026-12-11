// AUDIT-READS: RENDER
// Audits how a table's *actions column* behaves, which no other check here asks about.
//
// `table-audit.js` checks the visual weight of a row action (`:ghost`) and how many badges a row
// carries. Both can be perfect while the column itself is a mess: three buttons inline on one table
// and two behind a kebab on the next, a column that is 349px wide on one page and 60px on another,
// and — the one that gets reported — a column whose shape changes as you read *down* it, because
// the actions are picked by a `case` on the row's status.
//
// design.md settles the rule; this reports where the app does not follow it, and the two cases the
// rule did not cover:
//
//   3+ inline, no menu   design.md says three or more collapse. Three tables do not.
//   varies row to row    the action set depends on status or role, so the column never settles.
//   mixed heights        a labeled 30px ghost button beside a 28px kebab trigger.
//   menu for <=2         a menu where the actions would fit inline.
//
// Usage: pw bin/design/row-actions-audit.js
const chromium = require("playwright")[process.env.BROWSER || "chromium"]; // BROWSER=firefox or webkit runs the same audit in that engine
const { execSync } = require("child_process");
const adapter = require("./targets");
const { signIn, targets: allTargets, BASE, RUNS, PRIMARY, ADMIN } = adapter;

// What this audit reads from an adapter, all optional (the defaults are the Rails app this suite began in):
//   TABLES              selector for the tables that hold records            default "table.data-table"
//   ROW_ACTIONS_HEADER  the text of the last column's header cell             default "Actions"
//   TABLE_PAGES         () => paths of the pages to read, signed in as the    default: the Rails index pages
//                       first run's person; a page that is not a route can be listed here
//   BUTTON_VARIANTS     [class, variant] pairs, as button-audit.js reads them  default: the Rails app's
const TABLES = adapter.TABLES || "table.data-table";
const ROW_ACTIONS_HEADER = adapter.ROW_ACTIONS_HEADER || "Actions";
const BUTTON_VARIANTS = adapter.BUTTON_VARIANTS || [
  ["bg-brand-600", "primary"],
  ["bg-rose-600", "danger"],
  ["border-slate-300", "secondary"],
  ["hover:bg-rose-50", "ghost-danger"],
  ["hover:bg-slate-100", "ghost"]
];

const PASSWORD = process.env.SEED_PASSWORD || "password!";

// This audit only needs two of the seam's three roles -- derived from RUNS rather than
// hardcoded, so it stays correct if the seam's emails or env overrides ever change.
const ROLES = Object.fromEntries(
  RUNS.filter(([, p]) => p === PRIMARY || p === ADMIN)
    .map(([email, p]) => [p === PRIMARY ? "bank" : "super", email])
);


// Whether a control is drawn: it has a box, it is not visibility:hidden, and it and its ancestors are not all but
// transparent. A control left out by `display: none` has no box, so it counts as hidden too. Passed into the page
// as source, so the probe and the focus test use the one definition.
const HIDDEN_SRC = String(function hiddenAtRest(el) {
  const r = el.getBoundingClientRect();
  if (r.width < 1 || r.height < 1) return true;
  if (getComputedStyle(el).visibility === "hidden") return true;
  let o = 1;
  for (let n = el; n && n !== document.documentElement; n = n.parentElement) o *= parseFloat(getComputedStyle(n).opacity);
  return o < 0.05;
});
const IN_PANEL = '[role="menu"], [data-popover-target="panel"], [data-popover-panel], [hidden], dialog';

// Reads one table's actions column: how many controls each row shows, whether there is a menu
// trigger, and the distinct heights. Only the *last* cell, which is where a row's actions live.
const PROBE = ({ tablesSelector, headerText, variantClasses, hiddenSrc, inPanel }) => {
  const hiddenAtRest = new Function("return " + hiddenSrc)();
  const table = document.querySelector(tablesSelector);
  if (!table) return null;
  const rows = [...table.querySelectorAll("tbody tr")].slice(0, 40);
  if (!rows.length) return { empty: true };

  // Only tables that *have* an actions column. Reading the last cell of every table treats a data
  // cell of conditional links as a ragged actions column -- /events has no actions at all and was
  // reported as varying row to row. The header is the reliable marker now that all 43 are
  // identical: `<th scope="col" class="text-right"><span class="sr-only">Actions</span></th>`.
  const headers = [...table.querySelectorAll("thead th")];
  const last = headers[headers.length - 1];
  if (!last || last.textContent.trim() !== headerText) return { noActionsColumn: true };

  document.querySelectorAll("[data-ra-hidden]").forEach((e) => e.removeAttribute("data-ra-hidden"));
  const nameOf = (el) => {
    const by = el.getAttribute("aria-labelledby");
    const text = by ? by.split(/\s+/).map((i) => (document.getElementById(i) || {}).textContent || "").join(" ") : "";
    return (el.getAttribute("aria-label") || text || el.innerText || el.value || el.getAttribute("title") || "")
      .replace(/\s+/g, " ").trim().toLowerCase();
  };
  const variantOf = (el) => {
    const c = ` ${el.className} `;
    const hit = variantClasses.find(([cls]) => c.includes(cls));
    return hit ? hit[1] : "unknown";
  };
  const per = rows.map((tr) => {
    const cell = tr.lastElementChild;
    if (!cell) return null;
    // Every control in the cell that is not inside a closed menu or dialog, drawn or not: a control hidden
    // until the row is hovered is still a control the row has.
    const all = [...cell.querySelectorAll("a[href], button")].filter((e) => !e.closest(inPanel));
    const hidden = all.filter(hiddenAtRest);
    hidden.forEach((e) => e.setAttribute("data-ra-hidden", "1"));
    const rowHeader = ((tr.querySelector('th[scope="row"]') || {}).textContent || "").replace(/\s+/g, " ").trim().toLowerCase();
    const controls = [...cell.querySelectorAll("a, button")].filter((e) => e.offsetParent !== null);
    // The panel is in the DOM while closed, so its items can be counted without opening it.
    // Without this a kebab row reads as "1 action" and a table with five actions behind a menu
    // looks identical to one with a single button.
    const panel = cell.querySelector("[data-popover-target='panel'], [role='menu'], [data-popover-panel]");
    const inMenu = panel ? panel.querySelectorAll("a, button").length : 0;
    return {
      n: controls.length,
      hidden: hidden.length,
      keys: all.map((e) => nameOf(e) + "|" + rowHeader),
      filled: all.filter((e) => ["primary", "danger"].includes(variantOf(e))).map(nameOf),
      total: controls.length + inMenu - (inMenu ? 1 : 0),
      menu: !!cell.querySelector("[aria-haspopup], [data-popover-target]"),
      heights: [...new Set(controls.map((e) => Math.round(e.getBoundingClientRect().height)))],
      widths: [...new Set(controls.map((e) => Math.round(e.getBoundingClientRect().width)))]
    };
  }).filter(Boolean);

  const lastCell = table.querySelector("tbody tr:last-child > *:last-child");
  return {
    rows: per.length,
    counts: [...new Set(per.map((x) => x.n))].sort((a, z) => a - z),
    totals: [...new Set(per.map((x) => x.total))].sort((a, z) => a - z),
    menu: per.some((x) => x.menu),
    hidden: per.reduce((a, x) => a + x.hidden, 0),
    keys: per.flatMap((x) => x.keys),
    filled: [...new Set(per.flatMap((x) => x.filled))],
    heights: [...new Set(per.flatMap((x) => x.heights))].sort((a, z) => a - z),
    columnWidth: lastCell ? Math.round(lastCell.getBoundingClientRect().width) : null
  };
};

(async () => {
  // From the seam, which regenerates when the list is older than the routes file or the
  // generator. This shelled out on every run: correct, but it spawned Rails each time and
  // skipped the cache whose staleness rule is the point.
  const targets = allTargets()
    .filter((t) => t.action === "index" || /inventory|quantity_and_location/.test(t.path));

  // Two tables that matter here are not on an index route: the organization page's users table and
  // the same table on its own page. Both were named in the report that prompted this audit.
  targets.push({ path: "/organization", controller: "organizations", action: "show" });
  targets.push({ path: "/users", controller: "users", action: "index" });

  const probeArgs = { tablesSelector: TABLES, headerText: ROW_ACTIONS_HEADER, variantClasses: BUTTON_VARIANTS, hiddenSrc: HIDDEN_SRC, inPanel: IN_PANEL };
  const roleFor = (c) => (c.startsWith("admin") ? "super" : "bank");
  const browser = await chromium.launch();
  const seen = [];

  // One person, the adapter's own pages -- or, with no TABLE_PAGES, the Rails app's two roles and index pages.
  const plan = adapter.TABLE_PAGES
    ? [[RUNS[0][0], adapter.TABLE_PAGES().map((path) => ({ path }))]]
    : Object.entries(ROLES).map(([role, email]) => [email, targets.filter((t) => roleFor(t.controller) === role && !t.controller.startsWith("partners/"))]);

  for (const [email, pages] of plan) {
    const context = await browser.newContext({ viewport: { width: 1600, height: 900 } });
    const page = await context.newPage();
    await signIn(page, email);
    for (const t of pages) {
      const resp = await page.goto(BASE + t.path, { waitUntil: "networkidle", timeout: 45000 }).catch(() => null);
      if (!resp || resp.status() !== 200) continue;
      const r = await page.evaluate(PROBE, probeArgs);
      if (!r || r.empty || r.noActionsColumn) continue;
      const entry = { path: t.path, ...r, focusHidden: 0, touchHidden: 0 };
      // Hidden at rest is allowed only if keyboard focus reveals it and a touch device always draws it.
      if (r.hidden) {
        const focused = await page.evaluate(() => { const el = document.querySelector("[data-ra-hidden]"); el.focus(); return document.activeElement === el; });
        await page.waitForTimeout(500);
        const stillHidden = await page.evaluate((src) => {
          const hiddenAtRest = new Function("return " + src)();
          return hiddenAtRest(document.querySelector("[data-ra-hidden]"));
        }, HIDDEN_SRC);
        entry.focusHidden = focused && !stillHidden ? 0 : 1;
        const touch = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
        const tp = await touch.newPage();
        await signIn(tp, email);
        const tr = await tp.goto(BASE + t.path, { waitUntil: "networkidle", timeout: 45000 }).catch(() => null);
        if (tr && tr.status() === 200) entry.touchHidden = ((await tp.evaluate(PROBE, probeArgs)) || {}).hidden || 0;
        await touch.close();
      }
      seen.push(entry);
    }
    await context.close();
  }
  await browser.close();

  const withActions = seen.filter((t) => Math.max(...t.counts) > 0 || t.hidden > 0);
  console.log(`${seen.length} tables, ${withActions.length} with row actions\n`);
  console.log("path".padEnd(34) + "visible      total        menu  heights   column");
  seen.forEach((t) => console.log(
    t.path.padEnd(34) + ("[" + t.counts.join(",") + "]").padEnd(13) +
    ("[" + t.totals.join(",") + "]").padEnd(13) +
    (t.menu ? "yes   " : "no    ") + t.heights.join(",").padEnd(10) + (t.columnWidth ?? "?") + "px"));

  const findings = [];
  const add = (why, list, detail) => list.forEach((t) => findings.push({ why, path: t.path, detail: detail ? detail(t) : JSON.stringify(t.counts) }));
  // CHECK actions-menu-at-three
  add("3+ inline, no menu", withActions.filter((t) => !t.menu && Math.max(...t.counts) >= 3));
  // Rows that *have* actions, disagreeing about how many. A row with none at all is counted
  // separately below: an empty actions cell is not a ragged column, it is a row with nothing to do.
  const acting = (t) => [...new Set(t.counts.filter((c) => c > 0))];
  // CHECK actions-stable
  add("varies row to row", withActions.filter((t) => acting(t).length > 1));
  add("mixed control heights", withActions.filter((t) => t.heights.length > 1));
  // CHECK actions-visible-without-hover
  add("hidden at rest, not on focus", withActions.filter((t) => t.hidden && t.focusHidden), (t) => `${t.hidden} control(s) hidden until the row is hovered; keyboard focus does not show them`);
  // CHECK actions-visible-without-hover
  add("hidden at rest, not on touch", withActions.filter((t) => t.hidden && t.touchHidden), (t) => `${t.touchHidden} control(s) still hidden on a touch device`);
  // CHECK actions-named-by-row
  add("not named by row", withActions.filter((t) => {
    const named = t.keys.filter((k) => !k.startsWith("|"));
    return new Set(named).size < named.length;
  }), (t) => `${[...new Set(t.keys.filter((k, i) => !k.startsWith("|") && t.keys.indexOf(k) !== i))].map((k) => k.split("|")[0]).join(", ")} -- the same name in more than one row`);
  // CHECK actions-quiet
  add("a filled action in a row", withActions.filter((t) => t.filled.length), (t) => `filled: ${t.filled.join(", ")}`);

  // Advisory, not a failure, and the distinction is the point.
  //
  // design.md says a table collapses when three or more actions are possible OR when *which*
  // actions exist depends on status, role or state. This audit sees one render of one seed, so it
  // can see the count but not the variance: /items builds Delete, Deactivate or a disabled
  // Deactivate from the item's state, and on seed data every row happens to land in the same
  // branch. Reported as a failure it said /items was wrong, and /items is right.
  //
  // So: a menu holding two or fewer is worth a look at the row partial, and nothing more.
  const advisory = withActions.filter((t) => t.menu && Math.max(...t.totals) <= 2);

  // Some rows have no actions at all, which the rule above deliberately does not fail. `/events` is
  // the case it was written for: a SnapshotEvent has no `eventable`, so there is no record for the
  // funnel to narrow the history to, and an empty cell says that better than a control that can
  // never do anything. Still worth reading, because the same shape covers a row whose actions were
  // forgotten -- so it is printed, not hidden.
  const someRowsBare = withActions.filter((t) => t.counts.includes(0));

  console.log("");
  if (!findings.length) {
    console.log("every actions column is consistent within its table and across the app");
  } else {
    findings.forEach((f) => console.log(`  ${f.why.padEnd(22)} ${f.path.padEnd(32)} ${f.detail}`));
    console.log(`\n${findings.length} finding(s) across ${new Set(findings.map((f) => f.path)).size} table(s)`);
  }

  if (advisory.length) {
    console.log("\nadvisory -- a menu holding 2 or fewer actions. Correct when the *set* varies by");
    console.log("row state, which this cannot see from one render. Check the row partial:");
    advisory.forEach((t) => console.log(`  ${t.path}`));
  }

  if (someRowsBare.length) {
    console.log("\nadvisory -- some rows carry no action. Correct where the row has no record to act");
    console.log("on; a defect where one was forgotten. Check the row partial:");
    someRowsBare.forEach((t) => console.log(`  ${t.path.padEnd(32)} [${t.counts.join(",")}]`));
  }
  process.exit(findings.length ? 1 : 0);
})();
