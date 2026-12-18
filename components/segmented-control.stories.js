import { html } from "lit";
import "./segmented-control.js";

export default {
  title: "Components/Segmented control",
  component: "rfg-segmented-control",
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component: [
          "A connected row of buttons that switches between a few views of the same data, in place. For example, a calendar shown by month or by week.",
          "",
          "**When to use**",
          "- Two to a few views of the same content, where the person flips between them and stays on the page.",
          "- Each group answers one question. If you need to choose both a time range and a layout, use two controls, not one row of mixed options.",
          "",
          "**When not to use**",
          "- To move between different screens or sections. Use Page tabs instead.",
          "- To swap between different panels of content. Use Tabs instead.",
          "- To pick a value a form submits later. Use real radio buttons inside the form instead.",
          "",
          "**Accessibility**",
          "- The row is a radio group (`role=\"radiogroup\"`) of real buttons with `role=\"radio\"` and `aria-checked`. The checked segment is the one Tab stop; the arrow keys move to the next or previous segment and check it, wrapping at the ends.",
          "- Give the group a `label` that names what it switches (\"Calendar range\").",
          "- The control fires `rfg-change`. Store the choice in the URL (a query parameter) so the view can be linked to and bookmarked.",
          "",
          "[Full guidelines in the spec](https://github.com/rubyforgood/designsystem/blob/main/spec/components.md#segmented-control)",
        ].join("\n"),
      },
    },
  },
  render: () => html`
    <rfg-segmented-control label="Calendar range" value="month">
      <button type="button" value="month">Month</button>
      <button type="button" value="week">Week</button>
    </rfg-segmented-control>
  `,
};

export const Default = {};

export const ThreeSegments = {
  name: "Three segments",
  render: () => html`
    <rfg-segmented-control label="Calendar layout" value="grid">
      <button type="button" value="grid">Grid</button>
      <button type="button" value="list">List</button>
      <button type="button" value="agenda">Agenda</button>
    </rfg-segmented-control>
  `,
};

export const NoInitialValue = {
  name: "No initial value",
  parameters: {
    docs: {
      description: {
        story: "When no `value` is set, the first segment is selected.",
      },
    },
  },
  render: () => html`
    <rfg-segmented-control label="Calendar range">
      <button type="button" value="month">Month</button>
      <button type="button" value="week">Week</button>
    </rfg-segmented-control>
  `,
};

export const WithADisabledSegment = {
  name: "With a disabled segment",
  parameters: { docs: { description: { story: "A `disabled` segment `<button>` is drawn with a muted label and a not-allowed cursor, and does not take the neutral fill (that fill means the segment is checked). The arrow keys skip it, as they skip a native disabled radio, and a click does nothing." } } },
  render: () => html`
    <rfg-segmented-control label="Calendar layout" value="grid">
      <button type="button" value="grid">Grid</button>
      <button type="button" value="list" disabled>List</button>
      <button type="button" value="agenda">Agenda</button>
    </rfg-segmented-control>
  `,
};
