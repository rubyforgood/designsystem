// Negative controls for the component behavior checks that a spec rule names (spec-lint requires the
// `// CHECK` marker, which proves the check exists, not that it can fail). Each mutant breaks one
// behavior in a component's source, rebuilds Storybook into a scratch directory, runs that component's
// behavior checks, and requires the named check to FAIL. The unmutated build must pass it first, so a
// check that always fails cannot pass as "noticed". The source file is restored in a `finally`.
//
// Usage: node bin/design/adapters/storybook/component-mutants.js   (from anywhere; needs `npm ci`)
const { chromium } = require("playwright"); // fail fast if missing
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execSync, spawn } = require("child_process");

const ROOT = path.resolve(__dirname, "../../../..");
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
    from: 'aria-label=${this.label || "Popover"}', to: 'aria-label=${"Popover"}',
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
];

const run = async (mutant, out) => {
  execSync(`npm run build-storybook -- -o ${out}`, { cwd: ROOT, stdio: "ignore" });
  const server = spawn("node", [path.join(__dirname, "serve.js"), String(PORT)], { env: { ...process.env, STORYBOOK_DIR: out }, stdio: "ignore" });
  try {
    await new Promise((r) => setTimeout(r, 1500));
    let text = "";
    try {
      text = execSync(`node component-behavior-audit.js`, { cwd: __dirname, env: { ...process.env, BASE_URL: `http://127.0.0.1:${PORT}`, ONLY: mutant.only }, encoding: "utf8" });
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

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "rfg-mutants-"));
  let bad = 0;
  const baseline = {};
  // MUTANT_CHECKS=a,b runs only those checks' mutants, for iterating on one; CI runs them all.
  const only = process.env.MUTANT_CHECKS ? process.env.MUTANT_CHECKS.split(",") : null;
  const selected = MUTANTS.filter((x) => !only || only.includes(x.check));
  for (const m of selected) {
    const file = path.join(ROOT, m.file);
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
  console.log(bad ? `${bad} component mutant(s) not noticed` : `all ${selected.length} component mutants were noticed`);
  process.exit(bad ? 1 : 0);
})();
