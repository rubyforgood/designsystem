import { html } from "lit";
import "./callout.js";

export default {
  title: "Components/Callout",
  component: "rfg-callout",
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component: [
          "A notice about how things stand on this page or record, such as a warning that an action is final. It shows on every visit for as long as the condition holds.",
          "",
          "**When to use**",
          "- A lasting condition the reader should know about before acting, like an archived project or an irreversible step.",
          "- Place it with what it's about. A callout about the whole page goes at the top, before the content. A callout about one section sits with that section.",
          "",
          "**When not to use**",
          "- For a one-time confirmation after an action (\"Saved\"). Use Flash message instead.",
          "- For an empty list. Use Empty state instead.",
          "",
          "**Accessibility**",
          "- A callout has no live-region role by default: it is normally on the page when it loads, and the alert role is for content that appears after load.",
          "- For a callout you insert after the page has loaded, set `role=\"status\"` (announced politely) or `role=\"alert\"` (announced right away; use sparingly).",
          "- It never dismisses itself. The callout sets no margin, so you control its spacing.",
          "",
          "[Full guidelines in the spec](https://github.com/rubyforgood/designsystem/blob/main/spec/components.md#callout-and-flash-message)",
        ].join("\n"),
      },
    },
  },
  render: (args) => html`
    <rfg-callout tone=${args.tone} heading=${args.heading || undefined}>${args.body}</rfg-callout>
  `,
  argTypes: {
    tone: {
      control: "select",
      options: ["info", "success", "warning", "danger"],
      description: "Sets the color. It does not set the ARIA role: a callout has none unless you set `role`.",
    },
    heading: { control: "text" },
    body: { control: "text" },
  },
  args: { tone: "warning", heading: "This cannot be undone.", body: "Deleting this project also deletes its tasks and documents." },
};

export const Warning = {};
export const Info = { args: { tone: "info", heading: "", body: "This project is shared with the Northwind workspace." } };
export const Success = { args: { tone: "success", heading: "", body: "All tasks in this project are complete." } };
export const Danger = { args: { tone: "danger", heading: "This project is archived." } };

export const Announced = {
  name: "Inserted after load",
  parameters: {
    docs: {
      description: {
        story: "A callout your code inserts after the page has loaded sets `role=\"alert\"` (or `\"status\"`) so screen readers announce it. One that is on the page at load needs no role.",
      },
    },
  },
  render: () => html`<rfg-callout tone="warning" role="alert">This project was archived while you were viewing it.</rfg-callout>`,
};
