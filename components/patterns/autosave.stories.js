import { html, render, nothing } from "lit";
import "../field.js";
import "../button.js";

// The reference for the "Saving" patterns (PAT-014 to PAT-020). `serverSave()` stands in for a server: it takes
// as long as the host's `data-latency` says, fails when the project name is "Broken", and counts what it was
// sent in `data-saves` and `data-last-saved`. The behavior checks drive the form with real typing and Tab. A
// green check proves that this reference does what the rule says; it does not prove that your own form does,
// which is what the rules' manual procedures are for.
export default {
  title: "Patterns/Autosave",
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component: [
          "A form that saves itself, built from Field and Button.",
          "",
          "**What it shows**",
          "- There is no Save button and no \"unsaved changes\" warning: the form saves by itself and never holds anything unsaved for long.",
          "- A field is saved when it is left. A timer saves a field that is never left, such as when the person stops typing and closes the tab.",
          "- One listener on the form sends the whole form each time, not the field that changed.",
          "- A status line says when everything is saved. It says nothing while the person types, and \"Saving…\" appears only when a save is slow.",
          "- A save that fails says so in an alert, keeps what was typed and offers to try again. Type `Broken` as the project name to see it.",
          "- The total is recalculated in place while a number is being typed: the cursor and the focus stay where they are.",
        ].join("\n"),
      },
    },
  },
};

// A save slower than this shows "Saving…"; a faster one shows nothing, so a quick save never flickers a message.
// One second is Nielsen's limit for keeping the flow of thought unbroken.
const SAVING_AFTER = 1000;
// A field that is never left is saved this long after the last keystroke.
const BACKSTOP = 2000;

// The server's side: how long it takes, and whether it accepts what it was sent.
function serverSave(host, values) {
  host.dataset.saves = String(Number(host.dataset.saves || 0) + 1);
  host.dataset.lastSaved = JSON.stringify(values);
  return new Promise((resolve) => setTimeout(() => resolve(values.name !== "Broken"), Number(host.dataset.latency || 80)));
}

const total = (host) => {
  const n = (id) => Number(host.querySelector(id)?.value) || 0;
  return n("#as-a") + n("#as-b");
};

function create() {
  const host = document.createElement("div");
  host.className = "pattern-autosave";
  host.style.maxWidth = "24rem";
  host.dataset.saves = "0";

  const s = { dirty: false, showSaving: false, saved: false, failed: false };
  let timer;
  let savingTimer;
  let inflight = false;
  let again = false;

  const values = () => Object.fromEntries(new FormData(host.querySelector("form")));
  const draw = () => render(template(), host);

  async function save() {
    clearTimeout(timer);
    if (!s.dirty && !s.failed) return;
    if (inflight) { again = true; return; }
    inflight = true;
    s.dirty = false;
    savingTimer = setTimeout(() => { s.showSaving = true; draw(); }, SAVING_AFTER);
    const ok = await serverSave(host, values());
    clearTimeout(savingTimer);
    s.showSaving = false;
    inflight = false;
    if (ok) { s.saved = true; s.failed = false; } else { s.saved = false; s.failed = true; s.dirty = true; }
    draw();
    if (again) { again = false; save(); }
  }

  // One listener for the form, not one per field.
  const onInput = () => {
    s.dirty = true;
    // The status never claims "saved" over text that has not been sent.
    if (s.saved) s.saved = false;
    clearTimeout(timer);
    timer = setTimeout(save, BACKSTOP);
    draw();
  };

  const template = () => html`
    ${s.failed
      ? html`<div role="alert" class="failure">
          Not saved. What you typed is still on this page.
          <rfg-button variant="secondary" @click=${() => save()}>Try again</rfg-button>
        </div>`
      : nothing}
    <form novalidate style="display: grid; gap: var(--spacing-field-gap);" @input=${onInput} @focusout=${() => save()}>
      <rfg-field label="Project name"><input id="as-name" name="name" type="text" autocomplete="off" /></rfg-field>
      <rfg-field label="Donated"><input id="as-a" name="a" type="text" inputmode="numeric" autocomplete="off" /></rfg-field>
      <rfg-field label="Purchased"><input id="as-b" name="b" type="text" inputmode="numeric" autocomplete="off" /></rfg-field>
      <p>Items in all: <output id="as-total" for="as-a as-b">${total(host)}</output></p>
    </form>
    <p role="status" class="status">${s.showSaving ? "Saving…" : s.saved ? "All changes saved" : ""}</p>
  `;

  draw();
  return host;
}

export const Default = { render: create };
