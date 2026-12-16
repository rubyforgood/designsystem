import { html } from "lit";
import "./popover.js";
import "./button.js";

export default {
  title: "Components/Popover",
  component: "rfg-popover",
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component: [
          "A small floating panel anchored to a trigger button, such as an account menu or a set of filters. It stays next to what it acts on and keeps itself inside the viewport.",
          "",
          "**When to use**",
          "- Extra controls or details that belong to one button and should stay in context with the page, like filter options for a list you can still see.",
          "",
          "**When not to use**",
          "- For a task that must be finished before going back to the page. Use Modal instead.",
          "- For a list of actions. Use Menu instead.",
          "- For a short text hint on hover or focus. Use Tooltip instead.",
          "",
          "**Accessibility**",
          "- Escape closes the panel and returns focus to the trigger. A click outside closes it without moving focus.",
          "- The trigger gets `aria-haspopup`, `aria-expanded` and `aria-controls` for you.",
          "- While closed, the panel is hidden from assistive tech, not just visually.",
          "- It doesn't trap focus or make the rest of the page inert.",
          "- Put your own button in the `trigger` slot, and give the panel a `label` that names it.",
          "",
          "[Full guidelines in the spec](https://github.com/rubyforgood/designsystem/blob/main/spec/components.md#popover)",
        ].join("\n"),
      },
    },
  },
  render: () => html`
    <rfg-popover label="Filter options">
      <rfg-button slot="trigger" variant="secondary" size="sm">Filter</rfg-button>
      <div style="font-family: var(--font-sans); font-size: 0.875rem; min-width: 12rem;">
        <p style="margin: 0 0 0.5rem; font-weight: 600;">Filter by status</p>
        <label style="display: block; margin-bottom: 0.25rem;"><input type="checkbox" /> Active</label>
        <label style="display: block;"><input type="checkbox" /> Archived</label>
      </div>
    </rfg-popover>
  `,
};

export const Default = {};

export const NearViewportEdge = {
  name: "Near the viewport edge",
  parameters: {
    docs: {
      description: {
        story: "A trigger at the right edge of the screen. The panel is wider than the trigger and starts at its left, so it would run off the screen; it shifts to stay fully visible.",
      },
    },
  },
  render: () => html`
    <div style="display: flex; justify-content: flex-end; padding-right: 1rem;">
      <rfg-popover label="Account menu" placement="bottom-start">
        <rfg-button slot="trigger" variant="secondary" size="sm">Account</rfg-button>
        <div style="font-family: var(--font-sans); font-size: 0.875rem; min-width: 14rem;">
          Maya Chen<br />maya.chen@example.org
        </div>
      </rfg-popover>
    </div>
  `,
};

export const LargerThanASmallScreen = {
  name: "Larger than a small screen",
  parameters: {
    docs: {
      description: {
        story: "A panel 30rem wide and about 43rem tall. On a 320 by 640 screen the panel is held to the screen's size and scrolls inside its own box, so the Apply button at the bottom can still be reached (RSP-009).",
      },
    },
  },
  render: () => html`
    <rfg-popover label="Many filters" placement="bottom-start">
      <rfg-button slot="trigger" variant="secondary" size="sm">Many filters</rfg-button>
      <div style="font-family: var(--font-sans); font-size: 0.875rem; width: 30rem; max-width: 100%;">
        ${Array.from({ length: 13 }, (_, i) => html`<div style="height: 3rem;">Filter ${i + 1}</div>`)}
        <rfg-button variant="primary" size="sm">Apply</rfg-button>
      </div>
    </rfg-popover>
  `,
};
