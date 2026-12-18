// `<rfg-tabs>` + `<rfg-tab-panel>` — implements the spec's Tabs rules, the **panel-tabs**
// half: panels swap in place at the same URL. Full ARIA Tabs pattern (WAI-ARIA APG), not a
// styled set of buttons — `role="tab"` makes a real promise to assistive tech ("activating this
// swaps a panel"), which only a true tablist keeps.
//
// For the other half — **page tabs**, where each tab is its own URL — see page-tabs.js. Using
// this element for URL-backed navigation would be the exact accessibility bug the spec calls
// out: a tablist intercepts arrow keys a normal link list wouldn't, promising an in-page panel
// swap that doesn't happen.
//
// Roving tabindex, automatic activation (arrow keys both move focus and select — the shape Ant
// Design, Material and Carbon's own Tabs components use, per the spec's Tabs rules), Home/End to
// jump to the first/last tab.
//
// Renders into **light DOM**, not a shadow root (`createRenderRoot()` returns `this`) — found,
// not assumed: a shadow-rendered tablist's `aria-controls`/`aria-labelledby` pointing at a
// light-DOM `<rfg-tab-panel>` (which must stay in light DOM so its content can be arbitrary host
// markup) failed axe-core's aria-valid-attr-value check, since an ID reference can't reliably
// cross the shadow boundary. Rendering the tabs themselves into light DOM puts both ends of every
// ID reference in one scope. The cost is no style encapsulation; styles are scoped by the
// `.rfg-tabs` wrapper class instead of `:host`.
import { LitElement, html, css, nothing } from "lit";

// Plain custom element, not Lit — it has no shadow DOM and no styling of its own, just the ARIA
// role/tabindex a tabpanel needs. Its content is the host's own light-DOM markup, rendered
// in-place; a shadow root here would add an unnecessary boundary for something that isn't
// rendering anything itself.
/**
 * A single panel inside `<rfg-tabs>`. Takes its tab label from a `label` attribute, read by
 * the parent `<rfg-tabs>` to build the tablist. Add `disabled` to draw its tab disabled: still reachable
 * with the arrow keys, but it cannot be selected.
 *
 * @element rfg-tab-panel
 * @slot - The panel's content, shown when its tab is selected.
 */
export class RfgTabPanel extends HTMLElement {
  connectedCallback() {
    if (!this.hasAttribute("role")) this.setAttribute("role", "tabpanel");
    if (!this.hasAttribute("tabindex")) this.setAttribute("tabindex", "0");
  }
}

const STYLES = css`
  .rfg-tabs .tablist {
    display: flex;
    /* Tabs that do not fit on one line wrap to the next, so the page never scrolls sideways at 320 (RSP-002). A strip
       that scrolled inside itself would clip each tab's focus ring above and below it. */
    flex-wrap: wrap;
    gap: 0 1.25rem;
    border-bottom: 1px solid var(--color-neutral-200);
  }

  .rfg-tabs .tab {
    appearance: none;
    background: none;
    border: none;
    border-bottom: 2px solid transparent;
    padding: 0.625rem 0.25rem;
    margin-bottom: -1px;
    font-family: var(--font-sans);
    font-size: 0.875rem;
    font-weight: 500;
    color: var(--color-neutral-500);
    cursor: pointer;
    white-space: nowrap;
  }
  .rfg-tabs .tab:hover {
    color: var(--color-neutral-900);
  }
  /* A disabled tab: the same neutral fill and muted label a disabled button has, a not-allowed cursor and
     no hover change. The fill is what tells it from an unselected tab, whose label is already neutral-500
     (the lightest text token), so a lighter label would fall under 3:1. neutral-500 on neutral-100 is
     4.35:1, the floor a disabled button holds. It stays focusable (aria-disabled, not the disabled
     attribute): the Authoring Practices list tabs among the controls that do. */
  .rfg-tabs .tab[aria-disabled="true"],
  .rfg-tabs .tab[aria-disabled="true"]:hover {
    background: var(--color-neutral-100);
    color: var(--color-neutral-500);
    cursor: not-allowed;
    border-radius: var(--radius-control) var(--radius-control) 0 0;
  }
  .rfg-tabs .tab[aria-selected="true"] {
    color: var(--color-brand-700);
    border-bottom-color: var(--color-brand-600);
  }
  .rfg-tabs .tab:focus-visible {
    outline: 2px solid var(--color-brand-600);
    outline-offset: 2px;
  }

  .rfg-tabs .panels {
    padding-top: 1rem;
  }
`;

/**
 * Panels swap in place at the same URL, using the full ARIA Tabs pattern — the spec's
 * "Tabs" section, the panel-tabs half. Roving tabindex, automatic activation, Home/End. See
 * `<rfg-page-tabs>` for the URL-backed half.
 *
 * @element rfg-tabs
 * @slot - `<rfg-tab-panel>` children, each with a `label` attribute naming its tab.
 */
export class RfgTabs extends LitElement {
  static properties = {
    /** The accessible name for the tablist. */
    label: { type: String },
    /** @ignore */
    _selected: { state: true },
    /** @ignore */
    _panels: { state: true },
  };

  // Light DOM, not shadow — see the file header comment for why.
  // The tab strip is drawn before the panels. Rendering into this element appends to its children, and the panels
  // are already children, so without an anchor the strip came out below the visible panel's content. The anchor is
  // a hidden node placed first; the template is rendered before it.
  createRenderRoot() {
    let anchor = this.querySelector(":scope > .rfg-tabs-anchor");
    if (!anchor) {
      anchor = document.createElement("span");
      anchor.className = "rfg-tabs-anchor";
      anchor.hidden = true;
      this.prepend(anchor);
    }
    this.renderOptions.renderBefore = anchor;
    return this;
  }

  constructor() {
    super();
    this._selected = 0;
    this._panels = [];
  }

  connectedCallback() {
    super.connectedCallback();
    this._syncPanels();
    // Panels added or removed (direct children only), and a panel's own `disabled` attribute (a disabled tab). The
    // subtree is observed for the attribute alone: this element renders into itself, so its own redraws are child-list
    // changes below it, and reacting to those would redraw forever.
    this._observer = new MutationObserver((mutations) => {
      if (mutations.some((m) => (m.type === "childList" && m.target === this) || m.type === "attributes")) this._syncPanels();
    });
    this._observer.observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ["disabled"] });
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this._observer?.disconnect();
  }

  _syncPanels() {
    // :scope > rfg-tab-panel would also match the <style> tag's siblings fine, but excludes it
    // explicitly by tag name anyway since <style> isn't an rfg-tab-panel.
    this._panels = [...this.querySelectorAll(":scope > rfg-tab-panel")];
    // The selected tab is never a disabled one: if it is (the first panel set disabled, or a selected one disabled later), move to the first enabled.
    if (this._disabled(this._selected)) {
      const first = this._panels.findIndex((_, i) => !this._disabled(i));
      if (first >= 0) this._selected = first;
    }
    this._applySelection();
  }

  _applySelection() {
    this._panels.forEach((panel, i) => {
      const tabId = `${this._idBase()}-tab-${i}`;
      const panelId = `${this._idBase()}-panel-${i}`;
      panel.id = panelId;
      panel.setAttribute("aria-labelledby", tabId);
      panel.hidden = i !== this._selected;
    });
  }

  _idBase() {
    if (!this._uid) this._uid = Math.random().toString(36).slice(2, 8);
    return `rfg-tabs-${this._uid}`;
  }

  _disabled(i) {
    return !!this._panels[i]?.hasAttribute("disabled");
  }

  // Focus moves to any tab, a disabled one included; only an enabled tab is selected (a disabled one has nothing to show).
  _select(i) {
    if (!this._disabled(i)) {
      this._selected = i;
      this._applySelection();
    }
    this.querySelectorAll(".tab")[i]?.focus();
  }

  // A click on a disabled tab does nothing: no selection, no focus move.
  _click(i) {
    if (this._disabled(i)) return;
    this._select(i);
  }

  _onKeydown(e, i) {
    const last = this._panels.length - 1;
    if (e.key === "ArrowRight") this._select(i === last ? 0 : i + 1);
    else if (e.key === "ArrowLeft") this._select(i === 0 ? last : i - 1);
    else if (e.key === "Home") this._select(0);
    else if (e.key === "End") this._select(last);
    else return;
    e.preventDefault();
  }

  render() {
    return html`
      <style>
        ${STYLES}
      </style>
      <div class="rfg-tabs">
        <div class="tablist" role="tablist" aria-label=${this.label || "Tabs"}>
          ${this._panels.map(
            (panel, i) => html`
              <button
                class="tab"
                role="tab"
                id="${this._idBase()}-tab-${i}"
                aria-controls="${this._idBase()}-panel-${i}"
                aria-selected=${i === this._selected}
                aria-disabled=${this._disabled(i) ? "true" : nothing}
                tabindex=${i === this._selected ? "0" : "-1"}
                @click=${() => this._click(i)}
                @keydown=${(e) => this._onKeydown(e, i)}
              >
                ${panel.getAttribute("label")}
              </button>
            `,
          )}
        </div>
        <div class="panels"><slot></slot></div>
      </div>
    `;
  }
}

if (!customElements.get("rfg-tab-panel")) customElements.define("rfg-tab-panel", RfgTabPanel);
if (!customElements.get("rfg-tabs")) customElements.define("rfg-tabs", RfgTabs);
