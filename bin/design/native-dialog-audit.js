// AUDIT-READS: RENDER
// Presses every control that asks for a confirmation and checks that the answer is the app's own dialog.
//
// Two ways it goes wrong, and both are invisible to a glance at the page:
//   a native box   the browser draws its own `confirm()`: unstyled, titled with the page's address, it blocks the
//                  page while it is open, and a browser may not show it at all (MDN: it "may not actually display a
//                  dialog, or may not wait for the user to confirm or cancel the dialog").
//   no dialog      the control asked for a confirmation and nothing opened, so the action may simply have run.
//
// It never accepts. A native dialog is dismissed, and the app's own dialog is left open and closed by reloading
// the page, so nothing it guards is done.
//
// Reads from an adapter, all optional (the defaults are the Rails app this suite began in):
//   CONFIRM_TRIGGERS  selector for the controls that ask for a confirmation   default "[data-confirm], [data-turbo-confirm]"
//   CONFIRM_PAGES     () => paths to read; default: every target
// A control inside a closed menu is not pressed (it cannot be reached without opening the menu) and is counted as
// skipped, so a page whose confirmations are all in menus reads as looked-at-nothing and not as a pass.
const chromium = require("playwright")[process.env.BROWSER || "chromium"]; // BROWSER=firefox or webkit runs the same audit in that engine
const adapter = require("./targets");
const { targets, signIn, BASE, RUNS } = adapter;

const TRIGGERS = adapter.CONFIRM_TRIGGERS || "[data-confirm], [data-turbo-confirm]";
const PAGES = adapter.CONFIRM_PAGES ? adapter.CONFIRM_PAGES() : targets().map((t) => t.path);
const OWN_DIALOG = 'dialog[open], [role="dialog"], [role="alertdialog"]';

(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 1000 } })).newPage();
  const natives = [];
  page.on("dialog", async (d) => { natives.push(d.message().replace(/\s+/g, " ").trim().slice(0, 80)); await d.dismiss(); });

  const findings = [];
  let pressed = 0, skipped = 0, pages = 0;
  const [email, wants] = RUNS[0];
  await signIn(page, email);

  for (const path of PAGES) {
    if (wants && !wants(path) && !adapter.CONFIRM_PAGES) continue;
    const res = await page.goto(BASE + path, { waitUntil: "domcontentloaded", timeout: 25000 }).catch(() => null);
    if (!res || res.status() >= 400) continue;
    await page.waitForTimeout(100);
    const total = await page.locator(TRIGGERS).count();
    if (!total) continue;
    pages++;
    for (let i = 0; i < total; i++) {
      // Reload for each control: the one before may have changed the page.
      if (i) { await page.goto(BASE + path, { waitUntil: "domcontentloaded", timeout: 25000 }); await page.waitForTimeout(100); }
      const el = page.locator(TRIGGERS).nth(i);
      const label = (await el.evaluate((e) => (e.getAttribute("aria-label") || e.innerText || e.value || "").replace(/\s+/g, " ").trim().slice(0, 40))) || "(unlabeled)";
      if (!(await el.isVisible()) || (await el.evaluate((e) => !!e.closest('[role="menu"]')))) { skipped++; continue; }
      natives.length = 0;
      pressed++;
      await el.click({ timeout: 8000 }).catch(() => {});
      await page.waitForTimeout(350);
      const own = await page.evaluate((sel) => [...document.querySelectorAll(sel)].some((d) => d.getClientRects().length > 0), OWN_DIALOG);
      // CHECK no-native-dialog
      if (natives.length) findings.push({ path, label, why: `a native browser dialog opened: "${natives[0]}"` });
      // CHECK confirm-opens-own-dialog
      else if (!own) findings.push({ path, label, why: "no dialog opened, so the action may have run" });
    }
  }
  await browser.close();

  console.log(`\n${pressed} confirmation(s) pressed on ${pages} page(s), ${skipped} skipped (in a closed menu or hidden), none accepted`);
  console.log(`\n-- not the app's own dialog (${findings.length}) --`);
  for (const f of findings) console.log(`  ${f.path}  ${f.label}\n      ${f.why}`);
  if (!findings.length) console.log("  none -- every confirmation opened the app's own dialog");
  process.exitCode = findings.length ? 1 : 0;
})();
