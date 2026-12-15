import { html, render, nothing } from "lit";
import "../field.js";
import "../error-summary.js";
import "../flash-message.js";
import "../button.js";

// The reference for the "Forms and validation" patterns (PAT-001 to PAT-006). Its `respond()` stands in for
// a server: it gets what was submitted and sends the whole page back, built again from nothing, the way a
// page reload does. The behavior checks drive it with real clicks and typing. A green check proves that this
// reference does what the rule says; it does not prove that your own pages do, which is what the rules'
// manual procedures and the form-validation audit are for.
export default {
  title: "Patterns/Form validation",
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component: [
          "How a form tells people what went wrong, built from Field, Error summary, Flash message and Button.",
          "",
          "**What it shows**",
          "- The browser's own validation messages are off (`novalidate`), so the page shows one set of messages.",
          "- Errors appear when the form is submitted, not when a field is left.",
          "- A failed submit shows the form again with what the person typed still in it.",
          "- A mistake in a field gets the error summary and a message beside the field. A failure that is not about a field, such as the service being down, gets a flash message instead. Never both.",
          "",
          "Submit it empty to see the first. Type `Broken` as the project name to see the second.",
        ].join("\n"),
      },
    },
  },
};

const FIELDS = [
  { id: "pf-name", name: "name", label: "Project name", required: true, message: "Enter a project name" },
  { id: "pf-due", name: "due", label: "Due date", required: true, message: "Enter a due date" },
  { id: "pf-notes", name: "notes", label: "Notes", optional: true },
];

// The server's answer to a submit: what the person sent, what was wrong with it, and whether something
// other than their input failed.
function respond(host, values) {
  const errors = FIELDS.filter((f) => f.required && !(values[f.name] || "").trim());
  const serviceFailed = !errors.length && values.name === "Broken";
  const state = { values, errors, flash: serviceFailed ? "We could not save this project. Try again in a few minutes." : null };
  render(nothing, host);
  render(page(state, host), host);
  const summary = host.querySelector("rfg-error-summary");
  if (summary) summary.updateComplete.then(() => summary.focus());
  host.dataset.responses = String(Number(host.dataset.responses || 0) + 1);
}

function submit(e) {
  e.preventDefault();
  const form = e.currentTarget;
  const host = form.parentElement;
  respond(host, Object.fromEntries(new FormData(form)));
}

const page = (state) => html`
  ${state.flash ? html`<rfg-flash-message tone="danger">${state.flash}</rfg-flash-message>` : nothing}
  ${state.errors.length
    ? html`<rfg-error-summary>
        <ul>
          ${state.errors.map((f) => html`<li><a href="#${f.id}">${f.message}</a></li>`)}
        </ul>
      </rfg-error-summary>`
    : nothing}
  <form novalidate method="post" style="display: grid; gap: var(--spacing-field-gap);" @submit=${submit}>
    ${FIELDS.map((f) => {
      const error = state.errors.find((e) => e.id === f.id);
      return html`<rfg-field label=${f.label} ?required=${f.required} ?optional=${f.optional} error=${error ? error.message : ""}>
        <input id=${f.id} name=${f.name} type="text" ?required=${f.required} .value=${state.values[f.name] || ""} />
      </rfg-field>`;
    })}
    <rfg-button type="submit" style="justify-self: start;">Save</rfg-button>
  </form>
`;

export const Default = {
  render: () => {
    const host = document.createElement("div");
    host.style.maxWidth = "24rem";
    host.className = "pattern-form";
    render(page({ values: {}, errors: [], flash: null }), host);
    return host;
  },
};
