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
than one inserted later is common practice that this repo has not measured; it needs the [screen-reader sheet](screen-reader-sheet.md).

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
should instead move focus is not settled by any source found, and is a question for the [screen-reader sheet](screen-reader-sheet.md).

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


## Page actions

Where a page's controls go, how many there are and which one leads. The pieces are [Button](components.md#button),
[Page header](components.md#page-header) and [Menu](components.md#menu); this section is how a page uses them. The
audit is [`button-audit.js`](../bin/design/README.md), which reads the actions in each page header.

### PAT-022 · A control goes where its scope is

**Rule.** A control sits in the part of the page it acts on. One that acts on the page or record as a whole (new,
export, deactivate) is in the page header. One that changes only one card's or section's contents (add another row,
view all, a pager) is in that card or section. One that commits or abandons the whole form is after the form's last
field ([PAT-008](#pat-008--a-forms-actions-come-after-its-last-field-and-line-up-with-its-fields)). The test is
whether pressing it would be the last thing done on the page: if so, it is a form action; if it only changes one
card, it stays in the card.
**Why.** Shopify Polaris, for the page header: "Include page actions in the header only if they are relevant to the
entire page." A control placed by where it looks tidy, and not by what it acts on, makes a person guess what it will
change.
**Verify.**
- manual: [procedure](manual-checks.md#pat-022)
**Decide.** Where each scope's controls sit.
**Default.** The page header, to the right of the title; the card's header or footer; below the form's last field.
**Refs.** [Shopify Polaris, Page](https://shopify.dev/docs/api/app-home/polaris-web-components/structure/page).
**Status.** Beta.
**Evidence.** Polaris states the page half. The card half, the form half and the last-thing test are this system's
reasoning; PAT-008 carries the study for the form. Polaris also says "Don't include any actions at the bottom of the
page", which it says of page actions; a form's own actions follow its fields (PAT-008). No audit can check this,
because what a control acts on is a fact about the product.

### PAT-023 · A page has at most one primary action

**Rule.** At most one control in a page header is the primary one, the action the page is for. Every other action is
secondary, or quieter.
**Why.** Carbon: "Each page should have only one primary button." Primer: "Only use one primary Button on a page,
whenever possible, to indicate its emphasis relative to other actions." GOV.UK: "Avoid using multiple default
buttons on a single page." Polaris: "Include no more than one primary action and 3 secondary actions per page." Two
filled buttons side by side tell the person nothing about which to choose.
**Verify.**
- audit: `button-audit.js#one-primary`
- manual: [procedure](manual-checks.md#pat-023)
**Decide.** Which variant is the primary, and so what the audit reads (its adapter's `BUTTON_VARIANTS`).
**Default.** One filled button.
**Refs.** [Carbon, Button usage](https://carbondesignsystem.com/components/button/usage/); [Primer, Button guidelines](https://primer.style/product/components/button/guidelines/); [GOV.UK Design System, Button](https://design-system.service.gov.uk/components/button/); [Shopify Polaris, Page](https://shopify.dev/docs/api/app-home/polaris-web-components/structure/page).
**Status.** Stable.
**Evidence.** Four systems agree. Carbon allows an exception for temporary flows. The audit counts primary actions in
the page header's actions container; a second primary in a card or a form is not found by it.

### PAT-024 · A page header has at most three actions, and the rest sit in a menu named for what it holds

**Rule.** A page header shows at most three actions. More than that are grouped in a menu, and the menu counts as one
action however many items it holds. The menu's name says what is in it ("Export"), not only that something is
("More actions").
**Why.** Carbon: "Any more than three actions should be grouped meaningfully using menu buttons." Polaris sets
one primary and three secondary, four in all. A name that says what is inside tells the person what they get before
they open it; a generic one says only that something is there ([CMP-052](components.md#cmp-052--a-menu-is-a-named-menu-of-menu-items-opened-by-a-button-that-says-so)).
**Verify.**
- audit: `button-audit.js#actions-at-most-three`
- manual: [procedure](manual-checks.md#pat-024)
**Decide.** The number (three is Carbon's; Polaris's is four) and what a menu is named.
**Default.** Three, with overflow in a menu.
**Refs.** [Carbon, Button usage](https://carbondesignsystem.com/components/button/usage/); [Shopify Polaris, Page](https://shopify.dev/docs/api/app-home/polaris-web-components/structure/page).
**Status.** Beta.
**Evidence.** The two sources differ by one, so the number is a decision. That the menu counts as one action, and
that its name says its contents, are this system's. When a fourth action appears, it is often a section of the page
asking for an action of its own: move it into the card it changes (PAT-022). The audit counts the visible controls
in the actions container, not the items inside a menu.

### PAT-025 · The primary action is the one nearest the edge the row is aligned to

**Rule.** In a row of actions, the primary action is the one nearest the edge the row is aligned to: last in a
right-aligned page header, first in a left-aligned form row. It is the same rule both times.
**Why.** Primer: "Do place primary buttons at the end of a ButtonGroup" and "Don't place primary buttons at the start of
a ButtonGroup". Carbon, for a full-page layout: "a primary button will be left-aligned and positioned to the left of
the secondary/tertiary button". GOV.UK: "Align the primary action button to the left edge of your form." Read together
they put the primary at the edge its row aligns to.
**Verify.**
- audit: `button-audit.js#primary-last`
- manual: [procedure](manual-checks.md#pat-025)
**Decide.** Which edge the header's actions are aligned to (right is the default; a left-aligned header says so in
the adapter's `PAGE_ACTIONS_ALIGN`).
**Default.** Right-aligned header, primary last.
**Refs.** [Primer, Button guidelines](https://primer.style/product/components/button/guidelines/); [Carbon, Button usage](https://carbondesignsystem.com/components/button/usage/); [GOV.UK Design System, Button](https://design-system.service.gov.uk/components/button/).
**Status.** Beta.
**Evidence.** The sources disagree on whether the primary is first or last, and do not say what their rows are
aligned to; reading them as one rule is this system's. The audit checks the page header. The form half is
[PAT-008](#pat-008--a-forms-actions-come-after-its-last-field-and-line-up-with-its-fields), which checks that the form's row is aligned, not which action leads.

### PAT-026 · A page does not need a primary action, and a destructive one never takes its slot

**Rule.** A page with no natural main action shows none. The destructive action is never in the slot the primary
would take, which is the last one in a right-aligned header.
**Why.** The rules above say "at most one", and Primer adds "whenever possible"; none of them says a page must
have one. Forcing a primary onto a page that has none pushes some other action into its slot, and the one left
over is often the destructive one: a page with [Export] [Edit] [Delete] and no primary shows Delete where the
main action belongs.
**Verify.**
- audit: `button-audit.js#destructive-not-last`
- manual: [procedure](manual-checks.md#pat-026)
**Decide.** Which actions are destructive, and so what the audit reads (`BUTTON_VARIANTS`).
**Default.** The destructive action first, or in a menu.
**Refs.** [Primer, Button guidelines](https://primer.style/product/components/button/guidelines/).
**Status.** Experimental.
**Evidence.** No source says a page may have no primary, or that a destructive action must not be last; the first is
read from "at most one", the second is reasoning from a page that showed it. Primer's guidance on destructive buttons
was not found on the page read.

### PAT-027 · A menu that would hold one item is a button

**Rule.** A menu of related actions that has only one item shows that item as a plain button, labeled with the menu's
name, which is the verb.
**Why.** A menu with one item costs a click to reach one thing, and hides that thing's own label behind the menu's.
The menu's name fits any one of its items only because a menu is named for its contents ("Export" for "Requests as
CSV").
**Verify.**
- manual: [procedure](manual-checks.md#pat-027)
**Decide.** Nothing: holds as written.
**Default.** One item is a secondary button; two or more are a menu.
**Refs.** None.
**Status.** Experimental.
**Evidence.** No source found. It is reasoning, and it matters when the items are conditional (an item that exists
only while something is outstanding), because a person then sees a menu on some days and a button on others. It has
no automated check, because which items exist is data.

### PAT-028 · A status or a count is not an action

**Rule.** A status or a count is not placed among a page's actions. Where it goes depends on whether the page's
heading names the thing it describes: if so, the status rides the title line; if the heading names the page itself
(a dashboard), there is no subject to attach it to, so it is a [callout](components.md#callout-and-flash-message) that states the
consequence, or nothing. A count goes in explanatory text, only where it says something the content below does not
already show, and says whether it is the whole or part.
**Why.** GOV.UK's tag guidance records people taking a tag for a button: "some users perceived these as buttons and
tried to click on them" ([CMP-005](components.md#cmp-005--a-status-pill-states-it-never-acts)). A word set among the
buttons reads as one of them, or as one switched off. A count that restates the length of the list beneath it
adds nothing, and one that is a page's size shown as a total is wrong ([CMP-032](components.md#cmp-032--pagination-says-what-is-shown-and-how-much-there-is)).
**Verify.**
- audit: `button-audit.js#actions-only-actions`
- manual: [procedure](manual-checks.md#pat-028)
**Decide.** Where a status sits when the heading names the page.
**Default.** On the title line when the title names the thing; a callout otherwise.
**Refs.** [GOV.UK Design System, Tag](https://design-system.service.gov.uk/components/tag/).
**Status.** Beta.
**Evidence.** GOV.UK supports the confusion; the placement by what the heading names, and the test for a count, are
this system's. The audit finds text in the actions container that is not inside a link, a button, a menu or a
form control. It does not find a status placed somewhere else that is wrong, and it does not judge a count.

### PAT-029 · An action that starts something is always offered; one that uses existing content is offered when there is some

**Rule.** The action that starts something (create, import) is offered whether or not the list has anything in it. An
action that works on existing content (export) is offered only when there is content.
**Why.** Gating the starting action behind content makes it unreachable in the state where it is most needed, an
empty list, and again as soon as the list has one row. Nielsen Norman Group's empty-state guidance asks for "a direct
pathway for the key task" ([CMP-014](components.md#cmp-014--an-empty-collection-says-why-it-is-empty-and-what-to-do-next)). An empty export is not a useful file.
**Verify.**
- manual: [procedure](manual-checks.md#pat-029)
**Decide.** Which actions start something and which use content.
**Default.** Import, then export, then new, with the primary last.
**Refs.** [Nielsen Norman Group, Designing empty states](https://www.nngroup.com/articles/empty-state-interface-design/).
**Status.** Experimental.
**Evidence.** NN/g supports a way forward from an empty list, not the conditional export. The rest is reasoning from
a page where the importer vanished once a list had one row. It has no automated check, because it needs a list that
is empty and a list that is not.

## Tables: row actions

The controls in a table's own rows: how they are drawn, named, grouped and confirmed. The pieces are
[Table](components.md#table), [Menu](components.md#menu) and [Modal](components.md#modal). The audits are
[`row-actions-audit.js`](../bin/design/README.md), which reads the actions column of each table, and
[`native-dialog-audit.js`](../bin/design/README.md), which presses each control that asks for a confirmation.

### PAT-030 · A row action is drawn without hover, or it also appears on focus and on touch

**Rule.** A row's actions are drawn at rest. A table that shows them only when the row is hovered also shows them
when focus is inside the row, and always draws them on a device that cannot hover. A control that is `display:none`
until hover is never allowed, because focus cannot reach it.
**Why.** Carbon's data table draws the row menu all the time by default ("By default, the overflow menu icons are
persistent on each row."). It offers a hover version that "only show[s] the overflow menu on hover and focus", and on
touch devices the table will "persist the overflow menus even if the `overflowMenuOnHover` prop is enabled". WCAG 2.1.1
asks that "All functionality of the content is operable through a keyboard interface": a control that exists only
under the pointer cannot be reached from the keyboard.
**Verify.**
- audit: `row-actions-audit.js#actions-visible-without-hover`
- manual: [procedure](manual-checks.md#pat-030)
**Decide.** Whether row actions are always drawn (the default) or drawn on hover and focus.
**Default.** Drawn at rest.
**Refs.** [Carbon, Data table usage](https://carbondesignsystem.com/components/data-table/usage/); [WCAG 2.2, Understanding 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html).
**Status.** Beta.
**Evidence.** Carbon is the one design system read; WCAG 2.1.1 says nothing about hover, and its text is applied
here. The audit finds a control that is not drawn at rest, moves focus to the first one and waits half a second,
then reads the same page with a touch device emulated. It does not find a control that is revealed by hover on a
page where nothing is hidden at rest, and it reads the first control only on focus.

### PAT-031 · A row action's name says which row it is for

**Rule.** Two row actions with the same label in different rows have different names: the name includes what names
the row ("Edit Item A", "More actions for Item A"), or the row has a row header cell. What names the row is something
no two rows share; a placeholder shown for a record with no name does not name it.
**Why.** WCAG 2.4.4 asks that "the purpose of each link can be determined from the link text alone or from the link
text together with its programmatically determined link context", and its Understanding page says "it helps for links
with different purposes and destinations to have link text that is different". It counts context that is "in a table
header cell that is associated with the table cell that contains the link". A person tabbing down a column of "Edit,
button" hears nothing that tells one row from the next.
**Verify.**
- audit: `row-actions-audit.js#actions-named-by-row`
- manual: [procedure](manual-checks.md#pat-031)
**Decide.** What names a row (a name, a number, an identifier), and so what the names read.
**Default.** An `aria-label` of the action and the row's name.
**Refs.** [WCAG 2.2, Understanding 2.4.4](https://www.w3.org/WAI/WCAG22/Understanding/link-purpose-in-context.html).
**Status.** Beta.
**Evidence.** 2.4.4 is about links; applying it to a button is this system's reading. It accepts a row header as
context, and so does the audit; whether a screen reader says the row header when focus lands on a control by Tab is
not something a source read says, and is on the [screen-reader sheet](screen-reader-sheet.md). The audit finds the same name, in more than
one row, with no row header to tell them apart. It does not find a name that differs and says nothing, and it is the
table's version of [PAT-021](#pat-021--controls-in-repeated-rows-can-be-told-apart).

### PAT-032 · A table's actions column holds still

**Rule.** A table's row actions are in its last column. Reading down the column, the actions do not change shape: if
any row can reach three actions, every row's actions are one menu; if which actions exist depends on a row's state or on
the person's role, every row's actions are one menu, however few; below that they are inline, the same in every row.
Whether a set varies is judged from what the code can produce, not from the rows on one screen.
**Why.** Carbon: "Each row is accompanied by an overflow menu that contains actions that are related specifically to
that row", and "When the overflow menu contains fewer than three options, keep the actions inline as icon buttons
instead. This approach reduces a click and makes available actions visible at a glance." PatternFly: "If a row includes
actions (like an options menu), they should always be placed in the final column." A menu trigger is the same size
whatever is inside it, so the column stops moving.
**Verify.**
- audit: `row-actions-audit.js#actions-menu-at-three`
- audit: `row-actions-audit.js#actions-stable`
- manual: [procedure](manual-checks.md#pat-032)
**Decide.** The threshold (three is Carbon's), and which actions vary.
**Default.** Inline up to two, a menu from three or when the set can vary.
**Refs.** [Carbon, Data table usage](https://carbondesignsystem.com/components/data-table/usage/); [PatternFly, Table design guidelines](https://www.patternfly.org/components/table/design-guidelines).
**Status.** Beta.
**Evidence.** The threshold is Carbon's; the rule that a varying set forces the menu is this system's. A search turned
up the same threshold attributed to PatternFly, Ant Design and SAP Fiori in issue threads; those were not read at the
source, and PatternFly's table page gives no number. The audit sees the rows on the page it reads: it finds rows that
disagree about how many actions they carry, and three or more inline. A menu holding one or two is reported as advisory,
not a finding, because it is right when the set varies and the audit cannot see the code.

### PAT-033 · A row's actions are all quiet

**Rule.** Every action in a table row uses the quietest treatment; none is a filled primary button. The primary
action belongs to the page ([PAT-023](#pat-023--a-page-has-at-most-one-primary-action)). A destructive row action is
quiet until it is hovered or focused.
**Why.** A table is read down a column. A filled button in every row says each row has a main action, and so the page
has as many as it has rows.
**Verify.**
- audit: `row-actions-audit.js#actions-quiet`
- manual: [procedure](manual-checks.md#pat-033)
**Decide.** Which variant is quiet (see [CMP-001](components.md#cmp-001--variant-is-what-the-action-means-size-is-where-it-sits)).
**Default.** The quiet variant, and its quiet destructive form.
**Refs.** None.
**Status.** Experimental.
**Evidence.** No source found. The audit reads a control's variant from its classes through the adapter's
`BUTTON_VARIANTS` and finds a filled one (primary or danger); an app that styles a quiet and a filled action with the
same class cannot be read.

### PAT-034 · A confirmation is the app's own dialog, never the browser's

**Rule.** A control that asks for confirmation before it deletes or changes something opens the app's own dialog
([CMP-035](components.md#cmp-035--a-modal-dialog-is-modal)), never the browser's `confirm()`. The control that asks
for a confirmation must open something: a click that opens nothing means the action may have run.
**Why.** MDN: `confirm()` "instructs the browser to display a dialog ... and to wait until the user either confirms or
cancels the dialog", and "Under some conditions — for example, when the user switches tabs — the browser may not
actually display a dialog, or may not wait for the user to confirm or cancel the dialog." Where a browser ignores
in-page dialogs, "the returned value is always `false`". MDN adds that "a `<dialog>` element can be used for
confirmations". The app's own dialog can be styled, tested and labeled.
**Verify.**
- audit: `native-dialog-audit.js#no-native-dialog`
- audit: `native-dialog-audit.js#confirm-opens-own-dialog`
- manual: [procedure](manual-checks.md#pat-034)
**Decide.** Which actions ask for a confirmation ([CMP-039](components.md#cmp-039--use-a-modal-only-when-the-interruption-is-worth-it)), and which controls the audit presses (the adapter's `CONFIRM_TRIGGERS`).
**Default.** A control with `data-confirm` is pressed; the dialog is a `<dialog>` opened with `showModal()`.
**Refs.** [MDN, Window.confirm()](https://developer.mozilla.org/en-US/docs/Web/API/Window/confirm).
**Status.** Beta.
**Evidence.** MDN supports each half; "unstyleable" is a fact of the box and not a quote. The audit presses each
control it is told about and never accepts; it does not find a confirmation that is not marked, and does not press a
control in a closed menu, which it counts as skipped. It reads whether a dialog is open, not what it says.

### PAT-035 · An action that might fail is offered, and the refusal says what to do; a control is disabled only when there is no request to make

**Rule.** A row action that cannot succeed because of the record's state (an item that still has stock cannot be
deactivated) is still offered. When it is pressed, the answer says why and what to do next ("Move or distribute the
remaining stock, then deactivate it"). No confirmation comes first, because nothing is about to happen to guard. A
control is disabled, with a visible reason, only when the action does not apply to the person (they cannot change their
own role), because then there is no request to make.
**Why.** GOV.UK: "Disabled buttons have poor contrast and can confuse some users, so avoid them if possible." A disabled
control tells everyone that something is unavailable, and only some people reach the reason. The refusal is a failure
the person can fix, so it follows [COPY-018](copy.md#copy-018--an-error-message-says-what-to-do-in-the-words-of-the-field).
**Verify.**
- manual: [procedure](manual-checks.md#pat-035)
**Decide.** Which actions are disabled for who the person is, and the words of each reason.
**Default.** Offered; disabled only for who the person is, with the reason visible.
**Refs.** [GOV.UK Design System, Button](https://design-system.service.gov.uk/components/button/); [CMP-057](components.md#cmp-057--a-disabled-menu-item-stays-focusable-and-cannot-be-activated).
**Status.** Experimental.
**Evidence.** GOV.UK supports avoiding a disabled control; "if possible" and "only use disabled buttons if research
shows it makes the user interface easier to understand" leave room, which is what the who-you-are exception uses. The
rest is reasoning from one product's experience, where a disabled action with its reason hidden from sighted people was
reported as confusing. It costs a click before the answer. It has no automated check, because whether an action can
fail is a fact about the product.

## Tables: paging, export and sorting

What a table of many records does as it grows: how many rows a page holds, what an export holds, and how the order
is changed and read. The pieces are [Table](components.md#table) and [Pagination](components.md#pagination); the
pager's landmark, its range label and its inert controls are already rules there
([CMP-031](components.md#cmp-031--pagination-is-a-named-landmark-the-current-page-is-marked-skipped-pages-are-not-links)
to [CMP-034](components.md#cmp-034--break-a-list-into-pages-when-showing-it-whole-would-hurt)). The audits are
[`export-scope-audit.js`](../bin/design/README.md), which downloads each export and counts its rows against the
list's own total, and [`table-sort-audit.js`](../bin/design/README.md), which reads each table's sort controls and
presses one twice.

### PAT-036 · A page's size comes from how tall that table's rows are

**Rule.** The number of rows on a page is chosen for each table from the height of its rows, so a full page is a
few screens whatever the table holds: a table whose rows wrap to several lines shows fewer per page than one whose
rows stay on one line. It is written where the table is built, even when it equals the library's own default.
**Why.** One count for every list gives pages of very different length, because rows differ in height by several
times once any cell wraps. Elastic's design system recommends one default, 25 rows, as "a balance between a long
enough usable list and any performance concerns", and says "it should be possible for the user to customize this
setting to match their needs"; it does not vary the default by the height of the rows, which is the part this rule adds. A
value left to a library's default is indistinguishable from one nobody chose, and changes when the library does.
**Verify.**
- manual: [procedure](manual-checks.md#pat-036)
**Decide.** The size for each table, and so the bands. A full page of about two to three screens is the default
target.
**Default.** Measure a full page at a desktop width, and choose the count that lands it at two to three screens.
**Refs.** [Elastic UI, Table pagination](https://eui.elastic.co/docs/patterns/tables/table-pagination/).
**Status.** Experimental.
**Evidence.** Elastic's page was read in part (its first section; the rest was not retrievable), and says one
default and a user setting, not a measured range. The target of two to three screens is one app's measurement of what
still felt like reading one page; no published source gives a range. It has no automated check, because the right
count depends on the rows of the table.

### PAT-037 · An export holds the whole list, not the page

**Rule.** The export of a list holds every row the list holds across all its pages. It is built from a query of its
own, and the page number and page size do not reach it. An export of only the page, or of a selection, is a named
choice the person makes.
**Why.** A list's rows come from a paged collection, and an export built from the same collection holds only the page
the person was on: a data-loss bug that looks like a working feature in every test that does not count rows. Shopify's
export dialog treats the page as one choice among several: "To export variants from the current page, select Current
page", "To export all variants, select All variants", and likewise for the selected variants and for those that match
a search.
**Verify.**
- audit: `export-scope-audit.js#export-whole-list`
- audit: `export-scope-audit.js#export-holds-shown-rows`
**Decide.** Whether the export offers the page or a selection as well, and how the choice is worded.
**Default.** One export control, holding every row under the filters in force ([PAT-038](#pat-038--an-export-keeps-the-filters-in-force-and-says-what-it-covers)).
**Refs.** [Shopify Help Center, Export inventory to a CSV file](https://help.shopify.com/en/manual/inventory-and-locations/setup/inventory-csv).
**Status.** Beta.
**Evidence.** Shopify's page offers "Current page" as an option; it does not say that "all" is the default, and it is
one product's admin, not a design system. That a page-only export is a defect unless chosen is this system's
reasoning. The audit follows the export's link and counts its records against the total the list states. It does not
click, so an export that is a form post or a script is reported as not examined. A count alone passes an export of the
right number of the wrong rows, so the audit also looks each row the list shows up in the export by the text of the
row's first non-empty cell. It compares that one cell only, and a list whose first cell is not what the export carries
(a formatted name, a link label) needs the adapter's `LIST_ROW_KEY`.

### PAT-038 · An export keeps the filters in force, and says what it covers

**Rule.** The export of a filtered or sorted list holds the rows the list holds under that filter and that order,
not every row. Where more than one set is possible, the control or the dialog it opens says which it exports
("Export 2 items", not "Export").
**Why.** An export button that rebuilds its link from a subset of the page's own parameters drops the ones it does not
know, and a parameter can go missing long after the code that needed it was reviewed. Shopify's export dialog lists the
sets as separate choices, among them "variants that match your search". A person who filtered to forty rows and
downloaded four thousand has been told nothing.
**Verify.**
- audit: `export-scope-audit.js#export-keeps-filters`
- manual: [procedure](manual-checks.md#pat-038)
**Decide.** The wording of the scope, and whether an export that is not the list is offered.
**Default.** The export link carries the same filter and sort parameters as the page, and the control names its count.
**Refs.** [Shopify Help Center, Export inventory to a CSV file](https://help.shopify.com/en/manual/inventory-and-locations/setup/inventory-csv).
**Status.** Beta.
**Evidence.** The first half rests on the same Shopify page as PAT-037 and on reasoning; the second (the control names
its scope) is this system's practice, and is the manual half. The audit finds the filters in force by comparing the
export's row count with the list's stated total; it needs the list to state one ([CMP-032](components.md#cmp-032--pagination-says-what-is-shown-and-how-much-there-is))
and reports a page that does not as not examined.

### PAT-039 · A long export does not hold the page

**Rule.** An export that takes more than a few seconds does not leave the person on a page that has stopped
responding. The request is answered at once with the list and a status message that the file is being prepared, and
the file arrives separately: a download that starts when it is ready, or a link, or a message.
**Why.** Nielsen: 1 second is the "limit for users feeling that they are freely navigating the command space without
having to unduly wait for the computer", and 10 seconds the "limit for users keeping their attention on the task";
beyond it, "percent-done progress indicators should be used for operations taking more than about 10 seconds". A
synchronous download shows nothing at all while it waits. WCAG 4.1.3 asks that status messages "can be programmatically
determined through role or properties such that they can be presented to the user by assistive technologies without
receiving focus", and its Understanding page lists "Searching..." and "18 results returned" among them.
**Verify.**
- manual: [procedure](manual-checks.md#pat-039)
**Decide.** How long is too long, how the file reaches the person, and the words of the message.
**Default.** Redirect to the list with a status message at once, and start the download from the page when the file is
ready.
**Refs.** [NN/g, Response Times: The 3 Important Limits](https://www.nngroup.com/articles/response-times-3-important-limits/); [WCAG 2.2, Understanding 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html).
**Status.** Beta.
**Evidence.** Nielsen's limits are about response time in general, and say a progress indicator; whether a download
counts, and whether a message with no progress is enough, is this system's reading. One app's big CSV exports looked
like a hung page until they moved to this shape. It has no automated check, because it needs an export that is
slow.

### PAT-040 · A column that sorts is a control in its header, and the table says which column is sorted

**Rule.** A column that can be sorted has a button in its header cell (a link, where sorting loads a new page) with a
name. The header of the sorted column, and no other, carries `aria-sort` set to `ascending` or `descending`; when the
sort changes, it moves to the new column. The rows are in the order `aria-sort` says. Pressing the sorted column's control again reverses the order.
**Why.** The Authoring Practices sortable table sets `aria-sort` "on the column header of the currently sorted
column", wraps "the header text of sortable columns" in a button, and says that when the sorted column changes the
attribute "is removed and set on the newly sorted column". A header that sorts but is not a control cannot be reached
without a pointer, and a list that has been reordered with nothing to say by what leaves a screen-reader user
guessing.
**Verify.**
- audit: `table-sort-audit.js#sort-one-column`
- audit: `table-sort-audit.js#sort-on-header`
- audit: `table-sort-audit.js#sort-control-named`
- audit: `table-sort-audit.js#sort-marks-sorted-column`
- audit: `table-sort-audit.js#sort-toggles-direction`
- audit: `table-sort-audit.js#sort-orders-rows`
- axe: `aria-allowed-attr`
**Decide.** Whether sorting is by button (in the page) or by link (a new page), and which columns sort.
**Default.** A button in the `th`, with a direction shown by an icon that is hidden from assistive technology
because `aria-sort` says it.
**Refs.** [W3C APG, Sortable Table Example](https://www.w3.org/WAI/ARIA/apg/patterns/table/examples/sortable-table/); [Carbon Design System, Data table](https://carbondesignsystem.com/components/data-table/usage/).
**Status.** Beta.
**Evidence.** The example's page states the placement and the button; it does not say the attribute is on one column
only (it says "set on the currently sorted column", and the moving rule implies it) and does not say what a second
press does. The reversal is this system's behavior, and Carbon says only that columns "can be sorted in ascending or
descending order". A link in place of a button where the sort is a page load is this system's extension of the
example. A table with no sort in force carries no `aria-sort`. The audit presses every sortable column once, and the
first twice, and after each press reads that column's cells to see that the rows are in the order the header now says.
A column is read as numbers, as dates or as text, whichever all of its values fit; text passes in either a locale-aware
or a plain code-unit order, and a slash date in either month-first or day-first order, because an app may choose any
of them and none is the defect. A column showing fewer than two different values has no order to read and is counted
as not read. It presses by clicking, so a sort that is only reachable by a gesture the audit does not make is not
seen, and it reads the rows on the page, not the rows on other pages.

### PAT-041 · Sort is not a filter

**Rule.** The control that orders a list is kept apart from the filters that narrow it. It does not fold away with
them, it is not counted when judging whether a list looks filtered
([CMP-096](components.md#cmp-096--a-filter-that-is-set-is-never-hidden)), and clearing the filters leaves the order as
it was.
**Why.** A filter changes which records are listed; a sort changes only their order. A person who chose "Oldest first"
and cleared a language filter still wants oldest first, and a sort folded among the filters adds a control to the panel
whose absence from the row is not a sign that the list is filtered.
**Verify.**
- manual: [procedure](manual-checks.md#pat-041)
**Decide.** Where the sort sits, and whether it is a control in the row or a header.
**Default.** At the far end of the filter row, outside the folded panel.
**Refs.** None.
**Status.** Experimental.
**Evidence.** No published source read. The rule comes from a report on one list where sort folded among six filters
wrapped the panel and "Clear filters" reset the order. Which controls count as filters is a fact about the product, so
it has no automated check.

## Tables: selection and pinned columns

Choosing many rows to act on at once, and keeping a column in view while the rest scrolls. The pieces are
[Table](components.md#table) and [Menu](components.md#menu). The audits are
[`selection-audit.js`](../bin/design/README.md), which ticks each table's row boxes and reads what the table says
about them, and [`pinned-columns-audit.js`](../bin/design/README.md), which reads each table that freezes a column.

### PAT-042 · Selection is offered only where there is a batch action

**Rule.** A table gets a column of checkboxes only when there is an action that works on several rows at once. When
the only actions are per-record ones (view, edit), there is no selection column.
**Why.** Selection removes the repetition of doing the same thing to many rows one at a time; a checkbox column with no
batch action behind it is a column of controls that lead nowhere. Carbon describes selection as the way to "perform
batch actions on one or more items within a table".
**Verify.**
- manual: [procedure](manual-checks.md#pat-042)
**Decide.** Which tables have a batch action, and so a selection column.
**Default.** No selection column.
**Refs.** [Carbon Design System, Data table](https://carbondesignsystem.com/components/data-table/usage/).
**Status.** Experimental.
**Evidence.** Carbon says what batch actions are; it does not say to leave selection out where there are none. That
half is this system's reasoning, from an app where most row actions were per-record and could not be batched. It has no
automated check, because whether an action can be batched is a fact about the product.

### PAT-043 · Selection says what is chosen

**Rule.** Each row's checkbox has a name that tells it from the others (the row's own name, "Select Item A"), and the
header checkbox is checked when every row is chosen, unchecked when none is, and indeterminate when some are. A live
region says how many rows are chosen, and changes when the number does.
**Why.** MDN: for a checkbox that owns others, "if all of the sub-options are checked, the owning checkbox is also
checked, and if they're all unchecked, the owning checkbox is unchecked. If any one or more of the sub-options have a
different state than the others, the owning checkbox is in the indeterminate state", and `indeterminate` "is set using
the HTMLInputElement object's indeterminate property via JavaScript (it cannot be set using an HTML attribute)". A
header box that is checked with three of fifteen chosen says something untrue. WCAG 4.1.3 asks that status messages "can
be programmatically determined through role or properties such that they can be presented to the user by assistive
technologies without receiving focus", and its Understanding page lists "18 results returned" among them; a selection
bar that appears is a visual event until something says it. Row boxes that share one name are
[PAT-021](#pat-021--controls-in-repeated-rows-can-be-told-apart) in a table.
**Verify.**
- audit: `selection-audit.js#select-row-named`
- audit: `selection-audit.js#select-all-reflects-some`
- audit: `selection-audit.js#select-all-reflects-all`
- audit: `selection-audit.js#select-count-announced`
- manual: [procedure](manual-checks.md#pat-043)
**Decide.** The wording of the row names and of the count.
**Default.** `aria-label="Select …"` with the row's name on each row box; the header box set by script; a
`role="status"` element that holds "N selected" and is empty when nothing is chosen.
**Refs.** [MDN, input type=checkbox](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/checkbox); [W3C APG, Checkbox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/checkbox/); [WCAG 2.2, Understanding 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html).
**Status.** Beta.
**Evidence.** MDN describes a parent box over child boxes; a table's header box over its rows is that arrangement, and
that reading is this system's. APG says a partly checked box has `aria-checked="mixed"` and that the parent can change
the whole group; it does not say how a native `indeterminate` is announced. Chromium's accessibility tree, read over the DevTools protocol, has a native header box with `indeterminate` set as `checked: mixed`; what a screen reader says for it is on the [screen-reader sheet](screen-reader-sheet.md) (T6). The
audit's name check is an approximation of the browser's (labels, `aria-label`, `aria-labelledby`, a title). Whether a
status that reads "2 selected" is the best thing to hear is not something a source says. The audit reads a live region's
text changing to include the count; it cannot hear it.

### PAT-044 · A range can be chosen with Shift, by mouse and by keyboard

**Rule.** Shift-click on a row's checkbox chooses every row between it and the last one chosen. Shift with Space on a
focused checkbox does the same, so the range is not a mouse-only feature.
**Why.** A list of fifty rows with one batch action is fifty clicks without it, and a pointer-only shortcut leaves
keyboard users with the slow way (WCAG 2.1.1). The range is read from the `click` event, because a `change` event is a plain
`Event` and carries no `shiftKey`. Space on a checkbox dispatches a click, and with Shift held the click carries
`shiftKey` in Chromium and WebKit, but not in Firefox, which sends it with `shiftKey` false (see Evidence). A handler on `click` serves both only if it
also knows Shift from the keys.
**Verify.**
- audit: `selection-audit.js#select-shift-range`
- audit: `selection-audit.js#select-range-keyboard`
**Decide.** Whether to offer a range at all; it earns its place on lists long enough to need it.
**Default.** A `click` handler on each row box that fills from the last one chosen, reading `event.shiftKey` or a flag set while Shift is down (`keydown` and `keyup` on Shift).
**Refs.** [WCAG 2.2, Understanding 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html).
**Status.** Experimental.
**Evidence.** The only sources read are third-party guides describing Shift-click ranges in Gmail; no official page was
read and no design system's. Measured 2026-12-11 by logging the events in Playwright's three engines on Linux: Shift with Space produces a click with `shiftKey` true in Chromium and WebKit, and a click with
`shiftKey` false in Firefox, where the keydown and keyup still carry `shiftKey` true. The audit's passing fixtures track Shift from the keys. Safari itself was not tried. That `change` carries no `shiftKey` follows from its being a
plain `Event`, and was not tried. The audit chooses the first row and then Shift-chooses the
third; it does not check the range across a page boundary.

### PAT-045 · The batch bar leaves the filters and the list usable

**Rule.** Choosing rows raises a bar of the batch actions, and the bar appears only while something is chosen. It does
not replace the filters, and it does not cover the rows being chosen: a person can change a filter with rows chosen.
**Why.** A bar that replaces the filter row takes away the controls someone needs in the middle of choosing, and a bar
pinned at the top of a long list is out of reach exactly when the choosing is done, because choosing happens while
scrolling.
**Verify.**
- manual: [procedure](manual-checks.md#pat-045)
**Decide.** Where the bar sits (above the list, or floating at the bottom of the viewport), and whether row actions
are disabled while rows are chosen.
**Default.** A bar below the filters, present only while rows are chosen.
**Refs.** [Carbon Design System, Data table](https://carbondesignsystem.com/components/data-table/usage/).
**Status.** Experimental.
**Evidence.** Carbon puts the bar at the top of the table once an item is chosen, and says that "single action icons and
overflow menus on the row should be disabled" in batch mode; this rule does not decide the second, and its page does not
say the bar replaces the filters. The rest is one report from an app whose bar replaced its filter row. The claims that
other products float or do not replace were not checked. It has no automated check, because it is about how the page
holds together while choosing.

### PAT-046 · A column is pinned only where the table scrolls, and it leaves room

**Rule.** A column is frozen only on a table that overflows its container at some width, and the frozen column takes no
more than half of the scrolling area at any width where the table scrolls. A table that fits, at every width, freezes
nothing.
**Why.** A frozen column exists to keep the row's identity in view while the rest scrolls. On a table that never
scrolls there is nothing for it to stay in view of, and on a narrow screen it only takes room; a frozen column that
fills most of the area leaves little to scroll.
**Verify.**
- audit: `pinned-columns-audit.js#pin-only-when-scrolls`
- audit: `pinned-columns-audit.js#pin-leaves-room`
**Decide.** Which column identifies the row, and so which is frozen; the widths to try.
**Default.** Freeze the column that names the row, on a table that scrolls. The audit tries 1440, 1024 and 390px.
**Refs.** None.
**Status.** Experimental.
**Evidence.** No published source read. The half is this system's threshold, from a table whose frozen name column held
more than half of a phone in landscape; the widths are the audit's choice, not a standard. A cell is read as frozen when
it computes to `position: sticky` with a `left` or a `right`, or, where the table scrolls, when a cell of the first
body row holds still while the container is scrolled to its far end; the second reading finds a column held by script,
for example a transform that follows the scroll. It cannot see a column held by script on a table that never scrolls.

### PAT-047 · A scrolling table shows that it scrolls, at the edge that has more

**Rule.** A table that scrolls sideways shows that it does, with a signal at whichever edge has content behind it and
none at an edge that has nothing. The signal does not lie over a frozen column or over text.
**Why.** A scrollbar can be drawn only while it is being used (an overlay scrollbar), and a visible one sits at the foot of
the table, which may be below the fold; neither tells a person with a mouse that there is more. The keyboard and the
screen reader are served by the scroll box being a named, focusable region
([CMP-088](components.md#cmp-088--a-wide-table-scrolls-and-the-keyboard-can-scroll-it)), and the checks on that role
and name do not look at this. A fade drawn over text lowers its contrast, and WCAG 1.4.3 applies to the text under it.
**Verify.**
- manual: [procedure](manual-checks.md#pat-047)
**Decide.** What the signal is (a shadow at the edge, a rail), and its strength.
**Default.** An inset shadow at the edge that has content behind it, ending where a frozen column begins.
**Refs.** [WCAG 2.2, Understanding 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html).
**Status.** Experimental.
**Evidence.** No published source read for the signal. The rule comes from one app whose wide tables had a named
region and no visible sign that they scrolled; the strength and form of the signal are left to the adopter, and the
reasoning about a fade is this system's. It has no automated check, because what makes a signal perceptible is a
person looking.

### PAT-048 · A frozen column never leaves a focused control wholly hidden

**Rule.** When a control in a scrolling table receives keyboard focus, it is not entirely under the frozen column.
Whichever way the person moves, the control is scrolled to clear the frozen column, not to the container's edge.
**Why.** WCAG 2.4.11: "When a user interface component receives keyboard focus, the component is not entirely hidden
due to author-created content." Its Understanding page lists "sticky footers, sticky headers, and non-modal dialogs"
as the content that overlaps focused items, and names the technique "C43: Using CSS scroll-padding to un-obscure
content". A browser scrolls a focused control only until it is inside the container, which is under a column frozen at
the same edge.
**Verify.**
- audit: `pinned-columns-audit.js#pin-does-not-hide-focus`
**Decide.** The clearance: the frozen column's width, or more.
**Default.** `scroll-padding` on the scroll container, at the edge the column is frozen to, at least as wide as the
frozen column.
**Refs.** [WCAG 2.2, Understanding 2.4.11](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html).
**Status.** Beta.
**Evidence.** The Understanding page is about sticky headers and footers; a frozen column is the same mechanism at a
side, and that reading is this system's. The criterion says "entirely hidden", and so does the audit: a control with
any visible part passes, even though a focus ring half under a column is still a poor result. The audit moves focus
to up to 30 controls in each table at each width, from each end of the scroll, and looks at twenty-one points on each;
a column frozen by script is read as frozen ([PAT-046](#pat-046--a-column-is-pinned-only-where-the-table-scrolls-and-it-leaves-room)),
and sticky content that is not a table cell is not seen. A check for a control only partly covered was tried and not
kept. On a column frozen to the right, in one twelve-column fixture in Chromium, a control that was already partly under
the column stayed 14% covered after it took focus, with `scroll-padding-right` set anywhere from 105 to 180px and with
`scroll-margin` on the control as well, so the audit would have failed pages with no remedy this system can show.

## Filtering in place

A list that changes without a page load, when a filter changes. The bar itself is [Filter bar](components.md#filter-bar); this
section is what the rest of the page does about it. [CMP-094](components.md#cmp-094--changing-a-filter-does-not-submit-by-itself)
lets a bar that updates its list in place apply a change without a button, and says so; these are the things that
case then owes the people who cannot see the list change. Reference: `/dashboard?live=1` on the reference app.

### PAT-049 · A list that filters in place says how many results it now holds, and focus stays where it was

**Rule.** When changing a filter replaces the rows without a page load, a status region (`role="status"`) says how many
results there are now, in words ("12 results", "No results"), and focus stays on the control that was changed.
**Why.** WCAG 4.1.3 asks that status messages "can be programmatically determined through role or properties such that
they can be presented to the user by assistive technologies without receiving focus", and its Understanding page gives
"18 results returned" and "No results returned" as examples of such messages. Without it a screen-reader user changes a
filter and hears nothing: the list changed, and nothing says so. GOV.UK's search had this exact shape, a filter whose
checkboxes updated the results on the right, and its fix was "to update only the result count" in a live region.
**Verify.**
- audit: `live-results-audit.js#live-count-announced`
- audit: `live-results-audit.js#live-focus-stays`
- manual: [procedure](manual-checks.md#pat-049)
**Decide.** The words of the count, and whether a filter that is applied by a button, or whose results are far from
the control, moves focus to the results heading instead. The VA.gov design system describes both approaches and says
"Don’t combine live region and focus management approaches on the same results update"; its guidance for filtering
is "move focus to the results description or the results heading". This system takes the live region for a filter
that applies on change, because the person is still in the control and WCAG 4.1.3 asks for the message without focus.
**Default.** One `<p role="status">` above the results, holding "N results" and written after the results settle.
**Refs.** [WCAG 2.2, Understanding 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html); [GOV.UK Technology blog, Improving accessibility on GOV.UK search (2014)](https://technology.blog.gov.uk/2014/08/14/improving-accessibility-on-gov-uk-search/); [VA.gov Design System, Search results](https://design.va.gov/templates/search-results).
**Status.** Beta.
**Evidence.** The criterion, its examples and the GOV.UK account are read; the GOV.UK post is from 2014. The audit
chooses another option in the first select outside the results, and requires the status text to change and to hold a
digit or the word "no"; it reads text and cannot hear it, and two filters that happen to leave the same count read as
silent. It tries a select only, not a checkbox or a text filter's result. Whether the count is heard, once, is the
[screen-reader sheet](screen-reader-sheet.md) (T7).

### PAT-050 · The count is written into a region the update does not replace, and the results are not a live region

**Rule.** The status region is on the page before anything is filtered and is the same element afterwards: it is
outside the part the update replaces, and only its text changes. The result list, and anything that holds its rows, is
not a live region.
**Why.** MDN: "Establish the live region before updating its content", and "The most reliable way to ensure that live
regions are registered is to include them in the initial markup"; "Assistive technologies will generally only announce
dynamic changes in the content of a live region." A region that is rewritten along with the results is a new element
each time, with nothing for assistive technology to see change. The other way round is worse: GOV.UK found that wrapping
the results in a live region meant "their screen reader is going to read out every single search result which is way
too much information", and fixed it by placing the count in a live region outside the results, "outside of the
Mustache templates".
**Verify.**
- audit: `live-results-audit.js#live-region-persists`
- audit: `live-results-audit.js#live-results-not-live`
**Decide.** Nothing: holds as written.
**Default.** The region sits beside the filter bar, outside the container the update replaces.
**Refs.** [MDN, ARIA live regions](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Guides/Live_regions); [GOV.UK Technology blog, Improving accessibility on GOV.UK search (2014)](https://technology.blog.gov.uk/2014/08/14/improving-accessibility-on-gov-uk-search/); [VA.gov Design System, Search results](https://design.va.gov/templates/search-results).
**Status.** Beta.
**Evidence.** MDN's page says "Behavior can vary across browser and assistive technology combinations", so these are the
most reliable arrangement, not a guarantee. MDN has no sentence about a region that is itself replaced; that a replaced
region announces nothing is this system's reasoning from "only announce dynamic changes", and the screen-reader sheet
([T2](screen-reader-sheet.md)) tests the nearest case. The audit reads whether the element it found before the change is
still connected and outside the results, and whether the results or any ancestor, or any live region inside them that holds
two or more rows, is live.

### PAT-051 · A text filter waits for a pause; a choice applies at once

**Rule.** A text filter applies after the person pauses (about 400 ms), so typing a word costs one update and one
announcement, not one per letter. A select, a checkbox or a date applies at once. A choice that only reveals more
controls (a "Custom" range) applies nothing, because nothing has been chosen yet.
**Why.** Every keystroke that reaches the server is a request, and a status that changes on every letter is announced
on every letter; MDN's polite live region waits "whenever the user is idle", and its worked example announces only the
planet "finally chosen", which is the behavior this asks the page to have on purpose. The date range picker's
350 ms ([CMP-085](components.md#cmp-085--custom-dates-commit-once-after-a-pause)) is the same rule for two fields.
**Verify.**
- audit: `live-results-audit.js#live-text-debounced`
- manual: [procedure](manual-checks.md#pat-051)
**Decide.** The delay, and which controls apply at once.
**Default.** 300 to 400 ms for a text field; no delay for a select, checkbox or date.
**Refs.** [MDN, ARIA live regions](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Guides/Live_regions).
**Status.** Experimental.
**Evidence.** No source gives a number. 400 ms is what one app settled on and 350 ms is CMP-085's, itself a guess; the audit
types five characters 40 ms apart, waits 1.5 s, and fails more than one request or more than one change to the status. It
does not know which controls ought to apply at once, so the second half of the rule is manual.

### PAT-052 · A loading state appears only when the response is slow

**Rule.** An in-place update shows a loading state only when the response takes longer than about a second. A faster
one shows the new rows and nothing else.
**Why.** Nielsen: "Normally, no special feedback is necessary during delays of more than 0.1 but less than 1.0 second",
and "for delays of more than 1 second, indicate to the user that the computer is working on the problem". A loading
message that flashes for a fast response is a flicker that means nothing, and a live region that says "Loading…" for it is
heard for nothing ([PAT-017](#pat-017--the-status-stays-quiet-while-nothing-is-settling) is the same rule for a save).
**Verify.**
- manual: [procedure](manual-checks.md#pat-052)
**Decide.** The delay.
**Default.** One second, as in PAT-017.
**Refs.** [Nielsen Norman Group, Response Times: The 3 Important Limits](https://www.nngroup.com/articles/response-times-3-important-limits/).
**Status.** Experimental.
**Evidence.** The limits are about perceived response time, from 1993; applying them to a filter's loading state is this
system's reasoning, and the one-second figure is Nielsen's, not measured here.

### PAT-053 · An in-place filter keeps the address in step

**Rule.** When an in-place update changes the filters, the address changes to say so, so the filtered view can be shared,
bookmarked and reloaded.
**Why.** [CMP-092](components.md#cmp-092--applying-filters-is-a-get-request) makes a filtered view a URL that can be shared. A
list that updates without a page load keeps that property only if the page writes the address itself; otherwise a
reload shows the unfiltered list, and the link someone copies does not carry what they were looking at.
**Verify.**
- audit: `live-results-audit.js#live-url-in-step`
**Decide.** Whether each change is a new history entry (Back steps through filters) or replaces the last.
**Default.** Replace the entry, so Back leaves the list and does not step through every filter.
**Refs.** [MDN, GET](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods/GET).
**Status.** Experimental.
**Evidence.** No source was read on updating the address from a script; the rule is CMP-092's reasoning applied to the
in-place case. The audit reads the address after one select change and requires it to carry that select's name and value.

### PAT-054 · The export and every link built from the filters follow an in-place change

**Rule.** After an in-place update, the export control, and any other link or control the page builds from the current
filters, carries the filters now in force.
**Why.** An export link that is rendered once keeps the filters the page loaded with. A person who filters, then exports,
gets the previous list in a file that looks right, which is a worse failure than a stale table because nothing on the
screen says otherwise. It is [PAT-038](#pat-038--an-export-keeps-the-filters-in-force-and-says-what-it-covers) for the
case PAT-038's audit does not reach, because that audit loads each page and does not change a filter.
**Verify.**
- audit: `live-results-audit.js#live-export-follows`
**Decide.** Nothing: holds as written.
**Default.** The script that updates the list updates the export link in the same step.
**Refs.** None.
**Status.** Experimental.
**Evidence.** This system's reasoning, from a defect one app had. The audit reads the export control's address after a
select change and requires it to carry that select's name and value; a page with no export control is not compared.

### PAT-055 · A control that applies to the whole table goes on the filter row

**Rule.** A control that acts on the table as a whole ("Show totals", a column picker, a density toggle) sits on the filter
row, beside the filters, and not in a band of its own above the table.
**Why.** A control whose effect is "across every row matching the current filters" belongs next to the filters that decide
the rows, and a band with one control in it costs the table its height for nothing.
**Verify.**
- manual: [procedure](manual-checks.md#pat-055)
**Decide.** Which end of the row it goes at; the filter bar's end slot is the default.
**Default.** The bar's actions slot.
**Refs.** None.
**Status.** Experimental.
**Evidence.** One app's report, with measurements that are that app's own and are not carried here. No source was read.

## Navigation and app shell

The frame around every page: the persistent navigation, the banner, and what a page does when it is printed. The pieces are in
[Accessibility](accessibility.md) (landmarks, [A11Y-001](accessibility.md#a11y-001--one-landmark-of-each-kind-uniquely-named);
the skip link, [A11Y-002](accessibility.md#a11y-002--a-skip-link-is-the-first-focusable-element), which a page with nothing
to skip does not need) and [Components](components.md) (page tabs, [CMP-028](components.md#cmp-028--a-tab-that-goes-to-another-url-is-a-link-not-an-aria-tab)
and [CMP-029](components.md#cmp-029--the-tab-strip-stays-where-it-is)). Which destinations an app has, and how its
navigation is divided, is the app's own information architecture; this section is the discipline that holds whatever it is.
Reference: the reference app's layout.

### PAT-056 · Persistent navigation says where you are, on every page behind it

**Rule.** On every page the navigation links to, including every tab of a tabbed section, exactly one item in the persistent
navigation is marked as the current one (`aria-current`), and that item is visible: a collapsible group that holds it is
open when the page loads.
**Why.** MDN: "Only mark one element in a set of elements as current with `aria-current`", and its `page` value
"Represents the current page within a set of pages". WCAG 2.4.8 (Location, AAA) asks that "Information about the user's
location within a set of web pages is available", and lists "G128: Indicating current location within navigation bars"
and "ARIA26: Using aria-current to identify the current item in a set" as sufficient techniques. A page that marks nothing
leaves the navigation claiming the person is nowhere, and a group that shuts around them takes their place away.
**Verify.**
- audit: `nav-current-audit.js#nav-marks-current`
- audit: `nav-current-audit.js#nav-current-visible`
**Decide.** How the current item looks, and whether a parent of the current item is marked too (the item itself is the only
one `aria-current` names).
**Default.** `aria-current="page"` on the link, styled off that attribute so the two cannot disagree, and the group that
holds it open on load.
**Refs.** [MDN, aria-current](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-current); [WCAG 2.2, Understanding 2.4.8](https://www.w3.org/WAI/WCAG22/Understanding/location.html).
**Status.** Beta.
**Evidence.** The attribute, the one-only sentence and the techniques are read. That a group should open for the page inside
it is this system's reasoning, from one app's report that a navigation shut underneath someone who moved to the second
tab of a section: its list of controllers that mark an item named only the first tab's. 2.4.8 is AAA, so this system adds
it to what AA asks. The audit takes every link in the persistent navigation (outside `main`) and every link in a tab strip,
visits each, and reads the navigation there; a link that signs the audit out is skipped. It does not decide whether the
marked item is the right one, only that there is one, and `tab-set-audit.js` reads the strip's height as well.

### PAT-057 · Every signed-in page says which tenant the person is acting in

**Rule.** Where one person can act in more than one organization, account or workspace, the current one is named in the
banner of every signed-in page, not only where it is convenient.
**Why.** A person who works across tenants and acts on a page that does not say which one it is can believe they are
in another, and nothing on the page would correct them. The cost is a record created, changed or deleted in the wrong place,
and a constant visible context prevents it structurally instead of relying on the person to remember.
**Verify.**
- audit: `tenant-shown-audit.js#tenant-shown`
**Decide.** Where in the banner it sits, how a long name is shortened (so that two similar names stay apart), and how a person
switches.
**Default.** The tenant's name as text in the header, on every signed-in page.
**Refs.** None.
**Status.** Experimental.
**Evidence.** Reasoning from the cost of the mistake, and one app's rule. A web search for guidance found product blogs and an
issue tracker that say the same thing; none was read in full, and no standard or design system was found that states it. The
audit needs the adapter to name the signed-in account's tenant, looks for that text in the banner of each page, and reports
nothing examined when it is not given one. It cannot tell that a person can switch, or that destructive confirmations
repeat the name.

### PAT-058 · A page that is printed prints its content and not its chrome

**Rule.** A page that people print or save as a PDF hides, in print, the navigation, the banner and any complementary
region, keeps its main content, and fits the width of the paper.
**Why.** MDN: "The `print` media type sets the styles for printed media; these styles will only be used for printed content",
and its example sets `display: none` on a header, a footer and a navigation for print. A page printed with its rail
spends the paper on things that do nothing there, and a table wider than the paper loses its edge.
**Verify.**
- audit: `print-audit.js#print-hides-chrome`
- audit: `print-audit.js#print-main-shown`
- audit: `print-audit.js#print-fits-page`
**Decide.** Which pages are printed, and what else is left off (buttons, filters). A page with its own print layout instead
of print styles is also a valid answer.
**Default.** `@media print` rules in the page's stylesheet; no separate print layout.
**Refs.** [MDN, Printing](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Media_queries/Printing).
**Status.** Experimental.
**Evidence.** MDN shows hiding the navigation and does not say a page must. The audit emulates the print media type at 816
CSS pixels (US Letter at 96 per inch, 8.5 inches), without the paper's margins, so a page 800 pixels wide passes where
the printed page would be narrower; A4 is 794. It reads what is on the page and does not make a PDF. The adapter lists
the pages that are printed, and with none the audit examines nothing and says so.

### PAT-059 · Icons in a navigation mark one level of it, the same way throughout

**Rule.** In a navigation with levels, the icons mark exactly one: the top level (a standalone item, a group header)
has icons throughout or none has, and the items nested inside a group do not. A level is never half iconed.
**Why.** An icon on some items and not others, or at two depths, gives the eye several columns of glyphs and stops any of them
meaning anything; the origin app's rail was reported as busy until this was done.
**Verify.**
- manual: [procedure](manual-checks.md#pat-059)
**Decide.** Which level has icons, or whether none does.
**Default.** Icons on the top level; nested items indented, with none.
**Refs.** None.
**Status.** Experimental.
**Evidence.** One app's report, and its fix. No published source on mixing icons within a level was read.

### PAT-060 · One glyph means one thing across the whole app

**Rule.** A symbol used for one meaning in the navigation is not used for another meaning anywhere else in the app: the same
glyph never marks "needs attention" in one place and "help" in another.
**Why.** A person learns a glyph from where they first meet it, and a second meaning contradicts the first.
**Verify.**
- manual: [procedure](manual-checks.md#pat-060)
**Decide.** The glyphs and their meanings; this system's icon set is in [Foundations](foundations.md).
**Default.** A list of glyphs and meanings kept with the icon set, and a check of the whole app against it.
**Refs.** None.
**Status.** Experimental.
**Evidence.** One app's report (a circled question mark that meant both). No source was read.

### PAT-061 · A navigation item's weight follows its depth, not whether it expands

**Rule.** Every item at one level has one visual weight, whether it expands a group or goes straight to a page; nested items
are lighter. Whether an item opens something is shown by a disclosure marker, and depth by weight and indent, and the two
signals stay apart. A label that is a control does not borrow the convention of a static label (all capitals, small type).
**Why.** An item that goes straight to a page, drawn at the weight and indent of a nested child, reads as a child that lost
its parent. A convention that elsewhere means "not interactive" changes what it means when it is put on a control.
**Verify.**
- manual: [procedure](manual-checks.md#pat-061)
**Decide.** The weights and the disclosure marker.
**Default.** One weight for every top-level item, a lighter one for nested items, a chevron for "this opens".
**Refs.** None.
**Status.** Experimental.
**Evidence.** One app's report. The origin app notes that several products mark disclosure by an affordance and depth by type;
that was not checked here, and no source was read.

### PAT-062 · A navigation group is small enough to be a group

**Rule.** A group in a navigation has a size above which it stops being a group, and a group that reaches it becomes a page
of its own, linked from the navigation.
**Why.** A group of fifteen is a menu inside a menu, and a person has to open it to find out what is in it.
**Verify.**
- manual: [procedure](manual-checks.md#pat-062)
**Decide.** The number.
**Default.** About seven items.
**Refs.** None.
**Status.** Experimental.
**Evidence.** The number is the origin app's, where a group of fifteen was turned into a page. No source gives one.

### PAT-063 · A navigation is ordered by how often its items are used

**Rule.** The most visited destination comes first, then the groups of work by what they act on, then read-only and reporting
views of that same work, then account-level items last.
**Why.** People consult a report about their work less often than they do the work, so the reporting items sit below it.
**Verify.**
- manual: [procedure](manual-checks.md#pat-063)
**Decide.** The order, and what counts as frequent for the app's people.
**Default.** Dashboard first, working groups, reports, then the account item at the bottom.
**Refs.** None.
**Status.** Experimental.
**Evidence.** Reasoning. The origin app states that several products order a rail this way; that was not checked here, and
no source was read.

## Page composition

How a page is put together from the components: where a summary goes, how a grid of cards is built, how a record's details are
laid out, and what happens to an address that no longer has a page. The figures themselves are [Components](components.md)
([CMP-016](components.md#cmp-016--a-figure-and-its-label-are-a-namevalue-group-label-first) to
[CMP-019](components.md#cmp-019--a-band-of-figures-never-leaves-one-alone-in-its-last-row)), and the link text on a hub's entries is
[COPY-001](copy.md#copy-001--a-links-purpose-can-be-determined-from-its-text-and-its-context). Reference: the reference app's
project page and its retired report address.

### PAT-064 · A retired page redirects permanently to the page that replaced it

**Rule.** When a page is removed or merged into another, its address answers with a permanent redirect (301 or 308) to the page
that replaced it, and that page answers. It does not return 404, and it does not redirect temporarily.
**Why.** W3C's guidance on addresses: "A cool URI is one which does not change." A page's address may be held somewhere outside
the project's control (a bookmark, an old email, another site's link) that nobody here can update. MDN: a 301 "indicates that the
requested resource has been permanently moved to the URL in the Location header", and "Search engines receiving this response will
attribute links to the original URL to the redirected resource". A temporary redirect says the old address is still the right one.
**Verify.**
- audit: `retired-pages-audit.js#retired-redirects-permanently`
- audit: `retired-pages-audit.js#retired-lands-on-replacement`
**Decide.** Which pages are retired, and what replaces each. A page with no replacement answers 410 Gone, or a page that says so;
that is a different rule and not this one.
**Default.** A server-side 301 from each retired address to its replacement, kept as a list the audit reads.
**Refs.** [W3C, Cool URIs don't change](https://www.w3.org/Provider/Style/URI); [MDN, 301 Moved Permanently](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/301).
**Status.** Beta.
**Evidence.** The two sources are read and say what is quoted; W3C's page advises keeping addresses stable and mapping them to where the
files now live; it does not itself prescribe a redirect for a removed page, so that step is this system's. The audit knows only the pages the adapter lists as retired; it cannot find a retired page the list
leaves out. One app removed four summary reports and redirected each to the list they were copied from.

### PAT-065 · A summary sits on the page that holds the data it summarizes

**Rule.** Totals and counts for a set of records go at the top of the page that lists those records, driven by the same filters
as the rows beneath them. A page whose only job is to summarize another page's data is not built.
**Why.** A person looking at a filtered list should not have to leave it to see the total, and a separate summary has fewer filters
than the list it copies, so the two disagree. One app's four summary pages each had one filter against the list's seven, showed no
table, and linked back to the list they summarized.
**Verify.**
- manual: [procedure](manual-checks.md#pat-065)
**Decide.** Which figures, and whether the band collapses on a narrow screen.
**Default.** A band of figures ([Stats](components.md#stats)) above the table, scoped by the same filters.
**Refs.** None.
**Status.** Experimental.
**Evidence.** One app's removal of four pages, and the reasoning above. No published source was read. A report that is a
different cut of the data (over time, across records) rather than a copy of a list's totals is a different page and not this rule.

### PAT-066 · A grid of cards is built from a shared unit of content

**Rule.** Cards in a grid that should look alike hold a shared unit of content (one line per entry, with a limit), not different
volumes of content stretched to a common height.
**Why.** Stretching equalizes a card against the others in its row only. One app's subject cards holding one to four reports each
ran from 143 to 378 px tall, and a tile per report, uniform, pushed the rest of the page below the fold.
**Verify.**
- manual: [procedure](manual-checks.md#pat-066)
**Decide.** The unit and the limit per card.
**Default.** A grid of equal-height cards (`auto-rows-fr` or the equivalent), each holding one line per entry.
**Refs.** None.
**Status.** Experimental.
**Evidence.** One app's measurement; no source. An audit comparing card heights was not written: the threshold would be this
system's invention, and the failure is which content a card holds, not its pixels.

### PAT-067 · A hub's entries carry a short qualifier, and a link names its destination

**Rule.** The entries of a page that exists to lead to other pages (a hub of reports, a settings index) each carry a short
qualifier, a few words, rather than a descriptive sentence; and a link from one page to another names where it goes, never "see
more".
**Why.** A hub is read as a menu, and a sentence per entry turns scanning into reading. A generic link between two pages that look
related is the case where the generic label is most tempting.
**Verify.**
- manual: [procedure](manual-checks.md#pat-067)
**Decide.** The qualifier, if any.
**Default.** A name, then a qualifier of a few words.
**Refs.** [COPY-001](copy.md#copy-001--a-links-purpose-can-be-determined-from-its-text-and-its-context).
**Status.** Experimental.
**Evidence.** The link half is COPY-001 (WCAG 2.4.4) applied to hubs. The qualifier half is one app's report; no source.

### PAT-068 · A record's details are a description list

**Rule.** The label and value pairs of a record (a donor, a date, a status) are a `<dl>` with a `<dt>` for each label and a
`<dd>` for its value. A long list is grouped under headings, not one unbroken run.
**Why.** GOV.UK's summary list: "The summary list uses the description list (`<dl>`) HTML element", "so only use it to present
information that has a key and at least one value." Label and value as plain paragraphs give assistive technology no relationship
between them. [CMP-016](components.md#cmp-016--a-figure-and-its-label-are-a-namevalue-group-label-first) gives the same reasoning
for figures, with the HTML Standard's and MDN's text.
**Verify.**
- manual: [procedure](manual-checks.md#pat-068)
**Decide.** The layout (side by side, stacked), and how many pairs make a group.
**Default.** One `<dl>` per group, groups under a heading.
**Refs.** [GOV.UK, Summary list](https://design-system.service.gov.uk/components/summary-list/); [MDN, dl](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dl).
**Status.** Beta.
**Evidence.** The element's purpose is read. The grouping advice (a handful of pairs, then a heading) is one app's, with no source.
An audit that finds label and value pairs that are not a `<dl>` was not written: telling a label from a sentence by machine
would produce findings that are not defects.

### PAT-069 · A value that is missing is marked, and a field that cannot apply is left out

**Rule.** In a record's details, a field that applies but has no value yet shows a mark that says so (a dash, a stated "Not
provided", or a link that lets the person add it), never a blank; a field that cannot apply to this record is omitted with its
label.
**Why.** GOV.UK: for missing information, "Show a link to the appropriate question page in the `value` column so the user can
enter the missing information". A label with nothing beside it reads as a bug and a screen reader announces the next label as its
value. A label beside a dash for a field that could never apply reads as an empty field when it is a field the record cannot have.
**Verify.**
- audit: `detail-list-audit.js#detail-value-not-blank`
- audit: `detail-list-audit.js#detail-term-has-value`
**Decide.** The mark for a missing value, in one place so every page uses the same.
**Default.** An em dash from one shared helper, or a link to add the value where the person can.
**Refs.** [GOV.UK, Summary list](https://design-system.service.gov.uk/components/summary-list/).
**Status.** Beta.
**Evidence.** The missing-value half is GOV.UK's, which names a link and not a dash; the dash is one app's, and a hand-written
"Not defined" in that app was read as content. The omission half is one app's report (a card that always printed "Unassigned:"
beside a status that already said why) and has no source. The audit finds a blank value and a label with none; it cannot tell
that a value which is present is the wrong one, or that a field shown cannot apply.

### PAT-070 · An in-place update does not clear a message raised earlier

**Rule.** A message that describes something that happened (a save, a send) stays when a filter or another in-place update
changes the page, and clears on the next navigation or when dismissed.
**Why.** Removing a message moves everything below it, under a pointer that is often already over a row's action; a layout shift in
response to an unrelated action is a hazard, and the message still describes a thing that did happen.
**Verify.**
- manual: [procedure](manual-checks.md#pat-070)
**Decide.** Nothing.
**Default.** The message region is outside the replaced results, as [PAT-050](#pat-050--the-count-is-written-into-a-region-the-update-does-not-replace-and-the-results-are-not-a-live-region) asks of the status region.
**Refs.** [CMP-009](components.md#cmp-009--a-notice-about-an-event-and-a-notice-about-a-state-are-different-components).
**Status.** Experimental.
**Evidence.** One app removed the message on filtering for a time and put it back for this reason. No source was read.
