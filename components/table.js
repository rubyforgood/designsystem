// `<rfg-table>` — implements the clearly Portable core of design.md's "Tables" section: a
// scroll-not-squeeze container (WCAG 1.4.10's data-table exemption), top-aligned cells
// (`vertical-align: middle` is invisible until a cell wraps, then every single-line cell in that
// row floats off the baseline), and the three column-type utility classes applied consistently
// instead of re-decided per table.
//
// **Deliberately out of scope**, named rather than silently omitted: frozen/pinned columns, row
// selection + batch action bars, and the scroll rail's own affordances (edge shadows, overflow
// indicators). design.md's own tagging pass already calls the Row actions / Table sections "a
// single, fully-worked case study" rather than something to generalize wholesale — these pieces
// are measured against one app's specific layout (pixel-exact scroll offsets, a dark floating
// bar's `bottom-12`) and aren't a good first candidate to port as-is. This element covers the
// part that *is* a stable, portable rule: the table primitive itself.
//
// The host provides the actual `<table>` markup (caption, thead, tbody) via the default slot —
// this element doesn't dictate column count or structure, only wraps, scrolls, and supplies the
// shared classes a host's own cells opt into.
import { LitElement, html, css } from "lit";

// Cell-level rules live in a light-DOM stylesheet, not the shadow root's `static styles`. The
// cells belong to the host's slotted <table>, and `::slotted()` only matches the slotted element
// itself: `::slotted(table) td` is invalid and matched nothing, so in v0.1.0 none of these rules
// applied (measured in the built Storybook: a `td.numeric` computed to `text-align: center` and
// `font-variant-numeric: normal`). Injected once per document, the same pattern `<rfg-button>`,
// `<rfg-menu>` and `<rfg-combobox>` use. Scoped by the `rfg-table` element selector, so it only
// touches tables inside one, and stays low-specificity so an app's own table CSS can override it.
const STYLE_ID = "rfg-table-styles";
const CELL_STYLES = css`
  /* Every cell aligns to the top of its row, not the browser default center — set table-wide,
     not row by row, since it's invisible until any cell in a row wraps. */
  rfg-table th,
  rfg-table td {
    vertical-align: top;
    padding: 0.625rem 0.75rem;
    text-align: left;
    border-bottom: 1px solid var(--color-neutral-200);
  }

  /* One visual treatment for a numeric column, applied uniformly — no per-cell emphasis. */
  rfg-table .numeric,
  rfg-table .quantity,
  rfg-table .percent {
    text-align: right;
    font-variant-numeric: tabular-nums;
  }

  rfg-table .date {
    white-space: nowrap;
  }

  /* Free text of unbounded length wraps. Cap its height with .clamp; a width cap on a table
     cell is not reliable, since the table hands a cell the room left over. */
  rfg-table .notes {
    overflow-wrap: anywhere;
  }

  /* Opt-in: one line with an ellipsis, only where the full text is on the record's own page. */
  rfg-table .clip {
    max-width: 16rem;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* Long text is limited to a few lines so one note cannot set the height of the row. When it is
     longer than that, the table adds a button after it (see _syncClamps). */
  rfg-table .clamp {
    max-width: 24rem;
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: var(--rfg-table-clamp-lines, 3);
    line-clamp: var(--rfg-table-clamp-lines, 3);
    overflow: hidden;
  }
  rfg-table .clamp[data-expanded] {
    display: block;
    overflow: visible;
  }

  rfg-table .rfg-clamp-toggle {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    min-height: 1.75rem;
    margin-top: 0.25rem;
    padding: 0;
    background: none;
    border: none;
    font: inherit;
    font-weight: 500;
    color: var(--color-neutral-700);
    cursor: pointer;
  }
  rfg-table .rfg-clamp-toggle:hover {
    color: var(--color-neutral-900);
  }
  rfg-table .rfg-clamp-toggle:focus-visible {
    outline: 2px solid var(--color-brand-600);
    outline-offset: 2px;
  }
  rfg-table .rfg-clamp-toggle svg {
    transition: transform 0.15s ease;
  }
  rfg-table .rfg-clamp-toggle[aria-expanded="true"] svg {
    transform: rotate(90deg);
  }
`;

function ensureCellStylesInjected() {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = CELL_STYLES.cssText;
  document.head.appendChild(style);
}

/**
 * The Portable core of design.md's "Tables" section: a scroll-not-squeeze container and
 * top-aligned cells. The host provides the actual `<table>` markup; this element only wraps,
 * scrolls, and supplies shared classes the host's own cells opt into.
 *
 * @element rfg-table
 * @slot - The host's own `<table>` markup (caption, thead, tbody).
 */
export class RfgTable extends LitElement {
  static styles = css`
    /* Positioned, so anything absolutely positioned in a cell (a visually hidden header label:
       Tailwind's sr-only is position: absolute) is measured against the table, not the page.
       Without it, such a label escapes the scroll box and widens the page; measured in SkillRx,
       a 390px phone scrolled sideways to 744px. Fixed in v0.1.6. */
    :host {
      display: block;
      position: relative;
    }

    .scroll {
      overflow-x: auto;
    }

    /* Once the table overflows, the scroll box takes the keyboard (see _syncScroll). */
    .scroll:focus-visible {
      outline: 2px solid var(--color-brand-600);
      outline-offset: 2px;
    }

    ::slotted(table) {
      width: 100%;
      border-collapse: collapse;
      font-family: var(--font-sans);
      font-size: 0.875rem;
    }
  `;

  connectedCallback() {
    super.connectedCallback();
    ensureCellStylesInjected();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this._resize?.disconnect();
  }

  // The scroll box is a keyboard stop only while the table is wider than it: a person without a
  // mouse has no other way to reach the columns past the edge (WCAG 2.1.1; axe reports
  // `scrollable-region-focusable`, found at 320px in the built Storybook, where the first version
  // of this element had no way to scroll from the keyboard). It is named after the table's caption
  // so that stop says what it holds. With room to spare it is not a stop at all.
  _syncScroll() {
    const box = this.renderRoot.querySelector(".scroll");
    if (!box) return;
    if (box.scrollWidth > box.clientWidth) {
      const caption = this.querySelector("table caption");
      box.setAttribute("tabindex", "0");
      box.setAttribute("role", "region");
      box.setAttribute("aria-label", (caption && caption.textContent.trim()) || "Table");
    } else {
      box.removeAttribute("tabindex");
      box.removeAttribute("role");
      box.removeAttribute("aria-label");
    }
  }

  // A `.clamp` element holds long text limited to a few lines. When the text is longer than that, a
  // native button after it shows the rest; when it fits, there is no button. The button's name is
  // fixed and `aria-expanded` carries the state (CMP-059). Measured, not assumed: a button appears
  // only where text is actually cut off, so a table of short notes gains no Tab stops.
  _syncClamps() {
    const label = this.getAttribute("clamp-label") || "Full text";
    const table = this.querySelector("table");
    if (!table) return;
    const clamps = [...table.querySelectorAll(".clamp")];
    for (const toggle of table.querySelectorAll(".rfg-clamp-toggle")) {
      const target = toggle.previousElementSibling;
      const cut = target && target.classList.contains("clamp") && (target.hasAttribute("data-expanded") || target.scrollHeight > target.clientHeight + 1);
      if (!cut) toggle.remove();
    }
    for (const el of clamps) {
      const has = el.nextElementSibling && el.nextElementSibling.classList.contains("rfg-clamp-toggle");
      if (has || el.hasAttribute("data-expanded") || el.scrollHeight <= el.clientHeight + 1) continue;
      this._clampCount = (this._clampCount || 0) + 1;
      if (!el.id) el.id = `rfg-clamp-${this._clampCount}`;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "rfg-clamp-toggle";
      button.setAttribute("aria-expanded", "false");
      button.setAttribute("aria-controls", el.id);
      button.innerHTML = '<svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true"><path d="M6 3l5 5-5 5" /></svg>';
      button.append(label);
      button.addEventListener("click", () => {
        const open = el.toggleAttribute("data-expanded");
        button.setAttribute("aria-expanded", String(open));
      });
      el.after(button);
    }
  }

  firstUpdated() {
    const box = this.renderRoot.querySelector(".scroll");
    this._resize = new ResizeObserver(() => {
      this._syncScroll();
      this._syncClamps();
    });
    this._resize.observe(box);
    const watch = () => {
      const table = this.querySelector("table");
      if (table) this._resize.observe(table);
      this._syncScroll();
      this._syncClamps();
    };
    watch();
    this.renderRoot.querySelector("slot").addEventListener("slotchange", watch);
    const slot = this.renderRoot.querySelector("slot");
    const check = () => {
      const table = slot.assignedElements({ flatten: true })[0];
      if (table && table.tagName === "TABLE" && !table.querySelector("caption")) {
        console.warn(
          "<rfg-table> was given a <table> with no <caption> — every table needs one " +
            "(visually hidden is fine) naming what it lists; this is a WCAG/semantics " +
            "requirement, not a style choice.",
        );
      }
    };
    slot.addEventListener("slotchange", check);
    check();
  }

  render() {
    return html`<div class="scroll"><slot></slot></div>`;
  }
}

if (!customElements.get("rfg-table")) {
  customElements.define("rfg-table", RfgTable);
}
