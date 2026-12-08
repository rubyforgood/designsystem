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
