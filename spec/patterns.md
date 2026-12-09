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

## Form structure

How a form is put together: its groups, where its actions go, what it owns, how wide its fields are. The audit
that checks most of it is [`form-flow-audit.js`](../bin/design/README.md), which reads real pages.

### PAT-007 · A group of related controls is a fieldset with a legend

**Rule.** Radios, or checkboxes, that answer one question are one `<fieldset>` with a `<legend>` that states the
question (or an element with `role="group"` or `radiogroup` and a name). A requirement that belongs to the group,
such as "choose one" or "a phone or an email is required", is stated once, on the legend, and not copied onto each
control's label.
**Why.** GOV.UK: "Group radios together in a `<fieldset>` with a `<legend>` that describes them", a legend that is
"usually a question, like ‘Where do you live?’". A label sits beside one control; the question belongs to all of
them, and the group's name is how assistive technology connects each option to it. A requirement copied onto
every control makes each name longer and says the same thing again.
**Verify.**
- audit: `form-flow-audit.js#fieldset-legend`
- manual: [procedure](manual-checks.md#pat-007)
**Decide.** Nothing: holds as written. A single checkbox is not a group and needs no fieldset.
**Default.** A native `<fieldset>` and `<legend>`.
**Refs.** [GOV.UK Design System, Radios](https://design-system.service.gov.uk/components/radios/); WCAG 1.3.1.
**Status.** Beta.
**Evidence.** GOV.UK states the grouping and says nothing about marking a group required; that half is this
system's practice. The audit finds a group with no fieldset or group role. It does not judge whether the legend
says anything.

### PAT-008 · A form's actions come after its last field and line up with its fields

**Rule.** The controls that finish the form (save, cancel) come after the last field, as one row, lined up with the
left edge of the fields (their labels included), with the one that commits first. They belong to the form, not to
whichever section of it holds the last field: if pressing a control would be the last thing done on the page, it
is a form action.
**Why.** An eye-tracking and usability study by Luke Wroblewski with Etre, on 23 participants shown six designs,
concluded that "left-alignment of these two options is the best design choice", "especially when the form
controls above are also left aligned"; placing them on the left meant "people’s eyes had less distance to
travel", and "primary actions directly aligned with input fields tend to increase completion rates".
**Verify.**
- audit: `form-flow-audit.js#actions-after-fields`
- audit: `form-flow-audit.js#actions-aligned`
- manual: [procedure](manual-checks.md#pat-008)
**Decide.** The alignment (left is the default; a team that right-aligns its actions says so, in the adapter's
`FORM_ACTIONS_ALIGN`, and keeps one placement everywhere) and the order of the actions.
**Default.** A row below the last field, left-aligned, the commit action first.
**Refs.** [LukeW, Primary and secondary actions in web forms](https://lukew.com/ff/entry.asp?571=).
**Status.** Beta.
**Evidence.** One study. A search turned up design systems that right-align the actions; those pages could not be
read, so they are not relied on here, and the alignment stays a Decide slot. The audit checks the position, not
which action is the primary one.

### PAT-009 · Every submit control belongs to the form it submits

**Rule.** A submit control is inside the form it submits, or names it with the `form` attribute. A form holds its
fields and its submit control together, never the fields in one form and the control in another.
**Why.** HTML: a form-associated element "is, by default, associated with its nearest ancestor form element", and
"if a form-associated element is not associated with a form element, its form owner is said to be null". A submit
control with no form owner does nothing. Malformed markup can also make the parser close one form and open
another, so each half works on its own and the page looks right; no request test and no glance sees it.
**Verify.**
- audit: `form-flow-audit.js#form-owns-its-submit`
**Decide.** Nothing: holds as written.
**Default.** The submit control is the last thing inside the `<form>`.
**Refs.** [WHATWG HTML, form-associated elements](https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#form-owner).
**Status.** Beta.
**Evidence.** The first sentences are the specification's; the rule is reasoning from them. The audit looks at the
rendered page, where a `<button>` with no type outside a form is the page's own script's and is left alone.

### PAT-010 · A form is never written inside another form

**Rule.** No `<form>` appears inside another `<form>` in the page source. A control that must submit somewhere else
uses the `form` attribute to name a form that is outside.
**Why.** The HTML content model of `form` is "Flow content, but with no `form` element descendants". The parser
drops an inner form's opening tag without a word, so the inner button submits the outer form with the outer form's
action and method. It is correct in the source, shows no error, and a test that posts straight to the intended route
passes, because it skips the parser that makes the fault.
**Verify.**
- audit: `form-flow-audit.js#no-nested-form`
**Decide.** Nothing: holds as written.
**Default.** A helper that renders a whole form for one button is not placed inside another form.
**Refs.** [WHATWG HTML, the form element](https://html.spec.whatwg.org/multipage/forms.html#the-form-element).
**Status.** Stable.
**Evidence.** The audit reads the page's source text, not its DOM, because the DOM never contains the inner form;
comments and the bodies of script, style, textarea and template are skipped.

### PAT-011 · A field takes the width of its column unless its content has a known length

**Rule.** A text field fills its column by default. It is narrowed only for content of a known length, such as a
postcode or a phone number, and then to the size of that content.
**Why.** GOV.UK: "By default, the width of text inputs is fluid and will fit the full width of the container they
are placed into", and "Use fixed width inputs for content that has a specific, known length", sized so that
"postcode inputs should be postcode-sized, phone number inputs should be phone number-sized". Width tells people
how much is wanted; free text such as a name or a comment has no known length and takes its column.
**Verify.**
- manual: [procedure](manual-checks.md#pat-011)
**Decide.** Which fields have a known length, and the widths. Fixed widths are not a requirement of the rule.
**Default.** Fluid, the width of the column.
**Refs.** [GOV.UK Design System, Text input](https://design-system.service.gov.uk/components/text-input/).
**Status.** Beta.
**Evidence.** One source. Whether a narrow field standing alone reads as unfinished, and whether a fixed width fails
to line up with a fluid grid at some viewport, are design judgments this chapter has no source for, so neither is
part of the rule.

## Form inputs

How particular kinds of field are asked for. These are the cases where a browser or a phone can do the typing,
and where the wrong input type makes it harder.

### PAT-012 · Each part of the person's own address carries its autocomplete token

**Rule.** A field that collects a part of the person's own address has the matching `autocomplete` token:
`address-line1` and `address-line2` for two street lines, `street-address` for one multi-line box, `address-level2`
for the city, `address-level1` for the state or region, `postal-code` for the postal code. A one-line street box
that is the whole street address may take `address-line1` or `street-address`. A field that is entering
somebody else's address says `autocomplete="off"`, on purpose and on every part, so the omission is not read as
an oversight. Each field also has a visible label.
**Why.** WCAG 1.3.5 (AA): "The purpose of each input field collecting information about the user can be
programmatically determined", which the Understanding page says "makes filling out forms easier, especially for
people with certain cognitive disabilities". The tokens are WHATWG's, and they are not interchangeable:
`street-address` is "Street address (multiple lines, newlines preserved)", `address-line1` is "Street address (one
line per field)", `address-level1` is "The broadest administrative level in the address" and `address-level2` is
"The second administrative level, in addresses with two or more administrative levels". GOV.UK: "Use the
`autocomplete` attribute on each individual address field to help users enter their address more quickly."
**Verify.**
- audit: `address-audit.js#address-autocomplete`
- audit: `address-audit.js#address-named`
- manual: [procedure](manual-checks.md#pat-012)
**Decide.** The words for each part ("ZIP code", "Postcode"), whether a state or region is chosen from a list, and
whether an address is stored as parts or as one box. The audit takes the first two from the adapter
(`ADDRESS_LABELS`, `ADDRESS_STATE_SELECT`) and a third (`ADDRESS_PARTS_ONLY`); none is part of the rule.
**Default.** The tokens above, one field per part.
**Refs.** [WCAG 1.3.5](https://www.w3.org/WAI/WCAG22/Understanding/identify-input-purpose.html);
[WHATWG, autofill](https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#autofill);
[GOV.UK, Addresses](https://design-system.service.gov.uk/patterns/addresses/).
**Status.** Stable.
**Evidence.** The tokens and the criterion are the specifications' own. That `off` is the right declaration for
somebody else's address is reasoning: the criterion covers "information about the user", and the specification
gives `off` for a value "that will never be reused" and does not name this case. The audit finds the role of a field
from its name, so a field named for something else is not read; and it cannot tell whose address a form collects,
which is why that half is a manual procedure.

### PAT-013 · A postal code is text, never a number input

**Rule.** A postal code is `type="text"`. A code that is only digits (a US ZIP) adds `inputmode="numeric"` for the
numeric keypad; a code that can hold letters does not. It is never `type="number"`.
**Why.** GOV.UK: "Do not use `<input type="number">` unless your user research shows that there's a need for it",
because "there's a risk of users accidentally incrementing a number when they're trying to do something else" and
"if the user tries to enter something that's not a number, there's no explicit feedback about what they're doing
wrong". For a whole number it says to "set the `inputmode` attribute to `numeric`", which brings up a numeric keypad
on devices with on-screen keyboards. A postal code is an identifier: nobody adds to it or increments it.
**Verify.**
- audit: `address-audit.js#postal-not-number`
- audit: `address-audit.js#postal-inputmode`
**Decide.** Whether the code is digits only (an adapter whose postal codes hold letters exports
`ADDRESS_POSTAL_NUMERIC = false`).
**Default.** Text with `inputmode="numeric"`.
**Refs.** [GOV.UK Design System, Text input](https://design-system.service.gov.uk/components/text-input/).
**Status.** Beta.
**Evidence.** GOV.UK gives the reasons for `type="number"` and for `inputmode`; calling a postal code an
identifier is reasoning from them. Two further reasons often given, that a number input drops a leading zero and
refuses ZIP+4, were not found in a source and are not part of the rule: a browser keeps the typed string, so a lost
zero is the fault of a number column on the server, not of the input.

## Saving

A form either saves when the person asks or saves by itself. These rules are for the second, and for the rows
that many forms repeat. The reference is the [Autosave story](../components/patterns/autosave.stories.js); its
behavior checks drive it with real typing and Tab.

### PAT-014 · A form saves one way, never both

**Rule.** A form either saves automatically or saves when the person presses Save. An autosaving form has no Save
button and no "unsaved changes" warning; an explicit-save form has no autosave on any field.
**Why.** A form that does both leaves the person unable to tell, without testing it, whether leaving the page
loses what they typed. An autosaving form never holds anything unsaved for long, so there is nothing to warn about.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/autosave.js#autosave-no-save-button`
- manual: [procedure](manual-checks.md#pat-014)
**Decide.** Which of the two a form uses, and whether a long or complex entry should be explicit instead (the
Ministry of Justice's Add another pattern says to avoid it for data that is long or complex, because it is saved
only when the page is submitted).
**Default.** Explicit save. Autosave is an opt-in for a form where losing work is costly.
**Refs.** [MoJ Design System, Add another](https://design-patterns.service.justice.gov.uk/components/add-another/).
**Status.** Experimental.
**Evidence.** No source found states this rule. It is reasoning from what each mode promises. The story shows only
the autosaving half; the explicit-save half is [PAT-001](#pat-001--the-server-decides-what-is-valid-and-the-browsers-own-messages-are-off) to
PAT-006's forms.

### PAT-015 · A field is saved when it is left, and a timer is only the backstop

**Rule.** An autosaving form saves a field when the person leaves it. A timer, counted from the last keystroke,
saves a field that is never left. Typing does not save on every keystroke. One listener on the form sends the
whole form each time, not the field that changed.
**Why.** A timer alone leaves a window in which an edit exists in the browser and not on the server, long enough for
another action on the page to run against old data. Saving on leaving a field closes that window; the timer covers
the person who stops typing and never moves, for example by closing the tab. Sending the whole form means a save
does not depend on which field happened to fire last.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/autosave.js#autosave-on-blur`
- audit: `bin/design/adapters/storybook/behavior-checks/autosave.js#autosave-debounced`
- audit: `bin/design/adapters/storybook/behavior-checks/autosave.js#autosave-backstop`
- audit: `bin/design/adapters/storybook/behavior-checks/autosave.js#autosave-whole-form`
**Decide.** The timer's length (the story uses 2 seconds).
**Default.** Save on leaving a field, with a 2 second backstop.
**Refs.** none found.
**Status.** Experimental.
**Evidence.** No source found. The reasoning is the one above; the checks show the reference does it, not that it is
the best way.

### PAT-016 · A save result is announced as a status, without moving focus

**Rule.** The result of an autosave is shown in a status region, `role="status"`, that is on the page before
anything is saved and is empty until there is something to say. It is not focusable and never takes focus.
**Why.** WCAG 4.1.3 (AA): "status messages can be programmatically determined through role or properties such that
they can be presented to the user by assistive technologies without receiving focus". The Understanding page
counts a message about the success or result of an action as a status message and names `role="status"` for it.
A region that is inserted with its text already in it may not be announced, which is why it is on the page first.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/autosave.js#autosave-status-region`
- manual: [procedure](manual-checks.md#pat-016)
**Decide.** The words ("All changes saved").
**Default.** One `<p role="status">` beside the form.
**Refs.** [WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html).
**Status.** Beta.
**Evidence.** The criterion and the role are WCAG's. That a region present from load is announced more reliably
than one inserted later is common practice that this repo has not measured; it needs the screen-reader sheet.

### PAT-017 · The status stays quiet while nothing is settling

**Rule.** The status says nothing while the person types. It never shows a timestamp or a message that changes with
every save. "Saving…" appears only when a save takes longer than a second; a faster save shows only the result. When
the person edits again, the old "saved" text is cleared so it never claims to cover text that has not been sent, and
the result is announced once when the save settles.
**Why.** Nielsen: "Normally, no special feedback is necessary during delays of more than 0.1 but less than 1.0
second", and "for delays of more than 1 second, indicate to the user that the computer is working on the problem".
A live region announces whatever text changes inside it, so a status that repaints on every save is re-announced
every time, whether or not there is anything new to hear.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/autosave.js#autosave-quiet`
- audit: `bin/design/adapters/storybook/behavior-checks/autosave.js#autosave-saving-after-delay`
- manual: [procedure](manual-checks.md#pat-017)
**Decide.** The delay (a second is Nielsen's limit) and the words.
**Default.** One second before "Saving…".
**Refs.** [Nielsen, Response Times: The 3 Important Limits](https://www.nngroup.com/articles/response-times-3-important-limits/).
**Status.** Experimental.
**Evidence.** Nielsen's limits are about response time, written in 1993 and updated in 2014; applying them to
when "Saving…" appears is this repo's reasoning. That a repainting live region is re-announced is reasoning from
how live regions work and is not measured here.

### PAT-018 · A failed save says so, keeps what was typed, and offers to try again

**Rule.** When an autosave fails, an alert says so in words that say what to do, what the person typed stays on the
page, a control to try again is within reach, and the status never says "saved". The alert does not take focus. A
later save that works removes the alert.
**Why.** A silent failure beside a "saved" message tells the person their work is safe when it is not. Keeping the
text is [PAT-003](#pat-003--a-failed-submit-shows-the-form-again-with-the-persons-answers-in-it)'s rule; the failure
is of the retryable kind in [PAT-005](#pat-005--a-failure-the-person-can-fix-shows-the-form-one-they-cannot-goes-where-they-can-act),
and its wording follows COPY-018.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/autosave.js#autosave-failure`
- manual: [procedure](manual-checks.md#pat-018)
**Decide.** The words, and whether the alert goes beside the form or in a message bar.
**Default.** An alert above the form with a Try again button.
**Refs.** [WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html); PAT-003, PAT-005, COPY-018.
**Status.** Experimental.
**Evidence.** Reasoning from the rules it names. The reference's alert does not take focus; whether a failed save
should instead move focus is not settled by any source found, and is a question for the screen-reader sheet.

### PAT-019 · A recalculated value updates in place

**Rule.** When an edit changes a value that is derived from it (a total, a warning that depends on the field), only
that element is updated. The field being edited keeps its focus, its cursor and its selection. A container is never
replaced to change one thing in it.
**Why.** Replacing a container recreates every element in it, including the one with focus. A person typing in one
field while another field's total updates must not lose their place. WCAG 3.2.2: "Changing the setting of any user
interface component does not automatically cause a change of context", and its examples of a change of context
include "moving focus to a different component".
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/autosave.js#autosave-derived-in-place`
**Decide.** Nothing: holds as written. "Derived" means anything computed from the edited value, not only numbers.
**Default.** Update the text of the element that shows the value.
**Refs.** [WCAG 3.2.2](https://www.w3.org/WAI/WCAG22/Understanding/on-input.html).
**Status.** Experimental.
**Evidence.** WCAG 3.2.2 is about changes of context caused by input; whether a replaced container is one is this
repo's reading, not WCAG's words. The check proves focus, cursor and element survive in the reference.

### PAT-020 · An autosave never reaches an irreversible action

**Rule.** Saving automatically never triggers, directly or by a chain of effects, something that cannot be undone,
such as sending, publishing, finalizing or deleting.
**Why.** Autosave exists to remove the cost of losing unsaved work. Wired to something that cannot be undone, it
brings back a worse version of the risk it was built to remove.
**Verify.**
- manual: [procedure](manual-checks.md#pat-020)
**Decide.** Which actions on the page are irreversible.
**Default.** Irreversible actions are separate controls, pressed on purpose.
**Refs.** none found.
**Status.** Experimental.
**Evidence.** No source found. It is reasoning; it has no automated check because what is irreversible is a fact
about the product.

### PAT-021 · Controls in repeated rows can be told apart

**Rule.** When a form repeats a row, a control in one row has a name that differs from the same control in the next.
The row is a group with a name (a fieldset with a legend, such as "Task 2"), or has a row header, or the control's own
name says its row ("Remove task 2"). The remove control is in the same place in every row.
**Why.** The Ministry of Justice's Add another gives each item a legend of its name and a number ("Participant 1"),
numbers the items "1, 2, 3 and so on", and gives each remove button a name that says its item, as "Remove participant
1". It also says "Do not change the button position, as this may make it harder for zoom users to use the component."
Without that, a screen-reader user tabbing through hears "Remove, button" three times.
**Verify.**
- audit: `form-flow-audit.js#row-controls-named-apart`
- manual: [procedure](manual-checks.md#pat-021)
**Decide.** Whether a row is a fieldset, a table row or a named group, and the words of the number.
**Default.** A fieldset with a legend per row.
**Refs.** [MoJ Design System, Add another](https://design-patterns.service.justice.gov.uk/components/add-another/).
**Status.** Beta.
**Evidence.** One source. The audit finds two controls in a form that have the same name and sit in no named group
or row; it does not find a name that is different but unhelpful. A table of rows labeled once in a shared heading
row, with each control named by that heading alone, fails the audit, because its controls cannot be told apart. MoJ says nothing about where focus goes after a row is added
or removed, and no source found does, so that is not a rule here.

