// The adapter for examples/reference-app -- Phase 2's second worked example of adapter.md,
// alongside ../../adapter-rails.md (well, bin/design/targets.js itself). Built to answer one
// question: does "swap the adapter and the audit runs unmodified" actually hold?
//
// Deliberately NOT a copy of targets.js with s/rails/node/. The reference app has two roles, not
// three -- there is no secondary-portal audience -- and SECONDARY below is an honest `() => false`
// rather than an invented third tier to make the shapes match.
//
// **The naming leak this file used to document is fixed.** Every audit imports a role predicate by
// the literal identifiers `PRIMARY`/`SECONDARY`/`ADMIN` now, not `BANK`/`PARTNER`/`ADMIN` -- see
// docs/portability/audit-tooling-classification.md and ADR-equivalent reasoning in the commit that
// renamed the contract. Both adapters (this one and bin/design/targets.js) and every audit that
// destructures these names by identifier were updated together, in one pass, specifically because
// a partial rename is worse than the leak it was meant to fix -- half the suite importing the old
// names and half the new would silently break rather than silently leak vocabulary.
const BASE = process.env.BASE_URL || "http://127.0.0.1:4100";
const PASSWORD = process.env.SEED_PASSWORD || "letmein";

const TARGETS_FILE = process.env.TARGETS || "/tmp/reference-app-targets.json";
const path = require("path");
const fs = require("fs");
const { execSync } = require("child_process");
const ROOT = path.resolve(__dirname, "../../../../examples/reference-app");
const GENERATE = process.env.TARGETS_CMD ||
  `node ${path.join(__dirname, "route-targets.js")}`;

function stale() {
  if (!fs.existsSync(TARGETS_FILE)) return true;
  const built = fs.statSync(TARGETS_FILE).mtimeMs;
  const src = path.join(ROOT, "server.js");
  return fs.existsSync(src) && built < fs.statSync(src).mtimeMs;
}

let cached = null;

function targets() {
  if (cached) return cached;
  if (stale()) {
    fs.writeFileSync(TARGETS_FILE, execSync(GENERATE, { maxBuffer: 8 * 1024 * 1024 }));
  }
  cached = JSON.parse(fs.readFileSync(TARGETS_FILE, "utf8"));
  return cached;
}

// This app has one audience beyond ADMIN, not two. SECONDARY is an honest "no such role here"
// rather than a second invented tier -- the point of this exercise is to see what an audit does
// with a role that has zero pages, not to manufacture a third role to keep the shape familiar.
const ADMIN = (p) => p.startsWith("/admin");
const SECONDARY = () => false;
const PRIMARY = (p) => !ADMIN(p) && !SECONDARY(p);

const RUNS = [
  [process.env.PRIMARY_EMAIL || "member@example.org", PRIMARY],
  [process.env.ADMIN_EMAIL || "admin@example.org", ADMIN]
  // No SECONDARY entry -- RUNS only lists roles that exist. An audit iterating RUNS naturally gets
  // two passes instead of three; one that hardcodes "three roles" elsewhere would not.
];

async function signIn(page, email, password = PASSWORD) {
  await page.goto(BASE + "/sign-out", { waitUntil: "domcontentloaded" }).catch(() => {});
  await page.goto(BASE + "/sign-in", { waitUntil: "domcontentloaded" });
  // Field names deliberately differ from Devise's user[email]/user[password] -- id-based
  // selectors, not name="user[...]" -- so signIn only works here if it was written against the
  // seam's contract and not against Rails/Devise's specific markup.
  await page.fill("#identifier", email);
  await page.fill("#secret", password);
  await page.click('button[type="submit"]');
  await page.waitForURL((u) => !u.pathname.includes("/sign-in"), { timeout: 30000 });
}

async function visit(page, urlPath, { timeout = 30000 } = {}) {
  const res = await page.goto(BASE + urlPath, { waitUntil: "domcontentloaded", timeout })
    .catch(() => null);
  if (!res || res.status() >= 400) return null;
  await page.waitForLoadState("load", { timeout: 3000 }).catch(() => {});
  res.landed = new URL(page.url()).pathname;
  return res;
}

// Forms that are not routes in ROUTES: form-flow-audit.js submits each. See the comment above
// projectPage in examples/reference-app/server.js for why this one is not a screen.
// Button audit: the reference app's buttons are `.btn` links with `btn-primary` or `btn-secondary`; its page header
// actions sit in the default `[data-page-header="actions"]` element.
const BUTTON_VARIANTS = [["btn-primary", "primary"], ["btn-danger", "danger"], ["btn-secondary", "secondary"]];

// Native dialog audit: the Delete buttons in the dashboard's table carry data-confirm.
const CONFIRM_PAGES = () => ["/dashboard"];

// Row actions audit: the one table is on the dashboard, and is a plain `table`.
const TABLES = "table";
const TABLE_PAGES = () => ["/dashboard"];

// Export audit: the dashboard under each state an export has to hold up in -- everything, filtered, on a later page
// of a paged list, and filtered and sorted.
// Selection and pinned-column audits: the dashboard with a checkbox column, and with eight more columns and Name pinned.
const SELECT_PAGES = () => ["/dashboard?select=1"];
const PINNED_PAGES = () => ["/dashboard?columns=many"];
const LIVE_PAGES = () => ["/dashboard?live=1"];
// The tenant the signed-in account acts in, shown in the banner of every signed-in page (PAT-057).
const TENANT_NAME = "Example Org";
// The page people print: the list, on paper.
const PRINT_PAGES = () => ["/dashboard"];
// A page that was retired, and the one that replaced it (PAT-064); a record page with a description list (PAT-069).
const RETIRED = () => [{ from: "/reports/summary", to: "/dashboard" }];
const DETAIL_PAGES = () => ["/projects/1"];
const EXPORT_PAGES = () => ["/dashboard", "/dashboard?status=Active", "/dashboard?per=2&page=2", "/dashboard?status=Active&sort=-name"];

const FORM_PAGES = ["/projects/new"];
// Address audit: pages that are not routes, for the same reason. The postal code here is a US ZIP, so numeric.
const ADDRESS_PAGES = ["/addresses/new"];

module.exports = { RETIRED, DETAIL_PAGES, PRINT_PAGES, TENANT_NAME, LIVE_PAGES, SELECT_PAGES, PINNED_PAGES, EXPORT_PAGES, CONFIRM_PAGES, TABLES, TABLE_PAGES, BUTTON_VARIANTS, ADDRESS_PAGES, FORM_PAGES, BASE, PASSWORD, targets, signIn, visit, RUNS, SECONDARY, ADMIN, PRIMARY };
