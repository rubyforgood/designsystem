import { html } from "lit";
import "./error-summary.js";
import "./field.js";

export default {
  title: "Components/Error summary",
  component: "rfg-error-summary",
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component: [
          "A box at the top of a form that lists every field that failed validation, in one place.",
          "",
          "**When to use**",
          "- Above a form, after a submission fails validation.",
          "- Together with Field, which shows each message again next to its own field. Show it even when there is only one error.",
          "",
          "**When not to use**",
          "- For a single field's error on its own, use Field's `error`.",
          "- For a one-time result of an action that isn't a form error, use Flash message.",
          "",
          "**Accessibility**",
          "- It has `role=\"alert\"`, so a summary inserted after a failed submit is announced.",
          "- Move keyboard focus to it after a failed submit: call `focus()`, or put the `autofocus` attribute on it when the page reloads with errors.",
          "- Each message is a link to its field. Write it as `<a href=\"#field-id\">`, to the first field with a problem if the answer has several.",
          "- Use the same words as the message beside the field.",
          "- You provide the messages as a list (`<ul>` of `<li>`). Write each one so it names the field and says what to fix.",
          "",
          "[Full guidelines in design.md](https://github.com/rubyforgood/designsystem/blob/main/design.md#forms-required-fields-and-validation-errors)",
        ].join("\n"),
      },
    },
  },
  render: () => html`
    <rfg-error-summary heading="There is a problem">
      <ul>
        <li><a href="#project-name">Enter a project name</a></li>
        <li><a href="#due-date">Enter a due date</a></li>
      </ul>
    </rfg-error-summary>
    <form novalidate style="margin-top: 1rem; max-width: 24rem;">
      <rfg-field label="Project name" required error="Enter a project name"><input id="project-name" type="text" /></rfg-field>
      <rfg-field label="Due date" required error="Enter a due date"><input id="due-date" type="text" /></rfg-field>
    </form>
  `,
};

export const Default = {};

export const SingleError = {
  name: "Single error",
  render: () => html`
    <rfg-error-summary>
      <ul>
        <li><a href="#budget">Enter a budget greater than 0</a></li>
      </ul>
    </rfg-error-summary>
    <form novalidate style="margin-top: 1rem; max-width: 24rem;">
      <rfg-field label="Budget" required error="Enter a budget greater than 0"><input id="budget" type="text" /></rfg-field>
    </form>
  `,
};

export const FocusedOnArrival = {
  name: "Focused on arrival",
  parameters: {
    docs: {
      description: {
        story: "With the `autofocus` attribute the summary takes keyboard focus as soon as it renders, for a page that reloaded after a failed submit.",
      },
    },
  },
  render: () => html`
    <rfg-error-summary autofocus>
      <ul>
        <li><a href="#email">Enter an email address in the correct format</a></li>
      </ul>
    </rfg-error-summary>
    <form novalidate style="margin-top: 1rem; max-width: 24rem;">
      <rfg-field label="Email" required error="Enter an email address in the correct format"><input id="email" type="email" /></rfg-field>
    </form>
  `,
};
