# Accessibility

Target: **WCAG 2.2 Level AA**. Rule IDs are `A11Y-nnn`; see [how a rule is written](README.md).

Most of this chapter is requirements, not slots: WCAG does not vary by application. Where a rule has
a real decision for the adopting team, **Decide** says so.

Two things worth knowing before using it:

- **Automated checks cannot verify every criterion.** The coverage table at the end says, for every
  criterion, what verifies it here and what has to be checked by hand. Use the
  [`wcag-conformance`](../plugin/skills/wcag-conformance/SKILL.md) skill for the hand-checked half.
- **A clean report is a statement about the questions asked.** A suite built against an older WCAG
  version reports zero on criteria it has never examined. See [How the checks are
  checked](#how-the-checks-are-checked).

## Structure and navigation

### A11Y-001 · One landmark of each kind, uniquely named

**Rule.** A document has one `<main>`, and never two landmarks of the same kind with the same
accessible name. If there is more than one `<nav>`, each has a distinct label.
**Why.** Landmarks are how a screen reader user jumps around a page. Two identical "navigation"
entries cannot be told apart.
**Verify.**
- axe: `landmark-unique`
- axe: `landmark-one-main`
- manual: [read the landmark list](manual-checks.md#a11y-001)
**Decide.** Nothing: holds as written.
**Default.** n/a.
**Refs.** WCAG 1.3.1, 2.4.1.
**Status.** Stable.

### A11Y-002 · A skip link is the first focusable element

**Rule.** On any page where repeated content (a header, navigation) precedes the main content, the
first focusable element is a link that skips to the main content. It is visible when focused, and
has real contrast. It is not revealed by a technique that changes the page layout as focus arrives
(such as switching from `position: absolute` to `static`). A page with almost nothing ahead of
`main` has no block to bypass, and a skip link over a few links is noise.
**Why.** Without it a keyboard user tabs through the whole navigation on every page. A layout-shifting
reveal makes the page jump as the user tabs into it. WCAG 2.4.1 asks for a way past blocks of content
that repeat across pages, so the requirement scales with what there is to skip.
**Verify.**
- audit: `wcag-manual.js#skip-link` (it requires a skip link when more than five controls precede `main`, and that focus lands in `main` when the link is followed)
- axe: `color-contrast`
- manual: [confirm it does not shift the layout](manual-checks.md#a11y-002)
**Decide.** The skip link's look, and the number of controls ahead of `main` below which a page needs
none.
**Default.** Dark text on a white background at 15:1 or better, positioned over the page without
moving it; a skip link required when more than five controls precede `main`. No token yet.
**Refs.** WCAG 2.4.1, 1.4.3, 2.4.7.
**Status.** Stable.

### A11Y-003 · One `h1` per page, and no skipped heading levels

**Rule.** Each page has one `h1`. Below it, heading levels do not skip (an `h2` is followed by an
`h2` or `h3`, never an `h4`).
**Why.** Headings are the outline that assistive technology navigates by. A heading is chosen for
structure, never for how large it renders.
**Verify.**
- axe: `heading-order`
- axe: `page-has-heading-one`
- manual: [read the heading outline](manual-checks.md#a11y-003)
**Decide.** Nothing: holds as written.
**Default.** n/a.
**Refs.** WCAG 1.3.1, 2.4.6.
**Status.** Stable.

### A11Y-004 · Every page has a unique, descriptive title

**Rule.** The document title names the page, and no two distinct pages share one.
**Why.** The title is the first thing a screen reader announces and what a browser tab or history
list shows. Identical titles make pages indistinguishable.
**Verify.**
- audit: `wcag-manual.js#page-title`
- audit: `wcag-manual.js#page-title-unique`
- axe: `document-title`
**Decide.** The title pattern, for example "Page - Section - Product".
**Default.** None shipped.
**Refs.** WCAG 2.4.2.
**Status.** Stable.

### A11Y-005 · The language is declared and the viewport does not lock zoom

**Rule.** The `lang` attribute on the document is bound to whatever actually decides the rendered
language, not hardcoded. The viewport meta tag never disables zoom (`user-scalable=no`) or caps
it (`maximum-scale` below 2).
**Why.** A wrong `lang` makes a screen reader pronounce the page in the wrong voice. Locking zoom
defeats text resizing for low-vision users. The `maximum-scale` threshold is axe's: its `meta-viewport`
rule fails a value below 2, since WCAG 1.4.4 asks for 200% resizing.
**Verify.**
- audit: `wcag-manual.js#page-language`
- axe: `html-has-lang`
- axe: `meta-viewport`
**Decide.** How `lang` is derived in your stack. Documents in more than one language also need
`lang` on the parts (WCAG 3.1.2).
**Default.** n/a.
**Refs.** WCAG 3.1.1, 3.1.2, 1.4.4.
**Status.** Stable.

## Names, roles and state

### A11Y-006 · Every control has an accessible name

**Rule.** Every control has a name: a properly associated `<label>`, or `aria-label` or
`aria-labelledby`. A `<label>` with no `for`, that does not also wrap its control, names nothing, and
nothing warns you.
**Why.** An unnamed control is announced as just "button" or "edit text". The label is the only way
a screen reader user knows what it does.
**Verify.**
- axe: `label`
- axe: `button-name`
- axe: `link-name`
- audit: `tooltip-audit.js#named`
**Decide.** Nothing: holds as written.
**Default.** n/a.
**Refs.** WCAG 1.1.1, 3.3.2, 4.1.2.
**Status.** Stable.

### A11Y-007 · Native label association is not enough on custom controls

**Rule.** `<label for>` names a native form control only. On a custom element (a Web Component, or
anything using an ARIA input role instead of a native control) set `aria-label` directly. Also use
`aria-label` on a control whose checked or selected state is set by script after an asynchronous
action, even on a native control.
**Why.** Label association is browser behavior tied to real form elements. A native label's
click-to-toggle can also race a script-driven state change, leaving the control and its label
disagreeing about what is checked.
**Verify.**
- axe: `label`
- audit: `bin/design/adapters/storybook/behavior-checks/field.js#label-for`
**Decide.** Nothing: holds as written.
**Default.** `components/field.js` renders its label into light DOM so `<label for>` can reach the
input, and `components/button.js` sets `aria-label` on its inner control.
**Refs.** WCAG 4.1.2, 3.3.2.
**Evidence.** The first sentence is HTML behavior. The second, and the rule's clause about script-set state, come from one product's experience and have no published source I could find.
**Status.** Beta.

### A11Y-008 · The accessible name contains the visible label

**Rule.** If a control shows text, its accessible name includes that same text. A tooltip and the
accessible name agree.
**Why.** Speech-input users activate a control by saying what they see on it. A name that does not
contain the visible text cannot be spoken.
**Verify.**
- audit: `tooltip-audit.js#agrees`
**Decide.** Nothing: holds as written.
**Default.** n/a.
**Refs.** WCAG 2.5.3.
**Status.** Stable.

### A11Y-009 · Disclosure state is announced

**Rule.** A control that expands or collapses something carries the ARIA state saying so:
`aria-expanded`, plus `aria-controls` where the controlled region can be referenced.
**Why.** Without the state, a screen reader user cannot tell whether the control opened anything.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/disclosure.js#aria-expanded-tracks`
**Decide.** Nothing: holds as written.
**Default.** `components/disclosure.js` sets `aria-expanded`; `components/popover.js` sets
`aria-haspopup` and the expanded and controls wiring on its trigger.
**Refs.** WCAG 4.1.2.
**Status.** Stable.

### A11Y-010 · A link cannot be disabled

**Rule.** The HTML `disabled` attribute does not exist for anchors. An unavailable link action has no
`href` (so it goes nowhere) and carries `aria-disabled="true"`, with the reason available as text.
It is either a non-interactive element, or a focusable `role="link"` that reads out the reason when
reached. An unavailable form action is a genuinely `disabled` `<button>`.
**Why.** A dimmed but still-clickable link stays focusable and clickable and announces nothing.
The two cases need different HTML because only a real form control can take `disabled`.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/button.js#aria-disabled-link`
**Decide.** How the reason is shown (visible text, tooltip, or screen-reader-only text).
**Default.** `components/button.js` renders an unavailable link as a focusable `role="link"` with
`aria-disabled` and no `href`, reading out the reason, and an unavailable form action as a disabled
button.
**Refs.** WCAG 4.1.2.
**Status.** Stable.

### A11Y-011 · Disable a control only when pressing it would cost something

**Rule.** A control that leads nowhere is disabled when pressing it costs something (a page reload,
a navigation to where you already are). If pressing it costs nothing and is harmless, leave it live.
A no-op is tolerable only when the state it would lead to is visible some other way.
**Why.** A disabled control that gates a task makes a person reason about why. A harmless no-op, such
as "Today" on a calendar already showing today, costs less than that. A no-op with no visible
confirmation is worse than either.
**Verify.**
- manual: [list the no-op controls and what pressing each costs](manual-checks.md#a11y-011)
**Decide.** Which of your controls are no-ops and which cost something.
**Default.** Disable "reset" and a pagination end; leave "Today" live.
**Refs.** WCAG 4.1.2, 3.2.2.
**Status.** Beta.
**Evidence.** "Disable only when pressing would cost something" is a judgment; no standard states the threshold. What would settle it: A cited usability study, or recast as a Decide slot.

## Focus

### A11Y-012 · Focus is always visible

**Rule.** Every focusable element shows a focus indicator, with no exceptions carved out. Nothing
removes the indicator without replacing it with an equally visible one.
**Why.** A keyboard user who cannot see where focus is cannot use the page.
**Verify.**
- audit: `wcag-manual.js#focus-visible`
**Decide.** The indicator's look.
**Default.** A 2px outline, offset 2px, in `--color-brand-600` (as in `components/button.js`). No
dedicated focus token yet.
**Refs.** WCAG 2.4.7, 1.4.11.
**Status.** Stable.
**Evidence.** Measured 2026-12-11 in Playwright's WebKit, on macOS and on Linux: a native-appearance `<button>` reports `box-shadow: none` whatever rule sets it, even a plain
static one, while a link, or a button with `appearance: none`, reports the shadow. So a ring drawn only with a box-shadow is not there on a default button in that engine
until `appearance: none` is set. Safari itself was not tried. The audit measures the computed style and reports such a button as having no indicator, which is what
that engine reports.

### A11Y-013 · Set the focus ring color explicitly, every time

**Rule.** Never rely on a framework's fallback for the ring color. In Tailwind v4, ring utilities
fall back to `currentColor`, so `focus-visible:ring-2` alone can render a ring the same color as the
text beside it, effectively invisible depending on what is inherited.
**Why.** Something this load-bearing for accessibility must not depend on an implicit default that
changes with context. Checked against Tailwind 4.3.5: `ring-2` compiles to
`var(--tw-ring-color, currentcolor)`.
**Verify.**
- audit: `wcag-manual.js#focus-visible`
- manual: [look at the ring against what surrounds it](manual-checks.md#a11y-013)
**Decide.** Nothing: holds as written. (Framework-specific: the same hazard applies to any utility
layer with a context-dependent default.)
**Default.** `components/button.js` sets the `:focus-visible` outline color explicitly.
**Refs.** WCAG 2.4.7, 1.4.11.
**Status.** Stable.

### A11Y-014 · Focus is not hidden behind fixed chrome

**Rule.** A page with fixed or sticky chrome (a bottom bar, frozen table columns, a sticky header)
compensates for the browser's focus scrolling with `scroll-padding` sized to that chrome, so a
focused control never lands completely hidden under it.
**Why.** Focus scrolling brings the focused element into view, and nothing in it knows about fixed
chrome, which is why a focused control can land under a bar. WCAG's Understanding document for 2.4.11
lists "C43: Using CSS scroll-padding to un-obscure content" as a sufficient technique, and failure F110
covers a sticky footer or header that completely hides a focused element.
**Verify.**
- audit: `wcag22-audit.js#focus-not-obscured`
**Decide.** The padding value, which follows the size of your own chrome.
**Default.** None shipped, because the value depends on your chrome.
**Refs.** WCAG 2.4.11, technique C43, failure F110.
**Status.** Stable.

## Color, contrast and links

### A11Y-015 · Color is never the only signal

**Rule.** Anything conveyed by color is also conveyed another way: a word, an icon, a pattern. A
status indicator carries its label as text.
**Why.** Color is invisible to some users and indistinguishable to others.
**Verify.**
- manual: [view in grayscale](manual-checks.md#a11y-015)
**Decide.** Nothing: holds as written.
**Default.** `components/status-pill.js` carries a word, not only a hue.
**Refs.** WCAG 1.4.1.
**Status.** Stable.

### A11Y-016 · A link needs a non-color cue on hover and focus

**Rule.** A link carries a cue other than color on hover and on `:focus-visible`, typically an
underline. Do not hand-write link color utilities at each call site: use one shared definition, so
the color and the cue cannot drift apart.
**Why.** When color is the only thing marking an inline link, WCAG technique G183 asks for 3:1
contrast between the link text and the surrounding text. A brand color that is easy to read on white
can still be nearly identical to the prose around it, so the link is readable but not identifiable.
WCAG 2.2 itself asks nothing about hover or focus here: the non-color cue on hover and focus is this
system's practice (technique C15 is advisory), not a requirement.
**Verify.**
- axe: `link-in-text-block`
- manual: [measure the link against the surrounding text](manual-checks.md#a11y-016)
**Decide.** The cue, and where link weight comes from (it belongs to the context: a table cell
already carries weight, a list of names should not be medium on every line).
**Default.** Underline on hover and on `:focus-visible`, defined once. No link token yet.
**Refs.** WCAG 1.4.1, techniques G183 and G182, C15 (advisory).
**Status.** Beta.
**Evidence.** WCAG 1.4.1 asks that an inline link be distinguishable from the text around it by more than color: a
3:1 contrast difference or another cue. A cue on hover and focus is only advisory technique C15; the Understanding
page does not ask for one. The cue on hover and focus is this system's practice.

### A11Y-017 · A link inside running text has a permanent cue

**Rule.** A link inside a paragraph is underlined (or otherwise marked) at rest, not just on hover.
A link that is its own block (a table cell, a list item, a card row) needs no permanent underline.
**Why.** A reader scanning a paragraph has to recognize a link before pointing at it. A whole
underlined column of links is noise, and there is no adjacent body text to confuse them with.
**Verify.**
- axe: `link-in-text-block`
**Decide.** Nothing: holds as written.
**Default.** Underline at rest for in-prose links.
**Refs.** WCAG 1.4.1.
**Status.** Stable.

### A11Y-018 · Non-text contrast applies to a boundary only when it is the sole signal

**Rule.** WCAG 1.4.11's 3:1 minimum applies to a control's boundary only when that boundary is what
identifies the control. A bare input or checkbox with just a hairline border needs that border at
3:1. An outlined button does not need its border alone to clear it, because its label and padding
already identify it. A filled button has no border requirement. A card or table divider is not a
UI component in the criterion's sense.
**Why.** Over-applying 1.4.11 as "every border needs 3:1" produces false findings against controls
already identifiable another way. Check what is doing the identifying before flagging or clearing a
border.
**Verify.**
- manual: [decide what identifies each control, then measure that part](manual-checks.md#a11y-018)
**Decide.** Nothing: holds as written.
**Default.** n/a.
**Refs.** WCAG 1.4.11.
**Status.** Stable.

## Security

### A11Y-019 · User-supplied URLs are validated and sanitized at render time

**Rule.** A URL a user can supply is validated when written, and guarded again where it is rendered
into an `href`. Accept `http` and `https` only. An unanchored scheme pattern, one that matches a
substring, is not protection: a scheme prefix followed by a decoy defeats it.
**Why.** A `javascript:` URL rendered as a link executes in the session of whoever clicks it, which
is stored XSS. Validate at write time **and** guard at render time, because a row can reach the
database by a path that skipped validation (an import, a console, a restored backup). The render
guard is what protects the reader. A dangerous URL renders as plain text, not nothing, so the
person can still see what the field holds and correct it.
**Verify.**
- audit: `unsafe-link-audit.js#unsafe-scheme` (the rendered half only: it sees the screens it visits, not the write-time validation)
- manual: [static analyzer, and the write-time validation](manual-checks.md#a11y-019)
**Decide.** Which schemes you accept (a mail or phone link is a real case), and where the guard
lives in your stack.
**Default.** `http` and `https` only, with a render-time helper and a write-time validator.
**Refs.** OWASP: Unvalidated Redirects, and XSS Prevention.
**Status.** Stable. This is a security rule, listed here because it governs how links are
rendered.

## Keyboard

### A11Y-020 · Test the keyboard at every layout that behaves differently

**Rule.** Keyboard and focus checks run at every layout where the page behaves differently (a
breakpoint where a sidebar becomes an off-canvas drawer, say), not at one representative width.
**Why.** A defect that exists only in one layout is invisible to a check run exclusively in the
other.
**Verify.**
- audit: `keyboard-audit.js#viewport-width` (a width option; run it once per layout)
**Decide.** Which widths your layouts change at.
**Default.** None shipped, because the breakpoints are yours.
**Refs.** WCAG 2.1.1, 2.4.3.
**Status.** Stable.

### A11Y-021 · Content hidden by moving it off-screen is still in the tab order unless it is `inert`

**Rule.** Content hidden only by a transform (moved off-screen, not removed from layout) is still
present for the keyboard and for assistive technology. Mark the hidden subtree `inert` (or use the
ARIA equivalent), and keep that state in step: set it on close, clear it on open, and recompute it
on resize, because a panel that is a visible column at a wider layout must not stay inert from its
last drawer state.
**Why.** A closed off-canvas panel hidden by a transform leaves every link in it in the tab order, so
a keyboard user tabs through an entire invisible navigation with no indication of where focus went.
Removing the element from layout would fix that but breaks a slide transition. `inert` removes the
subtree from the tab order and the accessibility tree and leaves the transform and the transition
alone.
**Verify.**
- audit: `keyboard-audit.js#inert-aware`
- audit: `keyboard-audit.js#offscreen-focusable`
**Decide.** Nothing: holds as written.
**Default.** n/a.
**Refs.** WCAG 2.1.1, 2.4.3. MDN: an `inert` element and its descendants are removed from the tab order and the accessibility tree.
**Status.** Stable.

### A11Y-022 · An independently scrollable region is reachable by keyboard

**Rule.** A region that scrolls on its own has a tab stop, a name and a role, and shows a visible
focus ring like anything else that takes focus.
**Why.** A scroll region that can be scrolled with a mouse needs a keyboard way in. Whether it has one
without help depends on the browser. Chromium makes a scroller with no focusable content keyboard
focusable by default (Chrome says from version 130; Tab reached one in Chromium 153), and I have not
verified Firefox or Safari. Where a region contains links, those give it an incidental way into the tab
order that masks the region itself not being focusable in a browser that does not do this. Set the tab
stop explicitly (`tabindex="0"`, a name and a role) so it does not depend on the browser.
**Verify.**
- axe: `scrollable-region-focusable`
**Decide.** Nothing: holds as written.
**Default.** n/a.
**Refs.** WCAG 2.1.1.
**Status.** Stable.

### A11Y-023 · A click-only convenience element is not a tab stop

**Rule.** An element that is clickable purely for convenience (a backdrop or scrim that closes an
overlay) is not a control and needs no tab stop, as long as the same action is available through a
real control (Escape, a close button).
**Why.** An unnecessary tab stop on a click-convenience element clutters the tab order for every
keyboard user and helps no one when the pattern already has a proper keyboard path. A scrim is
`aria-hidden`, and the actions it triggers are also on Escape and on a real close button.
**Verify.**
- audit: `keyboard-audit.js#mouse-only` (direct `click` listeners and `onclick`, on any stack; a handler delegated from an ancestor, such as a listener on `document` that inspects `event.target`, is invisible to it)
- manual: [click it, then do the same by keyboard](manual-checks.md#a11y-023)
**Decide.** Nothing: holds as written.
**Default.** `components/modal.js` wraps a native `<dialog>`, which closes on Escape.
**Refs.** WCAG 2.1.1, 2.4.3.
**Status.** Stable.

### A11Y-024 · Never use a positive `tabindex`

**Rule.** No element has a `tabindex` greater than 0.
**Why.** A positive value takes the element out of document order and puts it in front of everything
without one, so tab order stops following the page.
**Verify.**
- audit: `keyboard-audit.js#positive-tabindex`
**Decide.** Nothing: holds as written.
**Default.** n/a.
**Refs.** WCAG 2.4.3, 1.3.2.
**Status.** Stable.

## WCAG 2.2 AA coverage

WCAG 2.2 Level A and AA is **55 success criteria**: 31 at A and 24 at AA. WCAG 2.1 had 50, and 2.2
added six and removed 4.1.1 Parsing. The criteria are WCAG's own. What an adopter fills in is the
**Applicability** column: say whether each applies to your app, with the evidence, and re-justify
every "Not applicable" against your own feature surface instead of copying it.

The six added in 2.2 are marked **new**. A suite built against 2.1 will report zero on them without
ever having looked.

| Criterion | Level | Verified here by | Applicability: record yours |
| --- | --- | --- | --- |
| 1.1.1 Non-text content | A | axe · `tooltip-audit.js` (icon-only controls named) | |
| 1.2.1 to 1.2.5 Media | A/AA | Manual | N/A only if the app has no `<video>` or `<audio>` |
| 1.3.1 Info and relationships | A | axe | |
| 1.3.2 Meaningful sequence | A | A11Y-024 (no positive tabindex) · manual | |
| 1.3.3 Sensory characteristics | A | `copy-audit.js` (no "click the button on the right") · COPY-003 | |
| 1.3.4 Orientation | AA | Manual | N/A if nothing locks orientation |
| 1.3.5 Identify input purpose | AA | `address-audit.js` · `form-validation-audit.js` | |
| 1.4.1 Use of color | A | Design rule A11Y-015 | |
| 1.4.2 Audio control | A | Manual | N/A if no audio |
| 1.4.3 Contrast (minimum) | AA | axe | |
| 1.4.4 Resize text | AA | `wcag-manual.js` (200% zoom) | |
| 1.4.5 Images of text | AA | Manual | N/A if there are none |
| 1.4.10 Reflow | AA | `wcag-manual.js` (320px) · `responsive-audit.js` | |
| 1.4.11 Non-text contrast | AA | A11Y-018 · axe in part | |
| 1.4.12 Text spacing | AA | `wcag-manual.js` (what is clipped only after spacing is applied) | |
| 1.4.13 Content on hover or focus | AA | `tooltip-audit.js` (shown on focus, dismissed by Escape) · hoverable and persistent are manual | |
| 2.1.1 Keyboard | A | `wcag-manual.js` · A11Y-023 (a click-only element) | |
| 2.1.2 No keyboard trap | A | Manual | |
| 2.1.4 Character key shortcuts | A | Manual | N/A if no single-character shortcuts |
| 2.2.1 Timing adjustable | A | Manual | Exempt for limits over 20 hours |
| 2.2.2 Pause, stop, hide | A | Manual | N/A if nothing moves or auto-updates |
| 2.3.1 Three flashes | A | Manual | N/A if nothing flashes |
| 2.4.1 Bypass blocks | A | `wcag-manual.js` · A11Y-002 | |
| 2.4.2 Page titled | A | `wcag-manual.js` · A11Y-004 | |
| 2.4.3 Focus order | A | `keyboard-audit.js` (positive tabindex, off-screen focusable) · order against the layout is manual | |
| 2.4.4 Link purpose (in context) | A | `copy-audit.js` (no "click here") · COPY-001 | |
| 2.4.5 Multiple ways | AA | `wayfinding-audit.js` (every screen is a navigation root or has a breadcrumb) · other ways, such as search, are manual | |
| 2.4.6 Headings and labels | AA | axe (empty headings, labels) · whether they describe their topic is manual (COPY-008, COPY-012) | |
| 2.4.7 Focus visible | AA | `wcag-manual.js` · A11Y-012 | |
| 2.4.11 Focus not obscured (minimum) **new** | AA | `wcag22-audit.js` · A11Y-014 | |
| 2.5.1 Pointer gestures | A | Manual (`wcag22-audit.js`'s drag check covers only an element that is dragged) | |
| 2.5.2 Pointer cancellation | A | Manual | |
| 2.5.3 Label in name | A | `tooltip-audit.js` · A11Y-008 | |
| 2.5.4 Motion actuation | A | Manual | N/A if nothing is operated by motion |
| 2.5.7 Dragging movements **new** | AA | `wcag22-audit.js` | |
| 2.5.8 Target size (minimum) **new** | AA | axe `target-size` · `wcag22-audit.js` | |
| 3.1.1 Language of page | A | `wcag-manual.js` · A11Y-005 | |
| 3.1.2 Language of parts | AA | Manual | N/A if one language per document |
| 3.2.1 On focus | A | Manual | |
| 3.2.2 On input | A | Manual | |
| 3.2.3 Consistent navigation | AA | Manual (`wayfinding-audit.js` checks that a screen can be left, not that navigation repeats in the same order) | |
| 3.2.4 Consistent identification | AA | `icon-audit.js` (one glyph per label) · same function, same label is manual (FND-021) | |
| 3.2.6 Consistent help **new** | A | `wcag22-audit.js` | |
| 3.3.1 Error identification | A | `form-validation-audit.js` | |
| 3.3.2 Labels or instructions | AA | axe · `form-validation-audit.js` | |
| 3.3.3 Error suggestion | AA | `form-validation-audit.js` | |
| 3.3.4 Error prevention | AA | `confirm-audit.js` | |
| 3.3.7 Redundant entry **new** | A | `wcag22-audit.js` | |
| 3.3.8 Accessible authentication **new** | AA | `wcag22-audit.js` (paste not blocked, autocomplete tokens present) | |
| 4.1.2 Name, role, value | A | axe · `tooltip-audit.js#named` · A11Y-009 and A11Y-010 behavior checks | |
| 4.1.3 Status messages | AA | Manual (live regions) | |

4.1.1 Parsing is not listed: WCAG 2.2 removed it.

The audit names are scripts in [`bin/design/`](../bin/design/README.md). Two of them
(`page-audit.rb`, `shell-first-audit.rb`) read Rails source and are not listed above, because an
adopter on another stack cannot run them. The rendered-output audits run against any app through an
adapter.

## How the checks are checked

A suite that reports zero is making a claim about what it looked at. Every check here is tested
with a **positive control** (the page is broken the way the criterion is about, and the check must
report) and a **negative control** (the page is changed in a way that is not a violation, and the
check must stay silent). A check that fires when it should not still fires when it should, so
planting a defect proves only that a check *can* report. A check that examined nothing has not
passed: each check counts what it looked at, and a zero count is a failure.

The full method, and the six ways a check lies (vacuous pass, no baseline, read before settle, order
dependence, fixture assumption, wrong metric), are in the
[`audit-suite`](../plugin/skills/audit-suite/SKILL.md) skill.
