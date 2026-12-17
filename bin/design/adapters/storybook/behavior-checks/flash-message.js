// Behavior checks for <rfg-flash-message>. `check` runs inside the story page (page.evaluate);
// `run` drives it from Node (Playwright) with real mouse input. Both return [{ name, ok, detail }].
// See ../component-behavior-audit.js. components/README.md promises: warning/danger interrupt
// (role="alert", assertive), info/success announce politely (role="status"); the tone shows in the
// left border; the close button dispatches `rfg-dismiss` with `{ reason: "manual" }`;
// `dismiss-after` dispatches `{ reason: "auto" }`, and hovering or focusing pauses that timer
// (a mitigation for a reader still reading, not a WCAG 2.2.1 mechanism: see CMP-012); an unknown tone
// logs a console warning. A message with no `dismiss-after` arms no timer (CMP-011).

const check = async () => {
  const host = document.querySelector("rfg-flash-message");
  if (!host) return [{ name: "story renders a flash message", ok: false, detail: "missing" }];
  await host.updateComplete;
  const tone = host.getAttribute("tone") || "info";
  const probe = document.createElement("span");
  probe.style.color = `var(--color-${tone})`;
  document.body.append(probe);
  const toneColor = getComputedStyle(probe).color;
  probe.remove();
  const box = host.shadowRoot && host.shadowRoot.querySelector(".flash");
  if (!box) return [{ name: "the message box renders", ok: false, detail: "no .flash" }];
  const assertive = tone === "warning" || tone === "danger";
  const out = [];
  // CHECK live-role
  out.push({
    name: `a ${tone} message is ${assertive ? 'role="alert", assertive' : 'role="status", polite'}`,
    ok: box.getAttribute("role") === (assertive ? "alert" : "status") &&
      box.getAttribute("aria-live") === (assertive ? "assertive" : "polite"),
    detail: `role=${box.getAttribute("role")} aria-live=${box.getAttribute("aria-live")}`,
  });
  const cs = getComputedStyle(box);
  out.push({
    name: "the left border carries the tone color",
    ok: parseFloat(cs.borderLeftWidth) >= 2 && cs.borderLeftColor === toneColor,
    detail: `${cs.borderLeftWidth} ${cs.borderLeftColor} (token ${toneColor})`,
  });
  // WCAG 1.4.11: an icon that carries meaning needs 3:1 against what is behind it. axe does not
  // evaluate icon fills, so this measures the painted colors directly.
  const contrast = (fg, bg) => {
    const cv = document.createElement("canvas").getContext("2d");
    const rgb = (s) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = "#fff"; cv.fillStyle = s; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data].slice(0, 3); };
    const lum = (c) => { const f = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
    const a = lum(rgb(fg)), b = lum(rgb(bg));
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  };
  // Most stories slot no icon, so give it one for the measurement and take it away again.
  let icon = host.querySelector('[slot="icon"]');
  const added = !icon;
  if (added) { icon = document.createElement("span"); icon.slot = "icon"; icon.textContent = "i"; host.append(icon); await host.updateComplete; }
  const ratio = contrast(getComputedStyle(icon).color, cs.backgroundColor);
  if (added) icon.remove();
  // CHECK icon-contrast
  out.push({ name: `the ${tone} message's icon is 3:1 or better against its background`, ok: ratio >= 3, detail: ratio.toFixed(2) + ":1" });
  // CHECK no-default-timer
  out.push({ name: "a message with no dismiss-after arms no timer", ok: host.dismissAfter === undefined && !host._timerHandle, detail: `dismissAfter=${host.dismissAfter} timer=${!!host._timerHandle}` });
  const dismiss = host.shadowRoot.querySelector("button.dismiss");
  out.push({
    name: "a close button is shown exactly when dismissible",
    ok: !!dismiss === host.dismissible,
    detail: `dismissible=${host.dismissible} button=${!!dismiss}`,
  });
  return out;
};

const listen = (page) =>
  page.evaluate(() => {
    window.__rfgDismiss = [];
    document.addEventListener("rfg-dismiss", (e) => window.__rfgDismiss.push(e.detail && e.detail.reason));
  });
const dismissals = (page) => page.evaluate(() => window.__rfgDismiss.slice());

// The close button dispatches one rfg-dismiss, with reason "manual", that bubbles to the document.
const runManual = async (page) => {
  await page.evaluate(() => document.querySelector("rfg-flash-message").updateComplete);
  await listen(page);
  const out = await page.evaluate(check);
  await page.locator("rfg-flash-message button.dismiss").click();
  const got = await dismissals(page);
  out.push({ name: "clicking Dismiss fires rfg-dismiss with reason \"manual\"", ok: got.length === 1 && got[0] === "manual", detail: JSON.stringify(got) });

  // An unknown tone is reported, not silently rendered unstyled.
  const warnings = [];
  const onConsole = (m) => { if (m.type() === "warning" && m.text().includes("rfg-flash-message")) warnings.push(m.text()); };
  page.on("console", onConsole);
  await page.evaluate(async () => {
    const host = document.querySelector("rfg-flash-message");
    host.tone = "not-a-tone";
    await host.updateComplete;
  });
  await page.waitForTimeout(100);
  page.off("console", onConsole);
  out.push({ name: "an unknown tone logs a console warning", ok: warnings.length === 1, detail: `${warnings.length} warning(s)` });
  return out;
};

// dismiss-after: hovering pauses the timer, leaving resumes it, and it then fires reason "auto".
const runAuto = async (page) => {
  await page.evaluate(() => document.querySelector("rfg-flash-message").updateComplete);
  await listen(page);
  const ms = await page.evaluate(() => document.querySelector("rfg-flash-message").dismissAfter);
  if (!ms) return [{ name: "story sets dismiss-after", ok: false, detail: String(ms) }];
  const out = [];
  await page.locator("rfg-flash-message").hover();
  await page.waitForTimeout(ms + 500);
  let got = await dismissals(page);
  // CHECK pause-on-hover
  out.push({ name: "hovering pauses the auto-dismiss timer", ok: got.length === 0, detail: `${got.length} dismissal(s) after ${ms + 500}ms hovered` });
  await page.mouse.move(0, 0);
  await page.waitForFunction(() => window.__rfgDismiss.length > 0, null, { timeout: ms + 1000 }).catch(() => {});
  got = await dismissals(page);
  out.push({ name: "after the pointer leaves, the timer fires rfg-dismiss with reason \"auto\"", ok: got.length === 1 && got[0] === "auto", detail: JSON.stringify(got) });
  return out;
};

// Focus pauses it too: a keyboard user inside the message is not cut off either.
const runAutoFocus = async (page) => {
  await page.evaluate(() => document.querySelector("rfg-flash-message").updateComplete);
  await listen(page);
  const ms = await page.evaluate(() => document.querySelector("rfg-flash-message").dismissAfter);
  if (!ms) return [{ name: "story sets dismiss-after", ok: false, detail: String(ms) }];
  await page.locator("rfg-flash-message button.dismiss").focus();
  await page.waitForTimeout(ms + 500);
  const got = await dismissals(page);
  // CHECK pause-on-focus
  return [{ name: "focusing pauses the auto-dismiss timer", ok: got.length === 0, detail: `${got.length} dismissal(s) after ${ms + 500}ms focused` }];
};

// The close button is a control, so WCAG 1.4.11 (the glyph, 3:1) and 2.4.7/2.4.13 (a focus ring, 3:1) apply
// to what is painted. It was once faded with `opacity: 0.7`, which faded the focus ring with it: 2.75:1.
// Focus arrives by Tab so :focus-visible matches, and the ring is read from the real computed style.
const runDismissLook = async (page) => {
  await page.evaluate(() => document.querySelector("rfg-flash-message").updateComplete);
  await page.keyboard.press("Tab");
  const r = await page.evaluate(() => {
    const host = document.querySelector("rfg-flash-message");
    const btn = host.shadowRoot.querySelector("button.dismiss");
    const box = host.shadowRoot.querySelector(".flash");
    const cv = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const rgb = (c) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = "#000"; cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data].slice(0, 3); };
    const lum = (c) => { const f = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
    const ratio = (a, b) => { const x = lum(rgb(a)), y = lum(rgb(b)); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    // Opacity compounds up the tree, across the shadow boundary, and fades everything the button paints.
    let opacity = 1;
    for (let n = btn; n; n = n.parentElement || (n.getRootNode() instanceof ShadowRoot ? n.getRootNode().host : null)) opacity *= parseFloat(getComputedStyle(n).opacity);
    const cs = getComputedStyle(btn);
    const fill = getComputedStyle(box).backgroundColor;
    return {
      focused: host.shadowRoot.activeElement === btn,
      opacity,
      ringWidth: parseFloat(cs.outlineWidth), ringStyle: cs.outlineStyle,
      ring: cs.outlineStyle === "none" ? 0 : ratio(cs.outlineColor, fill),
      glyph: ratio(cs.color, fill),
    };
  });
  const out = [];
  // CHECK dismiss-focus-ring
  out.push({
    name: "the close button's focus ring is a full-strength 2px line, 3:1 or better against the message",
    ok: r.focused && r.opacity === 1 && r.ringStyle !== "none" && r.ringWidth >= 2 && r.ring >= 3,
    detail: `focused=${r.focused} opacity ${r.opacity}, ring ${r.ringWidth}px ${r.ringStyle}, ${r.ring.toFixed(2)}:1`,
  });
  // CHECK dismiss-glyph
  out.push({ name: "the close button's glyph is 3:1 or better against the message, with no opacity fade", ok: r.opacity === 1 && r.glyph >= 3, detail: `opacity ${r.opacity}, ${r.glyph.toFixed(2)}:1` });
  return out;
};

module.exports = [
  { id: "components-flash-message--success", tag: "rfg-flash-message", run: runDismissLook },
  { id: "components-flash-message--warning", tag: "rfg-flash-message", run: runDismissLook },
  { id: "components-flash-message--danger", tag: "rfg-flash-message", run: runDismissLook },
  { id: "components-flash-message--info", tag: "rfg-flash-message", run: runDismissLook },
  { id: "components-flash-message--info", tag: "rfg-flash-message", run: runManual },
  { id: "components-flash-message--success", tag: "rfg-flash-message", check },
  { id: "components-flash-message--warning", tag: "rfg-flash-message", check },
  { id: "components-flash-message--danger", tag: "rfg-flash-message", check },
  { id: "components-flash-message--not-dismissible", tag: "rfg-flash-message", check },
  { id: "components-flash-message--auto-dismiss", tag: "rfg-flash-message", run: runAuto },
  { id: "components-flash-message--auto-dismiss", tag: "rfg-flash-message", run: runAutoFocus },
];
