# Patterns

Rules for how the parts fit together on a page: a form that fails and recovers, a table with its filters, the
shell around them. Rule IDs are `PAT-nnn`; see [how a rule is written](README.md). A component rule says what
one part must do ([Components](components.md)); a pattern rule says what a page built from them must do.

**How a pattern rule is checked.** Where a pattern can be built from the shipped components, a reference story
in `components/patterns/` builds it and a behavior check drives it with real clicks and typing, with a mutant
that breaks it (see [`component-mutants.js`](../bin/design/adapters/storybook/component-mutants.js)). A green
check proves the reference does what the rule says; it does not prove your own pages do. For that the rule
also names an audit that runs against your app (with fixture pages and a mutant that show it can fail), or a
manual procedure, run on your pages and recorded in your own decisions log.

## Forms and validation

How a form tells people what went wrong. The pieces are [Field](components.md#field) (one message beside each
field) and [Error summary](components.md#error-summary) (all of them in one place); this section is how they
behave together. Reference: `Patterns/Form validation` in Storybook.

### PAT-001 · The server decides what is valid, and the browser's own messages are off

**Rule.** Every submitted value is validated on the server. The form turns off the browser's own validation
messages (`novalidate`), so the page shows one set of messages in one style. A control's required state is still
in code ([CMP-067](components.md#cmp-067--a-required-field-is-marked-to-the-eye-and-in-code)). Checks in the
browser are added only where research shows people need them.
**Why.** GOV.UK: "You’ll always need to carry out server side validation, even if you use client side
validation", "Only add client side validation if you find a user need for it", and "To turn off HTML5
validation, add ‘novalidate’ to your form tags." Its reasons are that the style, placement and content of the
browser's messages "cannot be made consistent" with the system, and that the system's own error components are
known to be accessible. A control the browser has stopped never reaches the server, so a form whose server
rules differ from the browser's shows two sets of messages or only the weaker one.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/form-validation.js#form-novalidate`
- audit: `form-flow-audit.js#form-novalidate`
- manual: [procedure](manual-checks.md#pat-001)
**Decide.** Whether any field gets a check in the browser, and the research that says it should.
**Default.** `<form novalidate>`. A field built with `<rfg-field required>` carries `aria-required` and a marker,
and a native `required` attribute does no harm while `novalidate` is on.
**Refs.** [GOV.UK Design System, Validation pattern](https://design-system.service.gov.uk/patterns/validation/); [WHATWG HTML, the form element](https://html.spec.whatwg.org/multipage/forms.html#the-form-element).
**Status.** Beta.
**Evidence.** GOV.UK also says "Do not add ‘required’ to your input fields", and gives no reason for that
sentence beyond its case against the browser's messages in general; its Research section says it would like
to know "whether not adding ‘required‘ to form fields causes problems for screen reader users". This system keeps
the required state in code, because [WCAG 3.3.2](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions.html)
asks for it to be identified and `aria-required` raises no browser message. GOV.UK's position is untested by its
own account; this one has not been tested with a screen reader either.

### PAT-002 · Errors appear when the person submits, not when they leave a field

**Rule.** A form validates when the person tries to move on, by submitting it. Leaving a field, or typing in it,
does not raise an error.
**Why.** GOV.UK: "Do not validate when the user moves away from a field", and "avoid validating the information
in a field before the user has finished entering it". Its one stated exception is research showing that checking
early "solves more problems for users than it causes", such as a character count that warns when the limit is
passed. An error raised on leaving a field tells someone off for a field they have only passed through.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/form-validation.js#form-validates-on-submit`
- audit: `form-flow-audit.js#errors-wait-for-submit`
- manual: [procedure](manual-checks.md#pat-002)
**Decide.** Any field where checking early is shown to help, and what it does. A live count of what is left
is not an error; it is the exception GOV.UK itself gives.
**Default.** Errors are set by the response to a submit. [CMP-068](components.md#cmp-068--an-error-is-text-tied-to-its-field-and-the-field-says-it-is-invalid) leaves the timing to the host; this is the default.
**Refs.** [GOV.UK Design System, Validation pattern](https://design-system.service.gov.uk/patterns/validation/).
**Status.** Beta.
**Evidence.** One published source states this. Other guidance recommends checking some fields as people leave
them, so the rule is the default and not a prohibition.

### PAT-003 · A failed submit shows the form again with the person's answers in it

**Rule.** When a submit fails, the page comes back with every value the person entered still in its field,
including values that were wrong. Nothing they typed is lost.
**Why.** GOV.UK: "show them the page again, with the form fields as the user filled them in". NN/g: "Preserve
the user's input", so people "correct errors by editing their original action instead of starting over", and
shows the original text "even if it does not match the requirements for that field".
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/form-validation.js#form-keeps-answers`
- audit: `form-flow-audit.js#values-kept`
- manual: [procedure](manual-checks.md#pat-003)
**Decide.** Nothing: holds as written. A field that must not be echoed, such as a password, is the one exception,
and says so on the page.
**Default.** The response is built from the submitted values, not from a fresh record.
**Refs.** [GOV.UK Design System, Validation pattern](https://design-system.service.gov.uk/patterns/validation/); [Nielsen Norman Group, Error-Message Guidelines](https://www.nngroup.com/articles/error-message-guidelines/).
**Status.** Stable.

### PAT-004 · A failure is announced once

**Rule.** A failure in a field is announced by the error summary, and by nothing else that interrupts. A failure
that is not about a field, such as the service being down, is announced by a message bar and has no summary. The
same failure never raises both.
**Why.** Each of the two is an alert, and a screen reader announces each one. When both fire they can describe the
same event in different words, and the person hears it twice. WCAG 4.1.3 asks that status messages, including
"the existence of errors", be available to assistive technology without moving focus; one mechanism does that.
GOV.UK: "Always show an error summary when there is a validation error, even if there’s only one."
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/form-validation.js#form-one-alert`
- audit: `form-flow-audit.js#one-alert`
- manual: [procedure](manual-checks.md#pat-004)
**Decide.** Nothing: holds as written.
**Default.** `<rfg-error-summary>` for a validation failure and `<rfg-flash-message tone="danger">` for any other.
**Refs.** [WCAG 2.2, Understanding 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html); [GOV.UK Design System, Error summary](https://design-system.service.gov.uk/components/error-summary/).
**Status.** Experimental.
**Evidence.** No source states "one announcement per failure". The rule is reasoning from how alerts are
announced. The audit counts alert regions, which is the structure; whether a screen reader reads one twice is
the manual procedure, and is not tested here.

### PAT-005 · A failure the person can fix shows the form; one they cannot goes where they can act

**Rule.** A failure the person can fix by changing what they entered shows the form again
([PAT-003](#pat-003--a-failed-submit-shows-the-form-again-with-the-persons-answers-in-it)). A failure that nothing
they resubmit could fix, because the record is already gone, already done, or claimed by someone else, sends them
to a page that shows the real state, never back to a form that can only fail again.
**Why.** A form that can no longer succeed discards what was typed and asks again, forever. NN/g's guideline is
that people should be helped to "recognize, diagnose, and recover from errors"; the state failure has no recovery
inside the form.
**Verify.**
- manual: [procedure](manual-checks.md#pat-005)
**Decide.** Which page each state failure goes to.
**Default.** The record's own page, or its list when there is no record to show.
**Refs.** [Nielsen Norman Group, Error-Message Guidelines](https://www.nngroup.com/articles/error-message-guidelines/).
**Status.** Experimental.
**Evidence.** Generalized from one application's practice; no published source states the split. Listed in
[weak-rules.md](../docs/portability/weak-rules.md).

### PAT-006 · A required marker is a promise the form keeps

**Rule.** A field marked required, visibly or in code, is refused when it is empty. A form never marks a field
required and then accepts it blank.
**Why.** [CMP-067](components.md#cmp-067--a-required-field-is-marked-to-the-eye-and-in-code) puts the mark where
people and assistive technology read it, and WCAG 4.1.2 asks that a control's state be accurate. A mark with no
rule behind it states something false, and teaches people to ignore the marks on the rest of the form.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/form-validation.js#form-required-enforced`
- audit: `form-flow-audit.js#required-enforced`
- manual: [procedure](manual-checks.md#pat-006)
**Decide.** Nothing: holds as written. A field that is required only when another answer says so is marked in
words, as [CMP-060](components.md#cmp-060--a-conditional-field-is-shown-only-while-its-answer-is-chosen) shows it only while it applies.
**Default.** The same list drives the marker and the server's rule.
**Refs.** WCAG 3.3.2, 4.1.2.
**Status.** Experimental.
**Evidence.** No source states this; it follows from the two criteria. A mark and a rule that come from one list
cannot disagree.
