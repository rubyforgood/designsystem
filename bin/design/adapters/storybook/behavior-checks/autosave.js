// Behavior checks for the "Saving" patterns (PAT-014 to PAT-020), run against the reference story in
// components/patterns/autosave.stories.js. Each `run` drives the page with real typing and Tab and returns
// [{ name, ok, detail }]. See ../component-behavior-audit.js.
//
// What a pass means: the reference does what the rule says. It does not mean your form does; the rules'
// manual procedures cover that.

const ID = "patterns-autosave--default";
const ROOT = ".pattern-autosave";

async function fresh(page, latency) {
  await page.reload({ waitUntil: "load" });
  await page.waitForSelector(`${ROOT} #as-name`);
  if (latency) await page.evaluate((ms) => { document.querySelector(".pattern-autosave").dataset.latency = String(ms); }, latency);
  await page.waitForTimeout(150);
}

const saves = (page) => page.evaluate(() => Number(document.querySelector(".pattern-autosave").dataset.saves || 0));
const lastSaved = (page) => page.evaluate(() => JSON.parse(document.querySelector(".pattern-autosave").dataset.lastSaved || "{}"));
const statusText = (page) => page.evaluate(() => document.querySelector(".pattern-autosave [role=status]").textContent.trim());

// Starts recording every distinct text the status line shows, so a message that flashes and goes is seen.
const watchStatus = (page) =>
  page.evaluate(() => {
    const el = document.querySelector(".pattern-autosave [role=status]");
    window.__statusSeen = [];
    new MutationObserver(() => {
      const t = el.textContent.trim();
      if (window.__statusSeen[window.__statusSeen.length - 1] !== t) window.__statusSeen.push(t);
    }).observe(el, { childList: true, characterData: true, subtree: true });
  });
const statusSeen = (page) => page.evaluate(() => window.__statusSeen);

const leavesOnBlur = async (page) => {
  await fresh(page);
  await page.click("#as-name");
  await page.keyboard.type("Alpha");
  await page.keyboard.press("Tab");
  await page.waitForTimeout(500);
  const n = await saves(page);
  // CHECK autosave-on-blur
  return [{ name: "leaving a field saves it, long before the timer would", ok: n === 1, detail: `saves=${n} after 0.5s` }];
};

const timerBackstop = async (page) => {
  await fresh(page);
  const out = [];
  await page.click("#as-name");
  await page.keyboard.type("Alpha", { delay: 60 });
  const early = await saves(page);
  // CHECK autosave-debounced
  out.push({ name: "typing does not save on every keystroke", ok: early === 0, detail: `saves=${early} while typing` });
  await page.waitForTimeout(2600);
  const late = await saves(page);
  // CHECK autosave-backstop
  out.push({ name: "a field that is never left is saved by the timer", ok: late === 1, detail: `saves=${late} after 2.6s with focus still in the field` });
  return out;
};

const wholeForm = async (page) => {
  await fresh(page);
  await page.click("#as-name");
  await page.keyboard.type("Alpha");
  await page.keyboard.press("Tab");
  await page.waitForTimeout(400);
  await page.keyboard.type("12");
  await page.keyboard.press("Tab");
  await page.waitForTimeout(400);
  const sent = await lastSaved(page);
  // CHECK autosave-whole-form
  return [{ name: "each save sends the whole form, not only the field that changed", ok: sent.name === "Alpha" && sent.a === "12", detail: `sent=${JSON.stringify(sent)}` }];
};

const oneWay = async (page) => {
  await fresh(page);
  const found = await page.evaluate(() => {
    const form = document.querySelector(".pattern-autosave form");
    return {
      submit: form.querySelectorAll('button:not([type=button]), input[type=submit], [type=submit], rfg-button').length,
      unload: typeof window.onbeforeunload,
    };
  });
  // CHECK autosave-no-save-button
  return [{ name: "an autosaving form has no Save button and no unsaved-changes warning", ok: found.submit === 0 && found.unload !== "function", detail: `submitControls=${found.submit} onbeforeunload=${found.unload}` }];
};

const statusRegion = async (page) => {
  await fresh(page);
  const r = await page.evaluate(() => {
    const el = document.querySelector(".pattern-autosave [role=status]");
    return { there: !!el, empty: el ? el.textContent.trim() === "" : false, focusable: el ? el.querySelectorAll("a, button, input, [tabindex]").length : 0 };
  });
  // CHECK autosave-status-region
  return [{ name: "the status line is a status region that is on the page, and empty, before anything is saved", ok: r.there && r.empty && r.focusable === 0, detail: JSON.stringify(r) }];
};

const quiet = async (page) => {
  await fresh(page, 50);
  await watchStatus(page);
  await page.click("#as-name");
  await page.keyboard.type("Alpha", { delay: 40 });
  await page.keyboard.press("Tab");
  await page.waitForTimeout(500);
  await page.focus("#as-b");
  await page.keyboard.type("789", { delay: 40 });
  await page.keyboard.press("Tab");
  await page.waitForTimeout(500);
  const seen = await statusSeen(page);
  const allowed = seen.every((t) => t === "" || t === "All changes saved");
  const announced = seen.filter((t) => t === "All changes saved").length;
  // CHECK autosave-quiet
  return [
    { name: "a fast save shows no \"Saving…\" and nothing but \"All changes saved\"", ok: allowed && announced === 2, detail: `seen=${JSON.stringify(seen)}` },
    { name: "while the person types the status only clears, once, and announces once when the save settles", ok: JSON.stringify(seen) === JSON.stringify(["All changes saved", "", "All changes saved"]), detail: `seen=${JSON.stringify(seen)}` },
  ];
};

const slowSave = async (page) => {
  await fresh(page, 2500);
  await page.click("#as-name");
  await page.keyboard.type("Alpha");
  await page.keyboard.press("Tab");
  await page.waitForTimeout(600);
  const before = await statusText(page);
  await page.waitForTimeout(900);
  const during = await statusText(page);
  await page.waitForTimeout(1700);
  const after = await statusText(page);
  // CHECK autosave-saving-after-delay
  return [{ name: "a slow save shows \"Saving…\" only once it is slow, then \"All changes saved\"", ok: before === "" && during === "Saving…" && after === "All changes saved", detail: `at 0.6s "${before}", at 1.5s "${during}", at 3.2s "${after}"` }];
};

const failure = async (page) => {
  await fresh(page, 50);
  const out = [];
  await page.click("#as-name");
  await page.keyboard.type("Broken");
  await page.keyboard.press("Tab");
  await page.waitForTimeout(500);
  const f = await page.evaluate(() => {
    const alert = document.querySelector('.pattern-autosave [role="alert"]');
    return {
      alert: !!alert && alert.checkVisibility(),
      words: alert ? alert.textContent.replace(/\s+/g, " ").trim() : "",
      retry: !!alert && !!alert.querySelector("rfg-button"),
      value: document.querySelector("#as-name").value,
      status: document.querySelector(".pattern-autosave [role=status]").textContent.trim(),
      focusInAlert: !!alert && alert.contains(document.activeElement),
    };
  });
  // CHECK autosave-failure
  out.push({ name: "a failed save says so, in an alert that does not take focus, and never claims saved", ok: f.alert && /not saved/i.test(f.words) && !f.focusInAlert && f.status !== "All changes saved", detail: JSON.stringify(f) });
  // CHECK autosave-failure
  out.push({ name: "a failed save keeps what was typed and offers to try again", ok: f.value === "Broken" && f.retry, detail: `value=${f.value} retry=${f.retry}` });
  await page.fill("#as-name", "Fixed");
  await page.keyboard.press("Tab");
  await page.waitForTimeout(500);
  const g = await page.evaluate(() => ({ alert: !!document.querySelector('.pattern-autosave [role="alert"]'), status: document.querySelector(".pattern-autosave [role=status]").textContent.trim() }));
  // CHECK autosave-failure
  out.push({ name: "a save that works after a failure removes the alert and says saved", ok: !g.alert && g.status === "All changes saved", detail: JSON.stringify(g) });
  return out;
};

const derivedInPlace = async (page) => {
  await fresh(page, 50);
  await page.click("#as-a");
  await page.keyboard.type("12");
  await page.evaluate(() => {
    document.querySelector("#as-a").dataset.mark = "kept";
    document.querySelector("#as-total").dataset.mark = "kept";
  });
  await page.keyboard.type("3");
  const r = await page.evaluate(() => {
    const a = document.querySelector("#as-a");
    return {
      focused: document.activeElement === a,
      caret: a.selectionStart,
      marks: a.dataset.mark === "kept" && document.querySelector("#as-total").dataset.mark === "kept",
      total: document.querySelector("#as-total").textContent.trim(),
    };
  });
  // CHECK autosave-derived-in-place
  return [{ name: "a recalculated total updates in place: the field keeps focus, its cursor and its element", ok: r.focused && r.caret === 3 && r.marks && r.total === "123", detail: JSON.stringify(r) }];
};

module.exports = [
  { id: ID, tag: "rfg-field", run: leavesOnBlur },
  { id: ID, tag: "rfg-field", run: timerBackstop },
  { id: ID, tag: "rfg-field", run: wholeForm },
  { id: ID, tag: "rfg-field", run: oneWay },
  { id: ID, tag: "rfg-field", run: statusRegion },
  { id: ID, tag: "rfg-field", run: quiet },
  { id: ID, tag: "rfg-field", run: slowSave },
  { id: ID, tag: "rfg-field", run: failure },
  { id: ID, tag: "rfg-field", run: derivedInPlace },
];
