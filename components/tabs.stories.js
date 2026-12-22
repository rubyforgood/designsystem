import { html } from "lit";
import "./tabs.js";

export default {
  title: "Components/Tabs (panel)",
  component: "rfg-tabs",
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component: [
          "A row of tabs that swaps between panels of content on the same page. The URL doesn't change.",
          "",
          "**When to use**",
          "- Related content about one thing, split into a few panels the reader moves between, like a project's details, tasks and history.",
          "",
          "**When not to use**",
          "- When each tab is its own page with its own URL, or needs its own page-level action. Use Page tabs instead.",
          "- To switch between views of the same data, like month or week. Use Segmented control instead.",
          "",
          "**Accessibility**",
          "- Uses the ARIA tabs pattern: a `tablist` of `tab`s, each linked to its panel.",
          "- Only the selected tab is a Tab stop. Left and Right arrow keys move between tabs and select them. Home and End jump to the first and last tab.",
          "- Give the tab set a `label`, and each `<rfg-tab-panel>` a `label` for its tab.",
          "- Keep the tab strip in the same place on every tab. Put per-tab controls inside the panel.",
          "",
          "[Full guidelines in the spec](https://github.com/rubyforgood/designsystem/blob/main/spec/components.md#tabs)",
        ].join("\n"),
      },
    },
  },
  render: () => html`
    <rfg-tabs label="Project views">
      <rfg-tab-panel label="Details">
        <p style="font-family: var(--font-sans); font-size: 0.875rem; margin: 0;">
          Website redesign. Owner: Maya Chen. Status: Active.
        </p>
      </rfg-tab-panel>
      <rfg-tab-panel label="Tasks">
        <p style="font-family: var(--font-sans); font-size: 0.875rem; margin: 0;">
          12 open tasks, 30 completed.
        </p>
      </rfg-tab-panel>
      <rfg-tab-panel label="History">
        <p style="font-family: var(--font-sans); font-size: 0.875rem; margin: 0;">Created by Sam Rivera on March 3, 2026.</p>
      </rfg-tab-panel>
    </rfg-tabs>
  `,
};

export const Default = {};

export const WithADisabledTab = {
  name: "With a disabled tab",
  parameters: { docs: { description: { story: "Add `disabled` to a `<rfg-tab-panel>` to draw its tab as disabled, with the same neutral fill and muted label a disabled button has. The arrow keys still reach it, because it is `aria-disabled` and not removed from the tab list (the ARIA Authoring Practices ask for this), but it can't be selected and has no panel to show. Say why in the panel beside it or in a hint, since a disabled tab doesn't explain itself." } } },
  render: () => html`
    <rfg-tabs label="Project views">
      <rfg-tab-panel label="Details">
        <p style="font-family: var(--font-sans); font-size: 0.875rem; margin: 0;">Website redesign. Owner: Maya Chen. Status: Active.</p>
      </rfg-tab-panel>
      <rfg-tab-panel label="Tasks">
        <p style="font-family: var(--font-sans); font-size: 0.875rem; margin: 0;">12 open tasks, 30 completed.</p>
      </rfg-tab-panel>
      <rfg-tab-panel label="History" disabled>
        <p style="font-family: var(--font-sans); font-size: 0.875rem; margin: 0;">Not shown while the tab is disabled.</p>
      </rfg-tab-panel>
    </rfg-tabs>
  `,
};

export const ManyTabs = {
  name: "Many tabs",
  parameters: { docs: { description: { story: "More tabs than fit on one line wrap onto the next, so the page does not scroll sideways on a phone." } } },
  render: () => html`
    <rfg-tabs label="Settings sections">
      ${["Details", "Members", "Billing", "Integrations", "Notifications", "Security", "Audit log"].map(
        (label) => html`<rfg-tab-panel label=${label}><p style="font-family: var(--font-sans); font-size: 0.875rem; margin: 0;">${label} settings.</p></rfg-tab-panel>`,
      )}
    </rfg-tabs>
  `,
};
