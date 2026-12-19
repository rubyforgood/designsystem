// `<rfg-error-summary>` — a box above a form that names every failing field in one place, with
// `role="alert"` so that a summary inserted after a failed submit is announced, and a `focus()`
// method (and an `autofocus` attribute) so that a summary on a page that reloaded can take focus.
// GOV.UK's error summary asks for both: focus moves to the summary, and each message is a link to
// the field it is about.
//
// The host supplies the message list as plain content in the default slot: a `<ul>` of `<li>`,
// each holding a link (`<a href="#field-id">`) to its field. This element supplies the alert
// wrapper, the heading and the glyph-in-its-own-column layout; it cannot write the links itself,
// because it does not know the fields. An earlier version of this comment said links were
// deliberately left out, on a house rule about underlines on block-level links; GOV.UK's
// guidance (every item links to its answer) is the better reason, and the underline is a
// styling question for the page's own link style.
import { LitElement, html, css } from "lit";

/**
 * Sits above a form, `role="alert"`, naming every failing field in one place. Each message is a
 * link to its field (the host writes them), the wording matches the message beside the field, and
 * `focus()` (or the `autofocus` attribute) moves keyboard focus to the summary after a failed submit.
 *
 * @element rfg-error-summary
 * @slot - The message list: a `<ul>` of `<li>`, each holding a link to its field.
 */
export class RfgErrorSummary extends LitElement {
  static properties = {
    /** The heading above the message list, defaults to "There is a problem". */
    heading: { type: String },
  };

  static styles = css`
    :host {
      display: block;
    }

    .summary {
      display: flex;
      align-items: flex-start;
      gap: 0.625rem;
      padding: 1rem;
      /* The same tinted box and soft border as a danger callout. A full-strength red stroke made the
         summary look like one more invalid field; the icon carries the saturated red. */
      background: color-mix(in oklch, var(--color-danger) 6%, white);
      border: 1px solid color-mix(in oklch, var(--color-danger) 30%, white);
      border-radius: var(--radius-control);
      font-family: var(--font-sans);
    }

    .summary:focus {
      outline: 2px solid var(--color-brand-600);
      outline-offset: 2px;
    }

    .icon {
      flex: none;
      color: var(--color-danger);
      margin-top: 0.125rem;
    }

    /* The glyph sits in its own column; heading and list share the next, so the bullets line up
       under the heading's text rather than the icon (the spec: structural, not left-padding
       measured against the icon, which goes stale the moment the type scale moves). */
    .content {
      flex: 1;
    }

    .heading {
      font-size: 0.9375rem;
      font-weight: 600;
      color: var(--color-neutral-900);
      margin: 0 0 0.375rem;
    }

    /* !important on the declarations a reset would undo: a page's own rules beat ::slotted, and a CSS reset
       (Tailwind's preflight: ul { list-style: none }, * { padding: 0 }) took the list's indent and bullets
       away. Found by the reset sweep (PAT-072). */
    ::slotted(ul) {
      margin: 0;
      padding-left: 1.125rem !important;
      list-style: disc !important;
      font-size: 0.875rem;
      /* Links stacked one per line need 24px between their centers, or axe's target-size rule
         (WCAG 2.5.8) fails them: 0.875rem at 1.75 is 24.5px. */
      line-height: 1.75;
      color: var(--color-neutral-700);
    }
  `;

  // Moves keyboard focus to the summary, as GOV.UK asks after a failed submit. The summary's own
  // box takes it (tabindex -1), so a screen reader reads the heading and the messages.
  focus(options) {
    this.renderRoot.querySelector(".summary")?.focus(options);
  }

  firstUpdated() {
    if (this.hasAttribute("autofocus")) this.focus();
  }

  render() {
    return html`
      <div class="summary" role="alert" tabindex="-1">
        <svg class="icon" viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">
          <path d="M8 1a7 7 0 100 14A7 7 0 008 1zm0 3a1 1 0 011 1v4a1 1 0 01-2 0V5a1 1 0 011-1zm0 8.5a1 1 0 110-2 1 1 0 010 2z" />
        </svg>
        <div class="content">
          <p class="heading">${this.heading || "There is a problem"}</p>
          <slot></slot>
        </div>
      </div>
    `;
  }
}

if (!customElements.get("rfg-error-summary")) {
  customElements.define("rfg-error-summary", RfgErrorSummary);
}
