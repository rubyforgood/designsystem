// `<rfg-tag-input>` — implements the spec's Tag input rules: a free-form list of short
// values. Type a word and press Enter; comma and Tab also commit; Backspace on an empty box
// removes the last chip. Duplicates are refused case-insensitively.
//
// **The native form control remains the actual source of truth and the thing that submits; the
// chip layer only reflects and edits it.** Implemented as a form-associated custom element
// (`static formAssociated = true`, `ElementInternals.setFormValue()`) rather than a light-DOM
// native `<input>` the host has to wire up itself — this is the modern equivalent of "the
// underlying native control is exactly the control it always was," done through the platform's
// own form-participation API instead of a hidden input.
//
// **Not a disguised `<select>`** — the spec's own incident: free-tagging mode that resembled
// select2 got clicked expecting a dropdown to open, and nothing did. This element has no
// select-like chrome (no chevron, no dropdown affordance) at all; it's a text input with chips,
// and looks like one.
import { LitElement, html, css, nothing } from "lit";

/**
 * A free-form list of short values — the spec's Tag input rules. Type a word and press
 * Enter; comma and Tab also commit; Backspace on an empty box removes the last chip.
 * Duplicates are refused case-insensitively. Form-associated (`ElementInternals`), so the
 * native form control stays the actual source of truth and the thing that submits.
 *
 * @element rfg-tag-input
 * @fires rfg-change - `{ values }`, dispatched whenever the chip list changes.
 */
export class RfgTagInput extends LitElement {
  /** @ignore */
  static formAssociated = true;

  static properties = {
    /** The field's label text. */
    label: { type: String },
    /** A one-line hint shown below the label (e.g. "Type a tag and press Enter."). */
    hint: { type: String },
    /** The committed chip values. */
    values: { type: Array },
    /** What joins the values in the form's value, and what pasted text is split on. Default `,`. Typing it as a single character also commits (CMP-082). */
    separator: { type: String },
    /** Disables the whole control, as a native input's `disabled` does: no typing, no removing, left out of the form's value. A disabled `<fieldset>` around it sets this too. */
    disabled: { type: Boolean, reflect: true },
    /** @ignore */
    _draft: { state: true },
    _status: { state: true },
  };

  static styles = css`
    :host {
      display: block;
    }

    label {
      display: block;
      font-family: var(--font-sans);
      font-size: 0.875rem;
      font-weight: 500;
      color: var(--color-neutral-900);
      margin-bottom: 0.375rem;
    }

    .hint {
      font-family: var(--font-sans);
      font-size: 0.8125rem;
      color: var(--color-neutral-500);
      margin: 0 0 0.375rem;
    }

    .box {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.375rem;
      padding: 0.375rem;
      border: 1px solid var(--color-neutral-500); /* 3:1+ field edge, WCAG 1.4.11 */
      border-radius: var(--radius-control);
    }
    .box:focus-within {
      outline: 2px solid var(--color-brand-600);
      outline-offset: 1px;
    }

    .chip {
      display: inline-flex;
      align-items: center;
      gap: 0.25rem;
      background: var(--color-brand-50);
      color: var(--color-brand-700);
      border-radius: var(--radius-pill);
      padding: 0.1875rem 0.25rem 0.1875rem 0.625rem;
      font-family: var(--font-sans);
      font-size: 0.8125rem;
    }

    /* Disabled: the same flat neutral fill, muted label and hairline edge a disabled button has, a not-allowed
       cursor, and no remove buttons (they would be controls that do nothing). A chip is drawn in neutral so it does
       not look live. The chip's text is content, so it stays readable (neutral-700 on neutral-200); the empty box's
       text and the label are the muted neutral-500. */
    :host([disabled]) .box {
      background: var(--color-neutral-100);
      border-color: var(--color-neutral-200);
      cursor: not-allowed;
    }
    :host([disabled]) .chip {
      background: var(--color-neutral-200);
      color: var(--color-neutral-700);
      padding-right: 0.625rem;
    }
    :host([disabled]) input {
      background: none;
      color: var(--color-neutral-500);
      cursor: not-allowed;
    }
    :host([disabled]) label {
      color: var(--color-neutral-500);
    }

    /* 24×24 remove target — WCAG 2.5.8, measured against a real prior incident (9×21). */
    .chip button {
      width: 1.5rem;
      height: 1.5rem;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: none;
      border: none;
      color: inherit;
      cursor: pointer;
      border-radius: var(--radius-pill);
      padding: 0;
    }
    .chip button:hover {
      background: var(--color-brand-100);
    }
    .chip button:focus-visible {
      outline: 2px solid var(--color-brand-600);
      outline-offset: 1px;
    }

    /* Visually hidden, still read: the live region that announces adds, removals and refusals. */
    .status {
      position: absolute;
      width: 1px;
      height: 1px;
      margin: -1px;
      padding: 0;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }

    input {
      flex: 1;
      min-width: 6rem;
      border: none;
      outline: none;
      font-family: var(--font-sans);
      font-size: 0.875rem;
      padding: 0.25rem;
    }
  `;

  constructor() {
    super();
    this.disabled = false;
    this.values = [];
    this.separator = ",";
    this._draft = "";
    this._status = "";
    this._internals = this.attachInternals();
  }

  // Called by the browser when an ancestor <fieldset disabled> starts or stops disabling this control.
  formDisabledCallback(disabled) {
    this.disabled = disabled;
  }

  willUpdate(changed) {
    if (changed.has("values") || changed.has("separator")) this._syncFormValue();
  }

  // An empty `separator` falls back to the comma rather than joining everything into one run.
  _separator() {
    return this.separator || ",";
  }

  _syncFormValue() {
    // The native fallback this control replaces was a plain text input submitting one
    // separated string (comma by default) — the form value matches exactly that, not a richer
    // structure a plain input could never have produced.
    this._internals.setFormValue(this.values.join(this._separator()));
  }

  // Says what just happened to assistive technology, politely, without moving focus. Cleared and
  // set again so that the same words twice in a row are still announced.
  async _announce(message) {
    this._status = "";
    await this.updateComplete;
    this._status = message;
  }

  _commit(raw) {
    // The form submits the values joined by the separator, so a value cannot contain it: pasted
    // text such as "a,b" (with the default comma) becomes two values, not one that reads back as two.
    const added = [];
    const refused = [];
    for (const piece of raw.split(this._separator())) {
      const value = piece.trim();
      if (!value) continue;
      const exists = [...this.values, ...added].some((v) => v.toLowerCase() === value.toLowerCase());
      (exists ? refused : added).push(value);
    }
    this._draft = "";
    if (added.length) {
      this.values = [...this.values, ...added];
      this.dispatchEvent(new CustomEvent("rfg-change", { detail: { values: this.values }, bubbles: true, composed: true }));
    }
    if (refused.length) this._announce(`${refused.join(", ")} is already added`);
    else if (added.length) this._announce(`Added ${added.join(", ")}`);
  }

  _removeAt(i) {
    const removed = this.values[i];
    this.values = this.values.filter((_, idx) => idx !== i);
    this.dispatchEvent(new CustomEvent("rfg-change", { detail: { values: this.values }, bubbles: true, composed: true }));
    this._announce(`Removed ${removed}`);
  }

  _onKeydown(e) {
    if (e.key === "Enter" || e.key === "Tab" || e.key === this._separator()) {
      if (this._draft.trim()) {
        if (e.key !== "Tab") e.preventDefault();
        this._commit(this._draft);
      }
      return;
    }
    if (e.key === "Backspace" && this._draft === "" && this.values.length > 0) {
      this._removeAt(this.values.length - 1);
    }
  }

  render() {
    const id = this.label ? "tag-input" : undefined;
    return html`
      ${this.label ? html`<label for=${id}>${this.label}</label>` : null}
      ${this.hint ? html`<p class="hint" id="tag-input-hint">${this.hint}</p>` : null}
      <span class="status" role="status" aria-live="polite" aria-atomic="true">${this._status}</span>
      <div class="box">
        ${this.values.map(
          (v, i) => html`
            <span class="chip">
              ${v}
              ${this.disabled
                ? nothing
                : html`<button type="button" aria-label="Remove ${v}" @click=${() => this._removeAt(i)}>
                    <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
                      <path d="M4 4l8 8M12 4l-8 8" />
                    </svg>
                  </button>`}
            </span>
          `,
        )}
        <input
          id=${id ?? "tag-input"}
          type="text"
          ?disabled=${this.disabled}
          .value=${this._draft}
          aria-describedby=${this.hint ? "tag-input-hint" : undefined}
          @input=${(e) => (this._draft = e.target.value)}
          @keydown=${this._onKeydown}
        />
      </div>
    `;
  }
}

if (!customElements.get("rfg-tag-input")) {
  customElements.define("rfg-tag-input", RfgTagInput);
}
