// `<rfg-field>` — implements the spec's Field and error summary rules
// (one of the densest, most consistently-portable sections in the document — form validation UX
// barely varies by framework).
//
// Wraps a host-provided native control (an `<input>`, `<select>`, `<textarea>` — anything), not a
// reimplemented one: The spec's job here is the label/required-marker/error conventions *around*
// a control, not the control itself. The control gets an id (generated if it doesn't have one)
// and `aria-required`/`aria-invalid`/`aria-describedby` proxied onto it — the same pattern
// `<rfg-button>` uses for `aria-label`.
//
// Renders into **light DOM**, not a shadow root (same fix tabs.js needed, for the same reason):
// a shadow-rendered `<label for="...">` cannot label a light-DOM `<input id="...">` — axe-core's
// `label`/`select-name` checks failed on every field in a first version that used a shadow root
// and a `<slot>`. Both ends of the label/control association need to be in one scope.
import { LitElement, html, css } from "lit";

// The input types whose empty look the stylesheet below sets (see the segment rules).
const DATE_TIME_TYPES = new Set(["date", "datetime-local", "time", "month"]);

const STYLES = css`
  .rfg-field label {
    display: block;
    font-family: var(--font-sans);
    font-size: 0.875rem;
    font-weight: 500;
    color: var(--color-neutral-900);
    margin-bottom: 0.375rem;
  }

  /* A semantic abbr[title] carries its own browser default styling that can fight your own —
     style by this class, never by the literal text content (which also breaks on l10n). */
  .rfg-field .hint {
    margin: -0.125rem 0 0.375rem;
    font-family: var(--font-sans);
    font-size: 0.875rem;
    color: var(--color-neutral-700);
  }

  .rfg-field .required-marker {
    color: var(--color-danger);
    text-decoration: none;
    margin-left: 0.125rem;
  }

  .rfg-field .optional-marker {
    color: var(--color-neutral-500);
    font-weight: 400;
    margin-left: 0.25rem;
  }

  .rfg-field > input,
  .rfg-field > select,
  .rfg-field > textarea {
    width: 100%;
    box-sizing: border-box;
  }

  /* The wrapped control's default look, so a bare <input> is drawn as part of the system and not as the
     browser's own inset-bordered control. Wrapped in :where() so it has no specificity at all: any rule
     the host app writes for its inputs, even a plain element selector, wins over it. The border is
     neutral-500 for the 3:1 field edge (WCAG 1.4.11), the same as the tag input and combobox. */
  :where(.rfg-field > input:not([type="checkbox"], [type="radio"], [type="file"], [type="range"], [type="color"], [type="hidden"]), .rfg-field > select, .rfg-field > textarea) {
    font-family: var(--font-sans);
    font-size: 0.875rem;
    color: var(--color-neutral-900);
    padding: 0.375rem 0.5rem;
    line-height: 1.25rem;
    box-sizing: border-box;
    /* The browser's own select (kept in forced-colors mode, below) ignores line-height and draws 2px taller
       than a text input beside it; one minimum height (the input's own: 20px line, 12px padding, 2px border)
       makes the two the same. */
    min-height: 2.125rem;
    border: 1px solid var(--color-neutral-500);
    border-radius: var(--radius-control);
  }
  /* WebKit (Safari) draws a native select at its own 22px height and ignores the padding and minimum
     height above, so a select beside a text input was 12px shorter there. Only appearance none makes it
     take them, and that drops the arrow, so the arrow is drawn here with the text color (no value of its
     own). In forced-colors mode background images are dropped, so the browser's own select stays. */
  @media (forced-colors: none) {
    :where(.rfg-field > select) {
      appearance: none;
      padding-right: 2rem;
      background-image: linear-gradient(45deg, transparent 50%, currentColor 50%), linear-gradient(135deg, currentColor 50%, transparent 50%);
      background-position: calc(100% - 1.125rem) 50%, calc(100% - 0.8125rem) 50%;
      background-size: 0.3125rem 0.3125rem;
      background-repeat: no-repeat;
    }
  }
  :where(.rfg-field > input:not([type="checkbox"], [type="radio"], [type="file"], [type="range"], [type="color"], [type="hidden"]), .rfg-field > select, .rfg-field > textarea):focus-visible {
    outline: 2px solid var(--color-brand-600);
    outline-offset: 2px;
  }
  /* A disabled control is drawn like a disabled button: a flat neutral fill, a muted label and a hairline
     edge, at full opacity. Left to the browser it was a 30% gray wash over white with the label still
     near black (input and textarea), or the whole select faded to 0.7 opacity, so a disabled field
     looked almost the same as an enabled one. The label is neutral-500 on neutral-100, 4.35:1. WCAG
     exempts inactive controls from contrast, so that floor is this system's own. Still :where(), so an
     app's own rule for disabled inputs wins. background-color, not the shorthand, keeps the select's arrow. */
  :where(.rfg-field > input:not([type="checkbox"], [type="radio"], [type="file"], [type="range"], [type="color"], [type="hidden"]), .rfg-field > select, .rfg-field > textarea):disabled {
    background-color: var(--color-neutral-100);
    color: var(--color-neutral-500);
    border-color: var(--color-neutral-200);
    opacity: 1;
    cursor: not-allowed;
  }
  /* Placeholder text is text: 4.5:1 (WCAG 1.4.3). Left to the browser it is not: Safari draws it
     rgb(169, 169, 169) on white, 2.3:1 (measured in WebKit), where Chromium's is 4.6:1, so an audit that runs in
     Chromium alone never sees it. neutral-500 is 4.76:1 on white and still reads as lighter than a typed
     value. Opacity is set back to 1 because Firefox fades its placeholder with it. Still :where(). */
  :where(.rfg-field > input, .rfg-field > textarea)::placeholder {
    color: var(--color-neutral-500);
    opacity: 1;
  }
  /* A native date or time field's segments. Safari draws an empty one as today's date or the current time in a pale
     periwinkle: rgb(140, 162, 216) on white, 2.54:1 (measured in WebKit), which reads as a blue placeholder and is not
     one the system chose. Chromium draws "mm/dd/yyyy" in full ink, so there an empty field looks filled in.
     An empty field's segments are neutral-500 (4.76:1 on white), darker than a placeholder is allowed to be
     and lighter than a chosen value (neutral-900). data-empty is kept by this element (see _syncEmpty):
     CSS cannot see whether a date field has a value. The focused segment is drawn here too: Safari's own is
     a pale segment on the system accent, no better than the resting one. Still :where(), so an app's own
     rule wins; the focused rule is more specific than the empty one by its pseudo-class, so it wins over it.
     The am/pm segment is -webkit-datetime-edit-ampm-field in Chromium and ...-meridiem-field in WebKit; both are set.
     Types: date, datetime-local, time and month. Safari draws month as a plain text box, which has no segments, and
     week the same way; Chromium draws week with a literal "Week" ahead of its segments, which this does not cover. */
  :where(.rfg-field > input:is([type="date"], [type="datetime-local"], [type="time"], [type="month"])[data-empty])::-webkit-datetime-edit-month-field,
  :where(.rfg-field > input:is([type="date"], [type="datetime-local"], [type="time"], [type="month"])[data-empty])::-webkit-datetime-edit-day-field,
  :where(.rfg-field > input:is([type="date"], [type="datetime-local"], [type="time"], [type="month"])[data-empty])::-webkit-datetime-edit-year-field,
  :where(.rfg-field > input:is([type="date"], [type="datetime-local"], [type="time"], [type="month"])[data-empty])::-webkit-datetime-edit-hour-field,
  :where(.rfg-field > input:is([type="date"], [type="datetime-local"], [type="time"], [type="month"])[data-empty])::-webkit-datetime-edit-minute-field,
  :where(.rfg-field > input:is([type="date"], [type="datetime-local"], [type="time"], [type="month"])[data-empty])::-webkit-datetime-edit-second-field,
  :where(.rfg-field > input:is([type="date"], [type="datetime-local"], [type="time"], [type="month"])[data-empty])::-webkit-datetime-edit-millisecond-field,
  :where(.rfg-field > input:is([type="date"], [type="datetime-local"], [type="time"], [type="month"])[data-empty])::-webkit-datetime-edit-meridiem-field,
  :where(.rfg-field > input:is([type="date"], [type="datetime-local"], [type="time"], [type="month"])[data-empty])::-webkit-datetime-edit-ampm-field {
    -webkit-text-fill-color: var(--color-neutral-500);
  }
  :where(.rfg-field > input:is([type="date"], [type="datetime-local"], [type="time"], [type="month"]))::-webkit-datetime-edit-month-field:focus,
  :where(.rfg-field > input:is([type="date"], [type="datetime-local"], [type="time"], [type="month"]))::-webkit-datetime-edit-day-field:focus,
  :where(.rfg-field > input:is([type="date"], [type="datetime-local"], [type="time"], [type="month"]))::-webkit-datetime-edit-year-field:focus,
  :where(.rfg-field > input:is([type="date"], [type="datetime-local"], [type="time"], [type="month"]))::-webkit-datetime-edit-hour-field:focus,
  :where(.rfg-field > input:is([type="date"], [type="datetime-local"], [type="time"], [type="month"]))::-webkit-datetime-edit-minute-field:focus,
  :where(.rfg-field > input:is([type="date"], [type="datetime-local"], [type="time"], [type="month"]))::-webkit-datetime-edit-second-field:focus,
  :where(.rfg-field > input:is([type="date"], [type="datetime-local"], [type="time"], [type="month"]))::-webkit-datetime-edit-millisecond-field:focus,
  :where(.rfg-field > input:is([type="date"], [type="datetime-local"], [type="time"], [type="month"]))::-webkit-datetime-edit-meridiem-field:focus,
  :where(.rfg-field > input:is([type="date"], [type="datetime-local"], [type="time"], [type="month"]))::-webkit-datetime-edit-ampm-field:focus {
    background-color: var(--color-brand-700);
    color: #fff;
    -webkit-text-fill-color: #fff;
  }
  :where(.rfg-field > [aria-invalid="true"]) {
    border-color: var(--color-danger);
  }

  .rfg-field .error {
    display: flex;
    align-items: flex-start;
    gap: 0.375rem;
    margin-top: 0.375rem;
    font-family: var(--font-sans);
    font-size: 0.8125rem;
    /* Error text is neutral-700, not the danger color — only the glyph is rose-600/danger.
       "the glyph signals and the sentence reads" (the spec). Same reasoning as the status
       pill / flash message contrast fix: the danger token is only measured safe as a glyph
       color or against pure white, not assumed safe for every use. */
    color: var(--color-neutral-700);
  }

  .rfg-field .error svg {
    flex: none;
    margin-top: 0.125rem;
    color: var(--color-danger);
  }
`;

/**
 * Wraps a native input, select or textarea with a label, a required or optional marker, a hint
 * and an error message. It draws in the page itself (not in a shadow root), so a `<label for>` can
 * reach the input by its `id`.
 *
 * @element rfg-field
 * @slot - The native control to wrap (an `<input>`, `<select>`, `<textarea>` — anything).
 */
export class RfgField extends LitElement {
  static properties = {
    /** The field's label text. */
    label: { type: String },
    /** Adds the required marker and `aria-required` on the wrapped control. */
    required: { type: Boolean },
    /** Marks the field optional instead, for forms where most fields are required. */
    optional: { type: Boolean },
    /** Hint text shown under the label, connected to the control by `aria-describedby`. */
    hint: { type: String },
    /** Validation error text, associated to the control via `aria-describedby`/`aria-invalid`. */
    error: { type: String },
  };

  createRenderRoot() {
    return this;
  }

  constructor() {
    super();
    this._onValue = () => this._syncEmpty();
    this.required = false;
    this.optional = false;
  }

  connectedCallback() {
    super.connectedCallback();
    this._syncControl();
    // `value` is watched for a script that sets the attribute; one that sets the property is seen only by
    // what it dispatches (input, change) or by the component that owns the field calling _syncEmpty.
    this._observer = new MutationObserver(() => { this._syncControl(); this._syncEmpty(); });
    this._observer.observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ["value"] });
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this._observer?.disconnect();
  }

  _syncControl() {
    // Not `:scope > input` — after the first render, `updated()` below moves the control from
    // being this element's own direct child into the rendered `.rfg-field` div (so it lands
    // between the label and the error message visually), one level deeper. A direct-child-only
    // query stopped finding it after that move, which is what broke the label/control
    // association on every render past the first — found empirically, by actually watching the
    // mutation sequence, not assumed from reading the code.
    const found = this.querySelector("input, select, textarea");
    if (!found || found === this._control) return;
    this._control?.removeEventListener("input", this._onValue);
    this._control?.removeEventListener("change", this._onValue);
    this._control = found;
    found.addEventListener("input", this._onValue);
    found.addEventListener("change", this._onValue);
    this._syncEmpty();
    // Whatever the host already pointed the control at (a note of its own, say) is kept. This
    // element adds its hint and error ids to those and takes away only its own.
    this._hostDescribedBy = (found.getAttribute("aria-describedby") || "").split(/\s+/).filter(Boolean);
    if (!this._control.id) this._control.id = this._idBase();
    this._applyToControl();
    this.requestUpdate();
  }

  updated(changed) {
    if (changed.has("required") || changed.has("error") || changed.has("hint")) this._applyToControl();
    // Rendering into light DOM means a pre-existing child (the control, present before this
    // element's first render) isn't reordered by the template the way a shadow <slot> would
    // project it — it stays wherever it originally was, which left it after the whole rendered
    // card instead of between the label and the error message. Move it to the marker explicitly;
    // a no-op if it's already there, so this doesn't fight focus on every re-render.
    const marker = this.querySelector(".rfg-field-control-position");
    if (this._control && marker && this._control.nextSibling !== marker) {
      marker.before(this._control);
    }
  }

  // A date or time field carries data-empty while it has no value, so that the CSS above can draw an empty one differently
  // from a chosen one. A partly typed value is "" and counts as empty.
  _syncEmpty() {
    const c = this._control;
    if (c && DATE_TIME_TYPES.has(c.type)) c.toggleAttribute("data-empty", !c.value);
  }

  _applyToControl() {
    const control = this._control;
    if (!control) return;
    if (this.required) control.setAttribute("aria-required", "true");
    else control.removeAttribute("aria-required");

    // The hint comes before the error, the order GOV.UK's example markup uses.
    const ids = [
      ...(this._hostDescribedBy || []),
      ...(this.hint ? [this._hintId()] : []),
      ...(this.error ? [this._errorId()] : []),
    ];
    if (ids.length) control.setAttribute("aria-describedby", ids.join(" "));
    else control.removeAttribute("aria-describedby");
    if (this.error) control.setAttribute("aria-invalid", "true");
    else control.removeAttribute("aria-invalid");
  }

  _idBase() {
    if (!this._uid) this._uid = Math.random().toString(36).slice(2, 8);
    return `rfg-field-${this._uid}`;
  }

  _hintId() {
    return `${this._idBase()}-hint`;
  }

  _errorId() {
    return `${this._idBase()}-error`;
  }

  render() {
    return html`
      <style>
        ${STYLES}
      </style>
      <div class="rfg-field">
        ${this.label
          ? html`
              <label for=${this._control?.id || ""}>
                ${this.label}
                ${this.required ? html`<abbr class="required-marker" title="required">*</abbr>` : null}
                ${this.optional ? html`<span class="optional-marker">(optional)</span>` : null}
              </label>
            `
          : null}
        ${this.hint ? html`<p class="hint" id=${this._hintId()}>${this.hint}</p>` : null}
        <span class="rfg-field-control-position"></span>
        ${this.error
          ? html`
              <p class="error" id=${this._errorId()}>
                <svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true">
                  <path d="M8 1a7 7 0 100 14A7 7 0 008 1zm0 3a1 1 0 011 1v4a1 1 0 01-2 0V5a1 1 0 011-1zm0 8.5a1 1 0 110-2 1 1 0 010 2z" />
                </svg>
                ${this.error}
              </p>
            `
          : null}
      </div>
    `;
  }
}

if (!customElements.get("rfg-field")) {
  customElements.define("rfg-field", RfgField);
}
