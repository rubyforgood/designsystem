// `<rfg-status-pill>` — implements the spec's Status pill rules: communicates state, never
// an action. Never focusable, never looks pressable — see "a pill communicates state, not action"
// and the badge-exception discipline it cross-references.
//
// Tones reuse the same semantic vocabulary as the rest of the system (neutral/info/success/
// warning/danger/brand) rather than inventing a pill-specific palette.
//
// Known gap: The spec's own tint backgrounds come from Tailwind's `-50`/`-100` shade steps
// (e.g. `bg-emerald-50`), but tokens/ only exposes one value per semantic tone (--color-success,
// not a scale). `color-mix()` approximates a -50-equivalent tint (15% of the tone mixed into
// white) rather than a hand-picked shade — reasonable, but a real tint scale in tokens/ would be
// more faithful if more semantic colors end up needing one.

import { LitElement, html, css } from "lit";

const TONES = new Set(["neutral", "info", "success", "warning", "danger", "brand"]);

/**
 * A small label showing a state ("Active", "Overdue"), never an action. It can't be focused and
 * doesn't look clickable. Its colors come from the shared tones.
 *
 * @element rfg-status-pill
 * @slot icon - An optional icon; rarely needed.
 * @slot - The pill's label.
 */
export class RfgStatusPill extends LitElement {
  static properties = {
    /** One of the shared tones (`neutral`, `info`, `success`, `warning`, `danger`, `brand`), the same ones callouts and icon tiles use. */
    tone: { type: String, reflect: true },
    /** @ignore */
    _hasIcon: { state: true },
  };

  static styles = css`
    :host {
      display: inline-flex;
    }

    .pill {
      display: inline-flex;
      align-items: center;
      gap: 0.25rem;
      font-family: var(--font-sans);
      font-size: 0.75rem;
      font-weight: 500;
      line-height: 1rem;
      padding: 0.125rem 0.625rem;
      border-radius: var(--radius-pill);
      white-space: nowrap; /* a wrapped pill centers its icon across two lines */
    }

    .icon-slot.empty {
      display: none;
    }
    .icon-slot {
      display: inline-flex;
    }
    .icon-slot ::slotted(*) {
      width: 0.875em;
      height: 0.875em;
    }

    :host([tone="neutral"]) .pill,
    :host(:not([tone])) .pill {
      background: var(--color-neutral-100);
      color: var(--color-neutral-700);
    }
    /* Neutral-900 text, not the tone color, for the four semantic tones: info/success/warning/
       danger's tokens are measured to clear WCAG AA 4.5:1 against *pure* white only (danger
       specifically by a 0.01 margin, per tokens/README.md), and any tint — even a light one —
       drops below that. Found by running axe-core against this element, not assumed; the same
       fix flash-message.js needed. The tone still shows in the background tint; neutral/brand
       aren't affected (their tokens have a much larger contrast margin) and keep tone-colored
       text as before. */
    :host([tone="info"]) .pill {
      background: color-mix(in oklch, var(--color-info) 15%, white);
      color: var(--color-neutral-900);
    }
    :host([tone="success"]) .pill {
      background: color-mix(in oklch, var(--color-success) 15%, white);
      color: var(--color-neutral-900);
    }
    :host([tone="warning"]) .pill {
      background: color-mix(in oklch, var(--color-warning) 15%, white);
      color: var(--color-neutral-900);
    }
    :host([tone="danger"]) .pill {
      background: color-mix(in oklch, var(--color-danger) 15%, white);
      color: var(--color-neutral-900);
    }
    :host([tone="brand"]) .pill {
      background: var(--color-brand-100);
      color: var(--color-brand-700);
    }
  `;

  constructor() {
    super();
    this._hasIcon = false;
    this.tone = "neutral";
  }

  willUpdate(changed) {
    if (changed.has("tone") && !TONES.has(this.tone)) {
      console.warn(`<rfg-status-pill> received unknown tone "${this.tone}"; expected one of ${[...TONES].join(", ")}.`);
    }
  }

  /* An icon slot with nothing in it is hidden: it would still draw its gap, which put the
     text of an icon-less callout, flash message or pill off center (CMP-101). */
  _onIconSlotChange = (e) => {
    this._hasIcon = e.target.assignedNodes({ flatten: true }).length > 0;
  };

  render() {
    return html`
      <span class="pill">
        <span class="icon-slot ${this._hasIcon ? "" : "empty"}" aria-hidden="true"><slot name="icon" @slotchange=${this._onIconSlotChange}></slot></span>
        <slot></slot>
      </span>
    `;
  }
}

if (!customElements.get("rfg-status-pill")) {
  customElements.define("rfg-status-pill", RfgStatusPill);
}
