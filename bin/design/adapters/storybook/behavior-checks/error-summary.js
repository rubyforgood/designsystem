// Behavior checks for <rfg-error-summary>. Each check function runs inside the story page
// (page.evaluate) and returns [{ name, ok, detail }]. See ../component-behavior-audit.js. The
// summary is a role="alert" box whose heading defaults to "There is a problem" and whose slotted
// <ul> of messages is styled through ::slotted(ul). The messages must be inside the alert, or a
// screen reader announces the heading alone.

const check = async () => {
  const host = document.querySelector("rfg-error-summary");
  if (!host) return [{ name: "story renders an error summary", ok: false, detail: "missing" }];
  await host.updateComplete;
  const token = (prop, name) => {
    const probe = document.createElement("span");
    probe.style[prop] = `var(${name})`;
    document.body.append(probe);
    const value = getComputedStyle(probe)[prop];
    probe.remove();
    return value;
  };
  const root = host.shadowRoot;
  const list = host.querySelector(":scope > ul");
  if (!list || list.children.length === 0) return [{ name: "story has a list of messages", ok: false, detail: "none" }];
  const out = [];
  const alert = root && root.querySelector('[role="alert"]');
  const slot = alert && alert.querySelector("slot:not([name])");
  const assigned = slot ? slot.assignedElements() : [];
  out.push({
    name: "the message list is inside the role=\"alert\" region",
    ok: !!alert && assigned.includes(list),
    detail: alert ? `${assigned.length} element(s) slotted into the alert` : "no role=alert",
  });
  const heading = alert && alert.querySelector(".heading");
  const want = host.getAttribute("heading") || "There is a problem";
  out.push({
    name: "the heading is the heading attribute, or \"There is a problem\" by default",
    ok: !!heading && heading.textContent.trim() === want,
    detail: heading ? JSON.stringify(heading.textContent.trim()) : "no heading",
  });
  // The ::slotted(ul) rule actually reaches the list (the <rfg-table> v0.1.0 defect was a rule
  // that matched nothing).
  const ls = getComputedStyle(list);
  out.push({
    name: "the slotted list gets its margin, indent and neutral-700 text",
    ok: parseFloat(ls.marginTop) === 0 && parseFloat(ls.marginBottom) === 0 &&
      Math.abs(parseFloat(ls.paddingLeft) - 18) < 0.5 && ls.color === token("color", "--color-neutral-700"),
    detail: `margin ${ls.marginTop}/${ls.marginBottom}, padding-left ${ls.paddingLeft}, color ${ls.color}`,
  });
  // The box is a soft danger tint with a soft border, like a danger callout; the icon carries the
  // saturated red. A full-strength red stroke read as one more invalid field.
  const box = alert && getComputedStyle(alert);
  const icon = alert && alert.querySelector(".icon");
  out.push({
    name: "the box has a soft danger tint and border, and the icon is the danger color",
    ok: !!box && parseFloat(box.borderTopWidth) >= 1 &&
      box.borderTopColor !== token("color", "--color-danger") &&
      box.backgroundColor !== "rgba(0, 0, 0, 0)" && box.backgroundColor !== "rgb(255, 255, 255)" &&
      !!icon && getComputedStyle(icon).color === token("color", "--color-danger"),
    detail: box ? `border ${box.borderTopWidth} ${box.borderTopColor}, background ${box.backgroundColor}, icon ${icon ? getComputedStyle(icon).color : "none"}` : "no box",
  });
  return out;
};

// GOV.UK: focus moves to the summary after a failed submit. With `autofocus`, the summary's own
// box (inside its shadow root) is the focused element as soon as it renders.
const focusCheck = async () => {
  const host = document.querySelector("rfg-error-summary");
  if (!host) return [{ name: "story renders an error summary", ok: false, detail: "missing" }];
  await host.updateComplete;
  const box = host.shadowRoot.querySelector(".summary");
  const inside = document.activeElement === host && host.shadowRoot.activeElement === box;
  // CHECK summary-focus
  return [{ name: "with autofocus, keyboard focus is on the summary when it renders", ok: inside, detail: inside ? "focused" : `active element is ${document.activeElement.tagName.toLowerCase()}` }];
};

// Each item is one link to a control (or to the wrapper of one) on the page, there is an item for every
// field that has an error, and the link's words are the words beside the field. This reads the story's
// own markup: the component cannot write the links, because it does not know the fields.
const linksCheck = async () => {
  const host = document.querySelector("rfg-error-summary");
  if (!host) return [{ name: "story renders an error summary", ok: false, detail: "missing" }];
  await host.updateComplete;
  const CONTROL = "input, select, textarea";
  const items = [...host.querySelectorAll(":scope > ul > li")];
  const failing = [...document.querySelectorAll("rfg-field[error]")];
  const rows = items.map((li) => {
    const links = [...li.querySelectorAll("a[href^='#']")];
    const target = links.length === 1 ? document.getElementById(links[0].getAttribute("href").slice(1)) : null;
    const control = target && (target.matches(CONTROL) ? target : target.querySelector(CONTROL));
    const field = control && control.closest("rfg-field");
    const inline = field && field.querySelector(".error");
    return {
      text: li.textContent.trim(),
      links: links.length,
      resolves: !!control,
      inline: inline ? inline.textContent.trim() : null,
    };
  });
  // CHECK summary-links
  const out = [{
    name: "each item is one link to a form control, and every field with an error has an item",
    ok: rows.length > 0 && rows.every((r) => r.links === 1 && r.resolves) && rows.length === failing.length,
    detail: `${rows.length} item(s), ${failing.length} failing field(s): ` + rows.map((r) => `${r.links} link(s), resolves=${r.resolves}`).join("; "),
  }];
  // CHECK summary-same-words
  out.push({
    name: "each item uses the same words as the message beside its field",
    ok: rows.length > 0 && rows.every((r) => r.inline !== null && r.text === r.inline),
    detail: rows.map((r) => `${JSON.stringify(r.text)} vs ${JSON.stringify(r.inline)}`).join("; "),
  });
  return out;
};

// The whole sequence, run for real: press Create project on an empty form, and the summary appears, takes
// focus, uses the words beside each field, and each of its links moves focus to its field.
const submitFlow = async (page) => {
  await page.waitForSelector("rfg-field");
  await page.getByRole("button", { name: "Create project" }).click();
  await page.waitForSelector("rfg-error-summary");
  await page.waitForTimeout(150);
  const s = await page.evaluate(() => {
    const host = document.querySelector("rfg-error-summary");
    const box = host.shadowRoot.querySelector(".summary");
    const items = [...host.querySelectorAll(":scope > ul > li")].map((li) => {
      const a = li.querySelector("a");
      const target = document.getElementById(a.getAttribute("href").slice(1));
      const field = target && target.closest("rfg-field");
      const inline = field && field.querySelector(".error");
      return { text: li.textContent.trim(), inline: inline ? inline.textContent.trim() : null };
    });
    return { focused: document.activeElement === host && host.shadowRoot.activeElement === box, items, failing: [...document.querySelectorAll("rfg-field")].filter((f) => f.error).length };
  });
  const out = [];
  // CHECK summary-focus-after-submit
  out.push({ name: "after a failed submit the inserted summary has keyboard focus", ok: s.focused, detail: s.focused ? "focused" : "focus is elsewhere" });
  // CHECK summary-same-words
  out.push({ name: "after a failed submit each summary item uses the words beside its field", ok: s.items.length === 2 && s.failing === 2 && s.items.every((i) => i.inline !== null && i.text === i.inline), detail: s.items.map((i) => `${JSON.stringify(i.text)} vs ${JSON.stringify(i.inline)}`).join("; ") });
  const landed = [];
  for (let i = 0; i < s.items.length; i++) {
    await page.locator("rfg-error-summary a").nth(i).click();
    await page.waitForTimeout(50);
    landed.push(await page.evaluate(() => { const a = document.activeElement; return a.tagName.toLowerCase() + "#" + a.id; }));
  }
  // CHECK summary-link-focuses-field
  out.push({ name: "following each summary link puts focus in that field", ok: landed.join() === "input#after-name,input#after-due", detail: landed.join(", ") });
  return out;
};

module.exports = [
  { id: "components-error-summary--default", tag: "rfg-error-summary", check },
  { id: "components-error-summary--default", tag: "rfg-error-summary", check: linksCheck },
  { id: "components-error-summary--single-error", tag: "rfg-error-summary", check },
  { id: "components-error-summary--single-error", tag: "rfg-error-summary", check: linksCheck },
  { id: "components-error-summary--focused-on-arrival", tag: "rfg-error-summary", check: focusCheck },
  { id: "components-error-summary--after-a-submit", tag: "rfg-field", run: submitFlow },
];
