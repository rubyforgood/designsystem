# 0.2.0: release notes and adopter notice (draft)

Drafted 2026-12-16 and refreshed 2026-12-17 (button states, pagination, the pack check). **Nothing here is published or sent.** The version is still 0.1.10, no tag exists, and no app has been told. This
file holds two texts to review and edit: the [release notes](#release-notes) that go on the GitHub release, and the
[notice to adopting apps](#notice-to-adopting-apps) that goes out before the tag, because [GOV-010](../spec/governance.md) says apps are told
before a breaking release ships. The row-by-row ledger the notes draw from is [`unreleased.md`](unreleased.md); each row there names the commit.

Figures below were read from the repository on 2026-12-18 and should be re-read at release time: 133 commits since `v0.1.10`; 294 rules (116
Stable, 113 Beta, 63 Experimental; 210 checked by an audit, 1 on one stack only, 83 by a written manual procedure); 29 components; 58 audit
scripts.

## Before this ships

These are for whoever cuts the release; they are not part of either text.

1. **`spec/` now ships (done 2026-12-16), and CI keeps it so (2026-12-17).** `package.json` `files` gained `spec/`, `docs/architecture/decisions/` and `docs/owner-decisions.md`
   (rules cite the ADRs and the owner decisions). I packed the tree with `npm pack`, extracted it, and checked: 324 `spec/` files are in it,
   `fixture-tests.js` runs from it (the clipped-text fixtures pass 4 of 4), and the package is 3.5 MB packed. Links that still point outside the
   package, from `design.md` and `spec/`: the archive (`archive/human-essentials/design.md`, excluded on purpose), `plugin/skills/` (a separate
   install), `docs/todo.md`, and one story file under `components/patterns/`. They work on GitHub and not from an installed copy. Also,
   `bin/design/spec-lint.py` ships but cannot run from an installed copy, because it checks the rules' `components/*.js` sources, which the
   package leaves out; it is a maintainer tool. `bin/design/package-links-check.js` now runs in `checks.yml`: it packs (dry run) and fails if a link in `design.md` or
   `spec/*.md` names a file the package leaves out, or if its list of known exceptions (the five targets above) goes stale. It was run against a
   package with `spec/` removed and failed, as it should.
2. **Version pins.** `package.json` (`0.1.10`), `README.md` line 111 (the CDN URL) and line 202 (the "current version"). The release
   workflow fails a tag that does not match `package.json`.
3. **CI.** The `checks` run on the commit you tag must be green, including the Firefox and WebKit jobs. At the last look (2026-12-17) `checks` and the Storybook deploy were green on `223a09f`, the first run with the pack check; runs on
   later commits were still going. Read it again on the commit you tag.
4. **Still held for good reasons.** No chapter has had a human cold read ([`cold-read.md`](cold-read.md)); the screen-reader sheet T1 to T7 has
   not been run; nobody has tried the package in a real app ([`trial-in-an-app.md`](trial-in-an-app.md)); Safari and Firefox have been run in
   CI only. The notes below say so. If you would rather wait for any of these, the notes need no change except the "Not verified" section.
5. **Commit hashes in `unreleased.md`** were filled in as each change landed; spot-check a few against `git log` before linking them.

## Release notes

### 0.2.0

The spec is rewritten, the component layer has been through a long round of fixes, and the audit suite has grown. It is a minor release and
**it contains breaking changes** (see [Breaking changes](#breaking-changes)). While the major version is 0, a minor release may break an app
and a patch release never does; pin an exact version.

#### The spec is now chapters of numbered rules

`design.md` was a long document written around one app (Human Essentials). It is now an index, and the content lives in nine chapters under
[`spec/`](../spec/README.md): Accessibility, Foundations, Components, Patterns, Copy, Responsive, Auditing, Adopting and Governance. Every
rule has a stable ID (`A11Y-007`, `CMP-075`), and the same fields: the **Rule** (what holds on any app), the **Why**, how it is **Verified**,
what **you decide**, this system's **Default**, the **Refs**, a **Status** and, where the rule is weak, the **Evidence**.

- **294 rules.** 118 are Stable (a published source or a repeatable measurement supports the whole rule), 113 Beta (a source supports part, or
  it is one product's practice), 63 Experimental (this system's own choice; no source found). The status is on every rule; weigh Experimental
  ones as choices.
- **Sourced in this release.** Of 42 rules that had no published source, 17 were read against one and rewritten to say only what it says,
  and are now Stable (for example A11Y-007, A11Y-011, CMP-012, CMP-034, CMP-039, COPY-008, FND-010); 16 more gained a source or a precedent for
  part of the rule and kept their status. Where a source did not cover part of a rule, that part
  moved to the rule's Default and is labeled as this system's own judgment. Each quoted sentence was checked against the page it came from.
  The other 21 have no direct source; [`todo.md`](todo.md) lists them.
- **Rule IDs are stable and never reused.** A rule that is replaced is marked Retired and names its successor.
- **The Human Essentials-specific `design.md`** and its mockups moved to `archive/human-essentials/`, which is historical and not part of the
  package. If your docs link into old `design.md` section anchors, those anchors are gone; link to the rule ID instead.
- **210 of the 294 rules have an audit** (and 83 a written manual procedure); [`spec/coverage.md`](../spec/coverage.md) says which, and
  [`spec/fixtures/`](../spec/fixtures/) holds the pages that test the audits against known-good and known-bad examples.

#### Breaking changes

Seven components behave differently. Each line says what to change in an app.

| Component | What changed | What an app changes |
| --- | --- | --- |
| `<rfg-callout>` | No live-region role by default. | A callout inserted after the page loads, and meant to be announced, sets `role="status"` or `role="alert"`. `role="none"` still works. |
| `<rfg-error-summary>` | Its messages are links to their fields, and it takes focus (the host passes `autofocus`). | Pass `autofocus` on the host. The list's line height is 1.75 so stacked links meet the 24px target size. |
| `<rfg-segmented-control>` | A radio group (`radiogroup`/`radio`, `aria-checked`, one Tab stop, arrow keys with wrap), where it was `aria-pressed` buttons. | A test or style that looked for `aria-pressed="true"` looks for `aria-checked="true"`. |
| `<rfg-combobox>` | Focusing the text box no longer opens the list. A click, typing or Down Arrow opens it (CMP-075). | A test that focuses the box and then expects the list clicks the box or presses Down Arrow. |
| `<rfg-date-range-picker>` | Renders into light DOM, not a shadow root; the trigger is the secondary small button. | A test or script that reached the trigger or panel through `.shadowRoot` queries the element directly. |
| `<rfg-conditional-reveal>` | Sets no margin on itself (CMP-098). | A host that relied on the old top margin adds its own. |
| `<rfg-table>` | Free text in `.clamp` is limited to three lines with a "Full text" button; the one-line cut is now the opt-in `.clip` class; `.notes` only lets text wrap. | A column that used `.notes` to clip now wraps; add `.clip` where the full text is on the record's own page. |

Two of these follow rules whose status is Beta (CMP-026 for the segmented control, CMP-098 for the conditional reveal's margin); their Evidence
lines say what is weak, and [`unreleased.md`](unreleased.md) explains the choice. An app that prefers `aria-pressed` toggle semantics should read
CMP-026 before it upgrades.

#### Visible changes that are not breaking

An app that already styles its own inputs sees no change from the form-field items: those rules carry no specificity, so any rule the app
writes wins. An app that did not now gets styled inputs.

- **Fields.** `<rfg-field>` gives its control a default look (system typeface, border, radius, focus ring, danger border on error) and keeps the
  control's own `aria-describedby`. A text input and a select are both 34px in every engine we ran; in Safari a wrapped `<select>` was 22px
  and ignored padding. In forced-colors mode the browser's own select is kept.
- **Overlays on small screens (new).** A popover panel is never larger than the screen: it is held to the room on the side it landed on and
  scrolls inside its own box, which also applies to menus and comboboxes. A panel that used to run off the bottom of a 320 by 640 screen no
  longer does. The date range picker's presets and custom range stack below 30rem (the panel was 344px, 32px wider than a 320px screen).
- **Disabled buttons.** A disabled `<rfg-button>` looks the same in every variant: a flat neutral fill, muted text and a hairline border, no hover change. Before, it was the variant's own color at 55% opacity (white text on a faint fill, about 1.8:1), so a disabled danger button still read as red. The label is now 4.35:1. An app that overrides a variant's `.control` colors for its own disabled state sees its override win only if it is more specific than `rfg-button[disabled] .control`.
- **Pagination.** The disabled First, Prev, Next and Last are drawn like a disabled button (a flat neutral fill, label 4.35:1) and no longer faded with opacity (2.88:1 against white).
- **Flash message close button.** It is no longer faded with `opacity: 0.7`. It is a solid `--color-neutral-700` (`--color-neutral-900` on hover), so its focus ring is full strength: 4.6 to 4.7:1 on the four tones, where the faded ring measured 2.75:1.
- **Disabled combobox.** A combobox over a disabled `<select>` is drawn disabled: a flat neutral fill, a muted label (4.35:1), a hairline edge and a not-allowed cursor. It used to look exactly like an enabled field.
- **Disabled form fields.** A disabled input, select or textarea inside `<rfg-field>` is drawn disabled: a flat neutral fill, a muted label (4.35:1), a hairline edge and a not-allowed cursor, at full opacity. The browser's own look was a 30% gray wash with a near-black label (input, textarea) or the enabled look at 0.7 opacity (select). The rule is written with `:where()`, so an app's own rule for disabled inputs still wins.
- **Combobox options.** An option the pointer is over is highlighted, as the keyboard's highlight already was. It had a pointer cursor and no hover look.
- **Tab strip order (fix).** `<rfg-tabs>` drew the selected panel's content above its own tab strip (the strip was rendered after the panels in the document, so it was also read after them). The strip now comes first. An app that had worked around the order, with a margin or a flex `order`, should check it.
- **Placeholders and empty date fields (A11Y-025, new, Beta).** Safari draws a placeholder `rgb(169, 169, 169)`, 2.3:1 on white, and an empty date field as today's date in pale blue, 2.54:1; Chromium's are 4.6:1 and full ink, so an audit that runs in Chromium alone never saw either. Placeholder text in `<rfg-field>` is now neutral-500 (4.76:1). An empty date field's segments are neutral-500, lighter than a chosen date, and the focused segment is brand-700 with white text (the date range picker's two fields included). The same applies to a native date field inside `<rfg-field>`, which keeps a `data-empty` attribute on it as the user types; a script that sets `.value` should dispatch an `input` event. A date input outside `<rfg-field>`, and the other date and time input types, keep the browser's look.
- **Narrow screens.** `<rfg-page-tabs>`, `<rfg-tabs>` and `<rfg-pagination>` wrap their row onto a second line when it does not fit; before, the page scrolled sideways at 320px (436px for the page tabs, 452px for the pagination, 546px for seven panel tabs). The gap between panel tabs is unchanged on one line.
- **Disabled tab, segment and tag input (new).** `<rfg-tab-panel disabled>` draws its tab disabled and keeps it reachable with the arrow keys (as the Authoring Practices ask of tabs); it cannot be selected. A `disabled` segment of the segmented control is skipped by the arrow keys; before, an arrow key could check it with focus unable to follow, changing the value with nothing on screen to show it. `<rfg-tag-input disabled>` takes no typing, drops the remove buttons and leaves its value out of the form. Nothing changes for an app that sets none of these.
- **`ghost_danger` hover.** The label on hover is `--color-danger-text` (4.91:1 on the pink tint), where it was `--color-danger` (3.69:1 on that tint). Rest is unchanged.
- **Danger button hover.** `variant="danger"` is still filled with the danger tone at rest. On hover it goes to the 700 step of that hue (`--color-danger-text`), as primary goes from `brand-600` to `brand-700`, where it used to dim with `filter: brightness(0.92)`. White on the hover fill is about 6:1. `ghost_danger` is unchanged.
- **Filter bar.** Row gap is the field gap (16px, was 12px) and the folded "Filters" trigger is 34px tall (was 40px) to line up with fields.
  A bar whose own controls have another height will see the trigger off center by the difference.
- **Tag input.** A live region announces adds, removals and refusals; a duplicate is refused with "is already added"; pasted text with commas
  becomes separate values; a new `separator` attribute (comma by default) sets how values are joined on submit. Nothing changes for an app
  that does not set it.
- **Date range picker.** An inverted range is still swapped and now says so in a status message.
- **Menu, combobox, popover, modal, table.** Tab closes a menu and moves focus out; the combobox sets `aria-expanded` on the text box and
  closes on Tab; an unlabeled popover and a modal with no heading warn in the console; a table wider than its box scrolls from the keyboard.
- **Stats.** Each `<dt>` comes before its `<dd>`, as the HTML content model requires; the figure is still drawn above its label.
- **Tokens.** New `--color-{success,warning,info,danger}-text` (the 700 step), used by icon tiles, callouts and flash messages so warning icons
  meet 3:1 on their tint. Other token additions are in [`tokens/README.md`](../tokens/README.md).
- **Flash message.** No behavior change; the component's README and stories no longer say WCAG 2.2.1 requires pausing on hover and focus (it
  does not; CMP-012 says what it is).

The complete list, with a commit for each row, is [`unreleased.md`](unreleased.md).

#### Audits

The audit suite grew from the Rails-coupled set into 58 scripts that run against any app through a small adapter. New or reworked:
`clipped-text-audit.js` (RSP-011), `short-viewport-audit.js` (RSP-010) and `overlay-fit-audit.js` (RSP-009) check text cut off with no ellipsis,
fixed chrome eating a short viewport, and overlays that do not fit a small screen; each has fixtures, mutants and a pinned outcome on the
reference app. There is a Storybook behavior check per component (about 1,460 checks, each with a mutant that must be noticed: 222 of them) and a sweep that opens
every overlay at 320 by 640. The behavior checks and the spec fixtures now run in Chromium, Firefox and WebKit in CI. `viewportSize` in ten
audits was passed to Playwright under the wrong option name (`viewport`), so width settings had no effect; that is fixed. If you run the
audits against your app through your own adapter, see [`spec/adopting.md`](../spec/adopting.md).

#### Plugin

The Claude Code plugin is at 0.1.1 (the version was raised in the governance close-out commit, `8b479f0`). Its skills are a separate install; a
release of the package does not update them.

#### Not verified

Said plainly so no one reads more into the release than is there:

- No chapter has had a human cold read. A fresh reader (a subagent) read Auditing, Adopting and Governance; Components, Patterns, Copy,
  Responsive and Accessibility have not been read cold.
- The screen-reader sheet (T1 to T7, [`spec/screen-reader-sheet.md`](../spec/screen-reader-sheet.md)) has not been run, so no rule says a screen
  reader *announces* something. Rules that depend on it say so in their Evidence (CMP-020, CMP-081 among them).
- The package has not been tried in a real app. [`trial-in-an-app.md`](trial-in-an-app.md) is the procedure.
- The new disabled look is measured (4.35:1) and rendered in Chromium, and its CSS has a forced-colors rule (`GrayText`) that has not been run in a
  forced-colors browser. Nobody has judged the disabled, danger and pagination changes by eye in Safari or Firefox, and the same goes for the disabled
  tab, segment, field, combobox and tag input, the close button on a flash message, and the tab strip's new place above its panels.
- Layout was measured at 320 (every story, in CI) and by hand, in Chromium only, at 480, 520, 600, 700, 800 and 1280: no page scrolls sideways, axe finds
  nothing at 600 or 800, and overlays open inside the window. Widths between those, and 200% text zoom, were not read.
- Firefox and WebKit are tested in CI (Playwright's builds), not in Firefox or Safari themselves. On macOS WebKit two behavior checks fail
  (modal focus return, table scroll) that pass on Linux WebKit; they are not component defects we could find.
- Several audits read a page at rest, so a script that clips text later is not seen; `overlay-fit-audit.js` only reaches overlays a click on a
  recognizable control opens.

#### Upgrading

```bash
npm install @rubyforgood/design-system@0.2.0   # pin the exact version
```

Read the [breaking changes](#breaking-changes) table, run your tests, and if you use the audits, re-run them: new audits may report things
the old set did not. To stay put, pin `0.1.10`.

## Notice to adopting apps

*Draft message. Fill the brackets; send to each app's maintainers through the channel you use for them (this file does not know who they are).*

**Subject:** Ruby for Good design system 0.2.0: seven breaking changes, upgrade window opens [date]

Hello [team],

The design system is moving from 0.1.10 to **0.2.0** on [date]. This is a minor release, and under our policy a minor release in the 0.x line
may break an app, so this note goes out first. Until you choose to upgrade, nothing changes for you: pin the exact version
(`@rubyforgood/design-system@0.1.10`) and you stay where you are.

**What breaks.** Seven components behave differently:

1. `<rfg-callout>` no longer has a live-region role by default. If a callout is added after the page loads and should be announced, set
   `role="status"` or `role="alert"`.
2. `<rfg-error-summary>` messages are links to their fields, and it takes focus.
3. `<rfg-segmented-control>` is a radio group (`aria-checked`, arrow keys), not `aria-pressed` buttons.
4. `<rfg-combobox>` does not open on focus; a click, typing or Down Arrow opens it. Tests that focus and then expect the list click the box
   first.
5. `<rfg-date-range-picker>` renders in light DOM, so anything reaching into `.shadowRoot` for it should query the element directly.
6. `<rfg-conditional-reveal>` sets no margin of its own.
7. `<rfg-table>` limits free text in `.clamp` to three lines; `.notes` only wraps, and `.clip` is the opt-in one-line cut.

The release notes have a table with the change to make for each.

**What else you will notice.** Form fields get a default look (any rule you already write for inputs wins), selects are the same height as
inputs in Safari too, popovers and menus no longer run off small screens, and the filter bar's gap and trigger height changed. Buttons look different in three small ways: a disabled button is one flat gray in every
variant, a danger button is a step darker on hover, and a quiet destructive (`ghost_danger`) button's hover label is darker. None of that
should need code, though a screenshot test of those states will change. A disabled combobox or form field is now drawn disabled, a combobox option highlights under the pointer, and the flash message's close button is a solid gray instead of a faded one.

**The spec changed shape.** `design.md` is now an index and the rules live in `spec/` with stable IDs (for example `CMP-075`). If your docs
link to an old `design.md` section, link to the rule ID. Each rule says whether a published source supports it (Stable), partly supports it
(Beta) or it is this system's own choice (Experimental); please read the Experimental ones as choices, not requirements.

**What we have not checked, so you know.** No human has read every chapter cold, the screen-reader checks have not been run, and the package
has not been tried in a real app yet. We would value one app trying it first: [if you are willing, name the app and the date].

**What we need from you.** By [date], tell us either that you will pin 0.1.10 for now or that you will try 0.2.0 and when. If something in
the breaking list affects you and the fix is not obvious, reply here or open an issue at
https://github.com/rubyforgood/designsystem/issues.

[sender]
