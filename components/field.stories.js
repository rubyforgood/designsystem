import { html } from "lit";
import "./field.js";

export default {
  title: "Components/Field",
  component: "rfg-field",
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component: [
          "Wraps your own native form control (an `<input>`, `<select>` or `<textarea>`) with a label, a required or optional marker, and an error message.",
          "",
          "**When to use**",
          "- Around every form control that needs a visible label.",
          "- Mark fields `optional` as well as `required` when a form mixes both, so no field is left ambiguous.",
          "",
          "**When not to use**",
          "- To list every error at the top of a form, use Error summary as well. It doesn't replace the message at each field.",
          "",
          "**Accessibility**",
          "- The label is connected to the control. The control gets an id if it doesn't have one.",
          "- `aria-required`, `aria-invalid` and `aria-describedby` are set on the control for you, so the required state and the error message are announced.",
          "- The required marker is shown visually and set programmatically, never only one of the two.",
          "- You provide the native control as the child, and an error message that says what to fix.",
          "",
          "[Full guidelines in the spec](https://github.com/rubyforgood/designsystem/blob/main/spec/components.md#field)",
        ].join("\n"),
      },
    },
  },
  render: (args) => html`
    <rfg-field label=${args.label} ?required=${args.required} ?optional=${args.optional} hint=${args.hint || undefined} error=${args.error || undefined}>
      <input type="text" />
    </rfg-field>
  `,
  argTypes: {
    label: { control: "text" },
    required: {
      control: "boolean",
      description: "Adds the required marker and `aria-required` on the wrapped control.",
    },
    optional: {
      control: "boolean",
      description: "Marks the field optional instead — for forms where most fields are required and marking every one would be noise.",
    },
    hint: {
      control: "text",
      description: "Hint text shown under the label and connected to the control with `aria-describedby`, before any error.",
    },
    error: {
      control: "text",
      description: "Validation error text, associated to the control via `aria-describedby` and `aria-invalid`.",
    },
  },
  args: { label: "Project name", required: false, optional: false, hint: "", error: "" },
};

export const Default = {};
export const Required = { args: { required: true } };
export const Optional = { args: { optional: true } };

export const WithError = {
  name: "With an error",
  args: { required: true, error: "Project name can't be blank" },
};

export const WithHintAndError = {
  name: "With a hint and an error",
  parameters: {
    docs: {
      description: {
        story: "A hint and an error on one field. Both are connected to the control with `aria-describedby`, hint first, and the control keeps the `aria-describedby` the page gave it (here, a note above the field).",
      },
    },
  },
  render: () => html`
    <p id="email-note" style="font-family: var(--font-sans); font-size: 0.875rem; margin: 0 0 0.75rem;">We keep email addresses private.</p>
    <rfg-field label="Email" required hint="For example, name@example.org" error="Enter an email address in the correct format">
      <input type="email" aria-describedby="email-note" />
    </rfg-field>
  `,
};

export const WithSelectControl = {
  name: "With a select",
  render: () => html`
    <rfg-field label="Office" required>
      <select>
        <option>Main office</option>
        <option>Remote</option>
      </select>
    </rfg-field>
  `,
};

export const MixedRequiredAndOptional = {
  name: "Required and optional together",
  render: () => html`
    <div style="display: flex; flex-direction: column; gap: 1rem; max-width: 20rem;">
      <rfg-field label="Project name" required><input type="text" /></rfg-field>
      <rfg-field label="Notes" optional><input type="text" /></rfg-field>
    </div>
  `,
};

export const Disabled = {
  name: "Disabled",
  parameters: { docs: { description: { story: "A disabled control is drawn like a disabled button: a flat neutral fill, a muted label and a hairline edge. It is the native `disabled` attribute, so it leaves the tab order and is not submitted. If the user needs to know why, say so in the hint." } } },
  render: () => html`
    <div style="display: grid; gap: 1rem; max-width: 26rem;">
      <rfg-field label="Project name" hint="Set when the project was created.">
        <input type="text" value="Website redesign" disabled />
      </rfg-field>
      <rfg-field label="Status">
        <select disabled>
          <option>Active</option>
        </select>
      </rfg-field>
      <rfg-field label="Notes">
        <textarea disabled>Locked while the project is archived.</textarea>
      </rfg-field>
    </div>
  `,
};

export const WithPlaceholder = {
  name: "With a placeholder",
  parameters: { docs: { description: { story: "Placeholder text is 4.5:1 (neutral-500) in every browser. Safari's own is 2.3:1. It is an example of the format, not the label: the label stays above the control." } } },
  render: () => html`
    <div style="display: grid; gap: 1rem; max-width: 26rem;">
      <rfg-field label="Search">
        <input type="search" placeholder="Title or description" />
      </rfg-field>
      <rfg-field label="Email address">
        <input type="email" placeholder="name@example.org" />
      </rfg-field>
      <rfg-field label="Notes">
        <textarea placeholder="Anything the next person should know"></textarea>
      </rfg-field>
    </div>
  `,
};

export const WithOtherDateAndTimeFields = {
  name: "With other date and time fields",
  parameters: { docs: { description: { story: "A date-and-time, a time and a month field get the same treatment as a date field: neutral-500 while empty, neutral-900 once they have a value. A week field is not covered (Safari draws it as plain text; Chromium's has a literal \"Week\" ahead of its segments)." } } },
  render: () => html`
    <div style="display: grid; gap: 1rem; max-width: 20rem;">
      <rfg-field label="Starts at"><input type="datetime-local" /></rfg-field>
      <rfg-field label="Ends at"><input type="datetime-local" value="2026-10-05T14:30" /></rfg-field>
      <rfg-field label="Doors open"><input type="time" /></rfg-field>
      <rfg-field label="Doors close"><input type="time" value="14:30" /></rfg-field>
      <rfg-field label="Billing month"><input type="month" /></rfg-field>
      <rfg-field label="Last billed"><input type="month" value="2026-10" /></rfg-field>
    </div>
  `,
};

export const WithADateField = {
  name: "With a date field",
  parameters: { docs: { description: { story: "Browsers draw an empty date field differently: Safari shows today's date in pale blue (2.54:1, hard to read) and Chromium shows `mm/dd/yyyy` in full black. Here an empty field is medium gray (neutral-500, 4.76:1) and a chosen date is near-black, so the two look different everywhere. The field marks the input with a `data-empty` attribute while it has no value. If your own script sets `.value`, also dispatch an `input` event so the mark updates." } } },
  render: () => html`
    <div style="display: grid; gap: 1rem; max-width: 20rem;">
      <rfg-field label="Start date">
        <input type="date" />
      </rfg-field>
      <rfg-field label="End date">
        <input type="date" value="2026-10-05" />
      </rfg-field>
    </div>
  `,
};
