// Negative controls for the component behavior checks that a spec rule names (spec-lint requires the
// `// CHECK` marker, which proves the check exists, not that it can fail). Each mutant breaks one
// behavior in a component's source, rebuilds Storybook into a scratch directory, runs that component's
// behavior checks, and requires the named check to FAIL. The unmutated build must pass it first, so a
// check that always fails cannot pass as "noticed".
//
// The mutations are made in a COPY of the tree, never in this one. An earlier version edited the real
// `components/` in place and restored each file in a `finally`, which a killed run (a timeout, a Ctrl-C, a
// reboot) never reaches: a mutation was left in `flash-message.js`, and a commit made during a run could
// have captured one. Now the working tree is read and never written, so killing a run, committing while
// one is going, or running two things at once cannot leave a mutated source behind, and the runner checks
// that it did not change the tree (it fails if the files it read are different afterward).
//
// Requiring this file does nothing; it runs only when it is the command.
//
// Usage: node bin/design/adapters/storybook/component-mutants.js   (from anywhere; needs `npm ci`)
const { chromium } = require("playwright"); // fail fast if missing
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execSync, spawn } = require("child_process");

const ROOT = path.resolve(__dirname, "../../../..");
const crypto = require("crypto");
// What a Storybook build and the behavior audit need, and nothing else. node_modules is linked, not copied.
const COPY = ["package.json", "package-lock.json", ".storybook", "components", "tokens", "storybook",
  "custom-elements.json", "custom-elements-manifest.config.mjs", "bin/design/adapters/storybook"];
// A fingerprint of everything the runner reads, to prove afterward that it wrote none of it.
function fingerprint() {
  const h = crypto.createHash("sha256");
  const walk = (p) => {
    const st = fs.statSync(p);
    if (st.isDirectory()) { for (const n of fs.readdirSync(p).sort()) walk(path.join(p, n)); return; }
    h.update(p + "\0").update(fs.readFileSync(p));
  };
  for (const c of COPY) if (fs.existsSync(path.join(ROOT, c))) walk(path.join(ROOT, c));
  return h.digest("hex");
}
function makeCopy(dir) {
  for (const c of COPY) {
    const from = path.join(ROOT, c);
    if (!fs.existsSync(from)) continue;
    fs.mkdirSync(path.dirname(path.join(dir, c)), { recursive: true });
    fs.cpSync(from, path.join(dir, c), { recursive: true });
  }
  fs.symlinkSync(path.join(ROOT, "node_modules"), path.join(dir, "node_modules"));
}
const PORT = 4311;
const MUTANTS = [
  { check: "aria-disabled-link", file: "components/button.js", only: "button",
    from: 'role="link" aria-disabled="true" tabindex="0"', to: 'role="link" tabindex="0"',
    name: "a disabled link is a focusable role=link, aria-disabled, with no href" },
  { check: "label-for", file: "components/field.js", only: "field",
    from: '<label for=${this._control?.id || ""}>', to: "<label>",
    name: "each label is the control's own <label> (label.for = control.id)" },
  { check: "aria-expanded-tracks", file: "components/disclosure.js", only: "disclosure",
    from: "aria-expanded=${this.open}", to: 'aria-expanded="false"',
    name: "clicking shows the content and sets aria-expanded true" },
  // The warning tone's icon at its fill step (the defect these checks were added for), and, for the
  // callout, whose 6% tint is gentle enough that the fill step barely passes, a plainly pale color.
  { check: "icon-contrast", file: "components/icon-tile.js", only: "icon-tile",
    from: "color: var(--color-warning-text);", to: "color: var(--color-warning);",
    name: "warning tile's icon is 3:1 or better against its background" },
  { check: "icon-contrast", file: "components/callout.js", only: "callout",
    from: "color: var(--color-warning-text);", to: "color: var(--color-neutral-200);",
    name: "warning callout's icon is 3:1 or better against its background" },
  { check: "icon-contrast", file: "components/flash-message.js", only: "flash-message",
    from: "color: var(--color-warning-text);", to: "color: var(--color-warning);",
    name: "the warning message's icon is 3:1 or better against its background" },
  // The Components chapter's checks (CMP-001 to CMP-007).
  { check: "variant-fill", file: "components/button.js", only: "button",
    from: "    background: var(--color-brand-600);\n    color: white;", to: "    background: var(--color-brand-700);\n    color: white;",
    name: "the primary variant has its token fill" },
  { check: "native-element", file: "components/button.js", only: "button",
    from: "<button class=\"control\" type=${this.type} ?disabled=${this.disabled}>${icon}${label}</button>",
    to: "<div class=\"control\" type=${this.type}>${icon}${label}</div>",
    name: "renders a native <button type=\"button\">" },
  { check: "submits-form", file: "components/button.js", only: "button",
    from: "<button class=\"control\" type=${this.type} ?disabled", to: "<button class=\"control\" type=\"button\" ?disabled",
    name: "a type=\"submit\" button submits its ancestor form" },
  { check: "not-focusable", file: "components/status-pill.js", only: "status-pill",
    from: '<span class="pill">', to: '<span class="pill" tabindex="0">',
    name: "pill is never focusable" },
  { check: "label-text", file: "components/status-pill.js", only: "status-pill",
    from: "        <slot></slot>", to: "",
    name: "the pill carries a text label, not only a tint" },
  { check: "icon-decorative", file: "components/status-pill.js", only: "status-pill",
    from: '<span class="icon-slot" aria-hidden="true">', to: '<span class="icon-slot">',
    name: "icon slot is hidden from assistive tech" },
  // Components chapter, second increment (CMP-009 to CMP-015).
  { check: "live-role", file: "components/flash-message.js", only: "flash-message",
    from: 'role=${assertive ? "alert" : "status"}', to: 'role="status"',
    name: 'a warning message is role="alert", assertive' },
  { check: "no-default-timer", file: "components/flash-message.js", only: "flash-message",
    from: "this.dismissAfter = undefined;", to: "this.dismissAfter = 8000;",
    name: "a message with no dismiss-after arms no timer" },
  { check: "pause-on-hover", file: "components/flash-message.js", only: "flash-message",
    from: "        @mouseenter=${this._pause}\n", to: "",
    name: "hovering pauses the auto-dismiss timer" },
  { check: "pause-on-focus", file: "components/flash-message.js", only: "flash-message",
    from: "        @focusin=${this._pause}\n", to: "",
    name: "focusing pauses the auto-dismiss timer" },
  { check: "message-shown", file: "components/empty-state.js", only: "empty-state",
    from: '${this.heading ? html`<p class="heading">${this.heading}</p>` : null}', to: "",
    name: "heading shows" },
  // The callout default this chapter changed: no live-region role unless the caller sets one.
  { check: "static-by-default", file: "components/callout.js", only: "callout",
    from: 'if (!this.role || this.role === "none") return nothing;\n    return this.role;',
    to: 'if (this.role === "none") return nothing;\n    if (this.role) return this.role;\n    return this.tone === "warning" || this.tone === "danger" ? "alert" : "status";',
    name: "a warning callout with no role is not a live region (no role attribute at all)" },
  // Components chapter, third increment (CMP-016 onward).
  { check: "dt-before-dd", file: "components/stats.js", only: "stats",
    from: "              <dt>${f.label}</dt>\n              <dd>${f.value}</dd>", to: "              <dd>${f.value}</dd>\n              <dt>${f.label}</dt>",
    name: "each group puts its <dt> label before its <dd> value" },
  { check: "not-a-heading", file: "components/stats.js", only: "stats",
    from: "              <dd>${f.value}</dd>", to: "              <dd><h3>${f.value}</h3></dd>",
    name: "no figure or title is marked up as a heading" },
  { check: "no-orphan", file: "components/stats.js", only: "stats",
    from: '      :host([count="3"]) dl {\n        grid-template-columns: repeat(3, 1fr);', to: '      :host([count="3"]) dl {\n        grid-template-columns: repeat(2, 1fr);',
    name: "no count of 2 to 6 figures leaves one alone in the last row at any width" },
  { check: "disc-hidden", file: "components/numbered-step.js", only: "numbered-step",
    from: '<span class="disc" aria-hidden="true">', to: '<span class="disc">',
    name: "every disc is hidden from assistive tech" },
  { check: "tile-hidden", file: "components/icon-tile.js", only: "icon-tile",
    from: '<span class="tile" aria-hidden="true">', to: '<span class="tile">',
    name: "tile is hidden from assistive tech" },
  { check: "avatar-named", file: "components/avatar.js", only: "avatar",
    from: '      el.setAttribute("aria-label", label);\n      el.setAttribute("role", "img");', to: '      el.removeAttribute("aria-label");\n      el.setAttribute("role", "img");',
    name: "avatar is announced as an image named after the person" },
  { check: "back-link", file: "components/page-header.js", only: "page-header",
    from: '<a class="back" href=${this.backHref}>', to: '<a class="back" href="#">',
    name: "back link is a real link to back-href, labeled back-label" },
  // Navigation group (CMP-025 onward).
  { check: "tab-semantics", file: "components/tabs.js", only: "tabs",
    from: '                aria-controls="${this._idBase()}-panel-${i}"\n', to: "",
    name: "each tab's aria-controls names its own panel, which is labeled by it" },
  { check: "tab-keys", file: "components/tabs.js", only: "tabs",
    from: 'if (e.key === "ArrowRight") this._select(i === last ? 0 : i + 1);', to: 'if (e.key === "ArrowRightX") this._select(i === last ? 0 : i + 1);',
    name: "ArrowRight selects, focuses and shows the next tab" },
  { check: "strip-stays-put", file: "components/tabs.js", only: "tabs",
    from: '  .rfg-tabs .tab[aria-selected="true"] {\n    color: var(--color-brand-700);', to: '  .rfg-tabs .tab[aria-selected="true"]:not(:first-child) {\n    padding-top: 1rem;\n  }\n  .rfg-tabs .tab[aria-selected="true"] {\n    color: var(--color-brand-700);',
    name: "the tab strip keeps its position and height on every tab" },
  { check: "no-tab-roles", file: "components/page-tabs.js", only: "page-tabs",
    from: "<nav aria-label=${this.label", to: '<nav role="tablist" aria-label=${this.label',
    name: "page tabs are links in a nav, with no tab, tablist or tabpanel roles" },
  { check: "breadcrumb-structure", file: "components/breadcrumbs.js", only: "breadcrumbs",
    from: '<nav aria-label=${this.label || "Breadcrumb"}>', to: "<nav>",
    name: 'a nav named by label (default "Breadcrumb") holds an ordered list' },
  { check: "no-self-link", file: "components/breadcrumbs.js", only: "breadcrumbs",
    from: 'html`<span class="current" aria-current="page">${item.label}</span>`', to: 'html`<a class="current" aria-current="page" href="#">${item.label}</a>`',
    name: "linked entries are links; the entry without href is aria-current" },
  { check: "pager-nav", file: "components/pagination.js", only: "pagination",
    from: 'aria-current=${current ? "page" : nothing}', to: "",
    name: "exactly the current page number is aria-current" },
  { check: "gap-not-link", file: "components/pagination.js", only: "pagination",
    from: '<span class="gap">…</span>', to: '<a class="gap" href="#">…</a>',
    name: "each … gap is plain text, not a link" },
  { check: "range-label", file: "components/pagination.js", only: "pagination",
    from: "Showing <strong>${start}–${end}</strong> of", to: "Page <strong>${this.page}</strong> of",
    name: "the range label matches total, page and page-size" },
  { check: "disabled-not-live", file: "components/pagination.js", only: "pagination",
    from: 'aria-disabled=${disabled ? "true" : nothing}', to: "",
    name: "First/Prev are disabled only on page 1" },
  { check: "radio-semantics", file: "components/segmented-control.js", only: "segmented-control",
    from: 'button.setAttribute("role", "radio");', to: 'button.setAttribute("role", "button");',
    name: "the row is a labeled radiogroup of role=radio segments" },
  { check: "arrow-keys", file: "components/segmented-control.js", only: "segmented-control",
    from: "{ ArrowRight: 1, ArrowDown: 1,", to: "{ ArrowRight: 0, ArrowDown: 1,",
    name: "ArrowRight checks and focuses the next segment" },
  // Overlays group (CMP-035 onward): modal, popover, tooltip.
  { check: "modal-top-layer", file: "components/modal.js", only: "modal",
    from: '?.showModal();', to: '?.show();',
    name: "the trigger opens it as a modal dialog" },
  { check: "focus-trapped", file: "components/modal.js", only: "modal",
    from: '?.showModal();', to: '?.show();',
    name: "Tab never reaches the page behind the modal" },
  { check: "modal-named", file: "components/modal.js", only: "modal",
    from: ' aria-labelledby=${this.heading ? headingId : undefined}', to: "",
    name: "the dialog is named by a visible title" },
  { check: "modal-focus-in", file: "components/modal.js", only: "modal",
    from: '?.showModal();', to: '?.showModal(); this.renderRoot.activeElement?.blur();',
    name: "focus moves into the modal on open" },
  { check: "modal-focus-return", file: "components/modal.js", only: "modal",
    from: 'dialog.addEventListener("close", () => {', to: 'dialog.addEventListener("close", () => { document.activeElement?.blur?.();',
    name: "focus returns to the opener on close" },
  { check: "modal-escape", file: "components/modal.js", only: "modal",
    from: 'dialog.addEventListener("close", () => {', to: 'dialog.addEventListener("cancel", (e) => e.preventDefault()); dialog.addEventListener("close", () => {',
    name: "Escape closes it" },
  { check: "modal-close-button", file: "components/modal.js", only: "modal",
    from: 'aria-label="Close" @click=${this.close}>', to: 'aria-label="Close">',
    name: "the Close button closes it" },
  { check: "popover-trigger-state", file: "components/popover.js", only: "popover",
    from: '    trigger.setAttribute("aria-expanded", "false");', to: '    trigger.setAttribute("aria-expanded", "true");',
    name: "panel is hidden and aria-expanded is false before opening" },
  { check: "popover-controls", file: "components/popover.js", only: "popover",
    from: '    trigger.setAttribute("aria-controls", this._panelId());\n', to: "",
    name: "clicking the trigger shows the panel its aria-controls names" },
  { check: "popover-focus-in", file: "components/popover.js", only: "popover",
    from: "    first?.focus();", to: "",
    name: "focus moves into the panel on open" },
  { check: "popover-escape", file: "components/popover.js", only: "popover",
    from: 'if (e.key === "Escape") this.close();', to: 'if (e.key === "EscapeX") this.close();',
    name: "Escape closes the panel and sets aria-expanded false" },
  { check: "popover-escape-focus", file: "components/popover.js", only: "popover",
    from: "if (returnFocus) this._trigger?.focus();", to: "",
    name: "Escape returns focus to the trigger" },
  { check: "popover-outside-click", file: "components/popover.js", only: "popover",
    from: "  _onDocPointerDown(e) {", to: "  _onDocPointerDown(e) {\n    return;",
    name: "an outside click closes the panel" },
  { check: "popover-outside-focus", file: "components/popover.js", only: "popover",
    from: "this.close({ returnFocus: false });", to: "this.close();",
    name: "an outside pointerdown closes the panel without moving focus" },
  { check: "popover-in-viewport", file: "components/popover.js", only: "popover",
    from: "middleware: [offset(6), flip(), shift({ padding: 8 })],", to: "middleware: [offset(6)],",
    name: "the open panel stays inside the viewport" },
  { check: "popover-named", file: "components/popover.js", only: "popover",
    from: 'aria-label=${this.label || nothing}', to: 'aria-label=${"Popover"}',
    name: "the panel has a name that says what it is" },
  { check: "popover-not-modal", file: "components/popover.js", only: "popover",
    from: "    await this._reposition();\n    this._addDocListeners();", to: '    await this._reposition();\n    this._panelEl.setAttribute("aria-modal", "true");\n    this._addDocListeners();',
    name: "the page behind an open popover stays live" },
  { check: "tooltip-not-focusable", file: "components/tooltip.js", only: "tooltip",
    from: 'this._bubble.className = "rfg-tooltip-bubble";', to: 'this._bubble.className = "rfg-tooltip-bubble"; this._bubble.setAttribute("tabindex", "0");',
    name: "the bubble holds nothing focusable" },
  { check: "tooltip-name", file: "components/tooltip.js", only: "tooltip",
    from: '      trigger.setAttribute("aria-label", this.text);', to: "",
    name: "the control is named by an aria-label equal to the bubble's text" },
  { check: "tooltip-persistent", file: "components/tooltip.js", only: "tooltip",
    from: "    document.body.appendChild(this._bubble);", to: "    document.body.appendChild(this._bubble);\n    setTimeout(() => this._hide(), 1500);",
    name: "the bubble is still there after three seconds" },
  { check: "tooltip-aria-hidden", file: "components/tooltip.js", only: "tooltip",
    from: '    this._bubble.setAttribute("aria-hidden", "true");\n', to: "",
    name: "the bubble is aria-hidden" },
  { check: "tooltip-on-focus", file: "components/tooltip.js", only: "tooltip",
    from: "  _onFocus() {\n    this._show();", to: "  _onFocus() {\n",
    name: "keyboard focus on the trigger shows the bubble" },
  { check: "tooltip-dismissible", file: "components/tooltip.js", only: "tooltip",
    from: 'if (e.key === "Escape" && this._bubble) {', to: 'if (e.key === "EscapeX" && this._bubble) {',
    name: "Escape hides the bubble without moving focus" },
  { check: "tooltip-hoverable", file: "components/tooltip.js", only: "tooltip",
    from: "  _onBubbleEnter() {\n    this._cancelHide();", to: "  _onBubbleEnter() {\n    this._hide();",
    name: "moving the pointer onto the bubble keeps it open" },
  { check: "tooltip-hoverable-gradual", file: "components/tooltip.js", only: "tooltip",
    from: "const HIDE_DELAY_MS = 150;", to: "const HIDE_DELAY_MS = 0;",
    name: "moving the pointer gradually onto the bubble keeps it open" },
  { check: "tooltip-name-warning", file: "components/tooltip.js", only: "tooltip",
    from: 'console.warn("<rfg-tooltip> has no text', to: 'console.info("<rfg-tooltip> has no text',
    name: "an empty text logs the documented console warning" },
  // Overlays group, second half (CMP-052 onward): menu, disclosure, conditional reveal.
  { check: "menu-roles", file: "components/menu.js", only: "menu",
    from: 'this.role = "menu";', to: 'this.role = "dialog";',
    name: "the trigger has aria-haspopup=menu; the panel is a named role=menu" },
  { check: "menu-open-keys", file: "components/menu.js", only: "menu",
    from: "  async open() {\n    await super.open();", to: "  async open() {\n    return;",
    name: "Enter on the trigger opens the menu on the first item" },
  { check: "menu-down-opens-first", file: "components/menu.js", only: "menu",
    from: 'const toLast = e.key === "ArrowUp";', to: "const toLast = true;",
    name: "Down Arrow on the trigger opens the menu on the first item" },
  { check: "menu-up-opens-last", file: "components/menu.js", only: "menu",
    from: 'const toLast = e.key === "ArrowUp";', to: "const toLast = false;",
    name: "Up Arrow on the trigger opens the menu on the last item" },
  { check: "menu-arrow-keys", file: "components/menu.js", only: "menu",
    from: '} else if (e.key === "End") {', to: '} else if (e.key === "EndX") {',
    name: "Down/Up Arrow, Home and End move between items" },
  { check: "menu-escape", file: "components/popover.js", only: "menu",
    from: 'if (e.key === "Escape") this.close();', to: 'if (e.key === "EscapeX") this.close();',
    name: "Escape closes the menu and returns focus to the trigger" },
  { check: "menu-tab-leaves", file: "components/menu.js", only: "menu",
    from: 'if (e.key === "Tab") {', to: 'if (e.key === "TabX") {',
    name: "Tab closes the menu and moves focus out of it" },
  { check: "menu-choose-closes", file: "components/menu.js", only: "menu",
    from: "    this.close();\n  }\n}\n\nif (!customElements.get(\"rfg-menu\"))", to: "  }\n}\n\nif (!customElements.get(\"rfg-menu\"))",
    name: "choosing an item closes the menu" },
  { check: "menu-disabled-focusable", file: "components/menu.js", only: "menu",
    from: "return this._items().filter((item) => item.disabled !== true);", to: 'return this._items().filter((item) => item.disabled !== true && item.getAttribute("aria-disabled") !== "true");',
    name: "an aria-disabled item stays reachable by arrow key" },
  { check: "menu-disabled-inert", file: "components/menu.js", only: "menu",
    from: 'if (item.getAttribute("aria-disabled") === "true" || item.disabled) {', to: "if (false) {",
    name: "clicking an aria-disabled item does nothing and leaves the menu open" },
  { check: "disclosure-button", file: "components/disclosure.js", only: "disclosure",
    from: '<button class="trigger" part="trigger" type="button"', to: '<button role="link" class="trigger" part="trigger" type="button"',
    name: "the trigger is a real <button> with no role override" },
  { check: "disclosure-keys", file: "components/disclosure.js", only: "disclosure",
    from: "this.open = !this.open;", to: "this.open = true;",
    name: "Enter toggles it closed" },
  { check: "disclosure-label", file: "components/disclosure.js", only: "disclosure",
    from: "        ${this.label}\n      </button>", to: '        ${this.open ? "Hide " : "Show "}${this.label}\n      </button>',
    name: "the trigger's label stays the same when open" },
  { check: "initial-state", file: "components/disclosure.js", only: "disclosure",
    from: "?hidden=${!this.open}", to: "?hidden=${true}",
    name: "`open` set in the markup renders the content shown" },
  { check: "reveal-toggles", file: "components/conditional-reveal.js", only: "conditional-reveal",
    from: ":host(:not([shown])) {\n      display: none;", to: ":host(:not([shown])) {\n      display: block;",
    name: "starts hidden while the revealing answer isn't chosen" },
  { check: "reveal-hidden", file: "components/conditional-reveal.js", only: "conditional-reveal",
    from: ":host(:not([shown])) {\n      display: none;", to: ":host(:not([shown])) {\n      display: block;",
    name: "the hidden field isn't reachable by Tab" },
  { check: "reveal-marker", file: "components/conditional-reveal.js", only: "conditional-reveal",
    from: "border-left: 2px solid var(--color-neutral-200);", to: "border-left: 0;",
    name: "the revealed field carries the 2px left rule" },
  { check: "reveal-order", file: "components/conditional-reveal.js", only: "conditional-reveal",
    from: 'render() {\n    return html`<slot></slot>`;', to: 'render() {\n    this.querySelectorAll("input").forEach((i) => i.setAttribute("tabindex", "-1"));\n    return html`<slot></slot>`;',
    name: "Tab from the revealing option goes straight to the revealed field" },
  { check: "reveal-no-aria", file: "components/conditional-reveal.js", only: "conditional-reveal",
    from: 'render() {\n    return html`<slot></slot>`;', to: 'render() {\n    this.parentElement?.querySelectorAll("input[type=radio]").forEach((r) => r.setAttribute("aria-expanded", "false"));\n    return html`<slot></slot>`;',
    name: "no ARIA is added to the trigger radios" },
  { check: "initial-state", file: "components/conditional-reveal.js", only: "conditional-reveal",
    from: ":host([shown]) {\n      display: block;", to: ":host([shownX]) {\n      display: block;",
    name: "`shown` in the markup renders it visible on load" },
  // Inputs group, first half (CMP-066 onward): field and error summary.
  { check: "label-click", file: "components/field.js", only: "field",
    from: '<label for=${this._control?.id || ""}>', to: "<label>",
    name: "clicking the label focuses the control" },
  { check: "field-required", file: "components/field.js", only: "field",
    from: 'if (this.required) control.setAttribute("aria-required", "true");', to: 'if (false) control.setAttribute("aria-required", "true");',
    name: "required fields, and only those, get aria-required and the marker" },
  { check: "field-optional", file: "components/field.js", only: "field",
    from: '${this.optional ? html`<span class="optional-marker">(optional)</span>` : null}', to: "${null}",
    name: 'optional fields, and only those, show "(optional)"' },
  { check: "no-invalid-without-error", file: "components/field.js", only: "field",
    from: 'else control.removeAttribute("aria-invalid");', to: 'else control.setAttribute("aria-invalid", "true");',
    name: "a field with no error carries no aria-invalid" },
  { check: "field-invalid", file: "components/field.js", only: "field",
    from: 'if (this.error) control.setAttribute("aria-invalid", "true");', to: 'if (false) control.setAttribute("aria-invalid", "true");',
    name: "an error sets aria-invalid on the control" },
  { check: "field-error-text", file: "components/field.js", only: "field",
    from: "...(this.error ? [this._errorId()] : []),", to: "...[],",
    name: "aria-describedby points at a visible element holding the error text" },
  { check: "field-error-cleared", file: "components/field.js", only: "field",
    from: 'else control.removeAttribute("aria-describedby");', to: "else {}",
    name: "clearing the error removes aria-invalid, aria-describedby and the message" },
  { check: "field-describedby-kept", file: "components/field.js", only: "field",
    from: "...(this._hostDescribedBy || []),\n", to: "",
    name: "the control's own description, the hint and the error are all described" },
  { check: "summary-focus", file: "components/error-summary.js", only: "error-summary",
    from: 'if (this.hasAttribute("autofocus")) this.focus();', to: "",
    name: "with autofocus, keyboard focus is on the summary when it renders" },
  { check: "summary-links", file: "components/error-summary.stories.js", only: "error-summary",
    from: '<li><a href="#budget">Enter a budget greater than 0</a></li>', to: '<li><a href="#nowhere">Enter a budget greater than 0</a></li>',
    name: "each item is one link to a form control" },
  { check: "summary-same-words", file: "components/error-summary.stories.js", only: "error-summary",
    from: '<li><a href="#budget">Enter a budget greater than 0</a></li>', to: '<li><a href="#budget">Budget is wrong</a></li>',
    name: "each item uses the same words as the message beside its field" },
  { check: "combobox-expanded", file: "components/combobox.js", only: "combobox",
    from: "aria-expanded=${this._open}", to: "aria-expanded=\"false\"",
    name: "focusing the textbox opens the listbox (aria-expanded true)" },
  { check: "combobox-roles", file: "components/combobox.js", only: "combobox",
    from: "type=\"text\"\n          role=\"combobox\"", to: "type=\"text\"\n          role=\"textbox\"",
    name: "the textbox is role=combobox with aria-autocomplete, controlling a named listbox" },
  { check: "combobox-no-stray-aria", file: "components/combobox.js", only: "combobox",
    from: "_setExpanded() {}", to: "_setExpanded(open) { this._trigger?.setAttribute(\"aria-expanded\", String(open)); }",
    name: "the combobox state (aria-expanded, aria-haspopup, aria-controls) is on the textbox and nowhere else" },
  { check: "combobox-activedescendant", file: "components/combobox.js", only: "combobox",
    from: "aria-activedescendant=${activeId ?? nothing}", to: "aria-activedescendant=${nothing}",
    name: "Down Arrow moves the highlighted option via aria-activedescendant, focus staying in the textbox" },
  { check: "combobox-aria-selected", file: "components/combobox.js", only: "combobox",
    from: "aria-selected=${opt.selected}", to: "aria-selected=\"false\"",
    name: "aria-selected marks the option the <select> holds" },
  { check: "combobox-enter-picks", file: "components/combobox.js", only: "combobox",
    from: "if (active) this._choose(active);", to: "",
    name: "Enter picks the option into the wrapped <select>" },
  { check: "combobox-escape", file: "components/popover.js", only: "combobox",
    from: "if (e.key === \"Escape\") this.close();", to: "",
    name: "Escape closes the listbox" },
  { check: "combobox-leave-closes", file: "components/combobox.js", only: "combobox",
    from: "if (e.relatedTarget && this.contains(e.relatedTarget)) return;", to: "return;",
    name: "Tab out of a half-typed box closes the list and shows the selection again" },
  { check: "combobox-filter", file: "components/combobox.js", only: "combobox",
    from: "return q ? all.filter(", to: "return false ? all.filter(",
    name: "typing filters the options to those containing the text" },
  { check: "combobox-select-sync", file: "components/combobox.js", only: "combobox",
    from: "this._selectEl.dispatchEvent(new Event(\"change\", { bubbles: true }));", to: "",
    name: "picking fires a real change on the <select> and rfg-change" },
  { check: "combobox-multi-remove", file: "components/combobox.js", only: "combobox",
    from: "aria-label=\"Remove ${opt.textContent}\"", to: "aria-label=\"Delete ${opt.textContent}\"",
    name: "each chip has a button named Remove and the chip's text" },
  { check: "combobox-multi-backspace", file: "components/combobox.js", only: "combobox",
    from: "if (last) this._deselect(last);", to: "",
    name: "Backspace in the empty textbox removes the last chip from the <select>" },
  { check: "combobox-empty-list", file: "components/combobox.js", only: "combobox",
    from: "<div class=\"rfg-combobox-empty\" role=\"option\" aria-disabled=\"true\" aria-selected=\"false\">", to: "<div class=\"rfg-combobox-empty\">",
    name: "with no match the listbox holds only role=option children and says so" },
  { check: "tag-add", file: "components/tag-input.js", only: "tag-input",
    from: "if (e.key === \"Enter\" || e.key === \"Tab\" || e.key === \",\") {", to: "if (e.key === \"Tab\" || e.key === \",\") {",
    name: "Enter adds the typed value as a chip and clears the box" },
  { check: "tag-duplicate", file: "components/tag-input.js", only: "tag-input",
    from: "(exists ? refused : added).push(value);", to: "added.push(value);",
    name: "a duplicate is refused, ignoring case" },
  { check: "tag-remove", file: "components/tag-input.js", only: "tag-input",
    from: "this._removeAt(this.values.length - 1);", to: "",
    name: "Backspace in the empty box removes the last chip" },
  { check: "tag-form", file: "components/tag-input.js", only: "tag-input",
    from: "this._internals.setFormValue(this.values.join(\",\"));", to: "this._internals.setFormValue(this.values.join(\";\"));",
    name: "an added value submits as one comma-separated value" },
  { check: "tag-announce", file: "components/tag-input.js", only: "tag-input",
    from: "this._announce(`Removed ${removed}`);", to: "",
    name: "adding, refusing a duplicate and removing each update the polite status region" },
  { check: "tag-no-comma-values", file: "components/tag-input.js", only: "tag-input",
    from: "for (const piece of raw.split(\",\"))", to: "for (const piece of [raw])",
    name: "pasted text with a comma becomes separate values, and no value contains a comma" },
  { check: "drp-trigger", file: "components/date-range-picker.js", only: "date-range-picker",
    from: "return \"Select a date range\";", to: "return \"Pick\";",
    name: "with no range the trigger asks for one" },
  { check: "drp-preset-commits", file: "components/date-range-picker.js", only: "date-range-picker",
    from: "this._commit(preset.label);", to: "",
    name: "choosing a preset fires one rfg-change with { start, end, label }" },
  { check: "drp-current", file: "components/date-range-picker.js", only: "date-range-picker",
    from: "aria-current=${p === matching}", to: "aria-current=${false}",
    name: "aria-current marks the chosen preset, and only it" },
  { check: "drp-debounce", file: "components/date-range-picker.js", only: "date-range-picker",
    from: "}, 350);", to: "}, 0);",
    name: "custom edits don't commit before the pause" },
  { check: "drp-swap", file: "components/date-range-picker.js", only: "date-range-picker",
    from: "if (start && end && start > end) [start, end] = [end, start];", to: "",
    name: "an inverted range is swapped, not rejected" },
  { check: "drp-stays-open", file: "components/date-range-picker.js", only: "date-range-picker",
    from: "this._commit(null);\n      // The panel stays open", to: "this._commit(null);\n      this.renderRoot.querySelector(\"rfg-popover\")?.close({ returnFocus: false });\n      // The panel stays open",
    name: "the panel stays open while custom dates are edited" },
  { check: "popover-no-placeholder", file: "components/popover.js", only: "popover",
    from: "aria-label=${this.label || nothing}", to: 'aria-label=${this.label || "Popover"}',
    name: "an unlabeled popover has no placeholder name and warns in the console" },
  { check: "initial-state", file: "components/disclosure.js", only: "disclosure",
    from: "  render() {", to: "  firstUpdated() { const was = this.open; this.open = false; setTimeout(() => { this.open = was; }, 150); }\n\n  render() {",
    name: "an `open` disclosure is never drawn closed first" },
  { check: "initial-state", file: "components/conditional-reveal.js", only: "conditional-reveal",
    from: "  render() {", to: "  firstUpdated() { const was = this.shown; this.shown = false; setTimeout(() => { this.shown = was; }, 150); }\n\n  render() {",
    name: "a `shown` reveal is never drawn hidden first" },
  { check: "next-stays-put", file: "components/pagination.js", only: "pagination",
    from: "justify-content: space-between;\n      gap: 1rem;\n      flex-wrap: wrap;", to: "justify-content: flex-start;\n      gap: 1rem;\n      flex-wrap: wrap;",
    name: "Next and Last stay in the same place on every page" },
  { check: "summary-focus-after-submit", file: "components/error-summary.stories.js", only: "error-summary",
    from: "await summary.updateComplete;\n  summary.focus();", to: "await summary.updateComplete;",
    name: "after a failed submit the inserted summary has keyboard focus" },
  { check: "summary-link-focuses-field", file: "components/error-summary.stories.js", only: "error-summary",
    from: "link.href = `#${input.id}`;", to: 'link.href = "#nowhere";',
    name: "following each summary link puts focus in that field" },
  { check: "summary-same-words", file: "components/error-summary.stories.js", only: "error-summary",
    from: "link.textContent = message;", to: 'link.textContent = message + " (required)";',
    name: "after a failed submit each summary item uses the words beside its field" },
  { check: "table-numeric-align", file: "components/table.js", only: "table",
    from: "text-align: right;\n    font-variant-numeric: tabular-nums;", to: "text-align: left;\n    font-variant-numeric: tabular-nums;",
    name: "numeric cell is right-aligned" },
  { check: "table-tabular-digits", file: "components/table.js", only: "table",
    from: "text-align: right;\n    font-variant-numeric: tabular-nums;", to: "text-align: right;\n    font-variant-numeric: normal;",
    name: "numeric cell uses tabular digits" },
  { check: "table-top-align", file: "components/table.js", only: "table",
    from: "vertical-align: top;", to: "vertical-align: middle;",
    name: "cells align to the top" },
  { check: "table-date-nowrap", file: "components/table.js", only: "table",
    from: "rfg-table .date {\n    white-space: nowrap;", to: "rfg-table .date {\n    white-space: normal;",
    name: "date cell doesn't wrap" },
  { check: "table-clip", file: "components/table.js", only: "table",
    from: "text-overflow: ellipsis;", to: "text-overflow: clip;",
    name: "a clip cell shows one line with an ellipsis" },
  { check: "table-clamp-lines", file: "components/table.js", only: "table",
    from: "-webkit-line-clamp: var(--rfg-table-clamp-lines, 3);", to: "-webkit-line-clamp: var(--rfg-table-clamp-lines, 6);",
    name: "long text is limited to three lines" },
  { check: "table-clamp-button", file: "components/table.js", only: "table",
    from: 'button.setAttribute("aria-expanded", "false");', to: "",
    name: "text that is cut off has a native button with aria-expanded" },
  { check: "table-clamp-fits", file: "components/table.js", only: "table",
    from: "|| el.scrollHeight <= el.clientHeight + 1) continue;", to: ") continue;",
    name: "text that fits has no button" },
  { check: "table-clamp-toggle", file: "components/table.js", only: "table",
    from: 'const open = el.toggleAttribute("data-expanded");', to: 'const open = el.hasAttribute("data-expanded");',
    name: "Enter shows all the text and sets aria-expanded to true" },
  { check: "table-clamp-label", file: "components/table.js", only: "table",
    from: 'button.setAttribute("aria-expanded", String(open));', to: 'button.setAttribute("aria-expanded", String(open));\n        button.lastChild.textContent = open ? "Hide" : "Full text";',
    name: "the button label is the same open and closed" },
  { check: "table-contained", file: "components/table.js", only: "table",
    from: ":host {\n      display: block;\n      position: relative;", to: ":host {\n      display: block;",
    name: "a hidden header label is positioned within the table" },
  { check: "table-scroll-keyboard", file: "components/table.js", only: "table",
    from: "box.setAttribute(\"tabindex\", \"0\");", to: "",
    name: "a table wider than its box is a named keyboard stop that ArrowRight scrolls" },
  { check: "table-caption-warns", file: "components/table.js", only: "table",
    from: "&& !table.querySelector(\"caption\")", to: "&& false",
    name: "a table with no caption warns in the console, one with a caption does not" },
  { check: "filter-get", file: "components/filter-bar.js", only: "filter-bar",
    from: "this._form.method = \"get\";", to: "this._form.method = \"post\";",
    name: "form submits with GET" },
  { check: "filter-form-owned", file: "components/filter-bar.js", only: "filter-bar",
    from: "if (!el.hasAttribute(\"form\")) el.setAttribute(\"form\", this._form.id);", to: "",
    name: "every control belongs to the bar's form" },
  { check: "filter-no-autosubmit", file: "components/filter-bar.js", only: "filter-bar",
    from: "    this._associateControls();\n    this._observer.observe(this, { childList: true, subtree: true });", to: "    this._associateControls();\n    this.addEventListener(\"change\", () => this._form.requestSubmit());\n    this._observer.observe(this, { childList: true, subtree: true });",
    name: "changing a filter does not submit the form" },
  { check: "filter-fold", file: "components/filter-bar.js", only: "filter-bar",
    from: "this._count > 2", to: "this._count > 99",
    name: "more than two filters fold behind a disclosure" },
  { check: "filter-fold", file: "components/filter-bar.js", only: "filter-bar",
    from: "this._count > 2", to: "this._count > 0",
    name: "two controls are shown in the row, with no disclosure" },
  { check: "filter-open-when-set", file: "components/filter-bar.js", only: "filter-bar",
    from: "const startOpen = this.open || this._filtered;", to: "const startOpen = this.open;",
    name: "folded filters start open when one is set" },
  { check: "filter-no-shift", file: "components/filter-bar.js", only: "filter-bar",
    from: "flex-basis: 100%;\n      order: 1;", to: "flex-basis: auto;\n      order: 0;",
    name: "opening Filters doesn't move the always-visible fields" },
  { check: "form-novalidate", file: "components/patterns/form-validation.stories.js", only: "form-validation",
    from: '<form novalidate method="post"', to: '<form method="post"',
    name: "the form carries novalidate" },
  { check: "form-validates-on-submit", file: "components/patterns/form-validation.stories.js", only: "form-validation",
    from: "@submit=${submit}>", to: "@submit=${submit} @focusout=${submit}>",
    name: "leaving an empty required field shows no error" },
  { check: "form-keeps-answers", file: "components/patterns/form-validation.stories.js", only: "form-validation",
    from: '.value=${state.values[f.name] || ""}', to: '.value=${""}',
    name: "after a failed submit the person's answers are still in the form" },
  { check: "form-one-alert", file: "components/patterns/form-validation.stories.js", only: "form-validation",
    from: 'flash: serviceFailed ? "We could not save this project. Try again in a few minutes." : null',
    to: 'flash: "We could not save this project. Try again in a few minutes."',
    name: "a failure in a field is announced once, by the summary" },
  { check: "form-required-enforced", file: "components/patterns/form-validation.stories.js", only: "form-validation",
    from: 'f.required && !(values[f.name] || "").trim()', to: 'f.required && f.name !== "due" && !(values[f.name] || "").trim()',
    name: "every field marked required is refused when it is empty" },
  // Saving patterns (PAT-014 to PAT-020).
  { check: "autosave-on-blur", file: "components/patterns/autosave.stories.js", only: "autosave",
    from: "@focusout=${() => save()}", to: "@focusout=${() => {}}",
    name: "leaving a field saves it, long before the timer would" },
  { check: "autosave-debounced", file: "components/patterns/autosave.stories.js", only: "autosave",
    from: "timer = setTimeout(save, BACKSTOP);", to: "save();",
    name: "typing does not save on every keystroke" },
  { check: "autosave-backstop", file: "components/patterns/autosave.stories.js", only: "autosave",
    from: "const BACKSTOP = 2000;", to: "const BACKSTOP = 600000;",
    name: "a field that is never left is saved by the timer" },
  { check: "autosave-whole-form", file: "components/patterns/autosave.stories.js", only: "autosave",
    from: "const values = () => Object.fromEntries(new FormData(host.querySelector(\"form\")));", to: "const values = () => Object.fromEntries([...new FormData(host.querySelector(\"form\"))].slice(0, 1));",
    name: "each save sends the whole form, not only the field that changed" },
  { check: "autosave-no-save-button", file: "components/patterns/autosave.stories.js", only: "autosave",
    from: "<p>Items in all:", to: "<p><button type=\"submit\">Save</button></p><p>Items in all:",
    name: "an autosaving form has no Save button and no unsaved-changes warning" },
  { check: "autosave-status-region", file: "components/patterns/autosave.stories.js", only: "autosave",
    from: "<p role=\"status\" class=\"status\">", to: "<p class=\"status\">",
    name: "the status line is a status region that is on the page, and empty, before anything is saved" },
  { check: "autosave-quiet", file: "components/patterns/autosave.stories.js", only: "autosave",
    from: "const SAVING_AFTER = 1000;", to: "const SAVING_AFTER = 0;",
    name: "a fast save shows no \"Saving…\" and nothing but \"All changes saved\"" },
  { check: "autosave-quiet", file: "components/patterns/autosave.stories.js", only: "autosave",
    from: "if (s.saved) s.saved = false;", to: "",
    name: "while the person types the status only clears, once, and announces once when the save settles" },
  { check: "autosave-saving-after-delay", file: "components/patterns/autosave.stories.js", only: "autosave",
    from: "const SAVING_AFTER = 1000;", to: "const SAVING_AFTER = 99999;",
    name: "a slow save shows \"Saving…\" only once it is slow, then \"All changes saved\"" },
  { check: "autosave-failure", file: "components/patterns/autosave.stories.js", only: "autosave",
    from: "} else { s.saved = false; s.failed = true; s.dirty = true; }", to: "} else { s.saved = true; s.failed = false; s.dirty = false; }",
    name: "a failed save says so, in an alert that does not take focus, and never claims saved" },
  { check: "autosave-failure", file: "components/patterns/autosave.stories.js", only: "autosave",
    from: "<rfg-button variant=\"secondary\" @click=${() => save()}>Try again</rfg-button>", to: "",
    name: "a failed save keeps what was typed and offers to try again" },
  { check: "autosave-failure", file: "components/patterns/autosave.stories.js", only: "autosave",
    from: "if (ok) { s.saved = true; s.failed = false; }", to: "if (ok) { s.saved = true; }",
    name: "a save that works after a failure removes the alert and says saved" },
  { check: "autosave-derived-in-place", file: "components/patterns/autosave.stories.js", only: "autosave",
    from: "const draw = () => render(template(), host);", to: "const draw = () => { render(nothing, host); render(template(), host); };",
    name: "a recalculated total updates in place: the field keeps focus, its cursor and its element" },
];

// Where the build and the audit run: the copy, set by main().
let WORK = ROOT;
const run = async (mutant, out) => {
  // CACHE_DIR keeps Storybook's build cache out of the real node_modules, so a build you start while this
  // runs does not share a cache with it.
  execSync(`npm run build-storybook -- -o ${out}`, { cwd: WORK, stdio: "ignore", env: { ...process.env, CACHE_DIR: path.join(path.dirname(out), ".cache") } });
  const audit = path.join(WORK, "bin/design/adapters/storybook");
  const server = spawn("node", [path.join(audit, "serve.js"), String(PORT)], { env: { ...process.env, STORYBOOK_DIR: out }, stdio: "ignore" });
  try {
    await new Promise((r) => setTimeout(r, 1500));
    let text = "";
    try {
      text = execSync(`node component-behavior-audit.js`, { cwd: audit, env: { ...process.env, BASE_URL: `http://127.0.0.1:${PORT}`, ONLY: mutant.only }, encoding: "utf8" });
    } catch (e) { text = String(e.stdout || ""); }
    return text;
  } finally { server.kill(); }
};
// A check can run in several stories (the first and last page both exercise "disabled ends"), and it
// has failed if it failed in any of them, not only in the first story that names it.
const status = (text, name) => {
  const lines = text.split("\n").filter((l) => l.includes(name));
  if (!lines.length) return "missing";
  return lines.every((l) => l.trim().startsWith("ok")) ? "pass" : "fail";
};

async function main() {
  const before = fingerprint();
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "rfg-mutants-"));
  const stop = () => { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {} process.exit(130); };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
  WORK = path.join(tmp, "tree");
  makeCopy(WORK);
  let bad = 0;
  const baseline = {};
  // MUTANT_CHECKS=a,b runs only those checks' mutants, for iterating on one; CI runs them all.
  const only = process.env.MUTANT_CHECKS ? process.env.MUTANT_CHECKS.split(",") : null;
  const selected = MUTANTS.filter((x) => !only || only.includes(x.check));
  for (const m of selected) {
    const file = path.join(WORK, m.file);
    const original = fs.readFileSync(file, "utf8");
    if (!original.includes(m.from)) { console.log(`FAIL ${m.check}: mutation target not found in ${m.file}`); bad++; continue; }
    try {
      // The unmutated build is the same for every mutant of one component, so build and run it once.
      const baseText = (baseline[m.only] ||= await run(m, path.join(tmp, "base-" + m.only)));
      const before = status(baseText, m.name);
      fs.writeFileSync(file, original.replace(m.from, m.to));
      const after = status(await run(m, path.join(tmp, "mut-" + m.check)), m.name);
      const ok = before === "pass" && after === "fail";
      console.log(`${ok ? "ok  " : "FAIL"} ${m.check}: unmutated ${before}, mutated ${after}`);
      if (!ok) bad++;
    } finally { fs.writeFileSync(file, original); }
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  // The claim this file makes about itself: the tree it read is the tree it left.
  if (fingerprint() !== before) { console.log("FAIL the runner changed files in the working tree (or something else did while it ran)"); bad++; }
  console.log(bad ? `${bad} component mutant(s) not noticed` : `all ${selected.length} component mutants were noticed`);
  process.exit(bad ? 1 : 0);
}

if (require.main === module) main();
module.exports = { MUTANTS, fingerprint };
