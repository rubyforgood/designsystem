# Manual checks

Procedures for the rules, or parts of rules, that no audit in this suite verifies. A rule's
**Verify** field links here with `manual:` and the rule's ID anchor. Each procedure says what to look
at, how, and what counts as a pass, so that "checked by hand" means the same thing every time.

A manual check is weaker than an automated one: it is only as good as the day it was run. Record
the date, the pages sampled and who ran it in your own decisions log. See the
[`wcag-conformance`](../plugin/skills/wcag-conformance/SKILL.md) skill for sampling.

<a id="a11y-001"></a>
## A11Y-001 · Landmarks

**Look at.** The page's landmark list: the browser's accessibility tree, or a screen reader's
landmarks list (VoiceOver rotor, NVDA elements list).
**Pass.** Exactly one `main`. Each `nav` has a distinct label. No two landmarks of the same kind share
a name. Run on one page per distinct layout, not every page.

<a id="a11y-002"></a>
## A11Y-002 · The skip link does not shift the layout

**Look at.** The top of a page, with the keyboard.
**How.** Load the page, press Tab once, and watch the content below the skip link.
**Pass.** The skip link appears and the page content does not move. Check at a narrow and a wide
viewport.

<a id="a11y-003"></a>
## A11Y-003 · Heading outline

**Look at.** The page's heading outline (a browser extension, or the accessibility tree).
**Pass.** One `h1`. No level is skipped on the way down. Each heading describes the section under it.

<a id="a11y-011"></a>
## A11Y-011 · Disabled versus live

**Look at.** Every control that can be pressed with nothing to do.
**How.** List them (reset buttons, a "Today" control already on today, the first and last page in
pagination). For each, ask what pressing it costs.
**Pass.** A control that costs something (a reload, a navigation to where you already are) is
disabled, with the reason available as text. A control that costs nothing is live, and the state it
would lead to is visible some other way.

<a id="a11y-013"></a>
## A11Y-013 · The focus ring is visible against what surrounds it

**Look at.** The focus ring on each kind of control, on each kind of background the control sits on.
**How.** Tab to the control, wait for any transition to finish, and look. Measure the ring's color
against the adjacent background if it is not obvious.
**Pass.** The ring is clearly visible, and is not the same color as the surrounding text or
background. Be suspicious of any ring set only with a utility that falls back to `currentColor`.

<a id="a11y-015"></a>
## A11Y-015 · Color is not the only signal

**Look at.** Every place color carries meaning: status, validation, required, selected, charts,
links.
**How.** View the page in grayscale (a browser's rendering emulation or an OS filter).
**Pass.** Every meaning is still recoverable: a word, an icon, a pattern, or a position carries it.

<a id="a11y-016"></a>
## A11Y-016 · A link is identifiable by more than color

**Look at.** Links sitting in or beside body text.
**How.** Measure the link color against the surrounding text color (not the background), and hover
and focus the link.
**Pass.** Either the link color has 3:1 contrast against the surrounding text, or the link carries a
non-color cue (an underline) at rest, and a cue on hover and on keyboard focus.

<a id="a11y-018"></a>
## A11Y-018 · Non-text contrast

**Look at.** Each kind of control's boundary and state indicators.
**How.** For each, decide what identifies it as a control. Measure only the part that is the sole
signal.
**Pass.** A bare input or checkbox whose boundary is the only signal has that boundary at 3:1 or
better against its background. Do not fail a control that is identified by a fill, a label and
padding, or a position, on its border alone.

<a id="a11y-025"></a>
## A11Y-025 · Placeholders and empty date fields

**Look at.** Every input and textarea with a placeholder, and every native date field, empty and focused, in
Safari and Firefox as well as Chromium.
**How.** Open each form with the field empty. Read the placeholder against the field. Tab into a date field
and through its segments. Measure with the browser's color picker or a screenshot, not by eye.
**Pass.** Placeholder text and an empty date field's segments are 4.5:1 or better against the field, and
lighter than a typed value. The focused segment is readable against its own highlight.

<a id="a11y-019"></a>
## A11Y-019 · User-supplied URLs

**Look at.** Every field that accepts a URL a user supplies, and every place it is rendered as a link.
**How.** (1) Run your stack's static analyzer for unsafe link rendering. (2) For each field, enter
`javascript:alert(1)`, `JaVaScRiPt:alert(1)`, and `javascript:alert(1) http://example.com`, in
every way the value can be written (form, import, console). (3) Render the page that shows it, and
run `unsafe-link-audit.js` against it: it reports any `javascript:`, `vbscript:` or `data:` link on
the screens it visits, which automates the rendered half of this check.
**Pass.** No script scheme survives as a clickable link. A rejected or sanitized value renders as
plain text, not nothing. The write-time validation (that a bad value is refused when saved) is what
remains manual; the audit cannot see a value on a screen it does not load.

<a id="a11y-023"></a>
## A11Y-023 · Click-only elements

**Look at.** Anything that responds to a click but is not a link, button or other native control.
**How.** Click it, then try to do the same thing from the keyboard. This is the half the audit cannot
see: it reports elements with a direct `click` listener or `onclick`, so a handler delegated from an
ancestor needs this check.
**Pass.** If it is a control, it is reachable and operable from the keyboard. If it is a backdrop or
scrim, the same action is available through a real control (Escape, a close button), and the scrim
is not a tab stop.

<a id="fnd-001"></a>
## FND-001 · One typeface, self-hosted

**Look at.** The network panel while a page loads, and the computed `font-family` of a heading, body
text, a button and an input.
**Pass.** Every font file comes from your own origin, and every role resolves to the same family.

<a id="fnd-002"></a>
## FND-002 · Text role treatments

**Look at.** The size, weight and color of each text role across several screens.
**How.** For each role (page title, section title, body, secondary, meta, field label), collect the
computed treatment from five or more screens.
**Pass.** Each role has one treatment, wherever it appears.

<a id="fnd-004"></a>
## FND-004 · Case convention

**Look at.** Rendered headings, buttons, labels, table headers, navigation items and messages, and
the computed `text-transform` on each.
**How.** Read the rendered text, not the source, and search the stylesheets for `text-transform`.
**Pass.** Every item follows the convention except the listed proper nouns and acronyms, and no
`uppercase` or `capitalize` is in effect on interface text.

<a id="fnd-005"></a>
## FND-005 · Semantic tones

**Look at.** Every place a semantic tone is used.
**How.** Search for each tone's token and list what it is applied to.
**Pass.** Each tone has one meaning, none is used for brand emphasis or decoration, and there is no
unrecorded fifth tone.

<a id="fnd-006"></a>
## FND-006 · Contrast pairs the scanner cannot see

**Look at.** Text over images or gradients, text on tinted surfaces, icons, and any state that axe
reports as "incomplete".
**How.** Measure the foreground against the painted background for each.
**Pass.** Text meets 4.5:1 (3:1 if large), and an icon that carries meaning meets 3:1.

<a id="fnd-007"></a>
## FND-007 · Dark-scheme styles

**Look at.** Every `prefers-color-scheme: dark` rule and every `dark:` utility in the source.
**How.** Search for both, then load the pages that use them with the operating system, or the
browser's rendering emulation, set to dark, and measure the painted pixels.
**Pass.** Each one clears its contrast minimum as painted, or there are none and `color-scheme` is
declared.

<a id="fnd-008"></a>
## FND-008 · Raw values in components

**Look at.** Component and page source.
**How.** Search for hex codes, `rgb(`, `oklch(`, palette names and literal lengths outside the token
file.
**Pass.** Every match is a token definition, or an exception recorded with its reason.

<a id="fnd-010"></a>
## FND-010 · Spacing scale

**Look at.** The gaps and paddings in use.
**How.** Collect the distinct computed `gap`, `padding` and `margin` values from a few screens.
**Pass.** Every value is on the scale, and the exceptions are recorded.

<a id="fnd-011"></a>
## FND-011 · Elevation

**Look at.** Every `box-shadow` in the stylesheets and on rendered elements.
**Pass.** Each is one of the named elevations, and a card's edge is a border, not a shadow.

<a id="fnd-012"></a>
## FND-012 · Radius

**Look at.** The computed `border-radius` of surfaces, controls and pills.
**Pass.** Each kind of element uses one value from the named set.

<a id="fnd-013"></a>
## FND-013 · Inline declarations

**Look at.** Every `style` attribute in the rendered DOM.
**How.** Query `[style]` on a page and inspect each attribute's declarations.
**Pass.** Every declaration is a custom property (`--name: value`). Any other declaration is a
defect, whether or not it was computed, and the property it feeds has a fallback that fails safe.

<a id="fnd-014"></a>
## FND-014 · One icon set

**Look at.** The network panel, and the source for icon classes or imports.
**Pass.** One set, served from your own origin, and no reference to a set you have removed.

<a id="fnd-015"></a>
## FND-015 · Decorative or named icons

**Look at.** Each icon pattern: beside a label, alone in a control, and inside a banner.
**How.** Inspect the accessibility tree, or listen with a screen reader.
**Pass.** An icon beside a label is absent from the tree. An icon-only control has a name, and the
name is not its `title`.

<a id="fnd-016"></a>
## FND-016 · Icon-only controls are buttons

**Look at.** Each distinct icon-only control.
**How.** Tab to it, then press Space, then Enter.
**Pass.** Both keys activate it. Its element is a `<button>`, with an explicit `type` inside a form.

<a id="fnd-017"></a>
## FND-017 · Icon-only is for repetition

**Look at.** Every icon-only control.
**How.** Mark each as one of a repeating set or a single action.
**Pass.** Every single, non-repeated action has a visible word.

<a id="fnd-021"></a>
## FND-021 · One label, one meaning

**Look at.** Every distinct action label in the product.
**How.** Search for the label, and read what each use does.
**Pass.** Each label has one meaning everywhere it appears.

<a id="fnd-022"></a>
## FND-022 · Icon and adjacent text contrast

**Look at.** Icons inside banners, alerts, callouts and pills.
**How.** Measure the icon against its background and the text beside it against the same background.
**Pass.** The icon meets 3:1, the text meets 4.5:1, and an icon in a banner inherits the text color.

<a id="copy-002"></a>
## COPY-002 · Accessible names extend visible words

**Look at.** Every link and button with an `aria-label` and visible text.
**How.** Compare the label with what is shown.
**Pass.** The visible words appear in the label, at the start where it reads naturally.

<a id="copy-008"></a>
## COPY-008 · Button labels

**Look at.** Every distinct button label.
**How.** For each, press it (or read its handler) and say what happens.
**Pass.** The label is the verb that happens. Creating follows one pattern. No "OK" or "Submit".

<a id="copy-009"></a>
## COPY-009 · Labels that repeat context

**Look at.** Labels longer than three words.
**How.** Read each beside the page heading and card title above it.
**Pass.** No label repeats words those two already supply. A link that has dropped those words has the heading or title in its own paragraph, list item or table cell (WCAG 2.4.4's link context); if the heading is elsewhere, the link keeps its own words.

<a id="copy-010"></a>
## COPY-010 · One voice

**Look at.** Copy across screens, notifications and emails.
**How.** Search for "my", "me", "I", "your" and "you" and count each by kind of text. The audit
finds the mixing on a rendered screen; this finds it in emails and in text the audit does not visit.
**Pass.** One voice, except first-person singular in controls if your product allows it, and every
remaining possessive earns its place ("Favorites" says what "Your Favorites" says).

<a id="copy-011"></a>
## COPY-011 · "We" and a sender

**Look at.** Every use of "we", "our" and "us", including in emails.
**How.** For each, ask whether an identifiable party is speaking or acting for the reader.
**Pass.** Only letters, legal and privacy text, and a person acting for the reader have one.
Notifications state the news.

<a id="copy-012"></a>
## COPY-012 · Page titles

**Look at.** The `h1` of every page type, and the nav link to it.
**Pass.** Each is a phrase and none is a question, except a single-question form page whose `h1` is
the input's label or legend. The feature has the same name in the page and in the navigation.

<a id="copy-013"></a>
## COPY-013 · Instructions cover the whole control

**Look at.** Each sentence above a form, a row or a compound control.
**How.** Open the markup it sits over and list every control in it.
**Pass.** The sentence is true of all of them.

<a id="copy-014"></a>
## COPY-014 · Subtitles

**Look at.** Every subtitle or description under a title.
**How.** Read the title, then the subtitle, then the count or summary on the page.
**Pass.** The subtitle adds something to the title, and does not repeat the count or summary.

<a id="copy-015"></a>
## COPY-015 · Domain terms

**Look at.** Every term a new user would not know.
**Pass.** Each has an explanation in place, and it covers the definition and the action.

<a id="copy-016"></a>
## COPY-016 · Claims about behavior

**Look at.** Every sentence that says what a control does or what a page holds.
**How.** Open the code or rendered page that does it. Do not search for it: an empty result cannot
tell a missing feature from a mistyped path.
**Pass.** Each claim is true. Record any that you cut.

<a id="copy-017"></a>
## COPY-017 · Prove the audit looked

**Look at.** The copy audit's output for the files you changed.
**How.** Add one line to a screen, such as "Please review this, using the button below. It is
insane.", run the audit, and confirm it reports the politeness, sensory and ableist findings on that
line. Remove it. Repeat for the second product or audience.
**Pass.** The planted line was caught in your file, and each product or audience has been run.

<a id="cmp-001"></a>
## CMP-001 · Variant matches meaning

**Look at.** Every button on three screens of different kinds.
**How.** For each, say what the action means (the one the view is for, ordinary, destructive, quiet) and compare with its variant. Then find the same action on another screen and compare.
**Pass.** Each variant matches its meaning, and the same action has the same variant everywhere.

<a id="cmp-003"></a>
## CMP-003 · Method of each state-changing control

**Look at.** Every control that creates, changes, approves, deletes or sends something.
**How.** Open the browser's network panel, press each one, and read the request method. For a link, also read its `href`.
**Pass.** Each is a `POST`, `PUT`, `PATCH` or `DELETE` from a button or form. None is a `GET` followed from a link.

<a id="cmp-004"></a>
## CMP-004 · Pressing twice

**Look at.** Every form or control that creates or sends something.
**How.** Throttle the network to a slow profile, press the control twice quickly, then check the records or messages created.
**Pass.** One record or message, not two.

<a id="cmp-005"></a>
## CMP-005 · Pills are not controls

**Look at.** Every status pill on three screens.
**How.** Tab through the page and hover each pill.
**Pass.** No pill takes focus, and none changes appearance or shows a pointer cursor on hover.

<a id="cmp-007"></a>
## CMP-007 · Icons on pills

**Look at.** Each column or list that shows status pills.
**How.** Count the pills that carry an icon against the pills in the column.
**Pass.** Where most rows are badged, none carries an icon.

<a id="cmp-009"></a>
## CMP-009 · Event or state

**Look at.** Every notice, banner and message in the product.
**How.** For each, ask whether it is about something that just happened or about how the page or record stands now.
**Pass.** Events are flash messages and states are callouts. No standing condition is a message that goes away, and no confirmation stays on the page.

<a id="cmp-010"></a>
## CMP-010 · Roles on notices present at load

**Look at.** Each page that shows a callout or banner as soon as it loads.
**How.** Inspect the notice and read its `role` and `aria-live`.
**Pass.** None carries `role="alert"` unless the page deliberately moves focus to it.

<a id="cmp-011"></a>
## CMP-011 · What happens if it is missed

**Look at.** Every message that dismisses itself on a timer.
**How.** Ask: if the reader misses this, can they get the same information another way?
**Pass.** Where they cannot, the message has no timer, or lets the user turn it off, adjust it or extend it.

<a id="cmp-013"></a>
## CMP-013 · Where the callout sits

**Look at.** Each callout.
**How.** Say what it is about: the whole page, or one section. Then look at where it is.
**Pass.** A page-wide callout comes before the content it qualifies. A section callout is at its section.

<a id="cmp-014"></a>
## CMP-014 · Cause and next step

**Look at.** Every list, table or collection that can be empty, in each way it can be empty.
**How.** Empty each one (no data, a filter that matches nothing, nothing to do) and read the screen.
**Pass.** None is bare chrome. Each says why it is empty and offers the next step that fits.

<a id="cmp-015"></a>
## CMP-015 · A second control

**Look at.** Each empty state that offers an action.
**How.** Look at the rest of the screen for a control that does the same job.
**Pass.** There is only one.

<a id="cmp-018"></a>
## CMP-018 · Title and scope of a band of figures

**Look at.** Every band of statistics.
**How.** Read the title and the scope line, then compare them with how the figures are computed: the period, and whether a filter is applied.
**Pass.** The title names what is counted, the scope says the period, and a filter is mentioned only when one is set.

<a id="cmp-021"></a>
## CMP-021 · Decorative or identifying

**Look at.** Every icon tile and avatar.
**How.** For each, ask whether the text beside it already says what it says. Then check its accessible name in the browser's accessibility tree.
**Pass.** A tile beside text it repeats is hidden. An avatar that identifies a person is named after them, or is hidden where a control already carries the name.

<a id="cmp-022"></a>
## CMP-022 · Tiles and circles

**Look at.** Every soft-colored tile and every circle with initials.
**How.** Ask what each stands for.
**Pass.** Every tile stands for a thing, status or category, and every circle with initials stands for a person.

<a id="cmp-023"></a>
## CMP-023 · Card surface

**Look at.** The styles and markup of every card-looking surface.
**How.** Search for repeated surface classes outside the card component, and for card components with no title, subtitle, actions or footer.
**Pass.** No copied surface styles. Components that need only the surface use the surface.

<a id="cmp-024"></a>
## CMP-024 · Back links

**Look at.** Every page with a back link.
**How.** Click the link from a few different routes into the page. Look for breadcrumbs on the same page.
**Pass.** It goes where the text says, in the state the user left. No page shows both a back link and breadcrumbs.

<a id="cmp-027"></a>
## CMP-027 · Addressable views

**Look at.** Every tab set and every segmented choice.
**How.** Switch to each view, copy the URL, and open it in a new window. Press Back after switching.
**Pass.** The new window shows the same view, and Back returns to the previous one.

<a id="cmp-029"></a>
## CMP-029 · The strip stays put

**Look at.** Every tab set.
**How.** Switch through every tab while watching the strip, or measure its position on each with the browser's inspector.
**Pass.** The strip does not move or change height on any tab. Anything specific to one tab sits below it.

<a id="cmp-034"></a>
## CMP-034 · Lists that grow

**Look at.** Every table or list whose rows grow with use (records, logs, history).
**How.** Seed it with several hundred rows and open it.
**Pass.** It has a pager, or its length is bounded for a stated reason.

<a id="cmp-039"></a>
## CMP-039 · Why is it a modal

**Look at.** Every modal dialog in the app.
**How.** For each, write down in a sentence why it needs to interrupt (a warning about lost work, input required to go on, a short workflow, a question that saves effort).
**Pass.** Every modal has one of those reasons. Any that holds optional or unrelated content, a high-stakes flow, or a decision that needs the page behind it is changed to a popover, an inline message or a page.

<a id="cmp-064"></a>
## CMP-064 · What a conditional reveal holds

**Look at.** Every conditional reveal.
**How.** Choose each revealing answer and look at what appears.
**Pass.** Each reveals one short question. None is attached to an inline yes/no pair, none holds several fields or non-question content, and anything larger sits on the next page.

<a id="cmp-070"></a>
## CMP-070 · The summary on a failed submit

**Look at.** Every form that validates.
**How.** Submit it empty, then with a single error.
**Pass.** In both cases a summary appears at the top of the main content, below any breadcrumbs or back link and above the page heading, and each field with an error also shows its own message.

<a id="pat-001"></a>
## PAT-001 · The browser's own messages are off

**Look at.** Every form, including one in a modal or a dialog that has no page of its own.
**How.** Submit it with a required field empty and one with a wrong format.
**Pass.** No browser bubble ("Please fill out this field") appears. The page's own messages do. Looking at the
markup, the form has `novalidate`.

<a id="pat-002"></a>
## PAT-002 · Errors wait for the submit

**Look at.** Every form that validates.
**How.** Click into a required field and Tab away without typing. Then type a wrong value and Tab away.
**Pass.** No error appears either time. Errors appear after the submit.

<a id="pat-003"></a>
## PAT-003 · The answers come back

**Look at.** Every form that validates.
**How.** Fill every field, leave or break one that is required, and submit.
**Pass.** Every value you entered, including the wrong one, is in its field when the page comes back. Check a
select, a checkbox group and a date as well as text.

<a id="pat-004"></a>
## PAT-004 · One announcement per failure

**Look at.** A form with a failure in a field, and a form with a failure that is not about a field (stop the
service, or use a record that has gone).
**How.** With a screen reader running (VoiceOver, NVDA), submit each.
**Pass.** The first announces the summary once. The second announces the message bar once and shows no summary.
Neither is read twice.

<a id="pat-005"></a>
## PAT-005 · A failure that cannot be fixed does not return the form

**Look at.** Every action that can fail because the record has changed: delete, cancel, approve, claim.
**How.** Open the form in two windows. Complete the action in one, then submit it in the other.
**Pass.** The second window lands on a page that shows the record as it now is, with a message saying what
happened. It does not show the form again with the same error.

<a id="pat-006"></a>
## PAT-006 · What is marked required is refused

**Look at.** Every form with a required marker.
**How.** Submit it with only the marked fields empty, then again with each marked field empty on its own.
**Pass.** Each marked field produces its own error. A field that saves while empty is either not required, and
loses its mark, or the server is missing a rule.

<a id="copy-018"></a>
## COPY-018 · Read every message against its label

**Look at.** Every error message in the app: the text beside each field, and the matching item in the summary.
**How.** Trigger each one (submit empty, then with a wrong format) and read the message aloud next to the field's
label.
**Pass.** Each says what to do and uses the label's words ("Enter a project name" for "Project name"). The summary
item and the message beside the field are word for word the same. None names the attribute, says "valid" or
"invalid", or apologizes. A message that is the same for two different problems ("Select an option") is rewritten.

<a id="pat-007"></a>
## PAT-007 · What a group's requirement says

**Look at.** Every group of radios or checkboxes, and every pair of fields where one or the other is required.
**How.** Read the legend, then each control's label.
**Pass.** The legend states the question and any requirement that belongs to the group. No control's own label
repeats it.

<a id="pat-008"></a>
## PAT-008 · The last thing you do

**Look at.** Every form, and every section on a page that has its own button.
**How.** For each button, ask whether pressing it would be the last thing done on the page.
**Pass.** If yes, it is in the form's own row after the last field, whatever section holds the last field. If it only
changes what is in one section (add a row, expand a list), it stays in that section. The commit action comes first
in the row.

<a id="pat-011"></a>
## PAT-011 · Widths

**Look at.** Every text field narrower than its column.
**How.** For each, name what it holds.
**Pass.** Each holds a value of a known length (a postcode, a phone number, a short code) and is about that wide.
Free text fills its column.

<a id="pat-012"></a>
## PAT-012 · Whose address is it

**Look at.** Every form with address fields.
**How.** For each, ask whether the person is entering their own address or someone else's (a client's, a recipient's).
**Pass.** Their own: each part carries its token. Someone else's: each part says `autocomplete="off"`, so the browser
does not put the person's own address into another person's record.

<a id="pat-014"></a>
## PAT-014 · One way to save

**Look at.** Every form that saves by itself.
**How.** Look for a Save button, for an "unsaved changes" prompt when leaving, and for any field that saves
differently from the rest.
**Pass.** None of the three. Or, for an explicit-save form, no field saves by itself.

<a id="pat-016"></a>
## PAT-016 · Is the result heard

**Look at.** Every autosaving form, with VoiceOver or NVDA on.
**How.** Edit a field and leave it.
**Pass.** The result ("All changes saved") is spoken once, and focus has not moved. This needs a person with a screen
reader; the automated check only proves the region exists.

<a id="pat-017"></a>
## PAT-017 · Is the status quiet

**Look at.** Every autosaving form, with a screen reader on, and a slow network (browser developer tools).
**How.** Type a sentence, then leave the field. Then throttle the network and do it again.
**Pass.** Typing is not announced as saving. A fast save is announced once, with no "Saving…". A slow one says
"Saving…" and then the result.

<a id="pat-018"></a>
## PAT-018 · A save that fails

**Look at.** Every autosaving form.
**How.** Take the network offline (browser developer tools), edit a field and leave it.
**Pass.** An alert says the save failed and what to do, the typed text is still there, a Try again control works with
the keyboard, and the page never says "saved". Back online, pressing it saves and clears the alert.

<a id="pat-020"></a>
## PAT-020 · What autosave can reach

**Look at.** Every autosaving form, and what the server does after a save.
**How.** List what happens on the server after each autosave (email, status change, publish, delete).
**Pass.** Nothing on the list cannot be undone.

<a id="pat-021"></a>
## PAT-021 · Rows, told apart

**Look at.** Every form that repeats a row, with a screen reader on.
**How.** Tab through two rows.
**Pass.** Each control's name, with its group, says which row it is in. The remove control is in the same place in every
row.

<a id="pat-022"></a>
## PAT-022 · A control goes where its scope is

**Look at.** Every button and link that does something, on each kind of page.
**How.** For each, ask what it changes: the page, one card, or the form. Then ask whether it is where that part is.
**Pass.** Page-wide controls are in the header, a card's own controls are in that card, and a form's save and cancel are
after its last field. A control that only changes one card is not in the header.

<a id="pat-023"></a>
## PAT-023 · One primary action

**Look at.** Each page, in every role that sees it.
**How.** Count the filled buttons.
**Pass.** There is at most one in the header. Where a card or form has its own, the page still shows one main action.

<a id="pat-024"></a>
## PAT-024 · Three actions, then a named menu

**Look at.** Each page header, in every role.
**How.** Count the actions, then open each menu.
**Pass.** Three or fewer show. A menu is named for what it holds, and every item in it does what the name says.

<a id="pat-025"></a>
## PAT-025 · The primary is at the aligned edge

**Look at.** Each page header and form row with a primary and another action.
**How.** Note which edge the row aligns to.
**Pass.** The primary is the control nearest that edge, on every page.

<a id="pat-026"></a>
## PAT-026 · No primary invented, no destructive in its slot

**Look at.** Each page header with no primary action.
**How.** Look at the last slot.
**Pass.** It is not a destructive action. A page that has no main action shows none.

<a id="pat-027"></a>
## PAT-027 · A menu of one is a button

**Look at.** Every menu whose items depend on data.
**How.** Reduce it to one item (sign in as a person who sees one).
**Pass.** It shows a plain button labeled with the menu's name.

<a id="pat-028"></a>
## PAT-028 · Status and counts are not actions

**Look at.** Each page header and card header, and every number shown beside a list.
**How.** Look for a pill, a badge or a number among the buttons; compare each count with the list beneath it.
**Pass.** None is among the buttons. A status is on the title line, or a callout, or absent. A count says something the list
does not, and says whether it is the whole.

<a id="pat-029"></a>
## PAT-029 · Starting actions are always offered

**Look at.** Each list page, empty and with one row.
**How.** Compare the actions in the two states.
**Pass.** Import and new are in both. Export is only where there is something to export.

<a id="pat-030"></a>
## PAT-030 · Row actions without hover

**Look at.** Every table with row actions.
**How.** Put the pointer away and look. Tab into a row. On a phone, or with touch emulated, look again.
**Pass.** The actions are drawn at rest; or they appear when focus enters the row, and are drawn on touch.

<a id="pat-031"></a>
## PAT-031 · Row actions named by row

**Look at.** Every table with row actions, with a screen reader on.
**How.** Tab down the actions column.
**Pass.** Each action says which row it is for, by its name or, for a link, by the row header the screen reader reads.
Note whether the row header is read when focus lands on a control; record it on the [screen-reader sheet](screen-reader-sheet.md).

<a id="pat-032"></a>
## PAT-032 · The actions column holds still

**Look at.** Every table with row actions, as every role that sees it.
**How.** Read down the column. Then read the code that builds a row's actions: which can be absent?
**Pass.** The column has one shape. A set that can vary by state or role is a menu in every row.

<a id="pat-033"></a>
## PAT-033 · Quiet row actions

**Look at.** Every table with row actions.
**Pass.** No row has a filled button.

<a id="pat-034"></a>
## PAT-034 · The app's own confirmation

**Look at.** Every control that deletes or changes something and asks first, in every place it appears (a menu, a row, a page).
**How.** Press it and cancel.
**Pass.** The app's own dialog opens, and canceling does nothing. No browser box appears.

<a id="pat-035"></a>
## PAT-035 · Offered, or disabled for who you are

**Look at.** Every row action that can fail, and every disabled control.
**How.** Press one that cannot succeed for a record. Look at each disabled control.
**Pass.** The answer says why and what to do, and no confirmation came first. A disabled control is one that does not apply to the person, with its reason visible.


<a id="pat-036"></a>
## PAT-036 · Page size follows the row

**Look at.** Every table that is paged.
**How.** At a desktop width, open a full page and scroll from the top of the table to the pager.
**Pass.** A full page is about two to three screens. A table of tall rows shows fewer per page than a table of short ones, and the count is written where the table is built.

<a id="pat-038"></a>
## PAT-038 · An export says what it covers

**Look at.** Every export control on a list that can be filtered.
**How.** Filter the list to a few rows, press the export, open the file and count the rows. Read the control, or the dialog it opens, for what it says it exports.
**Pass.** The file holds the rows the list shows under the filter, and the words name the set ("Export 2 items") wherever a second set could be meant.

<a id="pat-039"></a>
## PAT-039 · A long export does not hold the page

**Look at.** Every export that can take more than a few seconds, on a list large enough to make it.
**How.** Press it with a screen reader on, and watch the page.
**Pass.** The page answers at once and stays usable. A message says the file is being prepared, and the screen reader reads it without focus moving. The file arrives without the person pressing anything else, or the message says how it will reach them.

<a id="pat-041"></a>
## PAT-041 · Clearing filters keeps the order

**Look at.** Every list that has a sort and filters.
**How.** Choose a sort other than the default, set a filter, and press the control that clears the filters. Then fold the filters away, if they fold.
**Pass.** The order is as chosen. The sort control is still in the row. The list does not read as filtered because of the sort.

<a id="pat-042"></a>
## PAT-042 · Selection only where there is a batch action

**Look at.** Every table with a column of checkboxes.
**How.** Choose two rows and read what the bar offers.
**Pass.** There is at least one action that acts on the chosen rows together. A table with no such action has no checkbox column.

<a id="pat-043"></a>
## PAT-043 · Selection is heard

**Look at.** Every table with a selection column, with a screen reader on.
**How.** Tab to a row's checkbox and choose it. Choose another. Then choose the header checkbox, and clear it.
**Pass.** Each box is announced with its row's name. After each choice the count is spoken without moving focus. Record how the header box is announced when only some rows are chosen on the [screen-reader sheet](screen-reader-sheet.md).

<a id="pat-045"></a>
## PAT-045 · The batch bar covers nothing

**Look at.** Every table with a batch bar, in a window short enough that the list scrolls.
**How.** Scroll down the list choosing rows. Then change a filter with rows chosen.
**Pass.** The bar is never over a row being chosen, the filters stay usable, and the bar is gone when nothing is chosen.

<a id="pat-047"></a>
## PAT-047 · A scrolling table says so

**Look at.** Every table that scrolls sideways, with the mouse and with an overlay scrollbar (macOS, a phone).
**How.** Look at the table without touching it. Scroll to each end.
**Pass.** Something shows there is more, at the edge that has more and not at the edge that does not. Nothing covers text or a frozen column.

<a id="pat-049"></a>
## PAT-049 · The new count is heard, and focus stays

**Look at.** Every list that filters in place, with a screen reader on.
**How.** Change a select; then type a word in the text filter and stop.
**Pass.** After each, the number of results is spoken once, and focus is still on the control. Record what was heard on the [screen-reader sheet](screen-reader-sheet.md) (T7).

<a id="pat-051"></a>
## PAT-051 · What applies at once and what waits

**Look at.** Every filter control on a list that filters in place.
**How.** Change each control in turn, and watch for the list to change.
**Pass.** A select, a checkbox and a date change the list at once. A text field changes it once, after a pause, and not once per letter. A control that only reveals more fields (such as "Custom") changes nothing.

<a id="pat-052"></a>
## PAT-052 · A loading state only for a slow response

**Look at.** Every list that filters in place, with a fast response and a slow one (the browser's network throttling).
**How.** Change a filter on each.
**Pass.** The fast response shows the rows and no loading message. The slow one shows a loading state after about a second, and the rows when they arrive.

<a id="pat-055"></a>
## PAT-055 · Table-wide controls are on the filter row

**Look at.** Every table with a control that acts on the whole table (totals, a column picker, a density toggle).
**How.** Find the control.
**Pass.** It is on the filter row, beside the filters, and not in a band of its own above the table.

<a id="pat-059"></a>
## PAT-059 · Icons mark one level

**Look at.** The navigation, every level.
**How.** Go down each level and note which items have an icon.
**Pass.** One level has icons on every item (or none has any), and no other level has any.

<a id="pat-060"></a>
## PAT-060 · One glyph, one meaning

**Look at.** The app's navigation, status marks, toolbars and help, together.
**How.** List each distinct glyph and what it is used to mean.
**Pass.** No glyph has two meanings.

<a id="pat-061"></a>
## PAT-061 · Weight follows depth

**Look at.** The navigation with one group open and one item that goes straight to a page.
**How.** Compare every item at the top level.
**Pass.** They have one weight and one indent, whether they expand or not; nested items are lighter. No control is set in the all-capitals, small-type style of a static label.

<a id="pat-062"></a>
## PAT-062 · Group size

**Look at.** Every group in the navigation.
**How.** Count each group's items.
**Pass.** No group is larger than the chosen limit (about seven), or the group is a page of its own.

<a id="pat-063"></a>
## PAT-063 · Order by use

**Look at.** The navigation from top to bottom.
**How.** Read the order against how often people use each item.
**Pass.** The most used comes first, then the working groups, then reports, then account-level items last.

<a id="pat-065"></a>
## PAT-065 · A summary sits with its data

**Look at.** Every page of totals or counts in the app.
**How.** For each, find the list it summarizes and compare filters.
**Pass.** No page exists only to summarize another page's records; each list's totals sit above it and change with its filters.

<a id="pat-066"></a>
## PAT-066 · A grid of cards has a shared unit

**Look at.** Each grid of cards, at desktop width.
**How.** Compare the cards' heights and what each holds.
**Pass.** Cards hold the same kind of content in about the same amount (a limit per card), not one line in one and ten in another.

<a id="pat-067"></a>
## PAT-067 · A hub's entries and links

**Look at.** Each page that leads to other pages, and each link between two pages.
**How.** Read the entries; read each link's text without its surroundings.
**Pass.** An entry is a name and a few words; no link says "see more", "click here" or "details".

<a id="pat-068"></a>
## PAT-068 · A record's details are a description list

**Look at.** Each record page.
**How.** Inspect the details: label and value pairs.
**Pass.** They are in a `<dl>` with a `<dt>` and a `<dd>` each, grouped under headings when there are many.

<a id="pat-070"></a>
## PAT-070 · A message survives an in-place update

**Look at.** A page with a message on it (after a save) and a filter that updates in place.
**How.** Change the filter.
**Pass.** The message is still there, nothing below it moved, and it goes on the next navigation.

<a id="rsp-001"></a>
## RSP-001 · Test widths

**Look at.** The pages of the app, at 320 CSS pixels and at the widths either side of each breakpoint.
**How.** Set the window (or a device emulation) to each width in turn and look at each page.
**Pass.** Nothing overlaps, nothing is cut off, and no page scrolls sideways at any of them; the layouts either side of a breakpoint are each usable.

<a id="rsp-005"></a>
## RSP-005 · Touch controls

**Look at.** Each control shown only on a touch device, and each primary action on a phone layout.
**How.** Measure its box in the browser's inspector.
**Pass.** Each is at least 44 by 44 CSS pixels.

<a id="rsp-006"></a>
## RSP-006 · Container sizing

**Look at.** Each component that is reused in more than one place (a card, a stat band, a filter bar).
**How.** Put it in a narrow column, a sidebar and a modal, at a wide window.
**Pass.** It lays out for the width it has and not for the window's; and nothing that is `position: fixed` inside a container-typed element has stopped escaping its ancestors.

<a id="rsp-007"></a>
## RSP-007 · Layout tiers

**Look at.** The page's breakpoints.
**How.** For each, find the layout change it causes.
**Pass.** Every breakpoint changes the layout; none is there because the framework ships it.

<a id="rsp-009"></a>
## RSP-009 · Overlays at 320 by 640

**Look at.** Every dialog and popover.
**How.** Set the window to 320 by 640, open each, and reach each control with the keyboard and by touch.
**Pass.** Each fits inside the viewport or scrolls inside itself, and every control can be reached.

<a id="rsp-010"></a>
## RSP-010 · Chrome on a short viewport

**Look at.** Each page at 740 by 360.
**How.** Add up the height of the fixed and sticky bars (overlapping ones once).
**Pass.** They are less than half the viewport, and the content can be read without scrolling past them.

<a id="rsp-011"></a>
## RSP-011 · Clipped text

**Look at.** Every place text is truncated.
**How.** Narrow the window to 320 and look for text that stops at an edge with no ellipsis.
**Pass.** Every cut-off ends in an ellipsis and its full text can be reached.

<a id="rsp-012"></a>
## RSP-012 · Collapsed navigation

**Look at.** The navigation below its collapse width.
**How.** Set the window under the width and look for the opener; open and close the navigation with the keyboard, then Tab with it closed.
**Pass.** The opener is visible and named; closed, Tab skips the navigation.

<a id="aud-008"></a>
## AUD-008 · Scope from the system

**Look at.** Each audit's source.
**How.** Find where it gets the list of things it checks.
**Pass.** The list comes from the system's inventory (a router, a schema, an index, an adapter's list), not from names written in the audit.

<a id="aud-009"></a>
## AUD-009 · Skipped is not clean

**Look at.** The output of each audit run.
**How.** Find the lines for pages it could not examine, and compare with the summary.
**Pass.** A skipped or unreachable page is listed by name, and the run does not read as clean about it.

<a id="aud-013"></a>
## AUD-013 · Engines

**Look at.** The `engines` job's output for each engine.
**How.** For each fixture that behaves differently from Chromium, decide whether the audit's assumption is wrong or the engine differs.
**Pass.** Each difference is fixed in the audit or recorded in the rule it affects.

<a id="adp-001"></a>
## ADP-001 · Local decisions

**Look at.** The rules marked Decide that the team's UI depends on.
**How.** For each, find where the team's answer is written.
**Pass.** Every one has an answer in one place, with the rule ID beside it.

<a id="adp-002"></a>
## ADP-002 · Gaps in the spec

**Look at.** The last three changes that needed a decision the spec did not make.
**How.** Find the rule each began with, and the systems named in it.
**Pass.** The rule was written before the code changed, and names its precedent.

<a id="adp-003"></a>
## ADP-003 · Spec and decision log

**Look at.** The spec and the decision log, and the most recent reversed decision.
**How.** Check that the log holds the reasons and rejected options, and that the reversed entry is annotated or superseded with a pointer.
**Pass.** No entry was rewritten to hide a reversal.

<a id="adp-004"></a>
## ADP-004 · Same-commit record

**Look at.** The last five commits that changed what the UI does.
**How.** Check each for its entry in the record of changes, and its spec or decision-log edit where a rule or a judgment call was involved.
**Pass.** Every one carries its record; none is waiting for a later commit.

<a id="adp-007"></a>
## ADP-007 · Skip lists

**Look at.** The route enumerator's exclusions.
**How.** Read each.
**Pass.** Each names a controller and action (or a full path pattern), with a reason, and none is an action name alone.

<a id="adp-008"></a>
## ADP-008 · First audit

**Look at.** The adopter's CI configuration.
**How.** Find the first audit and the harness that checks the audits.
**Pass.** One audit runs against the app on every commit, and the harness that pins its outcome runs with it.

<a id="adp-009"></a>
## ADP-009 · The pattern, not the page

**Look at.** The last reported defect.
**How.** Find the fix.
**Pass.** It is a rule, a sweep of every instance found from the inventory, and a check, in one change.

<a id="adp-010"></a>
## ADP-010 · Previews

**Look at.** The last design decision with two defensible answers.
**How.** Find the preview that was shown.
**Pass.** It was rendered, served by address, had options and a recommendation, and was chosen by the person who decides.

<a id="adp-011"></a>
## ADP-011 · Order of work

**Look at.** The migration's history.
**How.** Read the order the shell, components and screens landed in.
**Pass.** The shell and components came before the screens that use them, and the old stylesheet went last.

<a id="adp-013"></a>
## ADP-013 · The not-migrated list

**Look at.** The migration map.
**How.** Read the exclusions table.
**Pass.** Every entry has a reason, and a spot check of three finds each still true.

<a id="adp-014"></a>
## ADP-014 · Browser tests

**Look at.** The test suite and CI for a recent page change.
**How.** Find the test that loads the page in a browser, and the audit run against it.
**Pass.** Both exist and ran on that change.

<a id="gov-005"></a>
## GOV-005 · Rule lines

**Look at.** Each chapter's Rule lines.
**How.** Read them for a framework, a class name, a helper or a pixel value.
**Pass.** None appears; each is in Default.

<a id="gov-006"></a>
## GOV-006 · Figures

**Look at.** Every number added in the last change.
**How.** For each, find how it was counted or measured, and the conditions.
**Pass.** Each was produced in that session and says where; an attributed figure is marked recalled or was read.

<a id="gov-007"></a>
## GOV-007 · Citations

**Look at.** Every claim that cites two or more other systems.
**How.** For each, find the specific behavior and open each system's page.
**Pass.** Each system is named with something a reader can look up, or the claim says it is observed, and no absolute is unchecked.

<a id="gov-008"></a>
## GOV-008 · Quotations

**Look at.** Every passage in quotation marks in a Why or Evidence.
**How.** Open the source and find the sentence.
**Pass.** Each is the source's exact words, and none is a note from the tool that fetched it.

<a id="gov-009"></a>
## GOV-009 · Corrections

**Look at.** The last correction made to a claim.
**How.** Find the claim.
**Pass.** The correction is beside it and says what was claimed, what was measured and which is right; a decision record is superseded, not edited.

<a id="gov-010"></a>
## GOV-010 · Versioning

**Look at.** The last release's notes.
**How.** Compare the number with the change.
**Pass.** A breaking change is a minor release and is listed with what an app changes; a patch contains none.

<a id="gov-011"></a>
## GOV-011 · The plugin's version

**Look at.** The last commit that touched `plugin/skills/`.
**How.** Check whether `plugin/.claude-plugin/plugin.json` changed in it.
**Pass.** The version was raised in the same commit.

<a id="gov-012"></a>
## GOV-012 · Releases

**Look at.** `.github/workflows/release.yml`.
**How.** Find the step that compares the tag with the manifest's version.
**Pass.** It fails the build on a mismatch.

<a id="gov-013"></a>
## GOV-013 · The cold read

**Look at.** A chapter and the person who reads it, who did not write it.
**How.** They go through the chapter, its procedures and its audits.
**Pass.** What they could not follow or verify is fixed or recorded, and the chapter's row in `design.md` says it was read.

<a id="gov-014"></a>
## GOV-014 · Owner decisions

**Look at.** The list of open owner decisions.
**How.** For each, find its rule.
**Pass.** Each rule's Decide names it, and the list holds the options and what each costs.
