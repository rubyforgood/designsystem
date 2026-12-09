// Behavior checks for the "Forms and validation" patterns (PAT-001 to PAT-006), run against the reference
// story in components/patterns/form-validation.stories.js. Each `run` drives the page with real clicks and
// typing and returns [{ name, ok, detail }]. See ../component-behavior-audit.js.
//
// What a pass means: the reference does what the rule says. It does not mean your pages do; the rules'
// manual procedures and the form-validation audit cover those.

const ID = "patterns-form-validation--default";

async function fresh(page) {
  await page.reload({ waitUntil: "load" });
  await page.waitForSelector(".pattern-form rfg-field input");
  await page.waitForTimeout(200);
}

const responses = (page) => page.evaluate(() => Number(document.querySelector(".pattern-form").dataset.responses || 0));

// Every element with role=alert, looking inside the shadow roots of this system's components.
const alerts = (page) =>
  page.evaluate(() => {
    const found = [];
    for (const host of document.querySelectorAll("rfg-error-summary, rfg-flash-message")) {
      for (const el of host.shadowRoot.querySelectorAll('[role="alert"]')) {
        // The words are slotted, so they are the host's own text, not the shadow root's.
        if (el.checkVisibility() && (el.textContent.trim() || host.textContent.trim())) found.push(host.tagName.toLowerCase());
      }
    }
    return found;
  });

const state = (page) =>
  page.evaluate(() => {
    const fields = [...document.querySelectorAll(".pattern-form rfg-field")];
    return {
      summary: !!document.querySelector(".pattern-form rfg-error-summary"),
      flash: !!document.querySelector(".pattern-form rfg-flash-message"),
      values: fields.map((f) => f.querySelector("input").value),
      errors: fields.map((f) => !!f.error),
      required: fields.map((f) => !!f.required),
    };
  });

const submitEmpty = async (page) => {
  await fresh(page);
  const out = [];
  const noValidate = await page.evaluate(() => document.querySelector(".pattern-form form").noValidate);
  await page.click(".pattern-form rfg-button");
  await page.waitForTimeout(300);
  const reached = await responses(page);
  // CHECK form-novalidate
  out.push({ name: "an empty submit reaches the page, not the browser's own message", ok: reached === 1, detail: `responses=${reached}` });
  // CHECK form-novalidate
  out.push({ name: "the form carries novalidate", ok: noValidate === true, detail: `noValidate=${noValidate}` });

  const s = await state(page);
  const marked = s.required.filter(Boolean).length;
  const refused = s.required.filter((r, i) => r && s.errors[i]).length;
  // CHECK form-required-enforced
  out.push({ name: "every field marked required is refused when it is empty", ok: marked > 0 && refused === marked, detail: `marked=${marked} refused=${refused}` });
  return out;
};

const onSubmitOnly = async (page) => {
  await fresh(page);
  const out = [];
  await page.focus("#pf-name");
  await page.keyboard.press("Tab");
  await page.waitForTimeout(300);
  const left = await state(page);
  // CHECK form-validates-on-submit
  out.push({ name: "leaving an empty required field shows no error", ok: !left.errors.some(Boolean) && !left.summary, detail: `errors=${left.errors} summary=${left.summary}` });
  await page.click(".pattern-form rfg-button");
  await page.waitForTimeout(300);
  const sent = await state(page);
  // CHECK form-validates-on-submit
  out.push({ name: "submitting shows the errors", ok: sent.errors.some(Boolean) && sent.summary, detail: `errors=${sent.errors} summary=${sent.summary}` });
  return out;
};

const keepsAnswers = async (page) => {
  await fresh(page);
  await page.fill("#pf-name", "Site redesign");
  await page.fill("#pf-notes", "Phase one");
  await page.click(".pattern-form rfg-button");
  await page.waitForTimeout(300);
  const s = await state(page);
  // CHECK form-keeps-answers
  return [
    { name: "after a failed submit the person's answers are still in the form", ok: s.values[0] === "Site redesign" && s.values[2] === "Phase one", detail: `values=${JSON.stringify(s.values)}` },
    { name: "after a failed submit only the field that failed is flagged", ok: s.errors[0] === false && s.errors[1] === true && s.errors[2] === false, detail: `errors=${s.errors}` },
  ];
};

const oneAlert = async (page) => {
  await fresh(page);
  const out = [];
  await page.click(".pattern-form rfg-button");
  await page.waitForTimeout(300);
  const invalid = await alerts(page);
  // CHECK form-one-alert
  out.push({ name: "a failure in a field is announced once, by the summary", ok: invalid.length === 1 && invalid[0] === "rfg-error-summary", detail: `alerts=${invalid}` });
  await fresh(page);
  await page.fill("#pf-name", "Broken");
  await page.fill("#pf-due", "Friday");
  await page.click(".pattern-form rfg-button");
  await page.waitForTimeout(300);
  const failed = await alerts(page);
  const s = await state(page);
  // CHECK form-one-alert
  out.push({ name: "a failure that is not about a field is announced once, by a message bar with no summary", ok: failed.length === 1 && failed[0] === "rfg-flash-message" && !s.summary, detail: `alerts=${failed} summary=${s.summary}` });
  return out;
};

module.exports = [
  { id: ID, tag: "rfg-field", run: submitEmpty },
  { id: ID, tag: "rfg-field", run: onSubmitOnly },
  { id: ID, tag: "rfg-field", run: keepsAnswers },
  { id: ID, tag: "rfg-field", run: oneAlert },
];
