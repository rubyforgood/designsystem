import { html } from "lit";
import "./page-tabs.js";

export default {
  title: "Components/Page tabs",
  component: "rfg-page-tabs",
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component: [
          "Page tabs are a row of links styled as tabs. Each tab is its own page with its own URL. Use them to move between sections of one area, such as a project's overview, tasks and settings.",
          "",
          "**When to use**",
          "- When each tab is a separate page that people may want to link to, bookmark, or reach with the browser's back button.",
          "- When a tab needs its own page-level actions.",
          "",
          "**When not to use**",
          "- When the content swaps in place on the same page, use Tabs instead. Tabs uses the ARIA tab pattern. Page tabs must not, because a tab that loads a new page breaks that pattern's promise to screen reader users.",
          "",
          "**Accessibility**",
          "- Renders a `<nav>` of ordinary links. Tab moves between them, as with any links. There are no arrow-key shortcuts.",
          "- Set `aria-current=\"page\"` on the link for the current page. The component can't know the current URL.",
          "- Set `label` to name the navigation landmark. It defaults to \"Page sections\".",
          "",
          "[Full guidelines in the spec](https://github.com/rubyforgood/designsystem/blob/main/spec/components.md#tabs)",
        ].join("\n"),
      },
    },
  },
  render: () => html`
    <rfg-page-tabs label="Website redesign sections">
      <a href="#overview" aria-current="page">Overview</a>
      <a href="#tasks">Tasks</a>
      <a href="#documents">Documents</a>
      <a href="#members">Team members</a>
      <a href="#settings">Settings</a>
    </rfg-page-tabs>
  `,
};

export const Default = {};

// A page with a CSS reset, like Tailwind's preflight. The page's own rules beat ::slotted, so
// before v0.1.8 the tabs lost their padding, color and underline here (seen in SkillRx's Jobs).
export const UnderACssReset = {
  name: "Under a CSS reset",
  render: () => html`
    <style>
      *, ::before, ::after { margin: 0; padding: 0; border: 0 solid; }
      a { color: inherit; text-decoration: inherit; }
    </style>
    <rfg-page-tabs label="Website redesign sections">
      <a href="#overview" aria-current="page">Overview</a>
      <a href="#tasks">Tasks</a>
      <a href="#documents">Documents</a>
    </rfg-page-tabs>
  `,
};
