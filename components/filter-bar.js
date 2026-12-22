// `<rfg-filter-bar>` — implements the spec's Filter bar rules: filters submit as a real GET
// request (a filtered view is a shareable, bookmarkable URL — never client-only state or a POST),
// and a bar whose controls fit on one line shows them; only a bar that doesn't fold. Two is the
// threshold the spec measures and settles on — a disclosure in front of one or two controls is a
// click that buys nothing.
//
// Composes `<rfg-disclosure>` for the folded case (reuse, not a second accordion
// implementation) rather than inventing new fold/toggle behavior.
import { LitElement, html, css } from "lit";
import "./disclosure.js";

// The form lives in light DOM, not the shadow root. In v0.1.0 this element rendered
// `<form method="get">` inside its shadow root and slotted the controls in from light DOM, but a
// form only owns controls in its own tree: every slotted control's `.form` was `null`, so the bar
// submitted nothing (measured in the built Storybook). Now a hidden, empty `<form>` is appended
// as an unslotted light-DOM child (so it renders nothing), and every control inside the bar is
// pointed at it with the standard `form="<id>"` content attribute — the same mechanism that lets
// a control outside a form submit with it. Enter in a text field and a `type="submit"` button
// in the actions slot both submit it natively, and so does a form-associated custom element.
let formCount = 0;

// Whether a field wrapper holds a filter that's set: a text field with a value, a select whose
// chosen option isn't its first (the first is the "any" or default option), a multi-select with
// anything chosen, or a checked checkbox. Radios are left out: one is always checked.
function isSet(field) {
  return [...field.querySelectorAll("input, select, textarea")].some((c) => {
    if (c.tagName === "SELECT") return c.multiple ? c.selectedOptions.length > 0 : c.selectedIndex > 0;
    if (c.type === "checkbox") return c.checked;
    if (["radio", "hidden", "submit", "button", "reset"].includes(c.type)) return false;
    return c.value.trim() !== "";
  });
}
const CONTROLS = "input, select, textarea, button";

/**
 * A row of filters that submits as a normal GET request. Up to two controls are shown in the
 * row; with more, they fold behind a "Filters" button, since a button in front of one or two
 * controls is a click that buys nothing.
 *
 * @element rfg-filter-bar
 * @slot search - Always-visible fields, first in the row, one wrapper element per field: a search
 *   box, and any filter people change on most visits (e.g. which provider or team). Never folds.
 * @slot fields - The filter controls, one wrapper element per field.
 * @slot actions - Trailing actions (e.g. Clear filters, an export button, or a `type="submit"` button).
 * @slot end - Controls that change how the list is shown, not what's in it (Sort, a view switch), at
 *   the row's far end. Not filters: they never fold, and clearing filters leaves them as they are.
 */
export class RfgFilterBar extends LitElement {
  static properties = {
    /** The form's `action` attribute, for a real GET submission. */
    action: { type: String },
    /** Start with the folded filters open. Without it, they start open when any field is already set. */
    open: { type: Boolean },
    /** @ignore */
    _count: { state: true },
    /** @ignore */
    _hasActions: { state: true },
    /** @ignore */
    _hasSearch: { state: true },
    /** @ignore */
    _hasEnd: { state: true },
    /** @ignore */
    _filtered: { state: true },
  };

  static styles = css`
    :host {
      display: block;
    }

    /* One row: the search field (if any), the folded "Filters" trigger or the inline fields, then
       the actions. Bottoms align, so labels above controls don't push anything off the line. */
    .bar {
      display: flex;
      align-items: flex-end;
      gap: var(--spacing-field-gap);
      flex-wrap: wrap;
    }

    /* The always-visible fields sit side by side, 20rem each, and wrap on a narrow screen. Before
       v0.1.7 this slot held one field, so an app with a second always-visible filter (SkillRx's
       Provider) had to put it outside the bar, where opening "Filters" pushed it down a line and
       started the panel under the search box instead of at the row's left edge. An app's own width
       on a slotted field wins over this one. */
    .search {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      /* The field gap both ways, so every field in the bar is the same distance from the next (v0.1.7
         used 0.75rem here: 12px beside 16px, reported as too tight; the rows were still 12px apart
         until the field gap sweep, CMP-102, found them). */
      gap: var(--spacing-field-gap);
      flex: 0 1 auto;
      min-width: 0;
    }
    .search ::slotted(*) {
      flex: 0 1 auto;
      width: 20rem;
      max-width: 100%;
      min-width: 12rem;
    }
    .search.hidden {
      display: none;
    }

    .fields {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr));
      gap: var(--spacing-field-gap);
      flex: 1 1 auto;
    }

    /* Folded: the disclosure's trigger sits in the row, 34px tall like the rfg-field controls beside it, and
       its panel breaks onto its own full-width line below the row. Before v0.1.5 the disclosure was
       one shrink-to-fit block, so the trigger sat 10px below the controls' centers and the fields
       stacked in a single column inside it. */
    rfg-disclosure {
      display: contents;
    }
    rfg-disclosure::part(trigger) {
      min-height: 2.125rem;
      padding: 0 0.25rem;
    }
    rfg-disclosure::part(panel) {
      flex-basis: 100%;
      order: 1;
      margin-top: 0;
    }

    ::slotted(*) {
      min-width: 0;
    }

    .actions {
      flex: none;
      display: flex;
      align-items: flex-end;
      gap: 0.5rem;
    }
    .actions.hidden {
      display: none;
    }

    /* Sort and view controls: pushed to the far end of the row, outside the folded panel. */
    .end {
      flex: none;
      display: flex;
      align-items: flex-end;
      gap: 0.75rem;
      margin-inline-start: auto;
    }
    .end.hidden {
      display: none;
    }
  `;

  constructor() {
    super();
    this.action = "";
    this._count = 0;
    this._hasActions = false;
    this._hasSearch = false;
    this._hasEnd = false;
    this._filtered = false;
    this.open = false;
    this._form = document.createElement("form");
    this._form.method = "get";
    this._form.id = `rfg-filter-bar-form-${++formCount}`;
    this._form.hidden = true;
    this._observer = new MutationObserver(() => this._associateControls());
  }

  /** The light-DOM `<form>` the bar's controls submit with — e.g. `bar.form.requestSubmit()` to submit on change. */
  get form() {
    return this._form;
  }

  connectedCallback() {
    super.connectedCallback();
    if (this._form.parentNode !== this) this.appendChild(this._form);
    this._associateControls();
    this._observer.observe(this, { childList: true, subtree: true });
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this._observer.disconnect();
  }

  updated(changed) {
    if (changed.has("action")) {
      if (this.action) this._form.setAttribute("action", this.action);
      else this._form.removeAttribute("action");
    }
  }

  // Points every control in the bar at the light-DOM form. A control that already names a form
  // keeps its own; custom elements count only when they're form-associated. If the app has
  // wrapped the whole bar in its own <form> (the v0.1.0 workaround), its controls already belong
  // to that form, so leave them there.
  _associateControls() {
    if (this.parentElement?.closest("form")) return;
    const candidates = [...this.querySelectorAll("*")].filter(
      (el) => el.matches(CONTROLS) || el.constructor.formAssociated === true,
    );
    for (const el of candidates) {
      if (!el.hasAttribute("form")) el.setAttribute("form", this._form.id);
    }
    // A custom element that isn't defined yet can't say whether it's form-associated (scripts can
    // load in any order), so look again once it is.
    for (const el of this.querySelectorAll(":not(:defined)")) {
      customElements.whenDefined(el.localName).then(() => this._associateControls());
    }
  }

  _onFieldsSlotChange(e) {
    const fields = e.target.assignedElements({ flatten: true });
    this._count = fields.length;
    this._filtered = fields.some((f) => isSet(f));
  }

  _onSearchSlotChange(e) {
    this._hasSearch = e.target.assignedNodes({ flatten: true }).length > 0;
  }

  _onActionsSlotChange(e) {
    this._hasActions = e.target.assignedNodes({ flatten: true }).length > 0;
  }

  _onEndSlotChange(e) {
    this._hasEnd = e.target.assignedNodes({ flatten: true }).length > 0;
  }

  render() {
    const fields = html`<slot name="fields" @slotchange=${this._onFieldsSlotChange}></slot>`;
    // Two is the threshold: a bar whose controls fit on one line shows them; a disclosure in
    // front of one or two controls is a click that buys nothing.
    // Folded filters start open when one of them is already set (or the host says `open`), so a
    // filtered list never looks like the whole list. A property binding, so it's applied when the
    // state is found and not re-applied after someone closes the panel.
    const startOpen = this.open || this._filtered;
    const body = this._count > 2
      ? html`<rfg-disclosure label="Filters" .open=${startOpen}><div class="fields">${fields}</div></rfg-disclosure>`
      : html`<div class="fields">${fields}</div>`;

    return html`
      <div class="bar">
        <div class="search ${this._hasSearch ? "" : "hidden"}"><slot name="search" @slotchange=${this._onSearchSlotChange}></slot></div>
        ${body}
        <div class="actions ${this._hasActions ? "" : "hidden"}">
          <slot name="actions" @slotchange=${this._onActionsSlotChange}></slot>
        </div>
        <div class="end ${this._hasEnd ? "" : "hidden"}">
          <slot name="end" @slotchange=${this._onEndSlotChange}></slot>
        </div>
      </div>
    `;
  }
}

if (!customElements.get("rfg-filter-bar")) {
  customElements.define("rfg-filter-bar", RfgFilterBar);
}
