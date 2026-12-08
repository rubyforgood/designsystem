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
