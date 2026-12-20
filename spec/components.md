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
- audit: `bin/design/adapters/storybook/behavior-checks/button.js#danger-rest`
- audit: `bin/design/adapters/storybook/behavior-checks/button.js#danger-hover`
- audit: `bin/design/adapters/storybook/behavior-checks/button.js#ghost-danger-hover`
- audit: `bin/design/adapters/storybook/behavior-checks/button.js#disabled-flat`
- audit: `bin/design/adapters/storybook/behavior-checks/button.js#disabled-same`
- audit: `bin/design/adapters/storybook/behavior-checks/button.js#disabled-contrast`
- manual: [every button's variant matches its meaning](manual-checks.md#cmp-001)
**Decide.** The variants your product has and what each is for; the sizes and where each is used.
**Default.** `components/button.js`: variants `primary` (the one action a view is for), `secondary`
(every other action), `danger` (destroys or rejects something: filled with the danger tone, as `primary` is with brand, and one step darker on hover; used sparingly and usually behind a confirmation), `ghost` (row and toolbar actions) and
`ghost_danger` (a quiet destructive action, danger-colored on hover); sizes `md` (page and section
actions, the default), `sm` (inside a table row or a dense toolbar) and `xs` (a compact square).
A disabled button looks the same in every variant (a flat neutral fill, a muted label of at least 3:1, no hover change), not the variant's color faded; see [A11Y-011](accessibility.md#a11y-011--disable-a-control-only-when-pressing-it-would-cost-something).
**Refs.** [Nielsen Norman Group, 10 usability heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/); [Carbon, Button usage](https://carbondesignsystem.com/components/button/usage/); [Atlassian Design System, Button usage](https://atlassian.design/components/button/usage); [Primer, Button (React)](https://primer.style/components/button/react/latest).
**Status.** Beta.
**Evidence.** Sources read 2026-12-16. Carbon separates the two: its kinds (primary, secondary, tertiary, ghost, danger) are a hierarchy, "The most important thing is to establish a visual hierarchy between the buttons in your UI", and its sizes are chosen by place, for example "Use when buttons are paired with 32px small sized input fields". Atlassian: "Consider button sizes in context", with "a compact button for tight spaces". So two published systems keep what an action means apart from where it sits, which supports the Rule's two axes. Neither says that changing one never changes the other, and the consistency argument in the Why is the NN/g heuristic, not a statement about buttons; that part is this system's structure, so the rule stays Beta. How the danger variant looks is this system's own choice, carried from the original spec ("Filled rose"): filled at rest and one step darker on hover, parallel to primary. No source read here says a destructive button must be filled. Primer's is not: its danger button keeps the default control's background and border at rest with a danger-colored label, and fills with danger on hover (primer/primitives, button.json5, read 2026-12-16), so both looks are in use. That the variant is used sparingly and usually behind a confirmation is Primer's: "Used sparingly for destructive actions, typically prompt a confirmation dialog." GOV.UK, of its warning button: "They only work if used very sparingly." Read 2026-12-20: Primer's Button (React) page keeps the two as separate props, `variant` ("Change the visual style of the button.", values default, primary, invisible, danger, link) and `size` ("Size of the button and fontSize of the text in the button", values small, medium, large), a third system whose API separates what the action means from where it sits. Its size guidance is partly about prominence, not only place ("Small: For compact spaces or less prominent actions"; "Large: Use sparingly to emphasize an action"), so it does not state the Rule's clean split, and it does not say that changing one never changes the other.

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
**Refs.** [GOV.UK Design System, Button](https://design-system.service.gov.uk/components/button/); [MDN, Idempotent](https://developer.mozilla.org/en-US/docs/Glossary/Idempotent).
**Status.** Stable.
**Evidence.** GOV.UK documents the client-side guard as optional. The server-side requirement follows from HTTP: MDN says
`POST` and `PATCH` "are not guaranteed to be idempotent" (it lists GET, HEAD, PUT, DELETE, OPTIONS and TRACE as the
common idempotent methods), so a repeated `POST` can repeat its effect, and only the server can prevent that.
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
**Refs.** WCAG 1.1.1; [Carbon Design System, Status indicators](https://carbondesignsystem.com/patterns/status-indicator-pattern/).
**Status.** Beta.
**Evidence.** Carbon's status indicator guidance says to avoid status indicators when no user action is required, and
prefers an icon together with a label over an icon alone. That supports the label carrying the meaning and the
icon being extra. It does not say icons belong only where pills are scarce; that part is this system's judgment.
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
**Refs.** [GOV.UK Design System, Notification banner](https://design-system.service.gov.uk/components/notification-banner/); [Carbon Design System, Notification](https://carbondesignsystem.com/components/notification/usage/).
**Status.** Stable.
**Evidence.** GOV.UK separates its banners by purpose. Carbon separates inline notifications, which "do not dismiss
automatically", from toasts, which it describes as "time-based" (while noting that a toast persists by default and
can be coded to time out). The two systems cut the line in different places, and both keep the pair apart.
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

**Rule.** A flash message that dismisses itself pauses its timer while the pointer is over it or
focus is inside it.
**Why.** A reader who is still reading, or a keyboard user who has moved into the message to
reach its close button, should not have it taken away mid-read. This is a courtesy and a
mitigation, not a way of meeting WCAG 2.2.1: that criterion lists turn off, adjust and extend,
and its Understanding document does not mention pausing on hover or focus. CMP-011 decides
whether a message may time out at all.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/flash-message.js#pause-on-hover`
- audit: `bin/design/adapters/storybook/behavior-checks/flash-message.js#pause-on-focus`
**Decide.** Nothing: holds as written.
**Default.** `<rfg-flash-message>` pauses on `mouseenter` and `focusin`, resumes on `mouseleave` and
`focusout`, and resumes with the time that was left, not the full duration.
**Refs.** [React Aria, Toast](https://react-aria.adobe.com/Toast); [Radix UI, Toast](https://www.radix-ui.com/primitives/docs/components/toast); WCAG 2.2.1 (for what it does and does not require).
**Status.** Stable.
**Evidence.** Sources read 2026-12-16. React Aria: "Timers automatically pause when the user focuses or hovers over a toast." Radix: "Pauses closing on hover, focus and window blur." Both are component libraries' documented behavior, not a standard; no standard requires it (WCAG 2.2.1 does not, see Why). Neither page says what happens to the time left when the timer resumes, so resuming with the time that was left is this system's choice and sits in the Default. Radix also pauses on window blur, which this rule does not require.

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
**Refs.** [GOV.UK Design System, Notification banner](https://design-system.service.gov.uk/components/notification-banner/); [Carbon Design System, Notification](https://carbondesignsystem.com/components/notification/usage/).
**Status.** Stable.
**Evidence.** GOV.UK covers the page-level half. Carbon places an inline notification at the top of the primary content area
or near the item that needs attention, which is the section-level half. That a warning arriving late fails as a
warning is reasoning.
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
**Refs.** [Nielsen Norman Group, Designing empty states](https://www.nngroup.com/articles/empty-state-interface-design/); [Atlassian Design System, Empty state](https://atlassian.design/components/empty-state/usage); [Carbon, Empty states pattern](https://carbondesignsystem.com/patterns/empty-states-pattern/).
**Status.** Beta.
**Evidence.** Sources read 2026-12-16. Atlassian, on its empty state: "Include an action or link to help people understand what to do next." Carbon: its empty state communicates "what the user would see if they had data, while providing constructive guidance about next steps". Nielsen Norman Group's summary: "Empty states provide opportunities for designers to communicate system status, increase learnability of the system, and deliver direct pathways for key tasks." Its example of a status message is "There are no records to display for the selected date range", which names the cause as the Rule asks; the article does not state "say why" or "fit the next step to the cause" as requirements, so those two parts are read from the example and the pathway point, and the rule stays Beta. The three-way split of causes in the Default is this system's; `kind` changes nothing in rendering, so no audit can check that a given empty state has the right action for its kind.
### CMP-015 · An empty state does not repeat an action that is already on screen

**Rule.** If an equivalent action is already visible nearby (a card's own footer button, say), the empty
state leaves its own out.
**Why.** Two controls doing one job read as clutter, not as a safeguard.
**Verify.**
- manual: [look for a second control doing the same job](manual-checks.md#cmp-015)
**Decide.** Nothing: holds as written.
**Default.** `<rfg-empty-state>`'s action slot is optional; leave it empty.
**Refs.** [Paste (Twilio), Empty state](https://paste-dsys.com/patterns/empty-state/); [Atlas (Adeven), Empty state](https://atlas.adeven.com/docs/patterns/empty-state); [Atlassian Design System, Empty state](https://atlassian.design/components/empty-state/usage).
**Status.** Stable.
**Evidence.** Sources read 2026-12-16 and 2026-12-20. On 2026-12-16 the nearest line found was Atlassian's: "Don't Include too many call to action buttons on one page.", which does not mention duplicating an action already there. Read 2026-12-20, and the reason the status moved from Beta to Stable: Paste (Twilio), Empty state: "The CTA should appear within the empty state, unless the CTA is already on the page when it loads." and, under Dos and Don'ts, "Avoid showing the same CTA twice on a page." Atlas (Adeven), Empty state, of a primary action already near the empty state (a page header or sidebar): "this action button should not be duplicated within the empty state" (the page's full sentence was too long to quote whole). Two published design systems say the rule directly; the Why (clutter) is this system's reasoning. GitLab Pajamas, Empty states, takes the other route to the same end: "Some pages include a primary button in the header that may need to be hidden when the empty state is active." (the action appears once, in the empty state), which the Rule's "an equivalent action is already visible" leaves room for.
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
**Evidence.** Sources read 2026-12-16. HTML Standard: "A name-value group consists of one or more names (dt elements, possibly as children of a div element child) followed by one or more values (dd elements, possibly as children of a div element child)", and the content model is "Zero or more groups each consisting of one or more dt elements followed by one or more dd elements". A figure's label is its name and the figure its value, and the standard puts the name first, which is the label-first order of the Rule. Neither the standard nor MDN names statistics; that a figure and its label are name-value data is a reading of what they describe. That the pair also reads better with the label first is reasoning, not measured, and the Rule does not depend on it.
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
**Refs.** [DataCamp, Dashboard design tutorial](https://www.datacamp.com/tutorial/dashboard-design-tutorial); [PatternFly, Dashboard design guidelines](https://www.patternfly.org/patterns/dashboard/design-guidelines/).
**Status.** Beta.
**Evidence.** No design-system or standards-body source states the whole rule; the filter-wording point (say "matching filters" only when one is set) is taken from one product's experience. Read 2026-12-20, and supporting two clauses only: DataCamp's dashboard tutorial (a training vendor's article, not a design system): "Always pair the measure, unit, and time window together (e.g., “Uptime 99.935, last 30 days”)." and "Place global filters together and always show what’s applied to avoid hidden states." That supports stating the period and the filters in force. PatternFly, Dashboard guidelines: "Clearly communicate what this card measures." (for utilization cards) supports the title naming what the figures summarize. Searched design-system sites and NN/g for a dashboard or stat-card rule on period and filter scope; none found beyond these. What would settle it: a design system or research source that says a figure band states its period and active filters.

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
1024px; 5 takes one column until 1024px and five above. The check measures every count of 2 to 6
figures at every 32px from 320 to 1920px, and a pixel either side of 640 and 1024, in Chromium.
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
**Refs.** [W3C WAI, Decorative images](https://www.w3.org/WAI/tutorials/images/decorative/); [WAI-ARIA 1.2](https://www.w3.org/TR/wai-aria-1.2/); [New York State Design System, Process list](https://designsystem.ny.gov/components/processlist/); WCAG 1.1.1, 1.3.1.
**Status.** Beta.
**Evidence.** Sources read 2026-12-16. WAI, of images: "information provided by the image might already be given using adjacent text", and then it should be ignored by assistive technologies; this is the closest published guidance and it is about images, so this rule applies it by analogy to a drawn numeral. WAI-ARIA 1.2 says "Some states are managed by the user agent, such as aria-posinset and aria-setsize" and gives `aria-hidden` as "Indicates whether the element is exposed to an accessibility API", which is what supports the list carrying the position and the disc leaving the tree. What is still not shown: that a given screen reader announces the number twice when the disc is not hidden. That is a screen-reader test, not a source, and [the screen-reader sheet](screen-reader-sheet.md) has none for it yet. What would settle it: adding that test and running it. Read 2026-12-20: New York State Design System, Process list: "Steps are numbered by the list, so items never set their own number." and "Renders as a semantic ordered list, so screen readers announce the number of steps and each step in turn." That supports the list, not the drawn number, carrying the position, which is half of this rule; the page never mentions `aria-hidden`, so hiding a drawn number is not covered. The W3C WAI decorative-images page (read again 2026-12-20): "This picture of a sleeping dog is already sufficiently described by the adjacent text." and "There is no need to repeat this information", still about images and not numerals. A Piccalilli tutorial on progress steppers that came up in the search returned HTTP 404 and is not counted.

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
**Refs.** [Atlassian Design System, Avatar usage](https://atlassian.design/components/avatar/usage).
**Status.** Beta.
**Evidence.** Sources read 2026-12-16. Atlassian: "Use circle avatars to represent a person." and "Use square avatars to represent other entities, such as a project, repository or space." That is the same split, a circle for a person and a different shape for everything else, in one published system. It says nothing about soft-colored tiles for a figure, a status or a category, and nothing about initials, so those parts are this system's extension; it has not been tested with readers. A numbered step's disc is also a circle, so the convention is "a circle with initials", not "any circle".
## Card

### CMP-023 · The card's surface is available without its structure

**Rule.** Offer the surface of a card (background, border, radius, elevation) as something a team can use
without the full card component, as well as the component with its title, subtitle, actions and footer.
Use the surface alone when only the look is needed, and the component when its structure is.
**Why.** Forcing every use through the full component either loads it with options nobody wants
together, or leads teams to copy the surface's utility classes, which then drift when one copy is edited.
**Verify.**
- manual: [look for a copied card surface, and for a component used without its structure](manual-checks.md#cmp-023)
**Decide.** Whether you ship a surface-only primitive, and what it is called. (Decided by the owner on 2026-12-14: keep the rule and the `SurfaceOnly` story; build a surface-only primitive when a team is seen copying the surface classes. Options are in [`docs/owner-decisions.md`](../docs/owner-decisions.md).)
**Default.** `<rfg-card>` renders its header and footer only when they have content, so the nearest thing
to a bare surface is a card with no `heading`, `subtitle` or `actions` (see its `SurfaceOnly` story). A
separate surface primitive is not shipped yet; it is logged in [`docs/todo.md`](../docs/todo.md).
**Refs.** None.
**Status.** Beta.
**Evidence.** No published source; reasoning about duplication, and the shipped layer does not yet meet
its own default.

## Page header

### CMP-024 · A back link is a real link to a stated destination

**Rule.** A back link is an anchor with an `href` that goes to the screen the user came from, in the state they left it, and its text says where it goes when "Back" alone would be unclear. Do not use it on a page that also shows breadcrumbs.
**Why.** GOV.UK's back-link guidance: it should return users to "the previous page they were on, in the
state they last saw it", it should work without JavaScript (its examples are a plain anchor with an
`href`), more specific wording ("Go back to [page]") helps in services with many areas, and it is never to
be used together with breadcrumbs.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/page-header.js#back-link`
- manual: [follow each back link and check where it lands](manual-checks.md#cmp-024)
**Decide.** The wording of the link, and which pages show one.
**Default.** `<rfg-page-header>` renders `<a class="back" href>` above the `<h1>`, with the text you pass as `back-label`, only when `back-href` is set, so it is not drawn when there is no destination; a page with no previous screen points it at its parent. It owns the page's one `<h1>` (see
[A11Y-003](accessibility.md#a11y-003--one-h1-per-page-and-no-skipped-heading-levels)).
**Refs.** [GOV.UK Design System, Back link](https://design-system.service.gov.uk/components/back-link/); WCAG 2.4.4.
**Status.** Stable.
**Evidence.** Sources read 2026-12-16. GOV.UK: "Make sure the link takes users to the previous page they were on, in the state they last saw it."; "Never use the back link component together with the Breadcrumbs component."; "For more complex user journeys, consider using different link text, like 'Go back to [page]'." and, of the default "Back", "In this case, if you used 'Back', it might not be clear to users what they are going back to." GOV.UK also says to "do research with your users to learn which they find more helpful" when a service could use either, and to hide the link when it cannot work without JavaScript. Pointing a link at the parent when there is no previous screen, and not drawing it without a destination, are this system's choices and sit in the Default. The shipped component does not check any of this and cannot know where a link leads.
## Tabs

Two components share the name "tabs" and are not interchangeable. *Panel tabs* swap content in place at one
URL. *Page tabs* are links, each to its own URL.

### CMP-025 · Panel tabs follow the tabs pattern

**Rule.** Tabs that show one panel at a time in the same page are a `tablist` of `tab`s, each naming its
panel with `aria-controls`, each panel a `tabpanel` labeled by its tab, with exactly one tab selected. Tab
moves focus onto the selected tab and out of the list; Left and Right Arrow move between tabs, wrapping at
the ends; Home and End jump to the first and last. Only the selected tab is in the tab order.
**Why.** The WAI-ARIA Authoring Practices describe tabs as "a set of layered sections of content, known as
tab panels, that display one panel of content at a time", and give this markup and keyboard model. A set
of styled buttons that looks like tabs but lacks it gives a keyboard or screen-reader user none of the
behavior the role promises.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/tabs.js#tab-semantics`
- audit: `bin/design/adapters/storybook/behavior-checks/tabs.js#tab-keys`
- audit: `bin/design/adapters/storybook/behavior-checks/tabs.js#tab-strip-first`
**Decide.** Whether a tab activates when it receives focus, or only on Space or Enter.
**Default.** `<rfg-tabs>` with `<rfg-tab-panel>` children activates on focus (the Authoring Practices
recommend this "as long as their associated tab panels are displayed without noticeable latency"), with a
roving tabindex and Home and End.
**Refs.** [WAI-ARIA Authoring Practices, Tabs pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/).
**Status.** Stable.

### CMP-103 · A disabled tab stays focusable and cannot be selected

**Rule.** A tab that is not available is marked `aria-disabled="true"`, stays reachable with the arrow keys, and is
never selected: not by an arrow key, not by a click. It is drawn disabled, and has no panel to show. Do not use the
native `disabled` attribute on it, which removes it from the arrow-key sequence.
**Why.** The Authoring Practices' guidance on the focusability of disabled controls lists "Tab elements in a set of Tabs"
among the elements that stay focusable, and says this "can be accomplished by applying the state `aria-disabled="true"`".
A person who uses a screen reader finds a control by moving focus onto it, so a tab that focus skips is a tab they never
learn exists.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/tabs.js#tab-disabled-inert`
- audit: `bin/design/adapters/storybook/behavior-checks/tabs.js#tab-disabled-look`
**Decide.** Whether to say why a tab is off, which a disabled tab does not do by itself (see
[A11Y-011](accessibility.md#a11y-011--disable-a-control-only-when-pressing-it-would-cost-something)).
**Default.** `<rfg-tab-panel disabled>`. Its tab is drawn like a disabled button: a flat neutral fill (which tells it from
an unselected tab, whose label is already the lightest text token), a muted label at 4.35:1, a not-allowed cursor and no
hover change. With automatic activation, an arrow key moves focus onto a disabled tab without selecting it. If the selected
panel is the one disabled, the first enabled tab is selected.
**Refs.** [WAI-ARIA Authoring Practices, Developing a keyboard interface: focusability of disabled controls](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/#focusabilityofdisabledcontrols); [CMP-025](components.md#cmp-025--panel-tabs-follow-the-tabs-pattern); WCAG 4.1.2.
**Status.** Stable.
**Evidence.** Sources read 2026-12-18. The quoted phrases were checked against the downloaded page. The page does not say what an
arrow key does on a disabled tab in a set with automatic activation; moving focus without selecting is this system's reading,
and the audit holds it.

### CMP-028 · A tab that goes to another URL is a link, not an ARIA tab

**Rule.** If activating a "tab" loads another page, make it a plain link inside a `<nav>` and mark the
current one `aria-current="page"`. Do not give it the `tab`, `tablist` or `tabpanel` roles.
**Why.** The tab roles promise that activating one swaps a panel in the current document, and the tablist
takes the arrow keys a list of links would leave alone. When the tab loads a page the promise is false.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/page-tabs.js#no-tab-roles`
- audit: `bin/design/adapters/storybook/behavior-checks/page-tabs.js#page-tabs-nav`
**Decide.** Nothing: holds as written.
**Default.** `<rfg-page-tabs>` is a labeled `<nav>` around the slotted `<a>` links. It cannot know the
current URL, so the host sets `aria-current="page"` on the current link.
**Refs.** [WAI-ARIA Authoring Practices, Tabs pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/); WCAG 4.1.2; [Nielsen Norman Group, Tabs, Used Right](https://www.nngroup.com/articles/tabs-used-right/).
**Status.** Stable.
**Evidence.** NN/g separates in-page tabs, which hold related content with the same layout, from navigation tabs, which lead
to broader and dissimilar pages, and says not to mix the two in one control. The Authoring Practices page does not
say when not to use tabs; the rule follows from what the pattern describes (panels shown and hidden in place) and
what the roles tell assistive technology.
### CMP-029 · The tab strip stays where it is

**Rule.** The strip of tabs is in the same place on every tab of a set. Anything that belongs to one tab
only (a filter bar, say) goes inside the area that changes, below the strip, not above or beside it.
**Why.** A strip that moves when you switch tabs reads as broken however small the shift. The product this
rule came from reported it and measured a 54px jump between two tabs, because a filter bar sat above the card
that held the strip on one tab and not the other.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/tabs.js#strip-stays-put`
- manual: [switch through every tab and watch the strip](manual-checks.md#cmp-029)
**Decide.** Nothing: holds as written.
**Default.** `<rfg-tabs>` keeps its strip fixed above the panels. The audit proves only that selecting a tab
does not move or resize the strip inside the component; what a page puts above it is the manual procedure.
**Refs.** [Nielsen Norman Group, Tabs, Used Right](https://www.nngroup.com/articles/tabs-used-right/).
**Status.** Beta.
**Evidence.** One product's report and measurement. NN/g says the tab list sits above its panel and warns that moving the
selected tab destroys spatial memory (about stacked rows of tabs). That supports a fixed strip; it does not mention
content placed above the strip.
### CMP-027 · A view someone may want to link to has its own address

**Rule.** A view that a person may reasonably want to link to or bookmark has its own URL: a page tab rather than a panel tab, and a segmented choice stored in the URL rather than in client-side state alone.
**Why.** A panel swap has no address for a page header, a link or the browser's Back button to point at, and one option cannot answer "why does yours look different from mine" when two people compare screens.
**Verify.**
- manual: [for each tab and segment, copy the URL and open it elsewhere](manual-checks.md#cmp-027)
**Decide.** Which views are addressable, and what the parameter is called.
**Default.** `<rfg-page-tabs>` for addressable tabs. `<rfg-segmented-control>` dispatches `rfg-change` and
leaves it to the host to put the value in the URL.
**Refs.** [W3C, Architecture of the World Wide Web, Volume One](https://www.w3.org/TR/webarch/#identification).
**Status.** Stable.
**Evidence.** Sources read 2026-12-16. Architecture of the World Wide Web: "A resource should have an associated URI if another party might reasonably want to create a hypertext link to it, make or refute assertions about it, retrieve or cache a representation of it". The Rule is that applied to a view of an app; the standard is about resources in general and does not mention tabs or segmented controls, so whether a given tab is a view worth a URL is the Decide. That Back returns a person to a view is reasoning, and one product's experience; it is not in the standard and the Rule does not depend on it.
## Segmented control

### CMP-026 · A control that chooses one of several options is a radio group

**Rule.** A row of connected buttons from which exactly one is chosen is a radio group: a labeled
`radiogroup` of `radio` segments with `aria-checked`, one Tab stop (the checked segment), and arrow keys that
move to the next or previous segment and check it, wrapping at the ends. It is not a set of `aria-pressed`
toggle buttons and it is not a tablist.
**Why.** The Authoring Practices define a toggle button as "a two-state button that can be either off (not
pressed) or on (pressed)", with no mention of a set where only one is on; and a radio group as a set where
"no more than one of the buttons can be checked at a time", with the keyboard model above. Choosing one of
several is the second, whether the choice changes a view or is read by a form later. A tablist is for
panels, which CMP-025 covers.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/segmented-control.js#radio-semantics`
- audit: `bin/design/adapters/storybook/behavior-checks/segmented-control.js#arrow-keys`
**Decide.** What each choice means, and whether it is stored in the URL (CMP-027).
**Default.** `<rfg-segmented-control>` is a radio group and dispatches `rfg-change` with `{ value }`. Until
0.2.0 it was `role="group"` with `aria-pressed` buttons, each its own Tab stop and with no arrow keys; checking it against the
Authoring Practices while writing this rule showed that it did not match.
**Refs.** [WAI-ARIA Authoring Practices, Radio group](https://www.w3.org/WAI/ARIA/apg/patterns/radio/);
[Button (toggle button)](https://www.w3.org/WAI/ARIA/apg/patterns/button/); [Mews, Segmented control accessibility](https://www.mews.design/latest/components/segmented-control/accessibility-jFCzeQ1i); [ActiveCampaign, Segmented control](https://www.activecampaign.design/docs/components/segmented-control/); [Primer, SegmentedControl accessibility](https://primer.style/product/components/segmented-control/accessibility/); WCAG 4.1.2.
**Status.** Beta.
**Evidence.** Segmented controls are not a pattern the Authoring Practices name. Radio group is the
documented one-of-several pattern, and published design systems and issue trackers lean the same way but
not unanimously: some ship `aria-pressed` for a view switch, and some keep a single Tab stop per segment.
Read 2026-12-20. W3C Authoring Practices, Radio group: "A radio group is a set of checkable buttons, known as radio buttons," "where no more than one of the buttons can be checked at a time."; "Tab and Shift + Tab: Move focus into and out of the radio group."; "If a radio button is checked, focus is set on the checked button."; "Right Arrow and Down Arrow: move focus to the next radio button in the group," "uncheck the previously focused button, and check the newly focused button."; "If focus is on the last button, focus moves to the first button." (wrapping). The page also says "Radio buttons in a toolbar are frequently styled in a manner that appears more like toggle buttons." and never uses the words segmented control. W3C Authoring Practices, Button: "Toggle button: A two-state button that can be either off (not pressed) or on (pressed)." These support the keyboard and state model the Rule gives a radio group. That a row of connected buttons is a radio group is supported by design systems: Mews: "Proper radio button semantics and grouping (role="radiogroup")" and "Arrow key navigation between options within the group" (no mention of `aria-checked` or the tab stop); ActiveCampaign: `role="radiogroup"` on the root and `role="radio"` on each item, "Use `Tab` to move focus into the segmented control group", "The component automatically handles `aria-checked` and `role="radio"` attributes"; Nord (nordhealth.design, read 2026-12-20, cited here only, not in Refs): "Items share a `name` and behave like a radio group: arrow keys move between options and only one can be selected." Against it: Primer, SegmentedControl accessibility, says not to use the radiogroup role: "Arrow keys don't change focus or selection, unlike in radio groups or toolbars." and "These roles have different keyboard rules and may confuse assistive tech users if used for `SegmentedControl`s.", and treats the control as "a list where each list item contains a button" whose selected segment uses `aria-current`. Primer's page gives as its reason that the radiogroup role "requires a save button to apply changes" (my reading: its control takes effect at once, as a view or navigation switch, which is a different use from a form-value choice, so this is a dissent about which controls the Rule covers; I have not confirmed that with Primer). It is why the rule stays Beta, with the Material segmented button page (no body text returned, not counted) still unread.

### CMP-104 · A disabled segment is skipped by the arrow keys and cannot be checked

**Rule.** A segment that is not available is a native `disabled` button. The arrow keys skip it, a click on it does
nothing, and it is never the checked one by those means. It is drawn muted, with a not-allowed cursor and no hover change.
**Why.** A native disabled radio is skipped by the arrow keys (measured 2026-12-18 in Chromium: from the first of three,
with the middle one disabled, Right Arrow lands on and checks the third). A segmented control is a radio group
([CMP-026](components.md#cmp-026--a-control-that-chooses-one-of-several-options-is-a-radio-group)), so it follows. Before
this rule a disabled segment could be checked by an arrow key with focus unable to follow, changing the value with nothing
on screen to show it.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/segmented-control.js#segment-disabled-skipped`
- audit: `bin/design/adapters/storybook/behavior-checks/segmented-control.js#segment-disabled-look`
**Decide.** Whether a segment is better left out than disabled.
**Default.** `<rfg-segmented-control>` skips a disabled segment, wrapping, and does nothing if every other segment is disabled.
If the checked segment is disabled, the first enabled one is the Tab stop. A disabled segment keeps the group's own fills
(the neutral fill here means "checked"): its label is neutral-500, where an enabled one is neutral-700.
**Refs.** [CMP-026](components.md#cmp-026--a-control-that-chooses-one-of-several-options-is-a-radio-group); [A11Y-011](accessibility.md#a11y-011--disable-a-control-only-when-pressing-it-would-cost-something).
**Status.** Beta.
**Evidence.** Sources read 2026-12-18. The Authoring Practices' guidance on the focusability of disabled controls says to
take a disabled element out of the focus order with the `disabled` attribute when people can infer it from the focusable
elements near it, and to keep it focusable with `aria-disabled` when it must stay discoverable; I read that as a paraphrase and
do not quote it. It does not name radio buttons or segmented controls, so which side this falls on is a judgment: the
neighbors are visible and the label is still drawn, so this system takes the native radio behavior.

## Breadcrumbs

### CMP-030 · A breadcrumb trail is a labeled list of links to the page's ancestors

**Rule.** A breadcrumb trail is a navigation landmark with a name, holding an ordered list of the page's
ancestors, nearest the root first. Each ancestor is a link. The current page is last, marked
`aria-current="page"`, and is not a link to itself. The separator between entries adds no text to the
accessibility tree.
**Why.** The Authoring Practices pattern: the trail is "contained within a navigation landmark region",
labeled with `aria-label` or `aria-labelledby`, a list of links to the parent pages "in hierarchical
order", and the link to the current page has `aria-current` set to `page` (optional where the current page
is not a link). An ordered list says the order carries meaning.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/breadcrumbs.js#breadcrumb-structure`
- audit: `bin/design/adapters/storybook/behavior-checks/breadcrumbs.js#no-self-link`
**Decide.** The separator, and whether the current page is shown as text or as a link.
**Default.** `<rfg-breadcrumbs>`: a `<nav aria-label="Breadcrumb">` around an `<ol>`; an item with no `href` is
the current page, drawn as text with `aria-current="page"`. The separator is an empty CSS pseudo-element
with a mask, so no text reaches the accessibility tree (checked in Chromium's accessibility tree). Do not
use it beside a back link (CMP-024).
**Refs.** [WAI-ARIA Authoring Practices, Breadcrumb pattern](https://www.w3.org/WAI/ARIA/apg/patterns/breadcrumb/); WCAG 1.3.1.
**Status.** Stable.
**Evidence.** The pattern text says "list". The Authoring Practices breadcrumb example says "The set of links is structured
using an ordered list", so the `<ol>` follows the example, not the pattern text.
## Pagination

### CMP-031 · Pagination is a named landmark, the current page is marked, skipped pages are not links

**Rule.** The page controls are in a navigation landmark with a name. The current page is marked
`aria-current="page"`. Where page numbers are skipped, the gap is plain text ("…"), never a link.
**Why.** GOV.UK's pagination component wraps the controls in a `<nav>` named "Pagination", marks the
current page with `aria-current="page"`, and tells you to "use ellipses (…) to replace any skipped pages",
drawn as an item with no link. A "…" that goes nowhere should not be a tab stop that announces as a link.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/pagination.js#pager-nav`
- audit: `bin/design/adapters/storybook/behavior-checks/pagination.js#gap-not-link`
**Decide.** Which pages are shown around the current one.
**Default.** `<rfg-pagination>`: `<nav aria-label="Pagination">`; shows the first page, the last page and
the current page plus or minus one, with "…" for each gap.
**Refs.** [GOV.UK Design System, Pagination](https://design-system.service.gov.uk/components/pagination/); WCAG 4.1.2; [U.S. Web Design System, Pagination](https://designsystem.digital.gov/components/pagination/).
**Status.** Stable.
**Evidence.** GOV.UK states the ellipsis rule in prose and the landmark and `aria-current` only in its example markup. USWDS
states all three: a `<nav>` with a unique label, `aria-current="page"` on the current page's link, and an ellipsis
that is not selectable. The page window (current plus or minus one) is this system's choice.
### CMP-032 · Pagination says what is shown and how much there is

**Rule.** State the range shown and the total ("Showing 31–45 of 272 projects"), not only a page number.
Show it for every non-empty collection, including one that fits on a single page; the page controls appear
only when there is more than one page.
**Why.** A page number is a stand-in whose meaning changes with the page size. The question a filter
raises is how many results there are, and the total answers it. A component whose shape depends on how much
data it happens to hold has no fixed shape, so the count stays even when the controls do not.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/pagination.js#range-label`
**Decide.** The noun, and the wording.
**Default.** `<rfg-pagination>` renders "Showing 31–45 of 272 projects", "No projects" for an empty
collection, and the controls only when there is more than one page.
**Refs.** [Carbon, Pagination](https://carbondesignsystem.com/components/pagination/usage/); [Ministry of Justice Design System, Pagination](https://design-patterns.service.justice.gov.uk/components/pagination); [ServiceTitan Anvil, Pagination](https://anvil.servicetitan.com/docs/components/pagination/web); [Dubai Design System, Pagination](https://designsystem.dubai.ae/components/pagination).
**Status.** Beta.
**Evidence.** Read 2026-12-20, three more systems that show a range and a total. Ministry of Justice Design System: its results count reads "Showing 11 to 20 of 66 total results", and "The pagination controls will not show if there’s only 1 page of results, but you can still set the results count to show." Dubai Design System: the label "Displays the range of results currently being viewed and the total number of results available" ("Showing 1 to 10 of 97 results"). ServiceTitan Anvil: the counter "displays the current range and total (e.g., “1 – 10 of 100 items”)" and "Show all results on one page when there are only a few." So the range-and-total clause is supported by four systems, and hiding the controls on a single page while the count can stay is supported by the Ministry of Justice (as an option the adopter sets, not as a rule). That the count is always shown, for every non-empty collection, is still this system's rule. Sources read 2026-12-16. Carbon's pagination anatomy lists "Range of items: Shows the current range of items and lists the total amount of items." That is one system showing a range and a total beside the controls. It does not say to show them for a collection that fits on one page, or to keep the count when the controls go; those parts are this system's reasoning, and GOV.UK's pagination page does not mention a total (it recommends the page number in the page title, see [A11Y-004](accessibility.md#a11y-004--every-page-has-a-unique-descriptive-title)). What would settle it: a second system or a guide that states the count is always shown.
### CMP-033 · A pagination control that leads nowhere is never left live

**Rule.** A control for a page that does not exist (Previous on the first page, Next on the last) is either
not drawn, or drawn inert: no `href`, so it is not a link that goes anywhere, and marked `aria-disabled`.
**Why.** An anchor with no disabled state (see
[A11Y-010](accessibility.md#a11y-010--a-link-cannot-be-disabled)) left as a styled `<a href>` stays focusable
and works. Whether to omit the control or draw it is a choice, and published guidance differs: GOV.UK says "do
not show the previous page link on the first page". The choice made here is to draw it, so the same controls
are in the same order on every page.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/pagination.js#disabled-not-live`
- audit: `bin/design/adapters/storybook/behavior-checks/pagination.js#disabled-end-flat`
- audit: `bin/design/adapters/storybook/behavior-checks/pagination.js#next-stays-put`
**Decide.** Omit the unavailable controls, or draw them disabled.
**Default.** `<rfg-pagination>` draws First and Prev disabled on the first page and Next and Last disabled
on the last, as `<a aria-disabled="true">` with no `href`. The controls sit at the right of the row, so Next and Last
stay put on every page (measured on a 19-page story). Prev and First do not: they move while the window of page
numbers grows, on the first four and last four pages. The row's width changes too.
A disabled end is drawn like a disabled `<rfg-button>`: a flat neutral fill and a muted label (4.35:1), not the live link faded with opacity.
**Refs.** [GOV.UK Design System, Pagination](https://design-system.service.gov.uk/components/pagination/); WCAG 4.1.2; [U.S. Web Design System, Pagination](https://designsystem.digital.gov/components/pagination/).
**Status.** Stable.
**Evidence.** The inert-not-live half follows A11Y-010. An earlier version of this rule claimed that drawing the controls
keeps the row's width and the click target stable; measured, the width varies, and the pair that stays put
is Next and Last, because of where the controls are aligned and not because of what is drawn. GOV.UK and USWDS both remove Previous on the first page and Next on the last; this system draws them disabled, which is why the choice is a Decide.
### CMP-034 · Break a list into pages when showing it whole would hurt

**Rule.** Paginate a collection that grows with use when showing all of it would make the page slow or hard
to use. Do not use infinite scroll in its place.
**Why.** GOV.UK: consider pagination when "showing all the content on a single page makes the page take too
long to load" or when most users only need the first pages, and break content up only if it "improves the
performance or usability of your service". It warns that infinite scroll harms keyboard users. A table
whose row count grows with use and has no pager gets longer without limit.
**Verify.**
- manual: [find the lists that grow with use and check each has a pager](manual-checks.md#cmp-034)
**Decide.** The page size for each list, and the threshold at which a list is paged.
**Default.** `<rfg-pagination>` is the pager. It does not choose a page size, which depends on how tall a row
is; that belongs with the table.
**Refs.** [GOV.UK Design System, Pagination](https://design-system.service.gov.uk/components/pagination/).
**Status.** Stable.
**Evidence.** Sources read 2026-12-16. GOV.UK: "Consider using pagination when: showing all the content on a single page makes the page take too long to load", or "most users will only need the content on the first page or first few pages"; "Only break up content onto separate pages if it improves the performance or usability of your service."; "Avoid using the 'infinite scroll' technique to automatically load content when the user approaches the bottom of the page. This causes problems for keyboard users." The Rule's "slow or hard to use" is that read as performance or usability. "A collection that grows with use" and "a list that grows without limit will eventually need one" are the inference, not GOV.UK's. How to choose a page size and keep an export separate from the current page are table rules and belong with the Patterns chapter.
## Modal

### CMP-035 · A modal dialog is modal

**Rule.** A modal dialog makes the rest of the page inert while it is open, and keyboard focus stays inside
it: Tab on its last control goes to its first, and Shift+Tab on its first goes to its last.
**Why.** The WAI-ARIA Authoring Practices: "Windows under a modal dialog are inert", and Tab and Shift+Tab
wrap inside the dialog. A dialog that only looks modal lets a keyboard or screen-reader user wander behind
it into controls they cannot see.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/modal.js#modal-top-layer`
- audit: `bin/design/adapters/storybook/behavior-checks/modal.js#focus-trapped`
**Decide.** Native `<dialog>` with `showModal()`, or a hand-built dialog. If hand-built, it has to do both
things above itself.
**Default.** `<rfg-modal>` wraps native `<dialog>` and opens it with `showModal()`, which makes the rest of
the document inert and puts the dialog in the top layer.
**Refs.** [WAI-ARIA Authoring Practices, Dialog (Modal) pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/); WCAG 2.1.2, 2.4.3.
**Status.** Stable.

### CMP-036 · A modal dialog has a visible title that names it

**Rule.** The dialog's accessible name is its visible title, by reference (`aria-labelledby`) rather than a
second copy of the string.
**Why.** The Authoring Practices ask for "a value set for the aria-labelledby property that refers to a
visible dialog title" (or an `aria-label`). Without a name a screen reader announces a dialog and nothing
about what it is for.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/modal.js#modal-named`
**Decide.** The title.
**Default.** `<rfg-modal heading="…">` renders the heading and names the dialog by it. With no `heading` it
logs a console warning and the dialog has no name.
**Refs.** [WAI-ARIA Authoring Practices, Dialog (Modal) pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/); WCAG 4.1.2.
**Status.** Stable.

### CMP-037 · Focus goes into a modal when it opens and back to what opened it when it closes

**Rule.** Opening a modal moves focus to an element inside it. Closing it returns focus to the control that
opened it.
**Why.** The Authoring Practices: "When a dialog opens, focus moves to an element inside the dialog", and
"When a dialog closes, focus returns to the element that invoked the dialog", except where that element is
gone or the workflow makes another target more logical. Without the return, focus falls to the top of the
page and a keyboard user has to find their place again.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/modal.js#modal-focus-in`
- audit: `bin/design/adapters/storybook/behavior-checks/modal.js#modal-focus-return`
**Decide.** Which element takes focus first. The Authoring Practices say "generally" the first focusable
element, but for long or structured content a static element at the top, and for an irreversible action the
least destructive control.
**Default.** The browser's own choice, which is the first focusable element: the Close button, which comes
first in `<rfg-modal>`. A confirmation of something destructive should put focus on its safe button.
**Refs.** [WAI-ARIA Authoring Practices, Dialog (Modal) pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/); WCAG 2.4.3.
**Status.** Stable.

### CMP-038 · A modal can always be closed with Escape and with a visible control

**Rule.** Escape closes a modal dialog, and the dialog also has a visible Close control.
**Why.** The Authoring Practices: Escape "closes the dialog". A modal that traps focus (CMP-035) and cannot
be left would trap the user outright (WCAG 2.1.2). The visible control is for people who do not have or use
an Escape key, such as on a touch screen.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/modal.js#modal-escape`
- audit: `bin/design/adapters/storybook/behavior-checks/modal.js#modal-close-button`
**Decide.** Whether a click on the backdrop also closes it. A form with unsaved input may want it not to.
**Default.** `<rfg-modal>` closes on Escape, on its Close button, and on a click on the backdrop, and fires
`rfg-close` however it closed.
**Refs.** [WAI-ARIA Authoring Practices, Dialog (Modal) pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/); WCAG 2.1.2; [Nielsen Norman Group, 10 Usability Heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/).
**Status.** Stable.
**Evidence.** Escape is the Authoring Practices'. A visible way out follows Nielsen's heuristic of user control and
freedom: a person who starts something needs an obvious way to leave it. The backdrop-click default is this
system's choice, not from a published source.
### CMP-039 · Use a modal only when the interruption is worth it

**Rule.** Use a modal for a serious warning (work could be lost or an action cannot be undone), for input
the user must give before they can go on, for breaking up a short workflow, or for a question that saves
them effort. Do not use one for content that is optional or unrelated, for a high-stakes flow such as
checkout, or for a decision that needs information the modal covers. A message about the page's state is a
callout (CMP-009); a menu or filter panel that should stay in context with the page is a popover
(CMP-040).
**Why.** Nielsen Norman Group: a modal interrupts the user's work, adds effort and can hide useful
information behind it, so it should be kept for cases where the interruption is worth it.
**Verify.**
- manual: [for each modal, name the reason it is a modal](manual-checks.md#cmp-039)
**Decide.** Nothing: holds as written.
**Default.** Not enforced.
**Refs.** [Nielsen Norman Group, Modal & Nonmodal Dialogs](https://www.nngroup.com/articles/modal-nonmodal-dialog/).
**Status.** Stable.
**Evidence.** Sources read 2026-12-16. Each category in the Rule is one of Nielsen Norman Group's seven recommendations: 1 "Use modal dialogs for important warnings, as a way to prevent or correct critical errors"; 2 "Use modal dialogs to request the user to enter information critical to continuing the current process"; 3 "Modal dialogs can be used to fragment a complex workflow into simpler steps"; 4 "Use modal dialogs to ask for information that, when provided, could significantly lessen users' work or effort"; 5 "Do not use modal dialogs for nonessential information that is not related to the current user flow"; 6 "Avoid modal dialogs that interrupt high-stake processes such as checkout flows"; 7 "Avoid modal dialogs for complex decision making that requires additional sources of information unavailable in the modal". The article is one usability source, not a standard. Its cost argument is that a dialog raises interaction cost, and "Each interruption translates in lost time and effort". The Rule's last sentence (a status message is a callout, a menu or filter panel is a popover) is this system's mapping, not the article's; an earlier version of the Why also said errors people fix while looking at the page belong inline, which the article does not say, and it is removed.
## Popover

### CMP-040 · A popover is not modal

**Rule.** An open popover does not make any part of the page inert, does not set `aria-modal`, and does not
trap Tab. A person can keep using the page behind it, and Tab can leave the panel.
**Why.** Nielsen Norman Group describes a nonmodal dialog as one users can keep working beside, which is
why a filter or an account menu is not a modal. The Authoring Practices attach `aria-modal` and the inert
background to the modal pattern, so setting it on a popover would tell assistive technology that the page
behind is unavailable.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/popover.js#popover-not-modal`
**Decide.** Nothing: holds as written.
**Default.** `<rfg-popover>` is a non-modal panel anchored to its trigger.
**Refs.** [Nielsen Norman Group, Modal & Nonmodal Dialogs](https://www.nngroup.com/articles/modal-nonmodal-dialog/); [WAI-ARIA Authoring Practices, Dialog (Modal) pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/); [MDN, Using the Popover API](https://developer.mozilla.org/en-US/docs/Web/API/Popover_API/Using).
**Status.** Beta.
**Evidence.** The definition is NN/g's. MDN's guide to the Popover API describes a popover that is dismissed by clicking
outside it or pressing Esc, and describes no focus trap and no inert page. That "so it must not set `aria-modal`" is
reasoning from the Authoring Practices' modal pattern.
### CMP-041 · A popover's trigger says whether it is open and what it opens

**Rule.** The control that opens a popover carries `aria-expanded` (`false` while closed, `true` while
open), `aria-controls` naming the panel, and `aria-haspopup` naming the panel's role. A closed panel is
`hidden`, not merely moved or made transparent.
**Why.** MDN: `aria-expanded` indicates whether a control is expanded or collapsed and whether the
elements it controls are shown or hidden, and sits on the control that toggles them. `aria-haspopup`
names the popup's role (`menu`, `listbox`, `tree`, `grid` or `dialog`) and "provides no interactivity", so
the trigger must still be focusable and keyboard-operable. A panel that is closed but still in the
accessibility tree can be reached by a screen reader.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/popover.js#popover-trigger-state`
- audit: `bin/design/adapters/storybook/behavior-checks/popover.js#popover-controls`
**Decide.** The panel's role.
**Default.** `<rfg-popover>` wires the trigger (the `slot="trigger"` child) itself, defaults the role to
`dialog`, and sets `hidden` on the panel while closed.
**Refs.** [MDN, aria-expanded](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-expanded); [MDN, aria-haspopup](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-haspopup); WCAG 4.1.2.
**Status.** Stable.
**Evidence.** MDN's pages do not say a closed panel must be removed from the accessibility tree. That the
`hidden` attribute does so is HTML's own behavior, and the check verifies the panel is not displayed.

### CMP-042 · Escape closes a popover and returns focus; a click outside closes it and does not

**Rule.** Escape closes an open popover and moves focus back to its trigger. A click outside closes it
without moving focus, because the click has already put focus where the person meant it to go.
**Why.** The Authoring Practices give Escape-closes and focus-returns-to-the-invoker for dialogs. Pulling focus back to the trigger on an outside click would override
a click on another control.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/popover.js#popover-escape`
- audit: `bin/design/adapters/storybook/behavior-checks/popover.js#popover-escape-focus`
- audit: `bin/design/adapters/storybook/behavior-checks/popover.js#popover-outside-click`
- audit: `bin/design/adapters/storybook/behavior-checks/popover.js#popover-outside-focus`
**Decide.** Nothing: holds as written.
**Default.** `<rfg-popover>` closes on Escape (focus to the trigger) and on a pointer press outside both
the trigger and the panel (focus left alone), and fires `rfg-open` and `rfg-close`.
**Refs.** [WAI-ARIA Authoring Practices, Dialog (Modal) pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/); WCAG 2.1.2; [MDN, Using the Popover API](https://developer.mozilla.org/en-US/docs/Web/API/Popover_API/Using).
**Status.** Beta.
**Evidence.** MDN's guide to the Popover API says an auto popover is closed by clicking outside it or by Esc, and that "when
closing the popover via the keyboard (usually via the Esc key), focus is shifted back to the invoker". That supports
Escape, the focus return and the outside-click close. It says nothing about where focus goes after an outside click;
leaving it where the person clicked is reasoning. The outside-click check sends only the `pointerdown` the component
listens for: a real click cannot tell the two apart, because the browser moves focus to the clicked element after
`pointerdown`, once the component has acted.
### CMP-043 · Opening a popover moves focus into it

**Rule.** When a popover opens, focus moves to its first focusable control. A menu focuses its first item,
and a combobox keeps focus in its text box (`<rfg-menu>` and `<rfg-combobox>` override this default).
**Why.** The Authoring Practices say focus moves to an element inside a dialog when it opens, so a keyboard
user does not have to Tab through the page to reach what they just opened.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/popover.js#popover-focus-in`
**Decide.** Whether a popover moves focus in or leaves it on the trigger and lets the user Tab into it. (Decided by the owner on 2026-12-14: keep: a popover moves focus into its panel. Options are in [`docs/owner-decisions.md`](../docs/owner-decisions.md).)
**Default.** `<rfg-popover>` moves focus to the first focusable element in the panel.
**Refs.** [WAI-ARIA Authoring Practices, Dialog (Modal) pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/); [MDN, Using the Popover API](https://developer.mozilla.org/en-US/docs/Web/API/Popover_API/Using).
**Status.** Beta.
**Evidence.** The Authoring Practices say this for modal dialogs. The platform's own popover does not move focus into the
panel when it opens: MDN says only that "the keyboard focus navigation order is updated so that the popover is next
in the sequence". Practice for non-modal panels is split, and this component's default is a choice.
### CMP-044 · A popover stays inside the viewport

**Rule.** When there is no room on the preferred side, an open popover flips or shifts so that it lies
entirely within the viewport.
**Why.** A panel that runs off the edge hides its controls. A trigger near an edge is common (an account
menu at the right of a header).
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/popover.js#popover-in-viewport`
**Decide.** The preferred placement.
**Default.** `<rfg-popover>` places the panel with `@floating-ui/dom` using offset, flip, size and shift. A panel larger than the room on the side it landed on is held to that room (and never larger than the screen) and scrolls inside its box, so it ends at the screen's edge; the panel and the date range picker also stack at a narrow width (RSP-009, `overlay-fit-sweep.js`).
**Refs.** [Floating UI, flip](https://floating-ui.com/docs/flip).
**Status.** Beta.
**Evidence.** No standard covers this. Floating UI, the library the component uses, describes flip as changing the placement
of the floating element "to keep it in view". The check tests one story, with the trigger near the right edge. Opening every story of these components at 320 by 640 found the date range picker's panel 344px wide (32px past the right edge), and a popover taller than the screen running 36px below it, which `shift` does not move; the panel now stacks its columns below 30rem and the popover is sized to the room (Floating UI's `size`), with a story for the large panel.
### CMP-045 · A popover's panel has a name that says what it is

**Rule.** A popover panel with the role `dialog` has an accessible name that says what it holds ("Filter
options", "Account menu"), not a generic word.
**Why.** The ARIA specification lists `dialog` among the roles whose name is required, and the Authoring
Practices dialog pattern names the dialog with `aria-label` or a reference to a visible title. A generic
"Popover" names nothing, and a person using a screen reader cannot tell one such panel from the next.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/popover.js#popover-named`
- audit: `bin/design/adapters/storybook/behavior-checks/popover.js#popover-no-placeholder`
- axe: `aria-dialog-name`
**Decide.** The label.
**Default.** `<rfg-popover label="…">` sets the panel's `aria-label`. With no `label` the panel has no name, and the
component warns once in the console. Before this rule it fell back to "Popover", a placeholder that passed
every check and named nothing.
**Refs.** [WAI-ARIA Authoring Practices, Dialog (Modal) pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/); WCAG 4.1.2.
**Status.** Stable.
**Evidence.** The ARIA specification's name requirement is for the role; the popover is `role="dialog"` here, so it
applies. Menus and listboxes that extend the popover take the same `label`.## Tooltip

### CMP-046 · A tooltip holds nothing you can interact with

**Rule.** A tooltip's bubble holds text only: no links, buttons or other focusable content, and it never
takes focus. If a hover or focus popup needs to be interactive, it is a non-modal dialog (a popover,
CMP-040), not a tooltip.
**Why.** The Authoring Practices: "Tooltip widgets do not receive focus", and a popup with interactive
elements should be a non-modal dialog. MDN adds that a tooltip does not count as a popup for `aria-haspopup`
because it is not interactive.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/tooltip.js#tooltip-not-focusable`
**Decide.** Nothing: holds as written.
**Default.** `<rfg-tooltip>` draws a plain text bubble.
**Refs.** [WAI-ARIA Authoring Practices, Tooltip pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/); [MDN, ARIA tooltip role](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/tooltip_role); WCAG 1.4.13.
**Status.** Stable.
**Evidence.** Sources read 2026-12-16. Authoring Practices: "Tooltip widgets do not receive focus." and "A hover that contains focusable elements can be made using a non-modal dialog." MDN: "Because the tooltip itself never receives focus and is not in the tabbing order, a tooltip cannot contain interactive elements like links, inputs, or buttons." The Authoring Practices page is marked "NOTE: This design pattern is work in progress; it does not yet have task force consensus", so the first and second quotes are a draft's; MDN's statement is the same conclusion in a maintained reference, and the WAI-ARIA 1.2 definition of the role (a contextual popup that displays a description for an element) says nothing that conflicts. The rule follows from those; no source gives it as a numbered requirement.

### CMP-047 · An icon-only control is named by an `aria-label`, and its tooltip repeats the name

**Rule.** A control that shows only an icon has an accessible name by `aria-label`, never by `title`. The
tooltip's text is the same string, and the bubble is hidden from assistive technology so the name is not
announced twice.
**Why.** MDN calls the `title` attribute "highly problematic" for keyboard-only users, touch-only users, and
users of screen readers and magnifiers. (Note that `title` tooltips are not a failure of WCAG 1.4.13: that
criterion exempts content the browser draws, Note 1. The harm is the one MDN names.) Keeping the label and the
bubble as one string means they cannot drift apart.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/tooltip.js#tooltip-name`
- audit: `bin/design/adapters/storybook/behavior-checks/tooltip.js#tooltip-aria-hidden`
- audit: `bin/design/adapters/storybook/behavior-checks/tooltip.js#tooltip-name-warning`
**Decide.** Whether a tooltip repeats the name or adds a description. The Authoring Practices' own pattern
is `role="tooltip"` with `aria-describedby` for extra information.
**Default.** `<rfg-tooltip text="…">` writes `text` onto the control as its `aria-label` if the control has
no accessible name, draws the same text in the bubble, marks the bubble `aria-hidden`, and warns in the console
when `text` is empty. A control that already has visible text keeps it.
**Refs.** [MDN, The title attribute](https://developer.mozilla.org/en-US/docs/Web/HTML/Global_attributes/title); [WAI-ARIA Authoring Practices, Tooltip pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/); WCAG 4.1.2.
**Status.** Beta.
**Evidence.** Hiding a bubble that repeats the name is this system's choice, to avoid a double announcement; it
differs from the Authoring Practices' tooltip pattern (itself marked work in progress), which describes
`role="tooltip"` referenced by `aria-describedby`. Not tested with a screen reader.

### CMP-048 · A tooltip appears on keyboard focus as well as on hover

**Rule.** The bubble shows when the control receives keyboard focus and when the pointer hovers it, and it
goes away when focus or the pointer leaves.
**Why.** The Authoring Practices define a tooltip as appearing "when the element receives keyboard focus", with
hover also able to trigger it. WCAG 1.4.13 covers content shown on "pointer hover or keyboard focus".
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/tooltip.js#tooltip-on-focus`
**Decide.** Nothing: holds as written.
**Default.** `<rfg-tooltip>` shows on hover and on focus.
**Refs.** [WAI-ARIA Authoring Practices, Tooltip pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/); [WCAG 2.2, Understanding 1.4.13](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html).
**Status.** Stable.

### CMP-049 · A tooltip can be dismissed without moving focus or the pointer

**Rule.** Escape hides the bubble, and focus stays where it was.
**Why.** WCAG 1.4.13, dismissible: "A mechanism is available to dismiss the additional content without moving
pointer hover or keyboard focus". The Authoring Practices give Escape for the tooltip.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/tooltip.js#tooltip-dismissible`
**Decide.** Nothing: holds as written.
**Default.** `<rfg-tooltip>` hides on Escape and does not show again until the pointer leaves and returns.
**Refs.** [WCAG 2.2, Understanding 1.4.13](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html); [WAI-ARIA Authoring Practices, Tooltip pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/).
**Status.** Stable.

### CMP-050 · The pointer can move onto a tooltip without losing it

**Rule.** When the pointer moves from the control onto the bubble, the bubble stays, including when the pointer
crosses the gap between them at an ordinary pace.
**Why.** WCAG 1.4.13, hoverable: "the pointer can be moved over the additional content without the additional
content disappearing".
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/tooltip.js#tooltip-hoverable`
- audit: `bin/design/adapters/storybook/behavior-checks/tooltip.js#tooltip-hoverable-gradual`
**Decide.** Nothing: holds as written.
**Default.** `<rfg-tooltip>` waits 150 ms after the pointer leaves the control before hiding, and cancels the
hide when the pointer enters the bubble. Before that fix (0.1.3) it hid immediately and a real pointer lost
the bubble in the 8px gap.
**Refs.** [WCAG 2.2, Understanding 1.4.13](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html).
**Status.** Stable.

### CMP-051 · A tooltip stays until it is dismissed or the hover or focus ends

**Rule.** The bubble does not disappear on a timer while the pointer or focus is still on the control.
**Why.** WCAG 1.4.13, persistent: "The additional content remains visible until the hover or focus trigger is
removed", the user dismisses it, or its information is no longer valid.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/tooltip.js#tooltip-persistent`
**Decide.** Nothing: holds as written.
**Default.** `<rfg-tooltip>` has no timer that hides a bubble the pointer is resting on. The check rests the
pointer for three seconds.
**Refs.** [WCAG 2.2, Understanding 1.4.13](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html).
**Status.** Stable.
**Evidence.** The check waits three seconds, which proves there is no short timer; it cannot prove there is none.

## Menu

Row actions (the kebab menu at the end of a table row, and what belongs inline instead) are written up with
the table, in the Patterns chapter. This section covers the menu itself.

### CMP-052 · A menu is a named menu of menu items, opened by a button that says so

**Rule.** The control that opens a menu is a button with `aria-haspopup` set to `menu`. The panel has the
role `menu` and a name, by `aria-label` or by reference to the button, and each item in it has the role
`menuitem`.
**Why.** The Authoring Practices menu button pattern: the button "has aria-haspopup set to either `menu` or
`true`", and the element holding the items "has role `menu`". The Menu pattern gives the menu a name
by reference to the button that opens it or by `aria-label`. A menu is "a widget that offers a list of
choices to the user, such as a set of actions or functions".
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/menu.js#menu-roles`
**Decide.** The menu's label.
**Default.** `<rfg-menu>` extends `<rfg-popover>` (CMP-041 to CMP-045 apply), sets the panel's role to
`menu`, and its trigger's `aria-haspopup` to match. The host supplies the items as real
`<a role="menuitem">` or `<button role="menuitem">` elements and a `label` for the menu.
**Refs.** [WAI-ARIA Authoring Practices, Menu Button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/); [Menu and Menubar pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menubar/); WCAG 4.1.2.
**Status.** Stable.

### CMP-053 · A menu button opens from the keyboard onto an item

**Rule.** Enter and Space on the button open the menu and put focus on its first item. Down Arrow does the
same, and Up Arrow opens it on the last item.
**Why.** The Authoring Practices menu button pattern gives Enter and Space ("opens the menu and places focus
on the first menu item"), and lists Down Arrow and Up Arrow as optional.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/menu.js#menu-open-keys`
- audit: `bin/design/adapters/storybook/behavior-checks/menu.js#menu-down-opens-first`
- audit: `bin/design/adapters/storybook/behavior-checks/menu.js#menu-up-opens-last`
**Decide.** Nothing: holds as written.
**Default.** `<rfg-menu>` implements all four.
**Refs.** [WAI-ARIA Authoring Practices, Menu Button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/); WCAG 2.1.1.
**Status.** Stable.

### CMP-054 · Arrow keys move between a menu's items

**Rule.** With focus in an open menu, Down Arrow moves to the next item and Up Arrow to the previous one.
**Why.** The Authoring Practices Menu pattern: Down Arrow "moves focus to the next item, optionally wrapping
from the last to the first", and Up Arrow likewise for the previous item.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/menu.js#menu-arrow-keys`
**Decide.** Whether the arrows wrap at the ends (the pattern leaves it optional), whether Home and End jump
to the first and last item, and whether typing a letter jumps to the next item that starts with it (also
optional in the pattern).
**Default.** `<rfg-menu>` wraps, supports Home and End, and has no type-ahead.
**Refs.** [WAI-ARIA Authoring Practices, Menu and Menubar pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menubar/); WCAG 2.1.1.
**Status.** Stable.
**Evidence.** The pattern text describes Home and End only for menus that do not wrap; supporting both is
this system's choice.

### CMP-055 · Escape closes a menu and returns focus; Tab closes it and moves on

**Rule.** Escape closes the open menu and puts focus back on the button that opened it. Tab and Shift+Tab
close it and move focus on from the button, and never step through the menu's items.
**Why.** The Authoring Practices Menu pattern: Escape closes the menu and returns focus to the element that
opened it; Tab "move[s] focus out of the menu or menubar, and close[s] all menus and submenus", and "Tab and
Shift + Tab do not move focus into a menu". Items are reached with the arrow keys.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/menu.js#menu-escape`
- audit: `bin/design/adapters/storybook/behavior-checks/menu.js#menu-tab-leaves`
**Decide.** Nothing: holds as written.
**Default.** `<rfg-menu>` closes on Escape (focus to the button) and on Tab (focus leaves the menu). Before 0.2.0 it did not handle Tab: the items were ordinary tab stops, so
Tab walked down them and left the menu open. Found by checking the component against the pattern while
writing this rule.
**Refs.** [WAI-ARIA Authoring Practices, Menu and Menubar pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menubar/); WCAG 2.1.2, 2.4.3.
**Status.** Stable.

### CMP-056 · Choosing an item closes the menu

**Rule.** Activating a menu item, by Enter or by click, runs it and closes the menu.
**Why.** The Authoring Practices Menu pattern: Enter, when the item has no submenu, "activates the item and
closes the menu". A menu left open after an action hides the page behind it and has to be dismissed.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/menu.js#menu-choose-closes`
**Decide.** Nothing: holds as written.
**Default.** `<rfg-menu>` closes when a non-disabled item is clicked, which includes Enter on a link or button.
**Refs.** [WAI-ARIA Authoring Practices, Menu and Menubar pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menubar/).
**Status.** Stable.

### CMP-057 · A disabled menu item stays focusable and cannot be activated

**Rule.** A menu item that is not available is marked `aria-disabled="true"`, stays reachable with the
arrow keys, and does nothing when activated, and activating it leaves the menu open. Do not use the native
`disabled` attribute on it, which removes it from the arrow-key sequence.
**Why.** The Authoring Practices Menu pattern: "When a menu item is disabled, aria-disabled is set to true",
and "Disabled menu items are focusable but cannot be activated". A person who cannot reach an item cannot
learn that it exists or why it is off.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/menu.js#menu-disabled-focusable`
- audit: `bin/design/adapters/storybook/behavior-checks/menu.js#menu-disabled-inert`
**Decide.** Whether to show a reason beside a disabled item (see
[A11Y-011](accessibility.md#a11y-011--disable-a-control-only-when-pressing-it-would-cost-something)).
**Default.** `<rfg-menu>` includes an `aria-disabled` item in the arrow-key sequence and ignores its click.
A native `disabled` `<button>` is skipped, which is the platform's behavior.
**Refs.** [WAI-ARIA Authoring Practices, Menu and Menubar pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menubar/); WCAG 4.1.2.
**Status.** Stable.
**Evidence.** An earlier comment in `components/menu.js` called this a departure from the pattern; the pattern
says the opposite, and the comment was corrected.

## Disclosure

### CMP-058 · A disclosure is a real button that Enter and Space toggle

**Rule.** The control that shows and hides a section is a native `<button>` with no role override. Enter
and Space toggle it. It is never a link to a fragment.
**Why.** The Authoring Practices Disclosure pattern: the element that shows and hides the content has role
`button`, and Enter and Space "activate the disclosure control and toggle the visibility of the disclosure
content". A link that only changes the page in place announces itself as navigation. The expanded state is
[A11Y-009](accessibility.md#a11y-009--disclosure-state-is-announced).
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/disclosure.js#disclosure-button`
- audit: `bin/design/adapters/storybook/behavior-checks/disclosure.js#disclosure-keys`
**Decide.** Nothing: holds as written.
**Default.** `<rfg-disclosure label="…">` renders a native `<button type="button">` with a chevron.
**Refs.** [WAI-ARIA Authoring Practices, Disclosure pattern](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/); WCAG 4.1.2.
**Status.** Stable.
**Evidence.** The "never a link" half is reasoning from the role the pattern requires.

### CMP-059 · A disclosure's label does not change when it opens

**Rule.** The button's label names what it controls ("More filters") and stays the same open and closed.
`aria-expanded` carries the state; do not also swap the words ("Show", "Hide").
**Why.** The Authoring Practices Button pattern says of a toggle button that "it is critical the label on a
toggle does not change when its state changes", and that if the label swaps the `aria-pressed` attribute
would not be needed. A swapped label alongside `aria-expanded` can have a screen reader announce the state
twice.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/disclosure.js#disclosure-label`
**Decide.** Nothing: holds as written.
**Default.** `<rfg-disclosure>` keeps its label fixed.
**Refs.** [WAI-ARIA Authoring Practices, Button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/button/); [MDN, aria-expanded](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-expanded); [PlainFinch, Accessible menus and disclosure buttons](https://plainfinch.com/a11y/menus-and-disclosure/); [Evinced, Disclosure](https://knowledge.evinced.com/components/disclosure/).
**Status.** Experimental.
**Evidence.** The Authoring Practices state the label rule for toggle buttons (`aria-pressed`), not for
disclosures; the Disclosure page is silent on labels (re-read 2026-12-20: it says only that the button has
`aria-expanded` "set to `true`" when the content is visible). MDN's `aria-expanded` page says the controlling
element's accessible name "should reflect this change" while its own example keeps one label. An earlier
note in this repo attributed the rule to the Disclosure pattern, which does not say it. Sources are split.
Read 2026-12-20: PlainFinch (an accessibility
course site, not a standards body or design system), of a menu button: "Leave the button's name alone when
it opens.", "Changing "Menu" to "Close menu" as well as setting `aria-expanded`" "makes screen readers
announce "Close menu, expanded", which is muddled.", and "Pick one: a stable name with a state is the clearer
choice." That states this rule for a disclosure-type button. Evinced's accessibility knowledge base,
Disclosure: "A disclosure button must have an accessible name that says which section it reveals."; it never
says outright that the name stays fixed on toggle (it implies it, with `aria-expanded` reporting the state).
The Inclusive Components collapsible-sections article (inclusive-components.design, read 2026-12-20) keeps one label,
"My section", and changes only a plus or minus icon, but states no label rule. No design system's
documentation was found that states it, and MDN's "should reflect this change" points the other way, so
this is one practitioner source and an implication, with a standards-body page pointing the other way: the status stays Experimental. What would settle it: a design
system or standards page that states it, or a screen-reader test of the swapped label.

## Conditional reveal

### CMP-060 · A conditional field is shown only while its answer is chosen

**Rule.** A follow-up field that applies to one answer is visible only while that answer is chosen. While
it is hidden it takes up no space and cannot be reached by keyboard.
**Why.** GOV.UK's conditional reveal exists "so they only see the question when it's relevant to them". A
hidden field that is still in the tab order lets a keyboard user land on a control they cannot see.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/conditional-reveal.js#reveal-toggles`
- audit: `bin/design/adapters/storybook/behavior-checks/conditional-reveal.js#reveal-hidden`
**Decide.** Nothing: holds as written.
**Default.** `<rfg-conditional-reveal>` is `display: none` unless its `shown` attribute is set. The host
sets `shown` from its own trigger.
**Refs.** [GOV.UK Design System, Radios](https://design-system.service.gov.uk/components/radios/); WCAG 2.4.3.
**Status.** Stable.

### CMP-061 · The revealed field comes right after the control that reveals it

**Rule.** The revealed field follows the control that reveals it in the document, so the next Tab from that
control goes to it. It is not in a separate column or section elsewhere.
**Why.** Focus order follows the document order (WCAG 2.4.3), and a field that appears away from its trigger
is hard to connect to it. GOV.UK's example markup puts the hidden block directly after its radio.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/conditional-reveal.js#reveal-order`
**Decide.** Nothing: holds as written.
**Default.** The story puts `<rfg-conditional-reveal>` after the radios it depends on, and a Tab from the
revealing radio reaches its first field. The check proves that for that story; placement in a page is the
host's.
**Refs.** [GOV.UK Design System, Radios](https://design-system.service.gov.uk/components/radios/); [W3C, Technique SCR26](https://www.w3.org/WAI/WCAG22/Techniques/client-side-script/SCR26.html); WCAG 2.4.3, 1.3.2.
**Status.** Stable.
**Evidence.** Read 2026-12-20, and the reason the status moved from Beta to Stable: W3C technique SCR26, "Inserting dynamic content into the Document Object Model immediately following its trigger element", says it "inserts new content into the DOM" "immediately following the element that was activated to trigger the script", so that "the new content, inserted after it, becomes the next thing in both the tab order and screen-reader reading order". That is the rule as stated, for content that appears after a trigger. It is a technique for newly inserted content; the markup here keeps the block in the DOM and hides it, and the same ordering argument applies to it. Sources read 2026-12-16. GOV.UK has no prose on placement. Its radios example markup puts the revealed `div` (`govuk-radios__conditional`) immediately after the radio item that reveals it, and its prose says a related question can be asked "so they only see the question when it's relevant to them". The rule is read from that markup and from WCAG focus order (2.4.3) and meaningful sequence (1.3.2), not from a sentence that states it.
### CMP-062 · A revealed field is visibly tied to the answer that revealed it

**Rule.** A revealed field carries a visible marker (an indent with a rule at its left) that ties it to
the option that revealed it. Without one it reads as belonging to every option in the group.
**Why.** The field appears below a set of options; unmarked, nothing says which one it answers.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/conditional-reveal.js#reveal-marker`
**Decide.** The marker's form.
**Default.** A 2px left rule in `--color-neutral-200` with a 0.875rem indent.
**Refs.** [GOV.UK Frontend, radios styles](https://github.com/alphagov/govuk-frontend/blob/main/packages/govuk-frontend/src/govuk/components/radios/_mixin.scss); [GOV.UK Accessibility blog, conditionally revealed questions](https://accessibility.blog.gov.uk/2021/09/21/an-update-on-the-accessibility-of-conditionally-revealed-questions/); [Australian Government Design System, Conditionally revealed form content](https://design-system.agriculture.gov.au/patterns/conditional-reveal).
**Status.** Beta.
**Evidence.** Sources read 2026-12-16. GOV.UK Frontend's `.govuk-radios__conditional` sets `margin-left`, `padding-left` and `border-left` (a solid rule, in the border color): the same marker, an indent with a rule at its left, in a published design system. That is code and not a statement of why; the reason in the Why is this system's reasoning. The check tests the default marker's rule and token, not that a marker of some other form would also work. Read 2026-12-20: the GOV.UK accessibility blog, in a reply to a reader, of the conditional reveal: "As has our visual approach where we connect the input and label with a connecting line." ("as has" refers to the reveal having "generally performed well in user research"), so the team says the connecting line performed well in research, in a comment and without figures. The Australian Government Design System, Conditionally revealed form content: "When a conditionally revealed field is invalid, its left border is automatically changed to the error [color] token." (bracket mine, to keep to US spelling) (so its revealed fields carry a left border and an indent), and, in its Research section, "This pattern worked well for sighted users who could see the relationship and context between the control" (the sentence was too long to quote whole, and it is about that pattern's earlier version). Two published systems (GOV.UK and the Australian one) use the same indent-and-rule marker, and both say a sighted user can see the relationship it draws, which supports the Rule; none states that an unmarked field reads as belonging to every option, which is the Why's reasoning, so the rule stays Beta.
### CMP-063 · Do not put `aria-expanded` on the radios that reveal a field

**Rule.** The radio inputs that reveal a field carry no `aria-expanded`. The component adds no ARIA to the
control that triggers it, and the host should check which attributes are valid for its own trigger's role
before adding one.
**Why.** axe-core's `aria-allowed-attr` rule reports `aria-expanded` on an `<input type="radio">` as not
allowed (run against a test page on 2026-12-09). GOV.UK's radios page lists as a known issue that users are
"not always notified" when a conditionally revealed question is shown or hidden, which it says fails WCAG
4.1.2; its example markup carries `data-aria-controls`, and its page does not mention `aria-expanded`. The
notification problem is therefore open, not solved by this rule.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/conditional-reveal.js#reveal-no-aria`
**Decide.** How the host tells a screen-reader user that something appeared, for example by moving focus to
the revealed field or by a live region.
**Default.** `<rfg-conditional-reveal>` touches nothing outside itself.
**Refs.** [GOV.UK Design System, Radios](https://design-system.service.gov.uk/components/radios/); WCAG 4.1.2.
**Status.** Beta.
**Evidence.** The attribute restriction is verified with axe, not read from the specification text. The
announcement problem has no settled answer here.

### CMP-064 · Reveal one short question, not a form

**Rule.** Reveal a single, simple follow-up question. Do not reveal a field for inline radios such as a
yes/no pair, and do not reveal anything that is not a question. If the follow-up has several parts or is
complex, put it on the next page.
**Why.** GOV.UK: "Keep it simple", "Do not conditionally reveal questions to inline radios", and
"Conditionally reveal questions only"; for a complicated follow-up use a next page. In its testing screen
reader users coped with simple revealed questions and were confused by complicated ones.
**Verify.**
- manual: [for each conditional reveal, check what it holds](manual-checks.md#cmp-064)
**Decide.** Nothing: holds as written.
**Default.** Not enforced.
**Refs.** [GOV.UK Design System, Radios](https://design-system.service.gov.uk/components/radios/).
**Status.** Stable.

### CMP-065 · State set in the markup is what shows on first load

**Rule.** If a disclosure or a conditional field is marked open (`open`, `shown`) in the markup, it renders
open on first load, rather than closed and then opened by script afterward.
**Why.** A page that loads with an answer already chosen should show the field that answer reveals. A
component that hides first and corrects after mount flashes the wrong state.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/disclosure.js#initial-state`
- audit: `bin/design/adapters/storybook/behavior-checks/conditional-reveal.js#initial-state`
**Decide.** Nothing: holds as written.
**Default.** Both components read the attribute on first render.
**Refs.** None.
**Status.** Beta.
**Evidence.** No published source. The checks prove the state is shown when the story is read, not that
there was no flash before it.

## Field

### CMP-066 · A field's label is a real label tied to its control

**Rule.** The visible label of a field is a native `<label>` bound to its control with `for` and `id`, so
that clicking the label focuses the control and the label is the control's accessible name.
**Why.** A label that is only placed next to a control tells a sighted mouse user what it is and gives a
screen-reader user and a click target nothing. The platform's own `<label for>` does all three. A label rendered
in a shadow root cannot reference a control outside it, because an id reference does not cross the boundary.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/field.js#label-for`
- audit: `bin/design/adapters/storybook/behavior-checks/field.js#label-click`
**Decide.** The label text.
**Default.** `<rfg-field label="…">` renders the `<label for>` in light DOM, around the host's own `<input>`,
`<select>` or `<textarea>`, and gives the control an id if it has none. See also
[A11Y-006](accessibility.md#a11y-006--every-control-has-an-accessible-name) and
[A11Y-007](accessibility.md#a11y-007--native-label-association-is-not-enough-on-custom-controls).
**Refs.** WCAG 1.3.1, 3.3.2, 4.1.2.
**Status.** Stable.

### CMP-067 · A required field is marked to the eye and in code

**Rule.** A required field is marked visibly, in its label, and programmatically, with `aria-required="true"`
or the native `required` attribute. A field marked only one of those ways is half marked.
**Why.** WCAG 3.3.2 asks for labels or instructions when input is required. A mark that is only visual is not
there for a screen-reader user, and one that is only in code is not there for a sighted one.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/field.js#field-required`
- audit: `bin/design/adapters/storybook/behavior-checks/field.js#field-optional`
**Decide.** Whether to mark the required fields (an asterisk) or the optional ones ("(optional)"). On a form
where most fields are required, marking the few optional ones is the lighter choice.
**Default.** `<rfg-field required>` adds a red `*` (an `<abbr title="required">`) and `aria-required`;
`<rfg-field optional>` adds "(optional)". The asterisk is the default and GOV.UK advises against it: "Never mark
mandatory fields with asterisks", and "add '(optional)' to the labels of optional fields".
**Refs.** [GOV.UK Design System, Question pages](https://design-system.service.gov.uk/patterns/question-pages/); WCAG 1.3.1, 3.3.2, 4.1.2; [Nielsen Norman Group, Required fields](https://www.nngroup.com/articles/required-fields/).
**Status.** Beta.
**Evidence.** Two published sources disagree. GOV.UK advises against asterisks and cites no research. NN/g recommends marking
every required field, says "The asterisk has become very common on the web and users are familiar with its
meaning", and accepts the word "required" as an alternative. The asterisk stays the default because NN/g supports
it and changing it would change every adopter's forms; the Decide records the other option. (Owner's decision,
2026-12-09.)
### CMP-068 · An error is text, tied to its field, and the field says it is invalid

**Rule.** A validation error is shown as text beside the field (with an icon, never color alone). While the
error stands, the control carries `aria-invalid="true"` and `aria-describedby` pointing at the message; when
the error clears, all three go. A field with no error carries no `aria-invalid`.
**Why.** WCAG 3.3.1: an input error is identified and "the error is described to the user in text"; color and
images are fine as extras but errors must also be identified by text. MDN on `aria-invalid`: set it and tell
the user there is an error, and "Do not set `aria-invalid="true"` on empty required elements until after the user
attempts to submit the form", since they may still be filling it in.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/field.js#field-invalid`
- audit: `bin/design/adapters/storybook/behavior-checks/field.js#field-error-text`
- audit: `bin/design/adapters/storybook/behavior-checks/field.js#field-error-cleared`
- audit: `bin/design/adapters/storybook/behavior-checks/field.js#no-invalid-without-error`
**Decide.** When an error is first shown (on submit by default; see [PAT-002](patterns.md#pat-002--errors-appear-when-the-person-submits-not-when-they-leave-a-field)), and its wording.
**Default.** `<rfg-field error="…">` does all of this when the host sets `error`, and the host decides when.
**Refs.** [WCAG 2.2, Understanding 3.3.1](https://www.w3.org/WAI/WCAG22/Understanding/error-identification.html); [GOV.UK Design System, Error message](https://design-system.service.gov.uk/components/error-message/); [MDN, aria-invalid](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-invalid); WCAG 1.3.1, 4.1.2.
**Status.** Stable.
**Evidence.** GOV.UK connects the message to the field with `aria-describedby` in its example markup and does not
use `aria-invalid`. MDN's page points to `aria-errormessage` for the link and does not mention
`aria-describedby`. Both are in use; this system uses `aria-describedby` and `aria-invalid`, and has not tested
`aria-errormessage`.

### CMP-069 · A hint and an error are both described, and the control's own description stays

**Rule.** A control's `aria-describedby` lists its hint and then its error. A description the page gave the
control itself is not removed when an error appears or clears.
**Why.** GOV.UK's example markup lists the hint's id first and the error's second. A component that rewrites
the attribute throws away whatever else it pointed at, which for a hint is the instruction that would have
prevented the error.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/field.js#field-describedby-kept`
**Decide.** The hint. GOV.UK keeps one to a single short sentence without full stops, and no links in it.
**Default.** `<rfg-field hint="…">` renders the hint under the label and adds it to `aria-describedby` before
the error. Before this rule, `<rfg-field>` deleted the control's `aria-describedby` whenever there was no
error, which removed a hint the page had added itself; found by this chapter's check.
**Refs.** [GOV.UK Design System, Error message](https://design-system.service.gov.uk/components/error-message/); [Question pages](https://design-system.service.gov.uk/patterns/question-pages/); WCAG 1.3.1.
**Status.** Beta.
**Evidence.** The order is read from GOV.UK's example markup, not from its prose.

## Error summary

### CMP-070 · A failed submit shows a summary at the top, even for one error

**Rule.** When a submit fails validation, the page shows an error summary at the top of the main content,
below any breadcrumbs or back link and above the page heading, even when there is only one error. Each field
with an error also shows its own message (CMP-068).
**Why.** GOV.UK: "Always show an error summary when there is a validation error, even if there's only one."
The summary is where a keyboard or screen-reader user finds out the submit failed and what to fix.
**Verify.**
- manual: [submit an invalid form and look for the summary](manual-checks.md#cmp-070)
**Decide.** The heading. GOV.UK's reads "There is a problem".
**Default.** `<rfg-error-summary heading="…">`, with the heading defaulting to "There is a problem". Where it
goes on the page is the host's.
**Refs.** [GOV.UK Design System, Error summary](https://design-system.service.gov.uk/components/error-summary/); WCAG 3.3.1.
**Status.** Stable.
**Evidence.** GOV.UK's page does not cover errors that belong to no field.

### CMP-071 · Focus moves to the summary after a failed submit

**Rule.** After a failed submit, keyboard focus moves to the error summary.
**Why.** GOV.UK: "Focus must move to the summary". Without it a keyboard or screen-reader user is left on the
submit button, below the form, and learns nothing. `role="alert"` announces a summary inserted into the page,
but a page that reloaded with the summary already there has nothing new to announce, so focus does the work.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/error-summary.js#summary-focus`
- audit: `bin/design/adapters/storybook/behavior-checks/error-summary.js#summary-focus-after-submit`
**Decide.** Nothing: holds as written.
**Default.** `<rfg-error-summary autofocus>` takes focus when it renders, and `focus()` moves it there after
an insert. Before this rule the host had to give the summary `tabindex="-1"` and call `focus()` itself.
**Refs.** [GOV.UK Design System, Error summary](https://design-system.service.gov.uk/components/error-summary/); WCAG 3.3.1, 2.4.3.
**Status.** Stable.
**Evidence.** Two paths are checked: `autofocus` on arrival, and the sequence a host runs after a failed submit
(insert the summary, then call `focus()`), which the "After a submit" story runs in its own script. That script
stands in for a host. Whether a real host calls `focus()` is the host's.
### CMP-072 · Each summary item links to its field

**Rule.** Each item in the summary is a link to the answer it describes: the control itself for a single field,
the first field with an error for an answer split across several, the first option for radios or checkboxes.
Every field with an error has an item.
**Why.** GOV.UK: each item is a link to the answer it describes. A list of errors that cannot be followed makes a
keyboard user Tab through the whole form to find the field.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/error-summary.js#summary-links`
- audit: `bin/design/adapters/storybook/behavior-checks/error-summary.js#summary-link-focuses-field`
**Decide.** Nothing: holds as written.
**Default.** The host writes each `<li>` as `<a href="#field-id">…</a>`; the component cannot, because it does not
know the fields. The list's line height is 1.75 so that links stacked one per line stay 24px apart (WCAG 2.5.8; axe
failed the first version of the linked story on target size). Before this rule `<rfg-error-summary>` told hosts to use plain text, on a house rule about
underlined links that is not a reason a generic spec can keep.
**Refs.** [GOV.UK Design System, Error summary](https://design-system.service.gov.uk/components/error-summary/); WCAG 2.4.1, 3.3.1.
**Status.** Stable.
**Evidence.** One check reads the story's markup. The other presses Submit, follows each link and reads where focus
lands, so a link that points nowhere fails. The script in the story stands in for a host.
### CMP-073 · The summary uses the same words as the message beside the field

**Rule.** Each summary item's text is identical to the message shown beside its field.
**Why.** GOV.UK: "Summary messages must use the same wording as the messages beside the inputs." Two wordings
for one error make the person wonder if they are two errors.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/error-summary.js#summary-same-words`
**Decide.** Nothing: holds as written.
**Default.** The host passes one string to both. The check reads the story's markup.
**Refs.** [GOV.UK Design System, Error summary](https://design-system.service.gov.uk/components/error-summary/).
**Status.** Stable.
**Evidence.** The check runs on the markup of two stories and on the live result of a submit in a third. The script in
the story stands in for a host.

## Combobox

A text box with a list of options beside it, for choosing one or several from a list too long for a plain
select. `<rfg-combobox>` wraps a real `<select>`, which stays the control that submits.

### CMP-074 · The text box is the combobox, and focus stays on it

**Rule.** The text box has `role="combobox"`, `aria-expanded`, `aria-controls` pointing at a listbox, and
`aria-autocomplete`. The listbox is named. Its options are `role="option"` and carry `aria-selected`. Focus stays
in the text box while the arrow keys move a highlight, which the text box exposes with `aria-activedescendant`.
The state attributes are on the text box and on no other element.
**Why.** The WAI-ARIA Authoring Practices combobox pattern puts these roles and states on the text box and keeps
DOM focus there, so a person can keep typing while a screen reader reports the highlighted option. The first
version of `<rfg-combobox>` also wrote `aria-expanded` onto the `<div>` that surrounds the text box; axe reports
that as `aria-allowed-attr`.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/combobox.js#combobox-roles`
- audit: `bin/design/adapters/storybook/behavior-checks/combobox.js#combobox-no-stray-aria`
- audit: `bin/design/adapters/storybook/behavior-checks/combobox.js#combobox-expanded`
- audit: `bin/design/adapters/storybook/behavior-checks/combobox.js#combobox-activedescendant`
- audit: `bin/design/adapters/storybook/behavior-checks/combobox.js#combobox-aria-selected`
- axe: `aria-allowed-attr`
**Decide.** Nothing: holds as written.
**Default.** `<rfg-combobox>`. `aria-autocomplete` is `list`: the list is filtered by what is typed, and the text
box is not completed inline.
**Refs.** [WAI-ARIA Authoring Practices, Combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/); WCAG 4.1.2.
**Status.** Stable.

### CMP-075 · The keyboard opens, moves, picks, closes and leaves

**Rule.** Down Arrow opens the list, and Up Arrow and Down Arrow move the highlight. Typing narrows the options. Enter picks the highlighted option. Escape closes the list.
**Why.** These are the keys the Authoring Practices combobox pattern gives: Down Arrow displays the popup, Escape dismisses it, Enter accepts the highlighted suggestion, and in an editable combobox typing filters the suggestions.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/combobox.js#combobox-focus-closed`
- audit: `bin/design/adapters/storybook/behavior-checks/combobox.js#combobox-expanded`
- audit: `bin/design/adapters/storybook/behavior-checks/combobox.js#combobox-down-opens`
- audit: `bin/design/adapters/storybook/behavior-checks/combobox.js#combobox-disabled-closed`
- audit: `bin/design/adapters/storybook/behavior-checks/combobox.js#combobox-filter`
- audit: `bin/design/adapters/storybook/behavior-checks/combobox.js#combobox-enter-picks`
- audit: `bin/design/adapters/storybook/behavior-checks/combobox.js#combobox-escape`
- audit: `bin/design/adapters/storybook/behavior-checks/combobox.js#combobox-leave-closes`
**Decide.** Whether focusing the box opens the list. The Authoring Practices pattern allows it ("It is displayed when the combobox receives focus even if the combobox is editable and empty") and does not say it should, and a list that opens on every focus covers what is below for a person tabbing through a form. (Decided by the owner on 2026-12-14: it does not; a click, typing or Down Arrow opens it. Options are in [`docs/owner-decisions.md`](../docs/owner-decisions.md).)
**Default.** The list opens on a click on the box, on typing or on Down Arrow, and not on focus; until 0.2.0 it opened on focus. Matching is a case-insensitive "contains". Tab, or leaving the box any other way, closes the list and drops what was typed, so a single-select shows its selection again and the next open lists every option; closing on Tab is how a text box behaves anywhere else on the page, and a list left open over the next field hides it. Before this default, Tab left the list open with half-typed text still in the box (measured). An option the pointer is over is highlighted with the same fill as the keyboard's highlight, with the label at 4.5:1 or better (`combobox.js#combobox-option-hover`); it had no hover look before 2026-12.
**Refs.** [WAI-ARIA Authoring Practices, Combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/).
**Status.** Stable.
**Evidence.** Sources read 2026-12-16. Authoring Practices: "It is displayed when the Down Arrow key is pressed or the Open button is activated."; "Escape : Dismisses the popup if it is visible."; "Enter : If the combobox is editable and an autocomplete suggestion is selected in the popup, accepts the suggestion"; "typing input serves to filter suggestions presented in the popup". The Rule is those four. The pattern names Up Arrow only as optional, and it moves focus into the popup where this component moves a highlight; neither is in the Rule. What the pattern does not say, and so what is this system's own: that the list opens on a click, that matching is "contains", and what Tab and leaving the box do. I did not survey other systems for those.
### CMP-076 · The wrapped select is still the value

**Rule.** The value submits through a real `<select>`, which the combobox wraps and hides from assistive
technology. Choosing an option sets it on the select and fires a real `change` on it. A `change` or a value set
on the select from outside (a script, another widget) shows in the text box.
**Why.** A form, its validation and any script already written against the select keep working when the
combobox is added. A combobox that kept its own value would drift from the select the server reads.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/combobox.js#combobox-select-sync`
**Decide.** Nothing: holds as written.
**Default.** `<rfg-combobox>` takes the select as its child and keeps it as the source of truth; it also fires
`rfg-change`.
**Refs.** [ADR 14](../docs/architecture/decisions/0014-add-an-installable-component-layer.md); [GOV.UK accessible-autocomplete, README](https://github.com/alphagov/accessible-autocomplete); [Select2, Add, select, or clear items](https://select2.org/programmatic-control/add-select-clear-items/).
**Status.** Beta.
**Evidence.** Sources read 2026-12-20. No standard says how a combobox relates to a native control; what follows is what two libraries do, which is the behavior of one implementation each and not a stated recommendation. The accessible-autocomplete README, for its `enhanceSelectElement`: "Upon confirming a value in the autocomplete, update the original `<select>`" and "Hide the `<select>` using inline `display: none`", which supports the first two sentences of the Rule (the select carries the value; it is hidden). Select2's page: "Select2 will listen for the `change` event on the `<select>` element that it is attached to." and it says a script that changes the select from outside should trigger that event, so the select is the source of truth there too. Not supported: that choosing an option fires a real `change` on the select (the accessible-autocomplete README does not say an event is dispatched), and that a value set on the select from outside shows in the text box without any event (Select2 requires the script to trigger `change`; this component is stricter). React Aria's Select page was read and names no hidden native select in its text.

### CMP-077 · In a multi-select each choice is a chip you can remove

**Rule.** In a multi-select, each selected option shows as a chip with its own remove button named "Remove" plus the
option's text. Backspace in the empty text box removes the last chip. Picking an option leaves the list open.
**Why.** Backspace can only remove the last chip, so a button is how any other one is removed with the keyboard,
and naming each button lets a screen reader tell them apart. Backspace on an empty box is a convention that other tag and chip
inputs share, and it is not in the Authoring Practices.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/combobox.js#combobox-multi-remove`
- audit: `bin/design/adapters/storybook/behavior-checks/combobox.js#combobox-multi-backspace`
**Decide.** Nothing: holds as written.
**Default.** The remove button is 24 by 24 px (WCAG 2.5.8).
**Refs.** [WAI-ARIA Authoring Practices, Combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/); WCAG 2.5.8; [Carbon, Dropdown usage](https://carbondesignsystem.com/components/dropdown/usage/); [Carbon, Tag usage](https://carbondesignsystem.com/components/tag/usage/).
**Status.** Experimental.
**Evidence.** Sources read 2026-12-16 and 2026-12-20. Carbon's Dropdown usage page, on its multiselect, read 2026-12-20: "The menu stays open while options are being selected." which supports the clause that picking an option leaves the list open; it is one design system's multiselect and a stated behavior, not a recommendation, and the same page shows the selected items as a count tag whose "x" clears all, not as one chip each. Carbon's Tag usage page, read 2026-12-20: "Dismissible tags: Receive focus on the close icon area by pressing the `Tab` key." and "Pressing the `Enter` or `Space` keys will dismiss, close, or remove the tag.", which supports a removable chip having its own keyboard-reachable remove control (the Why), not that it is named "Remove" plus the option's text. Zag.js keyboard table: "Backspace Deletes the tag item that has visual focus or the last tag item", which supports Backspace in an empty box removing the last chip (CMP-080); that is tags input, not a multi-select combobox, so it is an analogy. Not in any source read: a chip in a multi-select combobox with its own remove button named "Remove" plus the option's text, and picking an option leaving the list open. The Authoring Practices combobox pattern does not describe chips. React Aria's TagGroup page, re-read 2026-12-20, still names no keys: "Items can be removed via the `onRemove` event.", and its remove button is an icon with no stated accessible name. MUI's Autocomplete page, read 2026-12-20, says nothing on Backspace and only advises "add `aria-description` to the input and each removable `<Chip>`". Those parts are common practice and this system's choice.
### CMP-078 · An empty result still leaves a valid list

**Rule.** A combobox's list contains only options, or groups of options, and that holds when nothing matches: the message that says so is itself an option, not a plain element.
**Why.** WAI-ARIA gives a listbox children whose role is `option`, or a `group` of options. A message that is a plain element inside the list breaks that, and axe reports `aria-required-children` for it (the first version of this component did).
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/combobox.js#combobox-empty-list`
- axe: `aria-required-children`
**Decide.** The words. "No matches" is the default.
**Default.** When nothing matches the list stays open and says "No matches", as an option with `aria-disabled="true"` so it cannot be picked.
**Refs.** [WAI-ARIA 1.2, listbox role](https://www.w3.org/TR/wai-aria-1.2/#listbox); [WAI-ARIA Authoring Practices, Combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/).
**Status.** Stable.
**Evidence.** Sources read 2026-12-16. WAI-ARIA 1.2: "List boxes contain children whose role is option or elements whose role is group which in turn contains children whose role is option", and lists the required owned elements as `group → option` and `option`. That is the whole Rule. The Default (an open list that says "No matches", the option being disabled) is this system's choice; neither source asks for it, and whether screen readers announce a disabled option as a useful "no results" message has not been tested.
## Tag input

A free-text box that turns each entry into a chip, for values a list cannot predict. `<rfg-tag-input>` is form
associated and submits the values joined by commas, the way the plain text field it replaces did.

### CMP-079 · Enter, the separator or Tab adds a value; a duplicate is refused

**Rule.** Enter, or the separator (a comma by default, CMP-082), adds the typed text as a chip and clears the box. A value already present is refused. Pasted text is split on the separator, one chip per piece.
**Why.** Enter and comma are what people expect to end an entry. The form value is the chips joined by the separator, so a chip that contained one would read back as two on the server.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/tag-input.js#tag-add`
- audit: `bin/design/adapters/storybook/behavior-checks/tag-input.js#tag-duplicate`
- audit: `bin/design/adapters/storybook/behavior-checks/tag-input.js#tag-no-comma-values`
**Decide.** Nothing: holds as written.
**Default.** `<rfg-tag-input>` fires `rfg-change` with the new `values` on each add. Tab also adds the typed chip, and moves on as well. A duplicate is refused in any letter case. A value never contains the separator.
**Refs.** [Zag.js, Tags input](https://zagjs.com/components/react/tags-input); [Ark UI, Tags input](https://ark-ui.com/docs/components/tags-input); [ADR 14](../docs/architecture/decisions/0014-add-an-installable-component-layer.md).
**Status.** Beta.
**Evidence.** Sources read 2026-12-16. Zag.js documents these defaults: "By default, tags are added when text is typed in the input field and the Enter or Comma key is pressed."; "By default, duplicate tags are prevented."; and that a pasted value is split "by the delimiter option passed". That is one published implementation, not a standard (Ark UI's page lists the same Enter and Backspace keys), and no standard defines a tag input. Not in either source: Tab adding the chip (Zag has an opt-in to add the typed text on blur, which is not the same), refusing a duplicate in any letter case, and refusing a value that contains the separator; those are this system\'s choices. What would settle it: a second independent system, or a test with people.
### CMP-080 · A chip can be removed with the keyboard

**Rule.** Each chip has a remove button, so any chip can be removed from the keyboard. Backspace in an empty text box removes the last chip.
**Why.** The button is the way to remove any chip, not only the last. Zag.js and Ark UI both document Backspace as deleting the last tag.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/tag-input.js#tag-remove`
**Decide.** Whether Backspace removes at once or asks twice. (Decided by the owner on 2026-12-14: keep: Backspace removes the last chip at once. Options are in [`docs/owner-decisions.md`](../docs/owner-decisions.md).)
**Default.** Backspace removes at once. Each remove button is named "Remove" plus the chip's text, and is 24 by 24 px (WCAG 2.5.8).
**Refs.** [Zag.js, Tags input](https://zagjs.com/components/react/tags-input); [Ark UI, Tags input](https://ark-ui.com/docs/components/tags-input); WCAG 2.5.8.
**Status.** Beta.
**Evidence.** Sources read 2026-12-16. Zag.js keyboard table: "Backspace Deletes the tag item that has visual focus or the last tag item". That supports Backspace removing the last chip, and removing it at once, which is the owner's decision here. It is one implementation (Ark UI's page lists the same key), not a standard. React Aria's TagGroup documentation names no key for removal. Not in any source read: the remove button's name ("Remove" plus the text), and announcing a removal (CMP-081 covers that). What would settle it: a second system, or a screen-reader test of the button names.
### CMP-081 · Each change is announced without moving focus

**Rule.** Adding a value, removing one, and refusing a duplicate are each announced to assistive
technology through a status region (`role="status"`), without moving focus.
**Why.** WCAG 4.1.3 asks that a status message be exposed to assistive technology without
receiving focus, and defines one as a change in content that gives information on the success or
results of an action, or on the existence of errors. Adding, removing and refusing a value are
each the result of an action. A refused duplicate changes nothing on screen, so a person who
cannot see the chips learns of it only if it is announced.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/tag-input.js#tag-announce`
**Decide.** The words.
**Default.** A visually hidden `role="status"` (which has an implicit `aria-live` of `polite`),
saying "Added …", "Removed …" and "… already added", each naming the value. Before this rule a
refused duplicate was silent.
**Refs.** [WCAG 2.2, Success Criterion 4.1.3](https://www.w3.org/TR/WCAG22/#status-messages); [Understanding SC 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html); [Technique ARIA22](https://www.w3.org/WAI/WCAG22/Techniques/aria/ARIA22); [WAI-ARIA 1.2, status role](https://www.w3.org/TR/wai-aria-1.2/#status).
**Status.** Stable.
**Evidence.** Sources read 2026-12-16. WCAG 2.2 defines a status message as "change in content that is not a change of context, and that provides information to the user on the success or results of an action, on the waiting state of an application, on the progress of a process, or on the existence of errors". Understanding 4.1.3: "status messages can be programmatically determined through role or properties such that they can be presented to the user by assistive technologies without receiving focus". WAI-ARIA 1.2: "Authors SHOULD ensure an element with role status does not receive focus as a result of change in status." and "Elements with the role status have an implicit aria-live value of polite". Whether adding or removing a tag counts as a status message is a reading of the definition, not something a source says of tag inputs. The check reads the region's text; it does not run a screen reader, so that a particular reader speaks it is not shown. The words in the Default are this system's.
### CMP-082 · The values submit as one field, joined by a separator

**Rule.** The component submits under the field's `name`, as one string of the values joined by a separator, a comma unless the host sets another.
**Why.** The field it replaces was a plain text input with that value, so the server needs no change. A server that splits on something else can say so, and a comma then belongs to the value.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/tag-input.js#tag-form`
- audit: `bin/design/adapters/storybook/behavior-checks/tag-input.js#tag-separator`
**Decide.** The separator, if the server expects another. (Decided by the owner on 2026-12-14: add a `separator` attribute, a comma by default. Options are in [`docs/owner-decisions.md`](../docs/owner-decisions.md).)
**Default.** A comma. `<rfg-tag-input separator=";">` joins the values with that string, splits pasted text on it, and treats a comma as an ordinary character in a value; typing the separator commits when it is one character.
**Refs.** [ADR 14](../docs/architecture/decisions/0014-add-an-installable-component-layer.md); [Selectize, Usage](https://selectize.dev/docs/usage); [Tagify README](https://github.com/yairEO/tagify).
**Status.** Experimental.
**Evidence.** A compatibility choice for the app it was extracted from, not a rule that generalizes. Moved from Beta to Experimental on 2026-12-16 to match the definition of the status (a choice this system made). Searched 2026-12-20 and found no design system or standard that says a multi-value control should submit one joined string; two libraries do something like it, which is the behavior of one implementation each. Selectize's Usage page, its `delimiter` setting (default `,`): "The delimiter is also used in the getValue API call on a text `<input>` tag to separate the multiple values." and "If you paste delimiter-separated items in such control, the items are added at once.", which matches the configurable separator, the comma default and the split on paste. Tagify's README points the other way for the default: "Default format is a JSON string:" and of a custom format "(which I recommend keeping)", because tag values may contain commas; it offers a comma-joined string only for backends that expect one, "assuming your tags have no commas and are fairly simple". So the comma-joined string is supported as a documented option and not as the better default.
### CMP-105 · A disabled tag input is not editable and is not submitted

**Rule.** A tag input with `disabled` takes no typing, has no remove buttons, and leaves its value out of the form, as a
native disabled input does. It is drawn disabled. A `<fieldset disabled>` around it disables it too.
**Why.** A control that looks editable and is not, or that looks locked and still submits, misleads whoever uses it.
The element is form-associated, so the platform already leaves a disabled one out of the form's data; the component has to
make the rest of it match.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/tag-input.js#tag-disabled`
- audit: `bin/design/adapters/storybook/behavior-checks/tag-input.js#tag-disabled-look`
**Decide.** Nothing: holds as written.
**Default.** `<rfg-tag-input disabled>`: a flat neutral fill, a muted label and a hairline edge, chips in neutral that stay
readable, and no remove buttons (they would do nothing). Its `formDisabledCallback` follows a disabled `<fieldset>`.
**Refs.** [CMP-079](components.md#cmp-079--enter-the-separator-or-tab-adds-a-value-a-duplicate-is-refused); [A11Y-011](accessibility.md#a11y-011--disable-a-control-only-when-pressing-it-would-cost-something).
**Status.** Experimental.
**Evidence.** House practice: no published tag input source I read says what disabled should do. What the audit holds is
measured here (2026-12-18, Chromium): a disabled form-associated element is left out of `FormData`, and the text box is
disabled. Whether a disabled one should keep its chips visible is a choice; it does here, since the values are content.

## Date range picker

One trigger showing the current range, and a popover with presets beside two native date fields.

### CMP-083 · A preset is a complete answer

**Rule.** Choosing a preset commits at once, with one `rfg-change` carrying `{ start, end, label }`, closes the
popover, and puts the preset's name on the trigger. With no range the trigger asks for one. A range that matches
no preset shows its dates. The trigger is drawn as the system's secondary small button, the same as one placed
on the page by itself. The custom range's From and To fields are the system's fields, with the same label and
control as a field placed on the page by itself.
**Why.** A preset needs no second step. Showing the dates for a custom range, and the name for a preset, tells
the person what is applied without opening the popover.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/date-range-picker.js#drp-preset-commits`
- audit: `bin/design/adapters/storybook/behavior-checks/date-range-picker.js#drp-trigger`
- audit: `bin/design/adapters/storybook/behavior-checks/date-range-picker.js#drp-trigger-styled`
- audit: `bin/design/adapters/storybook/behavior-checks/date-range-picker.js#drp-fields-styled`
**Decide.** The presets and what each means; the host supplies them as data.
**Default.** `<rfg-date-range-picker>` takes `presets` as an array.
**Refs.** [ADR 14](../docs/architecture/decisions/0014-add-an-installable-component-layer.md); [MUI X, Date and Time Pickers, Shortcuts](https://mui.com/x/react-date-pickers/shortcuts/); [UX Patterns for Developers, Date Range](https://uxpatterns.dev/patterns/forms/date-range).
**Status.** Experimental.
**Evidence.** Sources read 2026-12-20; none is a design system's stated recommendation for presets in a range picker. UX Patterns for Developers (a third-party pattern guide), Date Range: "Each applies the corresponding range immediately." and "Each button should apply the range immediately when clicked and update both the calendar grid and the text inputs.", which supports a preset committing at once. MUI X's shortcuts page documents `changeImportance`, where "`"accept"` (_default value_): fires `onChange`, fires `onAccept` and closes the picker."; that it applies to shortcuts is my reading of the page, and it is one library's default. Not supported by anything read: the single event carrying `{ start, end, label }`, the preset's name on the trigger, the dates shown for a custom range, and the trigger and fields being drawn as the system's own button and fields. Carbon's date picker page and USWDS's date range picker page have no presets; Mantine's `presets` page and Ant Design's `presets` for RangePicker list presets without saying what a click does.

### CMP-084 · The current preset is marked

**Rule.** The preset that matches the range is marked with `aria-current="true"`, and no preset is marked when
none matches.
**Why.** MDN defines `aria-current` as marking the current item within a set, and allows `true` where no more
specific value (`page`, `step`, `date`) fits. A range is none of those, so `true` is the value that is left.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/date-range-picker.js#drp-current`
**Decide.** Nothing: holds as written.
**Default.** `aria-current` on the matching preset button, styled with the brand tint.
**Refs.** [MDN, aria-current](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-current).
**Status.** Experimental.
**Evidence.** MDN, read 2026-12-20: "A non-null `aria-current` state on an element indicates that this element represents the current item within a container or set of related elements." and, for the value, `true`: "Represents the current item within a set." That supports the attribute and its value; the page does not discuss buttons or presets. No design system read marks the current preset with any attribute: UX Patterns for Developers' Date Range page (a third-party pattern guide) marks it by look only ("Selected preset gets a filled background; others reset") and neither `aria-pressed` nor `aria-current` appears on it; MUI X, Mantine, Carbon and Atlassian say nothing on marking the active preset, and Mantine documents no ARIA attribute for presets. MDN names `aria-selected` for selected options and `aria-pressed` is the usual attribute for
toggles. Which screen readers announce `aria-current` on a button, and whether `aria-pressed` would serve better,
is not tested. That no preset is marked when none matches is unsupported by any source.

### CMP-085 · Custom dates commit once, after a pause

**Rule.** Editing the From or To field commits after a pause (350 ms), not on every edit, so setting both costs
one change and not two. The popover stays open while they are edited.
**Why.** Without the pause, setting From and then To sends the host a range that is wrong in between. The
popover stays open because the second field is the next step.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/date-range-picker.js#drp-debounce`
- audit: `bin/design/adapters/storybook/behavior-checks/date-range-picker.js#drp-stays-open`
**Decide.** The delay.
**Default.** 350 ms. The fields are native `<input type="date">`, each with a visible label.
**Refs.** [ADR 14](../docs/architecture/decisions/0014-add-an-installable-component-layer.md); [WCAG 2.2, Understanding 3.2.2](https://www.w3.org/WAI/WCAG22/Understanding/on-input.html).
**Status.** Experimental.
**Evidence.** The delay is a guess, not derived. GOV.UK's date input component does not cover
native date fields at all (it uses three text fields), so there is no published guidance on them here. WCAG 3.2.2 (On Input) forbids a change of context from changing a control's setting unless the person is told first, and says "A change of content is not always a change of context": an in-place update that leaves focus and the page alone is not a failure. The commit here is an event for the host; a host that answers it by reloading the page would need to say so beforehand. Searched 2026-12-20 for a pause before committing typed range dates (React Aria DateRangePicker, MUI X, Mantine, Ant Design RangePicker, Carbon, USWDS, Atlassian, UX Patterns for Developers' Date Range page, BuiltUX's date range guide): none describes a delay, a debounce, or when typed dates in a range commit. UX Patterns says "Don't require an explicit "Apply" button for simple range selections (auto-apply on end date select)", which is about calendar selection, not typing. Nothing found for the 350 ms or the pause.
### CMP-086 · An inverted range is swapped

**Rule.** When the end is before the start, the picker swaps them, commits the corrected range, and says so in a status message that clears when the dates are edited again.
**Why.** The range has one sensible reading, so asking the person to fix it costs more than it saves. A change to what someone typed is not left unannounced: they should not discover later that the dates moved.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/date-range-picker.js#drp-swap`
- audit: `bin/design/adapters/storybook/behavior-checks/date-range-picker.js#drp-swap-announced`
**Decide.** Swap and say so, or show an error. GOV.UK's guidance for an end date before a start date is an error message
("must be the same as or after …"). (Decided by the owner on 2026-12-14: swap and say so. Options are in [`docs/owner-decisions.md`](../docs/owner-decisions.md).)
**Default.** Swap, and say so in a status message beside the fields: "The end date was before the start date, so the two were swapped." Until 0.2.0 the swap was silent.
**Refs.** [GOV.UK Design System, Date input](https://design-system.service.gov.uk/components/date-input/); [Ant Design, DatePicker](https://ant.design/components/date-picker); [UX Patterns for Developers, Date Range](https://uxpatterns.dev/patterns/forms/date-range).
**Status.** Experimental.
**Evidence.** GOV.UK's guidance points the other way: it calls for an error, and this rule is a choice against it. The message answers the weakest part of the earlier rule, a silent
change to what someone typed, and not GOV.UK's position. Read 2026-12-20, mixed: UX Patterns for Developers (a third-party pattern guide, not a design system) offers both: "The most forgiving approach is to swap the dates automatically", and "Always announce the error or swap via aria-live so keyboard and screen reader users are informed.", which supports swapping and announcing, as one of two options it gives. Ant Design's DatePicker page describes an `order` prop, "Auto order date when multiple or range selection", default `true`; it does not link it to a typed end before the start, and says nothing of announcing, so it is a library default and a weak support for swapping. BuiltUX's date range guide says calendar selection "Auto-flips start/end if second click is earlier", for clicks and not typed dates. Telerik's Blazor DateRangePicker goes the other way: "By default, a valid date range is when the start date is before the end date." Nothing read in React Aria, MUI X, Mantine, Carbon, Atlassian or USWDS says what happens with an inverted range.

## Table

A grid of records for scanning and comparing. `<rfg-table>` wraps the host's own `<table>`: it scrolls, aligns
and warns, and does not write the markup. Sorting, selection, row actions and pinned columns are not components
here; they are page patterns and belong to the Patterns chapter.

### CMP-087 · A table has a caption and header cells

**Rule.** A table of records is a `<table>` with a `<caption>` that names what it lists (visually hidden is fine)
and `<th>` cells for its headers, with `scope` where the direction is not obvious. A table is never used to lay
out a page.
**Why.** The W3C tables tutorial says header cells are marked `<th>` and data cells `<td>` so that software can tell
them apart, that screen readers announce a cell together with its headers, and that a caption "identifies the
overall topic of a table". GOV.UK says to use the caption as you would a heading, and never to use a table to lay
out page content.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/table.js#table-caption-warns`
- axe: `th-has-data-cells`
**Decide.** Nothing: holds as written.
**Default.** `<rfg-table>` warns in the console when the table it wraps has no caption. It cannot write the
caption or the headers, because it does not know what the table lists.
**Refs.** [W3C WAI, Tables tutorial](https://www.w3.org/WAI/tutorials/tables/); [GOV.UK Design System, Table](https://design-system.service.gov.uk/components/table/); WCAG 1.3.1.
**Status.** Stable.

### CMP-088 · A wide table scrolls, and the keyboard can scroll it

**Rule.** A table wider than its container scrolls sideways inside its own box. The columns are not squeezed and
the page does not widen. Once the box scrolls it is a keyboard stop, with the role `region` and the table's
caption as its name, so a person without a mouse can reach the columns past the edge. When the table fits, the
box is not a stop.
**Why.** WCAG 1.4.10 exempts data tables from reflow: "It is acceptable to provide two-dimensional scrolling for
such parts of the content", and its Understanding page recommends giving the table its own scrollable
container so the rest of the page does not scroll two ways. Scrolling that only a pointer can do fails
WCAG 2.1.1; axe's `scrollable-region-focusable` says "Elements that have scrollable content should be accessible
by keyboard", and lists `tabindex="0"` on the container as the fix. The first version of `<rfg-table>` failed this
at 320px.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/table.js#table-scroll-keyboard`
- audit: `bin/design/adapters/storybook/behavior-checks/table.js#table-contained`
- axe: `scrollable-region-focusable`
**Decide.** Nothing: holds as written.
**Default.** `<rfg-table>` watches its scroll box and sets `tabindex="0"`, `role="region"` and `aria-label` only
while the table overflows. A visually hidden label inside a cell is positioned against the table, so it cannot
widen the page.
**Refs.** [WCAG 2.2, Understanding 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html); [Deque, scrollable-region-focusable](https://dequeuniversity.com/rules/axe/4.10/scrollable-region-focusable); WCAG 2.1.1.
**Status.** Stable.
**Evidence.** The exemption covers the table as a whole and not its cells: cell content still has to reflow
(see CMP-091 for clipped text).

### CMP-089 · Numeric columns are right-aligned, in tabular digits

**Rule.** Numbers in a column are right-aligned and set in tabular digits, with one treatment across the table,
so the places line up down the column.
**Why.** GOV.UK: right-align numbers when comparing columns of them.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/table.js#table-numeric-align`
- audit: `bin/design/adapters/storybook/behavior-checks/table.js#table-tabular-digits`
**Decide.** Nothing: holds as written.
**Default.** A cell or header with the class `numeric`, `quantity` or `percent`.
**Refs.** [GOV.UK Design System, Table](https://design-system.service.gov.uk/components/table/).
**Status.** Beta.
**Evidence.** The alignment is GOV.UK's. The tabular digits are this system's practice; no source read covers
them. NN/g's data tables article says nothing about either.

### CMP-090 · Cells align to the top

**Rule.** Table cells are top-aligned, set for the whole table.
**Why.** With the cells centered, a row looks right until one cell wraps; then every single-line cell in that row
floats off the line the eye was following. Set per row, the problem is invisible until it happens.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/table.js#table-top-align`
**Decide.** Nothing: holds as written.
**Default.** `vertical-align: top` on every `th` and `td` inside an `<rfg-table>`, at low specificity so a host can
override it.
**Refs.** None.
**Status.** Experimental.
**Evidence.** No published source; reasoning from how a wrapped row looks.

### CMP-091 · A date stays on one line, and long free text is limited in height

**Rule.** A date does not break across lines. Free text of unbounded length is limited to a few lines, and when it
is longer a button in the cell shows the rest. The button is a native `<button>` with `aria-expanded`, and its
label is the same open and closed. It exists only where text is actually cut off. Cutting a cell to one line with
an ellipsis is allowed only where the full text is on the record's own page.
**Why.** A date that wraps reads as two values. A long note stretches one row and leaves a table of one-line
records uneven, but cutting it off without a way to read the rest hides it from everyone who cannot hover:
Carbon's overflow pattern uses a "Show more" button "in place of scrolling, gradients, or fades". A hover tooltip
reaches neither keyboard nor touch unless every cut-off cell becomes a Tab stop.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/table.js#table-date-nowrap`
- audit: `bin/design/adapters/storybook/behavior-checks/table.js#table-clamp-lines`
- audit: `bin/design/adapters/storybook/behavior-checks/table.js#table-clamp-button`
- audit: `bin/design/adapters/storybook/behavior-checks/table.js#table-clamp-fits`
- audit: `bin/design/adapters/storybook/behavior-checks/table.js#table-clamp-toggle`
- audit: `bin/design/adapters/storybook/behavior-checks/table.js#table-clamp-label`
- audit: `bin/design/adapters/storybook/behavior-checks/table.js#table-clip`
**Decide.** How many lines (the default is three), which columns clamp, and which columns, if any, clip to one
line. A clip is only for text whose full form is one click away.
**Default.** The class `date` on a cell; the class `clamp` on an element inside the cell, limited to three
lines (`--rfg-table-clamp-lines`) and 24rem wide; a "Full text" button added after it (`clamp-label` on the table
sets the words); the class `clip` on a cell for the one-line cut, 16rem wide.
**Refs.** [Carbon Design System, Overflow content](https://www.carbondesignsystem.com/building-blocks/core/patterns/overflow-content); [WCAG 2.2, Understanding 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html); [WAI-ARIA Authoring Practices, Button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/button/).
**Status.** Beta.
**Evidence.** Carbon's page (read in full on 2026-12-09) supports a button over hiding the overflow, though its
button swaps "Show more" for "Show less", which [CMP-059](#cmp-059--a-disclosures-label-does-not-change-when-it-opens)
does not. PatternFly and Carbon otherwise tell you to show the full text in a hover tooltip; neither page mentions
keyboard use, and Carbon's version is the browser's `title` tooltip, which MDN calls "highly problematic" for keyboard
and touch users. A tooltip on a table cell also needs the cell to be a Tab stop. The limit of three lines is this
system's choice; no source gives a number. NN/g and GOV.UK do not cover truncation.

## Filter bar

A row of controls above a list that narrows it: an optional search, the filters, actions, and a sort.
`<rfg-filter-bar>` holds the controls in one form.

### CMP-092 · Applying filters is a GET request

**Rule.** Applying filters sends a GET request to the page being filtered, each filter a query parameter, so a
filtered view is a URL that can be shared, bookmarked and reached again with Back.
**Why.** MDN: GET "should only be used to request data", is safe and idempotent, is allowed in HTML forms, and
carries its parameters in the query string of the URL. A filter changes what is shown and nothing on the server.
(MDN's GET page does not mention bookmarking; that follows from the view being a URL.)
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/filter-bar.js#filter-get`
**Decide.** Nothing: holds as written.
**Default.** `<rfg-filter-bar action="…">` submits a `<form method="get">`.
**Refs.** [MDN, GET](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods/GET).
**Status.** Stable.

### CMP-093 · Every control in the bar is submitted with it

**Rule.** Every control in the bar belongs to the bar's one form, and is sent when the form is submitted, whether it
is a native control or a form-associated custom element. Enter in a text field and a submit button both submit.
**Why.** A control outside a form's own tree is not submitted with it unless it names the form: MDN says the
`form` attribute "lets you place an input anywhere in the document but have it included with a form elsewhere in
the document". The first version of `<rfg-filter-bar>` rendered the form in its shadow root, so no slotted control
belonged to it and the bar submitted nothing.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/filter-bar.js#filter-form-owned`
**Decide.** Nothing: holds as written.
**Default.** The bar appends a hidden empty `<form>` and sets `form="…"` on each control that does not already
name a form. Exposed as `bar.form`.
**Refs.** [MDN, the input form attribute](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input#form).
**Status.** Stable.

### CMP-094 · Changing a filter does not submit by itself

**Rule.** Changing a filter's value does not submit the form. A submit button, or Enter in a text field, does,
unless the person has been told beforehand that changing a value applies it.
**Why.** WCAG 3.2.2 (On Input): changing a control's setting must not cause a change of context unless the person
has been told. The Understanding page lists auto-submitting a form once a field gets a value as failure F36, and a
submit button as a sufficient technique (G80). Submitting a GET filter loads a page, which is a change of context.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/filter-bar.js#filter-no-autosubmit`
**Decide.** Whether a host applies a filter on change. One that updates the list in place, without a page load, may,
and says so; `bar.form.requestSubmit()` is the hook.
**Default.** No listener: the bar submits only on a submit button or Enter.
**Refs.** [WCAG 2.2, Understanding 3.2.2](https://www.w3.org/WAI/WCAG22/Understanding/on-input.html).
**Status.** Stable.

### CMP-095 · One or two filters show; more fold behind a disclosure

**Rule.** A bar with one or two filter controls shows them in the row. A bar with more folds them behind a
"Filters" disclosure, so the row holds the search and the actions.
**Why.** A disclosure in front of one or two controls is a click that buys nothing.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/filter-bar.js#filter-fold`
**Decide.** The threshold.
**Default.** Folds above two controls; the folded panel is `<rfg-disclosure>` (CMP-058).
**Refs.** None.
**Status.** Experimental.
**Evidence.** Two is the threshold one app measured. No published source gives a number.

### CMP-096 · A filter that is set is never hidden

**Rule.** When any folded filter has a value, the folded panel starts open, so a filtered list never looks like the
whole list.
**Why.** Practitioner guides found by search agree that applied filters should stay visible when a filter panel is
collapsed, because people lose track of which filters are active and read a shortened list as missing data.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/filter-bar.js#filter-open-when-set`
**Decide.** Whether to show applied filters as removable chips instead, and a count on the "Filters" trigger.
**Default.** A set text field, a select not on its first option, a multi-select with a choice, or a checked box
opens the panel. Radios are left out: one is always checked.
**Refs.** None.
**Status.** Experimental.
**Evidence.** The sources are blog posts from a web search, none read in full, and one attributes the finding to
Baymard, which was not checked. No standard says it.

### CMP-097 · Opening the folded panel moves nothing already showing

**Rule.** Opening the folded panel does not move the controls that were already showing. The panel opens on its own
line below the row, from the bar's left edge.
**Why.** A control that jumps when another is pressed is hard to hit.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/filter-bar.js#filter-no-shift`
**Decide.** Nothing: holds as written.
**Default.** The panel takes the full width and sits after the row in the bar's flex order.
**Refs.** None.
**Status.** Experimental.
**Evidence.** Measured on the shipped story; reasoning, not a published rule.

## Components in a page

Two rules about how a component behaves inside a page it does not control: it leaves the spacing to the page, and what it
styles on the page's own elements outlasts the page's CSS reset. Both are measured across every story, not one component
at a time.

### CMP-098 · A component sets no margin on its own element

**Rule.** A component's outermost element has no margin. The page places it, with the gap the page chooses. A margin on an
element inside the component is the component's own business.
**Why.** Kyle Shevlin: "External spacing should **never** be the responsibility of a component", because outer margins and
padding "break encapsulation". Max Stoiber: "One specific margin around a component cannot be ideal for all instances of the
component." A margin on the component adds to whatever gap the page already set, so the gap is never the same twice.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/margin-sweep.js#no-outer-margin`
**Decide.** How the page spaces its children (a flex or grid `gap`, a stack, a utility class).
**Default.** Every component's host has `margin: 0`; the stories that need a gap wrap the component in an element that has one.
**Refs.** [Shevlin, No outer margin](https://kyleshevlin.com/no-outer-margin/); [Stoiber, Margin considered harmful](https://mxstbr.com/thoughts/margin).
**Status.** Beta.
**Evidence.** Two practitioners' posts agree; no standard says it, and Material Design is reported to put a default margin on
some components. The sweep reads the computed margin of every `rfg-*` element on every story (121 stories, each with at least one
element) and found one component that broke the rule: `<rfg-conditional-reveal>` put 0.75rem above itself. It now sets none, and its
stories put the gap on a wrapper (a margin the story puts on the element itself is read as the component's). Padding on a
borderless element acts like margin from outside; the sweep does not read padding. A component that sets its margin only
in some state (open, shown) is read in the states the stories render.

### CMP-099 · A component's look survives the page's CSS reset

**Rule.** What a component styles on elements the page wrote (children placed in its slots, controls in its light DOM) is
declared so that a page's reset does not undo it, and the component has a story that renders under a reset.
**Why.** CSS Cascade: "for normal rules the declaration from the outer context wins", and "for important rules the declaration
from the inner context wins". A rule from the page therefore beats a component's `::slotted` rule, and a reset that zeroes
padding or takes the bullets off a list erases the look the component gave those children. Marking the declarations that make
the component look like itself `!important` is how a component inside a shadow root keeps them; the app restyles through the tokens.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/reset-sweep.js#survives-reset`
**Decide.** Which declarations are the component's look (kept against a reset) and which are left to the page.
**Default.** `!important` on the `::slotted` declarations that give the component its look, as `<rfg-page-tabs>` and
`<rfg-error-summary>` do.
**Refs.** [CSS Cascading and Inheritance Level 5, the context step](https://www.w3.org/TR/css-cascade-5/#cascade-context).
**Status.** Beta.
**Evidence.** The cascade sentences are read. The need was found twice: an adopting app's reset erased the tab look of
`<rfg-page-tabs>`, and this sweep found `<rfg-error-summary>`'s list losing its indent and bullets under the same kind of reset
(fixed). The sweep adds a reset shaped like Tailwind's preflight, in `@layer base` (an app that resets without layers beats a
component in more places), and compares the computed style of every element a `::slotted` rule or a page-level rule that names
an `rfg-` element matches, for the properties those rules declare and the reset touches (margin, padding, color, text
decoration, background, border width and radius, list style, display). A change to a property the component never declared (a
paragraph's default margin) is the page's own default and is not a finding. 47 of the 121 stories have no such element, because
their component styles only inside its shadow root, which a page reset cannot reach; they are counted as read nothing, not as passes.

### CMP-100 · A component draws no browser-default control or text

**Rule.** In every state its stories render, including a panel while it is open, a component draws its text in the
system typeface, its buttons are not the browser's gray default button, and its fields are not the browser's
inset-bordered control. A control the host supplies and the component wraps has a default look that any rule the host
writes overrides.
**Why.** The browser draws a button, field or paragraph in its own default whenever no style the author wrote reaches
it. A component's stylesheet does not reach a light-DOM element inside its shadow root, a panel moved out to `<body>`,
or a native control the host supplied, and a page's stylesheet does not reach into a shadow root. Nothing else fails when
it happens: the date range picker's trigger was the browser's gray button, and axe, the keyboard audit and every
behavior check passed.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/default-styling-sweep.js#no-browser-default-styling`
- audit: `bin/design/adapters/storybook/behavior-checks/field.js#field-select-height`
**Decide.** The typeface (FND-001), and whether a wrapped control keeps the default look or the host styles its own.
**Default.** `<rfg-field>` gives the control it wraps a look with no specificity, so the host's own rule wins and a bare
`<input>` is still drawn as part of the system. The sweep sets the page's font to Georgia before it looks, so a component
that leans on the page's font is found.
**Refs.** [ADR 14](../docs/architecture/decisions/0014-add-an-installable-component-layer.md).
**Status.** Experimental.
**Evidence.** House practice: no published source says a component must draw its own text. The sweep reads the computed
typeface, button fill and border of every `rfg-*` element and everything inside it, on every story and with up to three
panels open on each. It looks inside `rfg-*` elements and the panels they open only, so a native control a story writes outside any component
(the story's own button or paragraph) is not read. A button that holds only an icon draws no text and is not
checked for typeface. The first version skipped open panels (a popover moves its panel out to `<body>`) and its mutant for the presets was not noticed; widened, it finds all three: the date range picker's presets (Arial), the field's hint (Times)
and the field's wrapped input (the browser's inset border).
WebKit (Playwright's build, on macOS, 2026-12-15) draws a native `<select>` at 22px and ignores the field's padding and minimum height, so a select beside a text input was 12px shorter there and a filter bar's row did not line up; Chromium drew both at 34px. Only `appearance: none` made WebKit take them, so the field now draws the select's arrow itself, with the text color, and leaves the browser's select alone in forced-colors mode. `field-select-height` reads the appearance as well as the height, because the height alone cannot tell the two apart in Chromium.

### CMP-101 · A component draws no space for what it does not show

**Rule.** A component that has a place for something optional, such as an icon, draws no space for that place when it holds
nothing. A button that holds only a text label has the same space on its left and its right.
**Why.** A flex container puts its `gap` between its items, and an empty element is still an item. A button built with a
slot for an icon before its label therefore had the gap before the label even when there was no icon, and every text-only
button drew its label off center. Measured in a small secondary button: 17px on the left, 11px on the right. A callout and a
flash message did the same: 27px from the edge to the text on the left, 16px on the right. The eye reads a label or a line
of text that is not centered in its box as a mistake in the box.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/button.js#button-label-centered`
- audit: `bin/design/adapters/storybook/behavior-checks/empty-gap-sweep.js#no-empty-gap`
**Decide.** Nothing: holds as written.
**Default.** `<rfg-button>` hides its icon slot when no icon is in it (`:not(:has(...))` in `components/button.js`).
`<rfg-callout>`, `<rfg-flash-message>` and `<rfg-status-pill>` hide theirs the same way, from a `slotchange` listener (their
slot is inside a shadow root, where `:has()` cannot see what is slotted). The control's or box's padding is then the only
space around the content.
**Refs.** [ADR 14](../docs/architecture/decisions/0014-add-an-installable-component-layer.md).
**Status.** Experimental.
**Evidence.** House practice, found by measuring: no published source says a label must be centered in its button. The
button check reads the space on each side of the label in the primary and secondary stories and allows a pixel of
difference. The sweep reads every flex or grid container with a gap in every `rfg-*` element on every story and
fails on an item that has no width (no height in a column) beside that gap. It does not read an icon-only button, a grid's
rows, or a component that is closed or hidden when the story loads, and the button check reads only the stories' two
text-only buttons.

### CMP-102 · Stacked fields are one field gap apart

**Rule.** Fields stacked in a form have a stated, equal space between them, and the control that follows the last field
(a submit button, a note) has the same space above it.
**Why.** A component sets no margin of its own (CMP-098), so the space between fields is the page's to supply, and a page
that forgets it draws the label of one field against the input of the one above. The form stories in this system did: two
and three fields with 0px between them, and a Save button against the last input. A form with no space between its fields
reads as one block, and the eye cannot tell which label belongs to which input.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/field-gap-sweep.js#field-gap`
**Decide.** The value of the field gap.
**Default.** `--spacing-field-gap`, 1rem ([FND-010](foundations.md#fnd-010--one-spacing-scale)). The stories set it with
`display: grid; gap: var(--spacing-field-gap)` on the form.
**Refs.** [FND-010](foundations.md#fnd-010--one-spacing-scale).
**Status.** Experimental.
**Evidence.** House practice, found by looking at the stories: no published source sets this distance. The sweep reads each
`rfg-field` that has a box after it in the same parent, on every story, and fails when that box is closer than the
token's value. It does not read fields side by side in a row, a last field, or spacing between a field and anything that is
not a sibling of it.
