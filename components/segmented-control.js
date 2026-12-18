// `<rfg-segmented-control>` — a connected row of real `<button>`s that choose one of a few views
// without navigating, ported from a real, in-production Human Essentials pattern
// (`/distributions/schedule`'s calendar range/layout switches) and then corrected against the
// WAI-ARIA Authoring Practices.
//
// **It is a radio group** (`role="radiogroup"` with `role="radio"` and `aria-checked` on each
// segment, a roving tabindex, and arrow keys that move and check). The first version used
// `role="group"` with `aria-pressed` buttons, reasoning that a view switch "toggles a state rather
// than submitting a value". But the APG defines a toggle button as "a two-state button that can be
// either off (not pressed) or on (pressed)", and a radio group as a set where "no more than one of
// the buttons can be checked at a time". Choosing one of N is the second, whether or not a form reads
// it later (spec/components.md, CMP-026). Before 0.2.0 this was `aria-pressed`, one Tab stop per
// segment and no arrow keys.
//
// The component dispatches a generic event; it does not own what the choice means. `value` and
// `rfg-change` are for the host to turn into whatever it needs, such as a URL parameter so the view
// is linkable (CMP-027).
//
// **Renders into light DOM, not a shadow root** — the same `<rfg-button>` fix, for the same reason:
// this owns the full connected-segments visual treatment (shared border, only the outer corners
// rounded, a divider between segments), which means moving real button children into one rendered
// container rather than leaving them to a shadow `<slot>`.
import { LitElement, html, css } from "lit";

const STYLE_ID = "rfg-segmented-control-styles";

const STYLES = css`
  rfg-segmented-control {
    display: inline-flex;
  }

  rfg-segmented-control .rfg-segmented-group {
    display: inline-flex;
    border-radius: var(--radius-control);
    border: 1px solid var(--color-neutral-200);
    overflow: hidden;
  }

  rfg-segmented-control .rfg-segmented-group > button {
    padding: 0.375rem 0.75rem;
    font-family: var(--font-sans);
    font-size: 0.8125rem;
    font-weight: 500;
    color: var(--color-neutral-700);
    background: none;
    border: none;
    cursor: pointer;
  }

  rfg-segmented-control .rfg-segmented-group > button:not(:first-child) {
    border-left: 1px solid var(--color-neutral-200);
  }

  rfg-segmented-control .rfg-segmented-group > button:hover {
    background: var(--color-neutral-50);
  }

  /* A disabled segment keeps the group's fill rules (the neutral fill here means "checked", so a disabled
     segment does not take it): a muted label, no hover change and a not-allowed cursor. The label is
     neutral-500 (4.76:1 on white), against neutral-700 on an enabled one. */
  rfg-segmented-control .rfg-segmented-group > button:disabled,
  rfg-segmented-control .rfg-segmented-group > button:disabled:hover {
    color: var(--color-neutral-500);
    cursor: not-allowed;
  }
  rfg-segmented-control .rfg-segmented-group > button:disabled:not([aria-checked="true"]):hover {
    background: none;
  }

  rfg-segmented-control .rfg-segmented-group > button[aria-checked="true"] {
    background: var(--color-neutral-100);
    color: var(--color-neutral-900);
  }

  /* z-index so a focus ring on a middle segment isn't clipped by its neighbors' own
     overlapping border/background painting over it. */
  rfg-segmented-control .rfg-segmented-group > button:focus-visible {
    outline: 2px solid var(--color-brand-600);
    outline-offset: -2px;
    z-index: 1;
    position: relative;
  }

  /* Insertion-order anchor for placeInOrder (below) — a real DOM node a moved child is
     positioned "before", never meant to be seen or take up space itself. Same technique
     <rfg-button> uses for its icon/label markers. */
  rfg-segmented-control .rfg-segmented-position {
    display: none;
  }
`;

function ensureStylesInjected() {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = STYLES.cssText;
  document.head.appendChild(style);
}

// Moves `nodes` to sit, in order, immediately before `marker` — a no-op when already there.
// Identical to `<rfg-button>`'s own `placeInOrder` — copied rather than imported, matching this
// codebase's "each component is a self-contained, standalone-distributable file" rule.
function placeInOrder(nodes, marker) {
  const placeable = nodes.filter((node) => node.isConnected && node !== marker && !node.contains(marker));
  const alreadyPlaced = placeable.every((node, i) => {
    const next = i === placeable.length - 1 ? marker : placeable[i + 1];
    return node.nextSibling === next;
  });
  if (alreadyPlaced) return;
  placeable.forEach((node) => marker.before(node));
}

/**
 * A connected row of real `<button>`s that choose one of a few views without navigating: a radio
 * group (`role="radiogroup"`, `role="radio"` and `aria-checked` on each segment, one Tab stop, and
 * arrow keys that move and check). Dispatches `rfg-change`; the host decides what the choice means.
 *
 * @element rfg-segmented-control
 * @slot - The segment buttons — real `<button type="button" value="...">` elements, any count.
 * @fires rfg-change - `{ value }`, dispatched whenever the checked segment changes.
 */
export class RfgSegmentedControl extends LitElement {
  createRenderRoot() {
    return this;
  }

  static properties = {
    /** The group's accessible name. */
    label: { type: String },
    /** The currently checked segment's `value` — defaults to the first segment's if unset. */
    value: { type: String, reflect: true },
  };

  constructor() {
    super();
    /** @ignore */
    this._buttons = [];
    /** @ignore */
    this._wired = new WeakSet();
  }

  connectedCallback() {
    super.connectedCallback();
    ensureStylesInjected();
    this._syncContent();
    // Not a one-time capture — the same real case `<rfg-button>` already hit: a Turbo-equivalent
    // swap can replace this element's content in place rather than recreating it.
    this._observer = new MutationObserver((mutations) => {
      // Child-list changes of this element only: the segments are moved into the group div it renders, and reacting to
      // that (a child-list change below it) would redraw forever. The subtree is observed for `disabled` alone.
      if (mutations.some((m) => m.type === "childList" && m.target === this)) this._syncContent();
      else if (mutations.some((m) => m.attributeName === "disabled")) this.requestUpdate();
    });
    this._observer.observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ["disabled"] });
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this._observer?.disconnect();
  }

  _syncContent() {
    // Excluded by identity — the group div is a real, specific element this component itself
    // created, not external content. The guard below is against the same self-triggered-resync
    // risk `<rfg-button>` already names (moving a button into the group is itself a childList
    // mutation this same observer watches) — but checked by whether any *button* is left, not
    // by whether `original` is empty at all. A template literal's own whitespace between tags
    // becomes real, un-moved text nodes that are never buttons and never excluded by identity
    // either, so `original` is never actually empty once any markup has whitespace in it at all —
    // checking emptiness here made every post-move resync look like a genuine external change
    // with zero buttons, wiping `_buttons` back to `[]` on the very next mutation.
    const original = [...this.childNodes].filter((n) => n !== this._groupEl);
    const buttons = original.filter((n) => n.nodeType === 1 && n.tagName === "BUTTON");
    if (buttons.length === 0 && this._buttons.length > 0) return;

    this._buttons = buttons;
    if (!this.value && this._buttons[0]) this.value = this._buttons[0].getAttribute("value");
    this.requestUpdate();
  }

  updated() {
    this._groupEl ??= this.querySelector(".rfg-segmented-group");
    if (!this._groupEl) return;

    const marker = this._groupEl.querySelector(".rfg-segmented-position");
    if (marker) placeInOrder(this._buttons, marker);

    if (!this._keysWired) {
      this._keysWired = true;
      this._groupEl.addEventListener("keydown", (e) => this._onKeydown(e));
    }
    // The one Tab stop is the checked segment, or the first enabled one when the checked segment is disabled
    // (a disabled button cannot take focus, and the group would be unreachable by Tab).
    const checkedButton = this._buttons.find((b) => b.getAttribute("value") === this.value);
    const stop = checkedButton && !checkedButton.disabled ? checkedButton : this._buttons.find((b) => !b.disabled);
    for (const button of this._buttons) {
      button.setAttribute("type", "button");
      const checked = button.getAttribute("value") === this.value;
      button.setAttribute("role", "radio");
      button.setAttribute("aria-checked", String(checked));
      // Roving tabindex: one Tab stop, and arrow keys move among the rest.
      button.setAttribute("tabindex", button === stop ? "0" : "-1");
      if (this._wired.has(button)) continue;
      this._wired.add(button);
      button.addEventListener("click", () => { if (!button.disabled) this._select(button.getAttribute("value")); });
    }
  }

  _onKeydown(event) {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    const from = this._buttons.indexOf(event.target.closest("button"));
    if (from < 0) return;
    event.preventDefault();
    // A disabled segment is skipped, as a native disabled radio is: it cannot take focus, so checking it would
    // change the value with nothing to show for it. Wraps, and stops if every other segment is disabled.
    const n = this._buttons.length;
    let next = null;
    for (let k = 1; k < n; k++) {
      const candidate = this._buttons[(from + step * k + n * k) % n];
      if (!candidate.disabled) { next = candidate; break; }
    }
    if (!next) return;
    this._select(next.getAttribute("value"));
    next.focus();
  }

  _select(value) {
    if (value === this.value) return;
    this.value = value;
    this.dispatchEvent(new CustomEvent("rfg-change", { detail: { value }, bubbles: true, composed: true }));
  }

  render() {
    return html`
      <div class="rfg-segmented-group" role="radiogroup" aria-label=${this.label || "View options"}>
        <span class="rfg-segmented-position"></span>
      </div>
    `;
  }
}

if (!customElements.get("rfg-segmented-control")) {
  customElements.define("rfg-segmented-control", RfgSegmentedControl);
}
