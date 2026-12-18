# Responsive behavior

How a page behaves as the window narrows, and what has to hold at every width. The rules about keyboard and focus at each
layout are in [Accessibility](accessibility.md) ([A11Y-020](accessibility.md#a11y-020--test-the-keyboard-at-every-layout-that-behaves-differently),
[A11Y-021](accessibility.md#a11y-021--content-hidden-by-moving-it-off-screen-is-still-in-the-tab-order-unless-it-is-inert) and
[A11Y-022](accessibility.md#a11y-022--an-independently-scrollable-region-is-reachable-by-keyboard)); a popover that stays inside the viewport is
[CMP-044](components.md#cmp-044--a-popover-stays-inside-the-viewport). The breakpoints themselves are the adopter's: nothing here
names a pixel width except where a standard does.

### RSP-001 · Test at the widths where a layout switches, and at 320

**Rule.** A responsive layout is checked at 320 CSS pixels, and at one width just below and one just above each of its
breakpoints.
**Why.** WCAG 1.4.10 (Reflow) asks for "Vertical scrolling content at a width equivalent to 320 CSS pixels", and notes that "320 CSS
pixels is equivalent to a starting viewport width of 1280 CSS pixels wide at 400% zoom", so 320 is the width the standard defines, not
a conservative extra. A layout that breaks usually breaks at the switch, where two layouts meet, and not in the middle of a
range, so a width in the middle of each range tells little.
**Verify.**
- manual: [procedure](manual-checks.md#rsp-001)
**Decide.** The breakpoints, and so the widths.
**Default.** 320, and one width either side of each breakpoint (for Tailwind's: 639 and 641, 767 and 769, 1023 and 1025).
**Refs.** [WCAG 2.2, Understanding 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html).
**Status.** Beta.
**Evidence.** The 320 half is the standard's. "Breaks at the switch" is one app's experience, and the widths either side are the
rule of thumb that follows from it; no source was read for it. The audits that take a width (`reflow-audit.js`, `target-size-audit.js`)
default to 320 and to 1280 and 375, and accept a list.

### RSP-002 · The page never scrolls sideways at 320 pixels

**Rule.** At a viewport 320 CSS pixels wide, the page does not scroll horizontally: a sideways swipe does not move it.
**Why.** WCAG 1.4.10 asks that content be presented "without loss of information or functionality" without scrolling in two
dimensions, "Except for parts of the content which require two-dimensional layout for usage or meaning". A person at 400% zoom or on a
phone who has to scroll sideways along each line cannot read it as a column.
**Verify.**
- audit: `reflow-audit.js#reflow-page-scroll`
- audit: `bin/design/adapters/storybook/behavior-checks/reflow-sweep.js#page-no-sideways-scroll`
**Decide.** Nothing: holds as written.
**Default.** The page layout is the adopter's. The components that draw a row of links or tabs (`<rfg-page-tabs>`, `<rfg-tabs>`, `<rfg-pagination>`) wrap it onto a second line when it does not fit, and the Storybook sweep reads every story at 320.
**Refs.** [WCAG 2.2, Understanding 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html).
**Status.** Stable.
**Evidence.** The audit does what a person does, a sideways wheel gesture, and reads `scrollX`. Other measures answer a different
question, each measured in one app: the root's `scrollWidth` counts clipped content nobody can reach, the body's stays at the viewport
width even when the page scrolls, and `window.scrollTo(9999, 0)` goes past an `overflow-x: clip` that a gesture cannot. It does not
check the 256 pixel height for content that scrolls horizontally, or 400% zoom itself; at 320 wide it asks what that zoom asks.

### RSP-003 · What is wider than the viewport sits in a container that scrolls

**Rule.** At 320 CSS pixels, an element that ends past the right edge of the viewport sits inside its own scroll container (a data
table in one) and is not simply cut off. The exception is for content that needs two-dimensional layout, and covers the element and
not the page.
**Why.** WCAG 1.4.10's note lists "data tables (not individual cells)" among the content that "requires two-dimensional layout"; the
exception is the table, which scrolls in its own container, and not the page around it. A page whose root clips (`overflow-x: clip`)
cannot be swiped sideways, passes the check above, and has lost everything past the edge.
**Verify.**
- audit: `reflow-audit.js#reflow-content-cut-off`
**Decide.** Which elements need two-dimensional layout.
**Default.** A wrapper with `overflow-x: auto` around the table, which is also a keyboard-reachable region when it has a tab stop
([A11Y-022](accessibility.md#a11y-022--an-independently-scrollable-region-is-reachable-by-keyboard)).
**Refs.** [WCAG 2.2, Understanding 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html).
**Status.** Beta.
**Evidence.** The audit lists elements whose right edge is past the viewport and that have no ancestor with an overflow of `auto`,
`scroll`, `hidden` or `clip`; fixed and sticky elements and `inert` or `hidden` subtrees are skipped, as placed on purpose. An
element inside a `hidden` or `clip` ancestor is not reported, so content clipped by such a wrapper is not found by this check. One
app found a nested scroller inside a correctly clipped ancestor still made the root scrollable, and that only constraining the root's
own overflow was reliable; that is one app's observation and is not tested here.

### RSP-004 · A target is 24 pixels square, or has the room the criterion allows

**Rule.** A control that a pointer activates is at least 24 by 24 CSS pixels, unless it is in a sentence, has the spacing around it
the criterion defines, is the same function as another control on the page that is large enough, is sized by the browser and not
changed by the page, or the size is essential.
**Why.** WCAG 2.5.8: "The size of the target for pointer inputs is at least 24 by 24 CSS pixels, except when:", and the exceptions
include "The target is in a sentence or its size is otherwise constrained by the line-height of non-target text", and the spacing one,
measured by "drawing an imaginary 24 CSS pixel diameter circle over the undersized target, centered on the target's bounding box". A
check that ignores the exceptions reports links in sentences and labeled checkboxes as defects, and one that reports hundreds of non-defects
is ignored.
**Verify.**
- audit: `target-size-audit.js#target-size-minimum`
- axe: `target-size`
**Decide.** Nothing: holds as written.
**Default.** 24 as the floor; controls in this system's components are 28 or larger (the remove button of a chip is 24).
**Refs.** [WCAG 2.2, Understanding 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html).
**Status.** Stable.
**Evidence.** The audit applies the inline, spacing and label exceptions and not the equivalent-control, user-agent and essential
ones; those are for a person to claim, so a finding may be a control that qualifies for one of them. That a control and its `<label>`
are one target is this system's reading, since activating the label activates the control; the criterion does not say so. An
ancestor that encloses a target is not a neighbor for the spacing test. axe's `target-size` rule covers the same criterion and `wcag-audit.js`
runs it (it is tagged `wcag22aa`, one of the extra tags); the two are independent measures of the same thing.

### RSP-005 · A control made for touch is 44 pixels square

**Rule.** A control that exists for touch (one shown only on a touch device, or a primary action on a phone layout) is at least 44 by
44 CSS pixels.
**Why.** WCAG 2.5.5 (Target Size, Enhanced, Level AAA): "The size of the target for pointer inputs is at least 44 by 44 CSS pixels
except when:". The 24 pixel floor of 2.5.8 is the legal minimum, and a control a thumb is meant to hit has no reason to stop at it.
**Verify.**
- manual: [procedure](manual-checks.md#rsp-005)
**Decide.** Which controls are touch-primary.
**Default.** 44 by 44 for those.
**Refs.** [WCAG 2.2, Understanding 2.5.5](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html).
**Status.** Experimental.
**Evidence.** 2.5.5 is AAA and applies to all targets; this system asks it only of controls made for touch. Which controls those
are is a judgment, so no audit checks it.

### RSP-006 · A component that can sit anywhere sizes against its container

**Rule.** A component that can render inside a card, a column, a modal or a table cell sizes itself against its own container (a
container query), not the viewport (a media query). Viewport breakpoints are for the page's own layout, the shell and the overall grid.
**Why.** MDN: "Container queries are an alternative to media queries, which apply styles to elements based on viewport size", and
they apply styles on the container's size. A component placed in a two-column layout or a sidebar is narrower than the window, and a
media query cannot see that. One exception is real: `container-type: inline-size` applies "layout, style, and inline-size
containment", and layout containment creates "A new containing block (for the descendants whose position property is `absolute` or
`fixed`)", so a descendant that is `position: fixed` to escape its ancestors (a row-action menu out of its card) stops escaping. Check
for one before putting a container on anything that holds such a descendant.
**Verify.**
- manual: [procedure](manual-checks.md#rsp-006)
**Decide.** Which components are container-sized; the rest follow the page.
**Default.** `@container` for a component that is reused in more than one place, `@media` for the shell.
**Refs.** [MDN, Container queries](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Containment/Container_queries); [MDN, contain](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/contain).
**Status.** Beta.
**Evidence.** The two MDN statements are read. That a component built and tested at page level breaks when put somewhere narrower is
one app's report (several of its projects), and a table that stacks by a media query for the fixed-position reason is its measured
case; no published source says it. This system's own components size to the viewport in places (the table, the filter bar); that
has not been audited against this rule.

### RSP-007 · The number of layout tiers follows how often the content's shape changes

**Rule.** A page has as many layouts as its content changes shape, which can be one: a sidebar that becomes a drawer is one
breakpoint, not the framework's default five.
**Why.** A breakpoint that corresponds to no change in layout is a place for two versions of a component to drift apart for no
benefit, and each tier is another layout to keep in step and to test (RSP-001).
**Verify.**
- manual: [procedure](manual-checks.md#rsp-007)
**Decide.** The number and the widths.
**Default.** The breakpoints the framework ships, until a layout needs fewer.
**Refs.** None.
**Status.** Experimental.
**Evidence.** Reasoning, and one app's design, where one reshaping was one breakpoint. No source was read.

### RSP-008 · An accessibility scan runs at every layout that renders different content

**Rule.** An automated accessibility scan is run at each layout that renders content the others do not (a card list standing in for
a table below a breakpoint), not once at a desktop width.
**Why.** Content hidden by a responsive style is not in the rendered DOM that the scanner evaluates at the width where it is hidden,
so a scan at one width is not unlikely to see the other's content, it cannot. A clean desktop result says nothing about a view that
exists only on a phone.
**Verify.**
- audit: `wcag-audit.js#viewport-width`
**Decide.** The widths, one in each layout.
**Default.** Run `wcag-audit.js` with `WIDTH=` for each layout (default 1280).
**Refs.** [A11Y-020](accessibility.md#a11y-020--test-the-keyboard-at-every-layout-that-behaves-differently), the same rule for the keyboard.
**Status.** Beta.
**Evidence.** Measured in a fixture: an image with no alternative text that exists only at 600 pixels and below is reported at 400 and not
at 1280. `display: none` removes an element from the accessibility tree, and axe's rules skip it; that is reasoning from how axe
works and was not read in its documentation. The audit takes the width; running it at each layout is the adopter's step.

### RSP-009 · An overlay fits and works at 320 by 640

**Rule.** Every dialog and popover is opened at 320 by 640 CSS pixels as well as at a desktop size, and at the small size it fits
inside the viewport and its controls can be reached.
**Why.** An overlay that fits on a desktop says nothing about a phone, where a panel set in rem or a fixed width runs out of room. A
control past the edge of a modal that cannot scroll cannot be used (WCAG 1.4.10: "without loss of information or functionality").
**Verify.**
- audit: `bin/design/overlay-fit-audit.js#overlay-fits-side`
- audit: `bin/design/overlay-fit-audit.js#overlay-fits-top`
- audit: `bin/design/overlay-fit-audit.js#overlay-fits-bottom`
- audit: `bin/design/overlay-fit-audit.js#overlay-controls-reachable`
- audit: `bin/design/adapters/storybook/behavior-checks/overlay-fit-sweep.js#overlay-fits-screen`
- manual: [procedure](manual-checks.md#rsp-009)
**Decide.** Nothing: holds as written.
**Default.** `<rfg-popover>` holds its panel to the room on the screen and scrolls it inside its box, and `<rfg-date-range-picker>` stacks its two columns below 30rem; `<rfg-modal>` keeps the browser's own limit on a dialog's size and passes the sweep.
**Refs.** [CMP-044](components.md#cmp-044--a-popover-stays-inside-the-viewport) for the popover on its own.
**Status.** Experimental.
**Evidence.** One app's audit opened overlays at two sizes and found a 26rem panel did not fit; the audit was Rails-coupled and is now
`overlay-fit-audit.js`, which finds the controls that open things (`aria-haspopup`, `aria-controls` with `aria-expanded`, `popovertarget`,
`commandfor`, or a selector the adapter adds) and reports a panel past an edge or a control past its panel's edge with nothing that scrolls
to it; fixtures cover a dialog too wide, a dialog centered and too tall, a dialog whose fixed height cuts a button off, a popover too wide,
and the look-alikes (a panel that scrolls inside a box that fits, a hidden menu, an always-visible listbox). It reaches only overlays a
click on such a control opens. The 640 height is this system's, not the standard's. The sweep opens every story of the modal, popover,
menu, date range picker and combobox at 320 by 640, and its first run found the date range picker's panel 344px wide and a tall popover
running below the screen, both fixed.

### RSP-010 · Fixed chrome leaves most of a short viewport to the content

**Rule.** At a short viewport (a phone in landscape, 740 by 360), a header, a toolbar and any sticky bar together cover less than half
of the viewport's height.
**Why.** A fixed header and a sticky bar that are fine at 900 pixels tall leave a few lines of content at 360, which a person must
scroll to read; WCAG 1.4.10 asks for horizontally scrolling content to work at a height equivalent to 256 CSS pixels.
**Verify.**
- audit: `bin/design/short-viewport-audit.js#short-viewport-chrome`
- manual: [procedure](manual-checks.md#rsp-010)
**Decide.** Whether chrome collapses or scrolls away on a short viewport.
**Default.** Chrome that is not fixed below a height.
**Refs.** [WCAG 2.2, Understanding 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html).
**Status.** Experimental.
**Evidence.** "Half" and 740 by 360 are one app's thresholds, from an audit that measures the union of fixed and sticky bands (so
overlapping bars are not counted twice); the audit is now `short-viewport-audit.js`, with the viewport and the share as adapter
settings, and fixtures for fixed bars, sticky bars, and the look-alikes that cover no height (overlapping bars, a frozen column, a
drawer slid out of view). It does not check that the page's own content can be read past the chrome, and it reads the page at rest.
The 256 height is the standard's, for content that scrolls horizontally, and is the nearest source.

### RSP-011 · Text is not cut off with no way to read the rest

**Rule.** Text clipped by its container (`overflow: hidden`) either ends in an ellipsis that says it is cut and offers the full text,
or is not clipped. Silent clipping is the failure.
**Why.** WCAG 1.4.10 asks that content be presented "without loss of information or functionality". A label cut off at a column's
edge, with no ellipsis and no scrollbar, is unreachable and gives no sign that anything is missing. A deliberate ellipsis (a row's title)
says so.
**Verify.**
- audit: `bin/design/clipped-text-audit.js#clipped-text-says-so`
- manual: [procedure](manual-checks.md#rsp-011)
**Decide.** Where truncation is allowed, and how the full text is reached ([CMP-091](components.md#cmp-091--a-date-stays-on-one-line-and-long-free-text-is-limited-in-height)).
**Default.** An ellipsis with a tooltip or a Full text control, never a bare clip.
**Refs.** [WCAG 2.2, Understanding 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html).
**Status.** Beta.
**Evidence.** The criterion's sentence was read. The audit reports a box that clips its own overflow with text drawn past
the edge and neither an ellipsis nor a line clamp; it does not check that the full text can be reached (a tooltip, a title, a
control that expands), which stays the manual procedure. One app's earlier audit looked only at a leaf element inside a parent
that clips; this one asks every clipping box where its text is drawn, with fixtures for a cut sideways, a cut downward, a cut by an
ancestor, and for the look-alikes that are not cuts (an ellipsis, a line clamp, a box that fits, a collapsed panel, text for a
screen reader alone). It reads the page at rest, so text clipped only after a script runs, or a carousel's off-screen slide, is not read.

### RSP-012 · A navigation that collapses can be opened, and closed it is out of the tab order

**Rule.** Below the width where the navigation collapses (to a drawer or a menu), the control that opens it is present, visible and named,
and the closed navigation is not reachable by keyboard or screen reader.
**Why.** A navigation whose opener is hidden at a width leaves the person with no way to the other pages. The second half is
[A11Y-021](accessibility.md#a11y-021--content-hidden-by-moving-it-off-screen-is-still-in-the-tab-order-unless-it-is-inert).
**Verify.**
- manual: [procedure](manual-checks.md#rsp-012)
**Decide.** The collapse width and the opener's look.
**Default.** A button named "Open navigation" that is shown only where the navigation is collapsed.
**Refs.** None.
**Status.** Experimental.
**Evidence.** One app's audit found a width at which the opener was missing from a layout with a sidebar. No source was read.
