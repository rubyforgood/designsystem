// Behavior checks for <rfg-callout>. Each check function runs inside the story page
// (page.evaluate), so it can only use browser APIs, and returns [{ name, ok, detail }]. See
// ../component-behavior-audit.js. Covers what axe can't see: a callout has no live-region role unless
// the caller sets one (CMP-010; an explicit role is honored, and none leaves no attribute at all, null
// and not ""), the tone shows in the border and in the icon's contrast, the icon slot is decorative, the
// heading renders only when set, and the callout sets no margin of its own.

const check = async () => {
  const el = document.querySelector("rfg-callout");
  if (!el) return [{ name: "story renders a callout", ok: false, detail: "missing" }];
  await el.updateComplete;
  const root = el.shadowRoot;
  const box = root.querySelector(".callout");
  if (!box) return [{ name: "callout renders", ok: false, detail: "no .callout" }];
  const resolve = (prop, value) => {
    const d = document.createElement("div");
    d.style[prop] = value;
    document.body.append(d);
    const v = getComputedStyle(d)[prop];
    d.remove();
    return v;
  };
  const tone = el.getAttribute("tone") || "info";
  const explicit = el.getAttribute("role");
  const role = box.getAttribute("role");
  const out = [];
  // CHECK static-by-default
  if (!explicit || explicit === "none") {
    out.push({ name: `a ${tone} callout with no role is not a live region (no role attribute at all)`, ok: role === null, detail: JSON.stringify(role) });
  } else {
    out.push({ name: `a callout with role="${explicit}" carries that role`, ok: role === explicit, detail: JSON.stringify(role) });
  }
  const s = getComputedStyle(box);
  out.push({
    name: `${tone} callout's border uses its tone`,
    ok: s.borderTopColor === resolve("color", `color-mix(in oklch, var(--color-${tone}) 30%, white)`),
    detail: s.borderTopColor,
  });
  out.push({ name: "icon slot is hidden from assistive tech", ok: root.querySelector(".icon-slot")?.getAttribute("aria-hidden") === "true", detail: String(root.querySelector(".icon-slot")?.getAttribute("aria-hidden")) });
  // WCAG 1.4.11: an icon that carries meaning needs 3:1 against what is behind it. axe does not
  // evaluate icon fills, so this measures the painted colors directly.
  const contrast = (fg, bg) => {
    const cv = document.createElement("canvas").getContext("2d");
    const rgb = (s) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = "#fff"; cv.fillStyle = s; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data].slice(0, 3); };
    const lum = (c) => { const f = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
    const a = lum(rgb(fg)), b = lum(rgb(bg));
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  };
  const slot = root.querySelector(".icon-slot");
  const ratio = slot ? contrast(getComputedStyle(slot).color, s.backgroundColor) : 0;
  // CHECK icon-contrast
  out.push({ name: `${tone} callout's icon is 3:1 or better against its background`, ok: ratio >= 3, detail: ratio.toFixed(2) + ":1" });
  const h = root.querySelector(".heading");
  out.push({
    name: el.heading ? "heading shows when set" : "no heading without one",
    ok: el.heading ? !!h && h.textContent.trim() === el.heading : !h,
    detail: h ? h.textContent.trim() : "none",
  });
  const m = getComputedStyle(el);
  out.push({ name: "callout sets no margin (placement is the caller's)", ok: [m.marginTop, m.marginRight, m.marginBottom, m.marginLeft].every((v) => v === "0px"), detail: `${m.marginTop} ${m.marginRight} ${m.marginBottom} ${m.marginLeft}` });
  return out;
};

// The role is the caller's: setting one is honored, and clearing it goes back to none.
const roleChange = async () => {
  const el = document.querySelector("rfg-callout");
  if (!el) return [{ name: "story renders a callout", ok: false, detail: "missing" }];
  await el.updateComplete;
  const box = el.shadowRoot.querySelector(".callout");
  el.setAttribute("role", "status");
  await el.updateComplete;
  const set = box.getAttribute("role");
  el.removeAttribute("role");
  await el.updateComplete;
  const cleared = box.getAttribute("role");
  return [
    { name: "setting role=\"status\" puts it on the callout", ok: set === "status", detail: JSON.stringify(set) },
    { name: "removing the role leaves no role attribute", ok: cleared === null, detail: JSON.stringify(cleared) },
  ];
};

module.exports = [
  { id: "components-callout--warning", tag: "rfg-callout", check },
  { id: "components-callout--info", tag: "rfg-callout", check },
  { id: "components-callout--success", tag: "rfg-callout", check },
  { id: "components-callout--danger", tag: "rfg-callout", check },
  { id: "components-callout--announced", tag: "rfg-callout", check },
  { id: "components-callout--warning", tag: "rfg-callout", check: roleChange },
];
