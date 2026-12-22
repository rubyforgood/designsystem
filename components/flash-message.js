// `<rfg-flash-message>` — implements the spec's Callout and flash message rules: severity decides the
// ARIA role (info announces politely, warning/danger interrupt), and an auto-dismiss timer, if
// used at all, pauses on hover and on focus. That pause is a courtesy to a reader still reading, not
// one of WCAG 2.2.1's mechanisms (turn off, adjust, extend); whether a message may time out at all is
// the host's call (see CMP-011 in spec/components.md).
//
// Judgment call the host must make, not this component: The spec's own rule is that whether a
// message may auto-dismiss depends on whether its *content* stays needed for as long as the timer
// runs, not its tone — a "success" message carrying a one-time credential must not auto-dismiss
// even though success messages usually can. This element only provides the mechanism
// (`dismiss-after`, pausable); deciding whether to set it for a given message is the host's call,
// not something inferable from `tone` alone.

import { LitElement, html, css } from "lit";

const TONES = new Set(["info", "success", "warning", "danger"]);

/**
 * A short, one-time notice that something just happened ("Saved"). Its tone sets how it is
 * announced: warnings and errors interrupt, info and success wait politely. An optional
 * auto-dismiss timer pauses while the pointer or focus is on the message, as a courtesy to someone
 * still reading it.
 *
 * @element rfg-flash-message
 * @slot icon - Optional decorative icon content.
 * @slot - The message body.
 * @fires rfg-dismiss - `{ reason }`, dispatched when the message is dismissed (manually or by the timer).
 */
export class RfgFlashMessage extends LitElement {
  static properties = {
    /** Decides the ARIA role: warning/danger interrupt (`role="alert"`), info/success announce politely (`role="status"`). */
    tone: { type: String, reflect: true },
    /** Shows a manual close control, independent of the auto-dismiss timer. */
    dismissible: { type: Boolean },
    /** How long, in milliseconds, before it dismisses itself. Leave it unset for a message that must stay until someone closes it. The right time depends on how long the message stays useful, not on its tone. */
    dismissAfter: { type: Number, attribute: "dismiss-after" },
    /** @ignore */
    _remaining: { state: true },
      /** @ignore */
    _hasIcon: { state: true },
  };

  static styles = css`
    :host {
      display: block;
    }

    .flash {
      display: flex;
      align-items: flex-start;
      gap: 0.625rem;
      padding: 0.75rem 1rem;
      border-radius: var(--radius-control);
      border-left: 3px solid transparent;
      font-family: var(--font-sans);
      font-size: 0.875rem;
      /* Neutral-900 text, not the tone color: rose-600 (the danger token) only clears WCAG AA
         4.5:1 against pure white, by a 0.01 margin (tokens/README.md's own measured note) — any
         tint, even a light one, drops it below threshold. Found by actually running axe-core
         against this element, not assumed. The tone shows in the left border and the icon
         instead, neither of which carries the same text-contrast requirement. */
      color: var(--color-neutral-900);
    }

    .icon-slot.empty {
      display: none;
    }
    .icon-slot {
      display: inline-flex;
      flex: none;
      margin-top: 0.125rem;
    }
    .icon-slot ::slotted(*) {
      width: 1.125em;
      height: 1.125em;
    }

    .message {
      flex: 1;
    }

    .dismiss {
      flex: none;
      background: none;
      border: none;
      cursor: pointer;
      /* A muted solid color, not the message's text color faded with opacity: opacity fades the
         focus ring along with the glyph (2.75:1 measured, under the 3:1 a focus indicator needs). */
      color: var(--color-neutral-700);
      padding: 0;
      display: inline-flex;
    }
    .dismiss:hover {
      color: var(--color-neutral-900);
    }
    .dismiss:focus-visible {
      outline: 2px solid var(--color-brand-600);
      outline-offset: 2px;
    }

    :host([tone="info"]) .flash,
    :host(:not([tone])) .flash {
      background: color-mix(in oklch, var(--color-info) 8%, white);
      border-left-color: var(--color-info);
    }
    :host([tone="info"]) .icon-slot ::slotted(*),
    :host(:not([tone])) .icon-slot ::slotted(*) {
      color: var(--color-info-text);
    }
    :host([tone="success"]) .flash {
      background: color-mix(in oklch, var(--color-success) 8%, white);
      border-left-color: var(--color-success);
    }
    :host([tone="success"]) .icon-slot ::slotted(*) {
      color: var(--color-success-text);
    }
    :host([tone="warning"]) .flash {
      background: color-mix(in oklch, var(--color-warning) 8%, white);
      border-left-color: var(--color-warning);
    }
    :host([tone="warning"]) .icon-slot ::slotted(*) {
      color: var(--color-warning-text);
    }
    :host([tone="danger"]) .flash {
      background: color-mix(in oklch, var(--color-danger) 8%, white);
      border-left-color: var(--color-danger);
    }
    :host([tone="danger"]) .icon-slot ::slotted(*) {
      color: var(--color-danger-text);
    }
  `;

  constructor() {
    super();
    this._hasIcon = false;
    this.tone = "info";
    this.dismissible = true;
    this.dismissAfter = undefined;
    this._timerStart = null;
    this._timerHandle = null;
  }

  willUpdate(changed) {
    if (changed.has("tone") && !TONES.has(this.tone)) {
      console.warn(`<rfg-flash-message> received unknown tone "${this.tone}"; expected one of ${[...TONES].join(", ")}.`);
    }
  }

  connectedCallback() {
    super.connectedCallback();
    if (this.dismissAfter) this._armTimer(this.dismissAfter);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this._clearTimer();
  }

  _armTimer(ms) {
    this._clearTimer();
    this._timerStart = Date.now();
    this._timerHandle = setTimeout(() => this._dismiss("auto"), ms);
  }

  _clearTimer() {
    if (this._timerHandle) clearTimeout(this._timerHandle);
    this._timerHandle = null;
  }

  // Pauses on hover and on focus (within the message) — resumes with whatever
  // time was left, not a fresh full duration.
  _pause() {
    if (!this._timerHandle || !this.dismissAfter) return;
    this._remaining = this.dismissAfter - (Date.now() - this._timerStart);
    this._clearTimer();
  }

  _resume() {
    if (this._remaining == null) return;
    this._armTimer(Math.max(this._remaining, 0));
    this._remaining = null;
  }

  _dismiss(reason) {
    this._clearTimer();
    // Removal itself stays silent for sighted users (the spec: "a message disappearing is not
    // new information worth interrupting anyone for") — this event is for the host to remove the
    // element from the DOM / Turbo frame, not an announcement.
    this.dispatchEvent(new CustomEvent("rfg-dismiss", { detail: { reason }, bubbles: true, composed: true }));
  }

  /* An icon slot with nothing in it is hidden: it would still draw its gap, which put the
     text of an icon-less callout, flash message or pill off center (CMP-101). */
  _onIconSlotChange = (e) => {
    this._hasIcon = e.target.assignedNodes({ flatten: true }).length > 0;
  };

  render() {
    const assertive = this.tone === "warning" || this.tone === "danger";
    return html`
      <div
        class="flash"
        role=${assertive ? "alert" : "status"}
        aria-live=${assertive ? "assertive" : "polite"}
        @mouseenter=${this._pause}
        @mouseleave=${this._resume}
        @focusin=${this._pause}
        @focusout=${this._resume}
      >
        <span class="icon-slot ${this._hasIcon ? "" : "empty"}" aria-hidden="true"><slot name="icon" @slotchange=${this._onIconSlotChange}></slot></span>
        <div class="message"><slot></slot></div>
        ${this.dismissible
          ? html`
              <button class="dismiss" type="button" aria-label="Dismiss" @click=${() => this._dismiss("manual")}>
                <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
                  <path d="M4 4l8 8M12 4l-8 8" />
                </svg>
              </button>
            `
          : null}
      </div>
    `;
  }
}

if (!customElements.get("rfg-flash-message")) {
  customElements.define("rfg-flash-message", RfgFlashMessage);
}
