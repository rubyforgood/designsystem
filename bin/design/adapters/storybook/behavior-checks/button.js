// Behavior checks for <rfg-button>. `check` runs inside the story page (page.evaluate); `run`
// drives it from Node (Playwright) with real clicks, hover and focus. Both return
// [{ name, ok, detail }]. See ../component-behavior-audit.js. components/README.md and button.js
// promise: a real light-DOM <button> or <a> that the host's label and icon are moved into; a
// submit button that submits its ancestor form; variant fills from tokens (ghost_danger tinting
// red only on hover, a variant that once rendered unstyled); `href` + `disabled` rendering an
// "inert on arrival" focusable aria-disabled control that reads out `reason` and goes nowhere;
// aria-* proxied onto the real control; `focus()` on the host focusing the control; `size="xs"`
// a square of --rfg-button-xs-size; and console warnings for a missing accessible name or an
// unknown variant.

// Variant fills, read from the rendered control and compared with the tokens.
const variantCheck = async () => {
  const host = document.querySelector("rfg-button");
  if (!host) return [{ name: "story renders a button", ok: false, detail: "missing" }];
  await host.updateComplete;
  const token = (prop, value) => {
    const probe = document.createElement("span");
    probe.style[prop] = value;
    document.body.append(probe);
    const out = getComputedStyle(probe)[prop];
    probe.remove();
    return out;
  };
  const control = host.querySelector(".control");
  const out = [];
  const stray = [...host.childNodes].filter((n) => n !== control && (n.nodeType === 1 || (n.nodeType === 3 && n.textContent.trim())));
  out.push({
    name: "the host's content is moved inside the real control",
    ok: !!control && stray.length === 0 && control.textContent.trim().length > 0,
    detail: control ? `${stray.length} stray node(s), control text ${JSON.stringify(control.textContent.trim())}` : "no control",
  });
  // CHECK native-element
  out.push({
    name: "renders a native <button type=\"button\">",
    ok: !!control && control.tagName === "BUTTON" && control.type === "button",
    detail: control ? `${control.tagName} type=${control.type}` : "no control",
  });
  const variant = host.getAttribute("variant") || "primary";
  const want = {
    primary: { bg: token("backgroundColor", "var(--color-brand-600)"), border: null },
    danger: { bg: token("backgroundColor", "var(--color-danger)"), border: null },
    secondary: { bg: token("backgroundColor", "white"), border: token("borderTopColor", "var(--color-neutral-200)") },
    ghost: { bg: "rgba(0, 0, 0, 0)", border: null },
    ghost_danger: { bg: "rgba(0, 0, 0, 0)", border: null },
  }[variant];
  const cs = control && getComputedStyle(control);
  // CHECK variant-fill
  out.push({
    name: `the ${variant} variant has its token fill`,
    ok: !!want && !!cs && cs.backgroundColor === want.bg && (!want.border || cs.borderTopColor === want.border),
    detail: cs ? `background ${cs.backgroundColor}, border ${cs.borderTopColor}` : "no control",
  });
  return out;
};

// ghost_danger: transparent and neutral at rest; on hover a danger tint with the tone's text step as the label,
// which keeps 4.5:1 on that tint (--color-danger itself does not).
const runGhostDanger = async (page) => {
  const out = await page.evaluate(variantCheck);
  await page.locator("rfg-button .control").hover();
  const s = await page.evaluate(() => {
    const probe = document.createElement("span");
    probe.style.color = "var(--color-danger-text)";
    probe.style.backgroundColor = "color-mix(in oklch, var(--color-danger) 15%, white)";
    document.body.append(probe);
    const want = getComputedStyle(probe);
    const r = { color: want.color, bg: want.backgroundColor };
    probe.remove();
    const cs = getComputedStyle(document.querySelector("rfg-button .control"));
    const cv = document.createElement("canvas").getContext("2d");
    const rgb = (x) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = "#fff"; cv.fillStyle = x; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data]; };
    const lum = (a) => { const f = a.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
    const l1 = lum(rgb(cs.color)), l2 = lum(rgb(cs.backgroundColor));
    return { want: r, color: cs.color, bg: cs.backgroundColor, ratio: (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05) };
  });
  // CHECK ghost-danger-hover
  out.push({
    name: "hovering a ghost_danger button turns it danger-tinted with the tone's text step, 4.5:1 or better",
    ok: s.color === s.want.color && s.bg === s.want.bg && s.ratio >= 4.5,
    detail: `color ${s.color}, background ${s.bg}, ${s.ratio.toFixed(2)}:1`,
  });
  return out;
};

// danger: filled with the danger tone and a white label, and one step darker (the -text step, as primary
// goes from brand-600 to brand-700) on hover. The label is text, so both pairs keep 4.5:1.
const runDanger = async (page) => {
  const out = await page.evaluate(variantCheck);
  const read = () => page.evaluate(() => {
    const resolve = (prop, value) => { const d = document.createElement("span"); d.style[prop] = value; document.body.append(d); const v = getComputedStyle(d)[prop]; d.remove(); return v; };
    const cv = document.createElement("canvas").getContext("2d");
    const rgb = (s) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = "#fff"; cv.fillStyle = s; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data]; };
    const lum = (c) => { const f = c.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
    const ratio = (a, b) => { const x = lum(rgb(a)), y = lum(rgb(b)); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    const cs = getComputedStyle(document.querySelector("rfg-button .control"));
    return { color: cs.color, bg: cs.backgroundColor, ratio: ratio(cs.color, cs.backgroundColor),
      rest: resolve("backgroundColor", "var(--color-danger)"), step: resolve("backgroundColor", "var(--color-danger-text)"), white: resolve("color", "white") };
  });
  const rest = await read();
  // CHECK danger-rest
  out.push({
    name: "a danger button rests filled with the danger tone and a white label, 4.5:1 or better",
    ok: rest.bg === rest.rest && rest.color === rest.white && rest.ratio >= 4.5,
    detail: `label ${rest.color} on ${rest.bg}, ${rest.ratio.toFixed(2)}:1`,
  });
  await page.locator("rfg-button .control").hover();
  const hover = await read();
  // CHECK danger-hover
  out.push({
    name: "hovering a danger button darkens it to the tone's text step, with the label 4.5:1 or better",
    ok: hover.bg === hover.step && hover.bg !== hover.rest && hover.color === hover.white && hover.ratio >= 4.5,
    detail: `label ${hover.color} on ${hover.bg}, ${hover.ratio.toFixed(2)}:1`,
  });
  return out;
};

// A type="submit" rfg-button inside a form submits that form (the reason it renders in light DOM).
// The story has no form, so the check builds one around the story's button in the page.
// Also: unknown variants and a button with no accessible name each log one console warning.
const runPrimary = async (page) => {
  const out = await page.evaluate(variantCheck);
  await page.evaluate(async () => {
    const host = document.querySelector("rfg-button");
    const form = document.createElement("form");
    host.before(form);
    form.append(host);
    host.setAttribute("type", "submit");
    await host.updateComplete;
    window.__rfgSubmit = null;
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      window.__rfgSubmit = e.submitter === host.querySelector(".control") ? "by the control" : `by ${e.submitter}`;
    });
  });
  await page.locator("rfg-button .control").click();
  const by = await page.evaluate(() => window.__rfgSubmit);
  // CHECK submits-form
  out.push({ name: "a type=\"submit\" button submits its ancestor form", ok: by === "by the control", detail: String(by) });

  const warnings = [];
  const onConsole = (m) => { if (m.type() === "warning" && m.text().includes("<rfg-button>")) warnings.push(m.text()); };
  page.on("console", onConsole);
  const add = (html) => page.evaluate(async (h) => {
    const t = document.createElement("template");
    t.innerHTML = h;
    const el = t.content.firstElementChild;
    document.body.append(el);
    await el.updateComplete;
    await new Promise((r) => setTimeout(r, 50));
    el.remove();
  }, html);
  await add('<rfg-button aria-label="Close"><svg slot="icon" aria-hidden="true"></svg></rfg-button>');
  await page.waitForTimeout(50);
  const labeled = warnings.length;
  await add('<rfg-button><svg slot="icon" aria-hidden="true"></svg></rfg-button>');
  await page.waitForTimeout(50);
  const unnamed = warnings.length - labeled;
  await add('<rfg-button variant="not-a-variant">Save</rfg-button>');
  await page.waitForTimeout(50);
  const unknown = warnings.length - labeled - unnamed;
  page.off("console", onConsole);
  out.push({
    name: "an icon-only button with no accessible name warns; one with aria-label doesn't",
    ok: labeled === 0 && unnamed === 1,
    detail: `labeled: ${labeled}, unnamed: ${unnamed}`,
  });
  out.push({ name: "an unknown variant warns", ok: unknown === 1, detail: `${unknown} warning(s)` });
  return out;
};

const checkDisabledButton = async () => {
  const host = document.querySelector("rfg-button");
  await host.updateComplete;
  const control = host.querySelector(".control");
  return [{
    name: "disabled reaches the native <button>",
    ok: !!control && control.tagName === "BUTTON" && control.disabled && control.matches(":disabled"),
    detail: control ? `${control.tagName} disabled=${control.disabled}` : "no control",
  }];
};

// A disabled button looks the same in every variant: opaque, a neutral fill, a label that keeps 3:1
// against that fill (WCAG exempts inactive controls, so this is the system's own floor), and no hover
// change. The old treatment faded the variant's own color with opacity, about 1.8:1.
const checkDisabledEveryVariant = async () => {
  const hosts = [...document.querySelectorAll("rfg-button")];
  if (hosts.length < 5) return [{ name: "story renders a disabled button for every variant", ok: false, detail: `${hosts.length} buttons` }];
  await Promise.all(hosts.map((h) => h.updateComplete));
  const cv = document.createElement("canvas").getContext("2d");
  const rgb = (s) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = "#fff"; cv.fillStyle = s; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data]; };
  const lum = (c) => { const f = c.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
  const contrast = (a, b) => { const x = lum(rgb(a)), y = lum(rgb(b)); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const read = (h) => { const c = h.querySelector(".control"); const s = getComputedStyle(c); return { variant: h.getAttribute("variant"), native: c.disabled, opacity: s.opacity, fill: s.backgroundColor, ink: s.color, border: s.borderTopColor }; };
  const before = hosts.map(read);
  const out = [];
  // CHECK disabled-flat
  out.push({
    name: "a disabled button is opaque, not its variant's color faded",
    ok: before.every((r) => r.native && r.opacity === "1"),
    detail: before.map((r) => `${r.variant} ${r.opacity}`).join(", "),
  });
  // CHECK disabled-same
  out.push({
    name: "every variant draws the same disabled fill, label and border",
    ok: before.every((r) => r.fill === before[0].fill && r.ink === before[0].ink && r.border === before[0].border),
    detail: before.map((r) => `${r.variant} ${r.fill}`).join(", "),
  });
  // CHECK disabled-contrast
  const ratio = contrast(before[0].ink, before[0].fill);
  out.push({ name: "the disabled label is 3:1 or better against its fill", ok: ratio >= 3, detail: ratio.toFixed(2) + ":1" });
  return out;
};

// A plain link button is a real <a href> that navigates.
const runLink = async (page) => {
  await page.evaluate(() => document.querySelector("rfg-button").updateComplete);
  const out = [];
  const info = await page.evaluate(() => {
    const c = document.querySelector("rfg-button .control");
    return { tag: c && c.tagName, href: c && c.getAttribute("href"), host: document.querySelector("rfg-button").getAttribute("href") };
  });
  // CHECK native-element
  out.push({ name: "href renders a real <a> with that href", ok: info.tag === "A" && info.href === info.host, detail: `${info.tag} href=${info.href}` });
  await page.locator("rfg-button .control").click();
  const hash = await page.evaluate(() => location.hash);
  out.push({ name: "clicking the link navigates to its href", ok: hash === info.host, detail: hash || "no hash" });
  return out;
};

// "Inert on arrival": focusable, announced as a disabled link with its reason, and goes nowhere.
const runDisabledLink = async (page) => {
  await page.evaluate(() => document.querySelector("rfg-button").updateComplete);
  const out = [];
  const info = await page.evaluate(() => {
    const host = document.querySelector("rfg-button");
    const c = host.querySelector(".control");
    const sr = c && c.querySelector(".sr-only");
    const r = sr && sr.getBoundingClientRect();
    return {
      tag: c && c.tagName,
      anyHref: !!host.querySelector("[href]"),
      role: c && c.getAttribute("role"),
      ariaDisabled: c && c.getAttribute("aria-disabled"),
      tabindex: c && c.getAttribute("tabindex"),
      reason: host.getAttribute("reason"),
      srText: sr ? sr.textContent.trim() : null,
      srTiny: !!r && r.width <= 1 && r.height <= 1,
    };
  });
  out.push({
    // CHECK aria-disabled-link
    name: "a disabled link is a focusable role=link, aria-disabled, with no href",
    ok: info.tag !== "A" && !info.anyHref && info.role === "link" && info.ariaDisabled === "true" && info.tabindex === "0",
    detail: `${info.tag} role=${info.role} aria-disabled=${info.ariaDisabled} tabindex=${info.tabindex} href=${info.anyHref}`,
  });
  out.push({
    name: "the reason is inside the control, visually hidden",
    ok: !!info.reason && info.srText === info.reason && info.srTiny,
    detail: `${JSON.stringify(info.srText)}, hidden=${info.srTiny}`,
  });
  const before = await page.evaluate(() => location.href);
  // force: Playwright otherwise refuses to click an aria-disabled element, which is the point here.
  await page.locator("rfg-button .control").click({ force: true });
  const after = await page.evaluate(() => location.href);
  out.push({ name: "clicking a disabled link goes nowhere", ok: before === after, detail: after.split("#")[1] || "no hash" });
  return out;
};

const checkWithIcon = async () => {
  const host = document.querySelector("rfg-button");
  await host.updateComplete;
  const control = host.querySelector(".control");
  const svg = control && control.querySelector("svg");
  const slot = svg && svg.closest(".icon-slot");
  const stray = [...host.childNodes].filter((n) => n !== control && (n.nodeType === 1 || (n.nodeType === 3 && n.textContent.trim())));
  const iconFirst = !!slot && [...control.childNodes].filter((n) => n.nodeType === 1 || (n.nodeType === 3 && n.textContent.trim()))[0] === slot;
  return [
    {
      name: "the host's content is moved inside the real control",
      ok: !!control && stray.length === 0 && control.textContent.trim().length > 0,
      detail: control ? `${stray.length} stray node(s), control text ${JSON.stringify(control.textContent.trim())}` : "no control",
    },
    {
      name: "the icon sits in an aria-hidden icon slot ahead of the label",
      ok: !!slot && slot.getAttribute("aria-hidden") === "true" && iconFirst,
      detail: slot ? `aria-hidden=${slot.getAttribute("aria-hidden")}, first=${iconFirst}` : "icon not in .icon-slot",
    },
  ];
};

// A button with no icon has its label centered: the same space on both sides. It was not, because the empty icon
// slot was a flex item and the control's gap put 0.375rem before the label.
const checkLabelCentered = async () => {
  const hosts = [...document.querySelectorAll("rfg-button")];
  await Promise.all(hosts.map((h) => h.updateComplete));
  const measured = hosts.map((h) => h.querySelector(".control")).filter((c) => c && !c.querySelector("svg") && c.textContent.trim());
  const rows = measured.map((c) => {
    const range = document.createRange();
    const text = [...c.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim());
    range.selectNodeContents(text);
    const box = c.getBoundingClientRect();
    const t = range.getBoundingClientRect();
    return { left: t.left - box.left, right: box.right - t.right };
  });
  const off = rows.filter((r) => Math.abs(r.left - r.right) > 1);
  // CHECK button-label-centered
  return [{
    name: "a button with no icon has its label centered",
    ok: rows.length > 0 && off.length === 0,
    detail: rows.length ? rows.map((r) => `${r.left.toFixed(1)}px left, ${r.right.toFixed(1)}px right`).join("; ") : "no text-only button on this story",
  }];
};

// aria-label set on the host lands on the real control, and host.focus() focuses the control.
const runIconOnly = async (page) => {
  await page.evaluate(() => document.querySelector("rfg-button").updateComplete);
  const r = await page.evaluate(() => {
    const host = document.querySelector("rfg-button");
    const c = host.querySelector(".control");
    host.focus();
    return { onControl: c && c.getAttribute("aria-label"), onHost: host.getAttribute("aria-label"), focused: document.activeElement === c };
  });
  return [
    { name: "aria-label moves from the host onto the real control", ok: r.onControl === "Close" && r.onHost === null, detail: `control=${r.onControl} host=${r.onHost}` },
    { name: "focus() on the host focuses the real control", ok: r.focused, detail: String(r.focused) },
  ];
};

// size="xs" is a square of --rfg-button-xs-size (1.75rem unless overridden).
const checkXs = async () => {
  const host = document.querySelector("rfg-button");
  await host.updateComplete;
  const control = host.querySelector(".control");
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  const raw = getComputedStyle(host).getPropertyValue("--rfg-button-xs-size").trim() || "1.75rem";
  const want = raw.endsWith("rem") ? parseFloat(raw) * rem : parseFloat(raw);
  const r = control.getBoundingClientRect();
  return [{
    name: "size=\"xs\" is a square of --rfg-button-xs-size",
    ok: Math.abs(r.width - want) < 0.5 && Math.abs(r.height - want) < 0.5,
    detail: `${r.width}x${r.height}, want ${want} (${raw})`,
  }];
};

module.exports = [
  { id: "components-button--primary", tag: "rfg-button", run: runPrimary },
  { id: "components-button--primary", tag: "rfg-button", check: checkLabelCentered },
  { id: "components-button--secondary", tag: "rfg-button", check: variantCheck },
  { id: "components-button--secondary", tag: "rfg-button", check: checkLabelCentered },
  { id: "components-button--danger", tag: "rfg-button", run: runDanger },
  { id: "components-button--ghost", tag: "rfg-button", check: variantCheck },
  { id: "components-button--ghost-danger", tag: "rfg-button", run: runGhostDanger },
  { id: "components-button--disabled-button", tag: "rfg-button", check: checkDisabledButton },
  { id: "components-button--disabled-every-variant", tag: "rfg-button", check: checkDisabledEveryVariant },
  { id: "components-button--link", tag: "rfg-button", run: runLink },
  { id: "components-button--disabled-link", tag: "rfg-button", run: runDisabledLink },
  { id: "components-button--with-icon", tag: "rfg-button", check: checkWithIcon },
  { id: "components-button--icon-only-with-label", tag: "rfg-button", run: runIconOnly },
  { id: "components-button--compact-icon-only", tag: "rfg-button", check: checkXs },
  { id: "components-button--compact-icon-only-overridden-token", tag: "rfg-button", check: checkXs },
];
