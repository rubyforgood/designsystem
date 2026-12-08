# Components

Rules for the parts an interface is built from. Rule IDs are `CMP-nnn`; see
[how a rule is written](README.md). Each component has a short section: what it is for, then its rules.
A rule here is about the component's *contract* (what it must do and never do), not its pixels:
sizes, colors and spacing come from the [tokens](../tokens/README.md) and are decided in
[Foundations](foundations.md).

The installable layer in [`components/`](../components/README.md) is one implementation of these
rules. Where a rule's **Default** names a component file, that file is what this system ships; a team
on another stack meets the rule some other way. Behavior checks for the shipped components run against
the built Storybook (see [`bin/design/README.md`](../bin/design/README.md)), so a rule that names one
is checked against the real component, not against its description.

Placement (which action goes where on a page, and how many) is a page-level decision and belongs to
the Patterns chapter, not to the component.

## Button

A button starts an action. A link takes you somewhere. The two look alike often enough that the choice
is made on what the control does, not on how it is drawn.

### CMP-001 · Variant is what the action means; size is where it sits

**Rule.** A button's treatment comes from two independent choices: its *variant*, which says what the
action means (the one the view is for, an ordinary one, a destructive one, a quiet one), and its
*size*, which says where it sits (a page, a dense toolbar, a table row). Neither is decided afresh for
each button, and changing one never changes the other.
**Why.** The same action should look the same wherever it appears; a user who learned what a filled
button means on one screen should not have to relearn it on the next. This is the consistency
principle in Nielsen Norman Group's ten usability heuristics ("Consistency and standards").
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/button.js#variant-fill`
- manual: [every button's variant matches its meaning](manual-checks.md#cmp-001)
**Decide.** The variants your product has and what each is for; the sizes and where each is used.
**Default.** `components/button.js`: variants `primary` (the one action a view is for), `secondary`
(every other action), `danger` (destroys or rejects something), `ghost` (row and toolbar actions) and
`ghost_danger` (a quiet destructive action, danger-colored on hover); sizes `md` (page and section
actions, the default), `sm` (inside a table row or a dense toolbar) and `xs` (a compact square).
**Refs.** [Nielsen Norman Group, 10 usability heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/).
**Status.** Stable.
**Evidence.** No published standard requires two axes. Splitting meaning from context is this
system's structure; the consistency argument is what supports it.

### CMP-002 · A link navigates and a button acts

**Rule.** Use an anchor with an `href` when the control takes the user somewhere, and a `<button>`
when it does something. How either is styled is a separate matter: a link may be drawn as a button,
and the reverse, but the element follows the behavior.
**Why.** Native elements bring behavior that a styled `div` does not: a button is activated by both
Enter and Space, a link by Enter only (measured in Chromium 153, where Space does not activate a
focused link), and each is announced with the role a screen-reader user expects. The first rule of ARIA
in W3C's "Using ARIA" is to use a native element when one exists. A control that acts but is built as
a link, or navigates but is built as a button, announces the wrong thing and answers the wrong key.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/button.js#native-element`
- audit: `keyboard-audit.js#mouse-only`
**Decide.** Nothing: holds as written.
**Default.** `<rfg-button>` renders a native `<button type="button">`, and a real `<a href>` when given
an `href`. Disabling a link is a separate rule, [A11Y-010](accessibility.md#a11y-010--a-link-cannot-be-disabled).
**Refs.** [W3C, Using ARIA, first rule](https://www.w3.org/TR/using-aria/#rule1); WCAG 4.1.2.
**Status.** Stable.

### CMP-003 · A control that changes state is never a plain link

**Rule.** An action that changes something on the server is sent with an unsafe method (`POST`, `PUT`,
`PATCH` or `DELETE`), from a button or a form, and never from a link that is followed with `GET`.
A link styled as a button is still a navigation.
**Why.** HTTP defines `GET` as safe: it must not change server state, and software relies on that.
MDN: "Browsers can call safe methods without fearing to cause any harm to the server; this allows them
to perform activities like pre-fetching without risk", and "Web crawlers also rely on calling safe
methods." A delete or approve reached by a `GET` link can therefore be triggered by something that was
never a user pressing it.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/button.js#submits-form`
- manual: [list every state-changing control and its method](manual-checks.md#cmp-003)
**Decide.** How your stack sends a non-`GET` request from a control (a form, a script, a framework helper).
**Default.** `<rfg-button type="submit">` inside a `<form>` submits it. The component renders into the
light DOM for this reason: in a shadow root a submit button does not take part in an ancestor form's
submission.
**Refs.** [MDN, Safe (HTTP methods)](https://developer.mozilla.org/en-US/docs/Glossary/Safe/HTTP).
**Status.** Stable.
**Evidence.** The audit proves the shipped component submits its form. Whether *your* controls use the
right method is the manual procedure: no check here can see a server's routes.

### CMP-004 · Pressing a state-changing control twice does not do the thing twice

**Rule.** A control that changes state must be safe to submit twice. The server rejects or absorbs a
duplicate; the button may also ignore a second press while the first is in flight, as a convenience.
**Why.** GOV.UK's button guidance offers an opt-in setting that ignores the second click, for
services where "research in production shows users often send information twice", and states its
limit: it works only "for users that have JavaScript enabled", so the problem has to be handled on the
server as well. A client-side guard alone is not a guarantee.
**Verify.**
- manual: [submit each state-changing form twice quickly](manual-checks.md#cmp-004)
**Decide.** Whether the client also ignores a second press, and how the server recognizes a duplicate.
**Default.** `<rfg-button>` does not guard against a double press; the server must. A stack with its
own guard (a disable-while-submitting helper) can supply it.
**Refs.** [GOV.UK Design System, Button](https://design-system.service.gov.uk/components/button/).
**Status.** Beta.
**Evidence.** One published system documents the client-side guard, as optional. The server-side
requirement follows from its stated limit, and no standard mandates it.

## Status pill

A status pill is a short label that states where something stands ("Awaiting review", "Overdue").

### CMP-005 · A status pill states; it never acts

**Rule.** A status pill is not focusable and does not look pressable: no link, no button, no hover
treatment. If a status needs an action, put a separate control beside it.
**Why.** GOV.UK's tag guidance: "Do not make a tag interactive by making it into a link or button",
because users "are unlikely to identify the tags as something they're meant to interact with", and an
interactive tag and a static one would look the same. The same guidance records the reverse failure:
earlier white-on-dark tags were mistaken for buttons, and "some users perceived these as buttons and
tried to click on them."
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/status-pill.js#not-focusable`
- manual: [hover and tab across every pill](manual-checks.md#cmp-005)
**Decide.** Nothing: holds as written.
**Default.** `components/status-pill.js` renders a non-interactive element and never takes focus.
**Refs.** [GOV.UK Design System, Tag](https://design-system.service.gov.uk/components/tag/).
**Status.** Stable.

### CMP-006 · A status pill carries a word; its tone adds, never replaces

**Rule.** Every status pill contains a text label. The tone (neutral, info, success, warning, danger)
reinforces the word and is never the only thing that says what the status is.
**Why.** WCAG 1.4.1 (Use of Color): color cannot be the only means of conveying information. GOV.UK's
tag guidance says the same, and asks that a tag keep one color wherever it appears.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/status-pill.js#label-text`
**Decide.** The tones your product uses and which statuses take which.
**Default.** `components/status-pill.js` has six tones (`neutral`, `info`, `success`, `warning`,
`danger`, `brand`), each a tint with its own readable text color. A tone is always applied to
a label, never to an empty element.
**Refs.** WCAG 1.4.1; see also [A11Y-015](accessibility.md#a11y-015--color-is-never-the-only-signal).
**Status.** Stable.

### CMP-007 · An icon on a pill is decorative, and the pill has to be rare to earn it

**Rule.** An icon inside a pill is hidden from assistive technology, because the word already carries
the meaning. Use an icon only where pills are scarce on the screen; a column in which every row is
badged drops the icon.
**Why.** The decorative half follows from CMP-006: the label is the name, so an icon announced as well
says it twice. The scarcity half is a design judgment, not a standard: several identical icons down a
column are clutter rather than signal.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/status-pill.js#icon-decorative`
- manual: [look at each column of pills](manual-checks.md#cmp-007)
**Decide.** Which statuses, if any, take an icon.
**Default.** `components/status-pill.js` puts a slotted icon in an `aria-hidden` wrapper.
**Refs.** WCAG 1.1.1.
**Status.** Beta.
**Evidence.** No published source covers when a pill should carry an icon; the rule is this system's
practice, so it is Beta.

### CMP-008 · A status is never an emoji character

**Rule.** Do not write a status as an emoji character in a string (a check mark, a clock, a cross).
Use a status pill, or an icon beside the word.
**Why.** An emoji's spoken name is whatever the platform's screen reader gives it, not what the
interface means: the check-mark emoji was approved as "white heavy check mark" and is read that way.
Accessibility guidance finds it announced inconsistently or not at all, and recommends hiding a
decorative emoji and putting visually hidden text, or an SVG with a label, where the symbol carries
meaning. Emoji also draw differently on each platform.
**Verify.**
- audit: `copy-audit.js#emoji-status`
**Decide.** Whether the product shows user-written text that may legitimately hold emoji.
**Default.** `copy-audit.js` flags any emoji character in rendered text. It is a heuristic: it cannot
tell a status from a decorative emoji or from a user's own words, so a product that shows user-written
text sets `COPY = { allowEmoji: true }` and relies on review instead.
**Refs.** [Oregon State University, Best practices for emoji accessibility](https://health.oregonstate.edu/digital-accessibility/best-practices/emoji);
WCAG 1.4.1.
**Status.** Stable.
**Evidence.** The announcement behavior varies by platform and screen reader and was not measured
here; the sources are guidance and an accessibility issue report, not a standard.

## Callout and flash message

Both put a notice in front of the reader. They differ in how long it lasts. A *flash message* belongs to
one event ("Saved"); a *callout* belongs to the page or record and shows every time it loads, for as long
as the condition holds ("This project is archived").

### CMP-009 · A notice about an event and a notice about a state are different components

**Rule.** A notice about something that just happened is a flash message: it arrives once and goes away.
A notice about the standing state of a page or record is a callout: it is there on every load while the
condition is true. Do not use one for the other.
**Why.** Using a flash for a standing condition makes a warning vanish while it still applies; using a
callout for an event leaves a confirmation on screen after it has stopped being true. GOV.UK's
notification banner draws the same line by purpose: an "important" banner for problems that affect the
whole service or things happening elsewhere, and a "success" banner for confirming "the outcome of
something the user just did", which is removed when the user moves to a new page.
**Verify.**
- manual: [classify every notice by what it is about](manual-checks.md#cmp-009)
**Decide.** Which of your notices are events and which are states.
**Default.** `components/flash-message.js` for events (it can be dismissed, and can time out);
`components/callout.js` for states (it never times out and has no dismiss button).
**Refs.** [GOV.UK Design System, Notification banner](https://design-system.service.gov.uk/components/notification-banner/).
**Status.** Beta.
**Evidence.** GOV.UK separates its banner by purpose in this way. The persistent-versus-transient framing
is this system's own.

### CMP-010 · A live-region role is for what appears after the page has loaded

**Rule.** Give a notice a live-region role only when it appears or changes after the page has loaded:
`status` (polite) for information and success, `alert` (assertive) for something that needs immediate
attention, and `alert` sparingly. A notice that is already on the page at load does not get `alert`,
unless the page deliberately moves focus to it.
**Why.** MDN: the alert role "is for content that is dynamically displayed, not for content that appears
on page load", and "if a page loads with multiple visible alerts scattered throughout, the alert role
should not be used". Alerts are assertive and "must be used sparingly and only in situations where the
user's immediate attention is required"; less urgent updates should use `status` or `aria-live="polite"`.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/flash-message.js#live-role`
- audit: `bin/design/adapters/storybook/behavior-checks/callout.js#static-by-default`
- manual: [load each page and read the roles on notices already present](manual-checks.md#cmp-010)
**Decide.** Nothing: holds as written.
**Default.** `<rfg-flash-message>` follows it: `info` and `success` are `role="status"` (polite),
`warning` and `danger` are `role="alert"` (assertive). `<rfg-callout>` has no role unless the caller sets
one, so a callout present at load is ordinary content; one inserted after load sets `role="status"` or
`role="alert"`. Before 0.2.0 the callout gave those roles to every callout, which broke this rule.
**Refs.** [MDN, ARIA alert role](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/alert_role); WCAG 4.1.3.
**Status.** Stable.
**Evidence.** GOV.UK gives its success banner `role="alert"` at page load on purpose, so that focus moves
to it. That is the exception the rule allows. Screen-reader announcement of live regions was not measured here.

### CMP-011 · A message that is the only copy of its information does not time out

**Rule.** Whether a flash message may disappear on a timer depends on whether the reader needs its
content afterwards, not on its tone. A message that carries information the reader cannot get another
way stays until dismissed, or lets the user turn the limit off, adjust it or extend it.
**Why.** WCAG 2.2.1 (Timing Adjustable) applies to a time limit the user does not control. Its
Understanding document says a temporary message needs no adjustment where users can get the same
information another way (its example is an email notification, whose disappearance does not stop anyone
learning that mail has arrived), and that a message with no other route must meet the criterion: turn
off, adjust, or extend, unless the limit is essential or longer than 20 hours. A "success" message can
carry a one-time credential that exists nowhere else, so tone is the wrong test.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/flash-message.js#no-default-timer`
- manual: [ask of each timed message what happens if it is missed](manual-checks.md#cmp-011)
**Decide.** Which messages may time out, and for how long.
**Default.** `<rfg-flash-message>` arms no timer unless `dismiss-after` is set. Setting it is the host's
decision, made per message.
**Refs.** WCAG 2.2.1; [Understanding 2.2.1](https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable.html).
**Status.** Stable.
**Evidence.** The audit proves the shipped component has no default timer. Whether a given message
may time out is a judgment the manual procedure records.

### CMP-012 · A message on a timer pauses while it is hovered or focused

**Rule.** A flash message that dismisses itself pauses its timer while the pointer is over it or focus is
inside it, and resumes with the time that was left.
**Why.** A reader who is still reading, or a keyboard user who has moved into the message to reach its
close button, should not have it taken away mid-read. This is a courtesy and a mitigation, not a way of
meeting WCAG 2.2.1: that criterion lists turn off, adjust and extend, and its Understanding document does
not mention pausing on hover or focus. CMP-011 is what decides whether a message may time out at all.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/flash-message.js#pause-on-hover`
- audit: `bin/design/adapters/storybook/behavior-checks/flash-message.js#pause-on-focus`
**Decide.** Nothing: holds as written.
**Default.** `<rfg-flash-message>` pauses on `mouseenter` and `focusin`, and resumes on `mouseleave` and
`focusout`.
**Refs.** WCAG 2.2.1 (for what it does and does not require).
**Status.** Beta.
**Evidence.** No published standard or guide I checked requires a pause on hover or focus. The previous
statement of this rule cited WCAG 2.2.1 as its reason; reading the criterion showed it does not.

### CMP-013 · A callout sits where its scope begins

**Rule.** A callout about the whole page or task comes before the content it qualifies, at the top. A
callout about one section sits directly at that section, not gathered elsewhere on the page. Position
alone does not decide whether a callout is misplaced: what it is about does.
**Why.** A warning that arrives after the reader has already done the thing it warns about does not
function as a warning, however well it is worded. GOV.UK's guidance for its notification banner is to
position it "immediately before the page h1" and to show only one per page, combining messages where it can.
**Verify.**
- manual: [check each callout against what it is about](manual-checks.md#cmp-013)
**Decide.** Nothing: holds as written.
**Default.** `<rfg-callout>` does not position itself and sets no margin; the page places it.
**Refs.** [GOV.UK Design System, Notification banner](https://design-system.service.gov.uk/components/notification-banner/).
**Status.** Beta.
**Evidence.** GOV.UK covers the page-level half. The section-level half, and the claim that a late warning
fails as a warning, are reasoning.

## Empty state

### CMP-014 · An empty collection says why it is empty and what to do next

**Rule.** Never show a collection's bare chrome (a table with headers and no rows, an empty list). Say that
it is empty, say why, and offer the next step that fits the cause.
**Why.** Nielsen Norman Group's empty-state guidance has three points: communicate system status (a blank
area leaves users unsure whether the system is working, failed or has nothing to show), provide a
learning cue (say what will appear and how to fill it), and provide a direct pathway for the key task
(link to the steps that populate it).
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/empty-state.js#message-shown`
- manual: [for each empty state, name the cause and the next step](manual-checks.md#cmp-014)
**Decide.** The causes your product distinguishes, and the action for each.
**Default.** `<rfg-empty-state>` takes a `kind` of `cold-start` (nothing exists yet: offer to create),
`no-results` (a filter matched nothing: offer to clear it) or `all-clear` (nothing to do: reassure, no
action), a heading and a body, and an optional slotted action.
**Refs.** [Nielsen Norman Group, Designing empty states](https://www.nngroup.com/articles/empty-state-interface-design/).
**Status.** Stable.
**Evidence.** The three-way split by cause is this system's. The guidance supports explaining why and
offering a path, not that particular split. `kind` changes nothing in rendering, so no audit can check
that a given empty state has the right action for its kind.

### CMP-015 · An empty state does not repeat an action that is already on screen

**Rule.** If an equivalent action is already visible nearby (a card's own footer button, say), the empty
state leaves its own out.
**Why.** Two controls doing one job read as clutter, not as a safeguard.
**Verify.**
- manual: [look for a second control doing the same job](manual-checks.md#cmp-015)
**Decide.** Nothing: holds as written.
**Default.** `<rfg-empty-state>`'s action slot is optional; leave it empty.
**Refs.** None.
**Status.** Beta.
**Evidence.** No published source; this is practice from one product and is reasoning about clutter.

## Stats

A row of figures that summarize a page ("1,284 items distributed", "310 scheduled").

### CMP-016 · A figure and its label are a name–value group, label first

**Rule.** Mark up each figure and the words that say what it counts as one group of a description list: a
`<dl>` holding, for each figure, a `<dt>` with the label followed by a `<dd>` with the value. The label
comes first in the source even when the figure is drawn above it.
**Why.** The HTML specification's content model for a description-list group is "one or more `dt`
elements followed by one or more `dd` elements", and says name-value groups "may be terms and definitions,
metadata topics and values". MDN describes the element as the way "to display metadata (a list of
key-value pairs)". A pair of generic `div`s gives assistive technology no relationship between the value
and what it counts. A group written value-first is invalid markup, and a screen reader would read the
number before saying what it is.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/stats.js#dt-dd-pair`
- audit: `bin/design/adapters/storybook/behavior-checks/stats.js#dt-before-dd`
**Decide.** Nothing: holds as written.
**Default.** `<rfg-stats>` renders `<dl>` with a `<div>` around each `<dt>`/`<dd>` pair and reverses the
column in CSS so the figure is drawn above its label. Before this rule was written the component put the
`<dd>` first, which the HTML content model does not allow; no existing audit saw it, and the new
`dt-before-dd` check does.
**Refs.** [HTML Standard, the dl element](https://html.spec.whatwg.org/multipage/grouping-content.html#the-dl-element);
[MDN, dl](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dl); WCAG 1.3.1.
**Status.** Stable.
**Evidence.** Neither source names statistics; a figure and its label are name-value data, which is what
the sources do describe. That the pair reads better with the label first is reasoning, not measured.

### CMP-017 · A figure is data, never a heading

**Rule.** A statistic's value and its label are not marked up as headings, however large the value is
drawn. Size is a style choice and does not change the tag.
**Why.** WebAIM's guidance is that headings exist to give a page a nested structure, not for how they look
(size comes from CSS), and that screen-reader users can move from heading to heading. A figure marked up as
a heading puts a number in the page's outline, so someone navigating by heading hears figures where they
expect sections.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/stats.js#not-a-heading`
**Decide.** Nothing: holds as written.
**Default.** `<rfg-stats>` styles `<dd>` large and uses no heading tag. Its optional title is a paragraph,
so a page that wants the band named in its outline supplies a real heading beside it.
**Refs.** [WebAIM, Semantic structure](https://webaim.org/techniques/semanticstructure/); WCAG 1.3.1.
**Status.** Stable.

### CMP-018 · A group of figures is named, and says what it counts and over what

**Rule.** A band of figures has a title that names what it summarizes, and a line that states its scope:
the period, and any filter in force. Bare numbers with no period read as belonging to whatever is
printed above them.
**Why.** Without a stated scope, a reader cannot tell whether "13 donations" is all time, this month, or
what a filter matched. State a filter only when one is set: a line that says "matching filters" when the
user has touched nothing claims a filter that is not there.
**Verify.**
- manual: [read each band's title and scope against the data](manual-checks.md#cmp-018)
**Decide.** The wording of the scope line, and the period shown when none is chosen.
**Default.** `<rfg-stats>` takes an optional `heading` and `subtitle`; what they say is the host's.
**Refs.** None.
**Status.** Beta.
**Evidence.** No published source; reasoning, with the filter-wording point taken from one product's
experience.

### CMP-019 · A band of figures never leaves one alone in its last row

**Rule.** Choose the number of columns from the number of figures, at each width, so that no layout
ends in a row of one when the others have more. A flat "two columns, then three" rule orphans a figure
for some counts.
**Why.** A lone cell in the last row looks like an omission. In a band that separates its cells with a
hairline gap over a gray backdrop, the empty part of the row shows as a gray block.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/stats.js#no-orphan`
**Decide.** The column count for each figure count and width.
**Default.** `<rfg-stats>` for 2 to 6 figures: 2 and 6 take one column below 640px and two from 640px (6 takes
three from 1024px); 3 takes one column below 640px and three above; 4 takes two from 640px and four from
1024px; 5 takes one column until 1024px and five above. The check measures all 25 combinations of 2 to 6
figures and five widths (320, 640, 768, 1024 and 1280px) in Chromium.
**Refs.** None.
**Status.** Stable.
**Evidence.** This is a layout-quality rule with no standard behind it; the check proves the shipped
layouts do not orphan at the widths tested, not that no other width does.

## Numbered step

### CMP-020 · The number drawn beside a list item is hidden from assistive technology

**Rule.** A step number drawn beside an item of an ordered list is decorative: hide it from assistive
technology and let the list carry the position.
**Why.** The list already says which item this is. W3C's guidance on decorative images treats content
"already fully described by surrounding text" as decorative and says to hide it; announcing the drawn
number as well would say the position twice.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/numbered-step.js#disc-hidden`
**Decide.** Nothing: holds as written.
**Default.** `<rfg-numbered-step>` draws the number in an `aria-hidden` disc and sits inside the `<li>`
of an `<ol>`, so the list supplies the semantics.
**Refs.** [W3C WAI, Decorative images](https://www.w3.org/WAI/tutorials/images/decorative/); WCAG 1.1.1, 1.3.1.
**Status.** Beta.
**Evidence.** The source is about images, and this applies it by analogy to a drawn numeral. Whether a
given screen reader would announce the number twice was not measured.

## Icon tile and avatar

### CMP-021 · A decorative visual is hidden; one that identifies a person is named

**Rule.** An icon tile beside a heading or a figure, which adds nothing the text does not say, is hidden
from assistive technology. An avatar that identifies a person is exposed as an image named after that
person, unless it sits inside a control that already announces the name, where it is hidden.
**Why.** W3C's guidance separates decorative images, which "don't add information to the content of a
page" (icons beside text, images fully described by surrounding text), from informative ones: an
image that identifies something is informative. Naming a decorative tile adds noise; leaving an
identifying avatar unnamed removes the one thing it says.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/icon-tile.js#tile-hidden`
- audit: `bin/design/adapters/storybook/behavior-checks/avatar.js#avatar-named`
- manual: [classify each visual as decorative or identifying](manual-checks.md#cmp-021)
**Decide.** Nothing: holds as written.
**Default.** `<rfg-icon-tile>` is always `aria-hidden`. `<rfg-avatar>` is `role="img"` with the person's
name as its label by default; a host's `aria-label` wins over `name`, and `aria-hidden` on the host drops
the role and name.
**Refs.** [W3C WAI, Decorative images](https://www.w3.org/WAI/tutorials/images/decorative/); WCAG 1.1.1.
**Status.** Stable.

### CMP-022 · Soft tiles mean a thing; circles mean a person

**Rule.** Keep two visual vocabularies apart and never mix them: a soft-colored rounded tile for a
figure, a status or a category, and a circle with initials for a person.
**Why.** A convention that has exceptions stops being a convention. If a circle sometimes means a
person and sometimes a category, a reader cannot use the shape to tell which.
**Verify.**
- manual: [look for a tile used as a person, or a circle used as a thing](manual-checks.md#cmp-022)
**Decide.** The shapes your product uses for each.
**Default.** `<rfg-icon-tile>` is a rounded square; `<rfg-avatar>` is a circle. Tile and avatar share the
28px and 36px sizes, but are separate components.
**Refs.** None.
**Status.** Beta.
**Evidence.** No published source; this is a consistency argument and has not been tested with readers.
A numbered step's disc is also a circle, so the convention is "a circle with initials", not "any circle".

## Card

### CMP-023 · The card's surface is available without its structure

**Rule.** Offer the surface of a card (background, border, radius, elevation) as something a team can use
without the full card component, as well as the component with its title, subtitle, actions and footer.
Use the surface alone when only the look is needed, and the component when its structure is.
**Why.** Forcing every use through the full component either loads it with options nobody wants
together, or leads teams to copy the surface's utility classes, which then drift when one copy is edited.
**Verify.**
- manual: [look for a copied card surface, and for a component used without its structure](manual-checks.md#cmp-023)
**Decide.** Whether you ship a surface-only primitive, and what it is called.
**Default.** `<rfg-card>` renders its header and footer only when they have content, so the nearest thing
to a bare surface is a card with no `heading`, `subtitle` or `actions` (see its `SurfaceOnly` story). A
separate surface primitive is not shipped yet; it is logged in [`docs/todo.md`](../docs/todo.md).
**Refs.** None.
**Status.** Beta.
**Evidence.** No published source; reasoning about duplication, and the shipped layer does not yet meet
its own default.

## Page header

### CMP-024 · A back link is a real link to a stated destination

**Rule.** A back link is an anchor with an `href` that goes to the screen the user came from or to the
parent, in the state they left it, and its text says where it goes when "Back" alone would be unclear.
It is not drawn when there is no destination. Do not use it on a page that also shows breadcrumbs.
**Why.** GOV.UK's back-link guidance: it should return users to "the previous page they were on, in the
state they last saw it", it should work without JavaScript (its examples are a plain anchor with an
`href`), more specific wording ("Go back to [page]") helps in services with many areas, and it is never to
be used together with breadcrumbs.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/page-header.js#back-link`
- manual: [follow each back link and check where it lands](manual-checks.md#cmp-024)
**Decide.** The wording of the link, and which pages show one.
**Default.** `<rfg-page-header>` renders `<a class="back" href>` above the `<h1>`, with the text you pass as
`back-label`, only when `back-href` is set. It owns the page's one `<h1>` (see
[A11Y-003](accessibility.md#a11y-003--one-h1-per-page-and-no-skipped-heading-levels)).
**Refs.** [GOV.UK Design System, Back link](https://design-system.service.gov.uk/components/back-link/); WCAG 2.4.4.
**Status.** Stable.
**Evidence.** The state-preserving destination and the no-breadcrumbs rule are GOV.UK's; the shipped component
does not check either, and cannot know where a link leads.
