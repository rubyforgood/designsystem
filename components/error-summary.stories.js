import { html } from "lit";
import "./error-summary.js";
import "./field.js";
import "./button.js";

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
          "[Full guidelines in the spec](https://github.com/rubyforgood/designsystem/blob/main/spec/components.md#error-summary)",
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
    <form novalidate style="margin-top: 1rem; max-width: 24rem; display: grid; gap: var(--spacing-field-gap);">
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
    <form novalidate style="margin-top: 1rem; max-width: 24rem; display: grid; gap: var(--spacing-field-gap);">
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
    <form novalidate style="margin-top: 1rem; max-width: 24rem; display: grid; gap: var(--spacing-field-gap);">
      <rfg-field label="Email" required error="Enter an email address in the correct format"><input id="email" type="email" /></rfg-field>
    </form>
  `,
};

// What a host does after a failed submit, in a few lines: mark each failing field, put the summary
// above the form, and move focus to it. The behavior check clicks Create project and follows the result.
async function showErrors(e) {
  e.preventDefault();
  const form = e.currentTarget;
  form.parentElement.querySelector("rfg-error-summary")?.remove();
  const failing = [];
  for (const field of form.querySelectorAll("rfg-field")) {
    const input = field.querySelector("input");
    const message = input.value.trim() ? "" : field.dataset.message;
    field.error = message;
    if (message) failing.push({ input, message });
  }
  if (!failing.length) return;
  const summary = document.createElement("rfg-error-summary");
  const list = document.createElement("ul");
  for (const { input, message } of failing) {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.href = `#${input.id}`;
    link.textContent = message;
    item.append(link);
    list.append(item);
  }
  summary.append(list);
  form.before(summary);
  await summary.updateComplete;
  summary.focus();
}

export const AfterASubmit = {
  name: "After a submit",
  parameters: {
    docs: {
      description: {
        story: "Press Create project with the fields empty. The summary is inserted above the form and takes focus, and each item links to its field. This is the sequence a host runs after a failed submit.",
      },
    },
  },
  render: () => html`
    <div style="max-width: 24rem;">
      <form novalidate style="display: grid; gap: var(--spacing-field-gap);" @submit=${showErrors}>
        <rfg-field label="Project name" required data-message="Enter a project name"><input id="after-name" type="text" /></rfg-field>
        <rfg-field label="Due date" required data-message="Enter a due date"><input id="after-due" type="text" /></rfg-field>
        <rfg-button type="submit" style="justify-self: start;">Create project</rfg-button>
      </form>
    </div>
  `,
};
