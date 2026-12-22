// `<rfg-callout>` — implements the spec's Callout and flash message rules: a notice about the page/record's
// *persistent* state ("this is how things are here"), distinct from `<rfg-flash-message>`'s
// one-time, per-event notice ("that worked") — conflating the two produces either a warning that
// disappears when it shouldn't, or a one-time confirmation that inexplicably persists. No
// auto-dismiss here at all, on purpose.
//
// A callout is **not a live region by default**. It is a notice about standing state, so it is
// normally already on the page when it loads, and MDN says the alert role "is for content that is
// dynamically displayed, not for content that appears on page load" (spec/components.md, CMP-010).
// A callout that is *inserted after load* opts in with an explicit `role="status"` (polite) or
// `role="alert"` (assertive). `role="none"` is still accepted and means the same as no role.
// Before 0.2.0 the default was alert for warning/danger and status otherwise, on every callout.
//
// Placement is explicitly **not** this element's job — the spec: "a reusable component
// shouldn't know or assume where it sits on the page; spacing relative to siblings stays the
// caller's responsibility." No margin is set here; the host positions it.
import { LitElement, html, css, nothing } from "lit";

const TONES = new Set(["info", "success", "warning", "danger"]);

/**
 * A notice about the current state of the page or a record ("this is how things are here"). It
 * stays until the situation changes: it has no auto-dismiss, on purpose. For a one-time notice that
 * something just happened, use `<rfg-flash-message>`. Where it goes on the page is up to you.
 *
 * @element rfg-callout
 * @slot icon - Optional decorative icon content.
 * @slot - The callout's body.
 */
export class RfgCallout extends LitElement {
  static properties = {
    /** Sets the color. It does not set the ARIA role: see `role`. */
    tone: { type: String, reflect: true },
    /** Optional heading text above the body. */
    heading: { type: String },
    /** No role by default (a callout present at load is not a live region). Set `status` or `alert` for a callout inserted after load. */
    role: { type: String },
    /** @ignore */
    _hasIcon: { state: true },
  };

  static styles = css`
    :host {
      display: block;
    }

    .callout {
      display: flex;
      align-items: flex-start;
      gap: 0.625rem;
      padding: 0.875rem 1rem;
      border-radius: var(--radius-control);
      border: 1px solid transparent;
      font-family: var(--font-sans);
      font-size: 0.875rem;
      /* Neutral text, tone-colored border/icon only — same measured-contrast reasoning as
         status-pill/flash-message: the semantic tokens are only safe as a glyph/border color or
         against pure white, not assumed safe as body text on any tint. */
      color: var(--color-neutral-700);
    }

    .icon-slot.empty {
      display: none;
    }
    .icon-slot {
      flex: none;
      margin-top: 0.125rem;
    }
    .icon-slot ::slotted(*) {
      width: 1.125em;
      height: 1.125em;
    }

    .heading {
      font-weight: 600;
      color: var(--color-neutral-900);
      margin: 0 0 0.25rem;
    }

    :host([tone="info"]) .callout,
    :host(:not([tone])) .callout {
      background: color-mix(in oklch, var(--color-info) 6%, white);
      border-color: color-mix(in oklch, var(--color-info) 30%, white);
    }
    :host([tone="info"]) .icon-slot,
    :host(:not([tone])) .icon-slot {
      color: var(--color-info-text);
    }
    :host([tone="success"]) .callout {
      background: color-mix(in oklch, var(--color-success) 6%, white);
      border-color: color-mix(in oklch, var(--color-success) 30%, white);
    }
    :host([tone="success"]) .icon-slot {
      color: var(--color-success-text);
    }
    :host([tone="warning"]) .callout {
      background: color-mix(in oklch, var(--color-warning) 6%, white);
      border-color: color-mix(in oklch, var(--color-warning) 30%, white);
    }
    :host([tone="warning"]) .icon-slot {
      color: var(--color-warning-text);
    }
    :host([tone="danger"]) .callout {
      background: color-mix(in oklch, var(--color-danger) 6%, white);
      border-color: color-mix(in oklch, var(--color-danger) 30%, white);
    }
    :host([tone="danger"]) .icon-slot {
      color: var(--color-danger-text);
    }
  `;

  constructor() {
    super();
    this._hasIcon = false;
    this.tone = "info";
  }

  willUpdate(changed) {
    if (changed.has("tone") && !TONES.has(this.tone)) {
      console.warn(`<rfg-callout> received unknown tone "${this.tone}"; expected one of ${[...TONES].join(", ")}.`);
    }
  }

  _role() {
    // `nothing`, not `undefined` — found empirically: an `undefined` value in this attribute
    // binding position still set a literal `role=""`, not no attribute at all, which isn't the
    // same claim (an empty role is a different thing from the attribute being absent).
    if (!this.role || this.role === "none") return nothing;
    return this.role;
  }

  /* An icon slot with nothing in it is hidden: it would still draw its gap, which put the
     text of an icon-less callout, flash message or pill off center (CMP-101). */
  _onIconSlotChange = (e) => {
    this._hasIcon = e.target.assignedNodes({ flatten: true }).length > 0;
  };

  render() {
    return html`
      <div class="callout" role=${this._role()}>
        <span class="icon-slot ${this._hasIcon ? "" : "empty"}" aria-hidden="true"><slot name="icon" @slotchange=${this._onIconSlotChange}></slot></span>
        <div>
          ${this.heading ? html`<p class="heading">${this.heading}</p>` : null}
          <slot></slot>
        </div>
      </div>
    `;
  }
}

if (!customElements.get("rfg-callout")) {
  customElements.define("rfg-callout", RfgCallout);
}
