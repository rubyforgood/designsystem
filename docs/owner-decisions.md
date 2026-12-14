# Decisions only the owner can make

**Decided 2026-12-14: the owner took every recommendation below.** CMP-086 swaps and says so, CMP-082 gains a `separator` attribute, CMP-075 no longer opens on focus (all three changed in the components and their checks), and
CMP-023, CMP-043, CMP-080, FND-017 and COPY-016 are kept as written. Each rule's Decide field records it. What follows is the brief as it was put to the owner.

Eight rules carry a choice that evidence does not settle. Each is open in `docs/todo.md`, and each rule's Decide field says so (GOV-014). This page gives, for each: the question, the
options, and what I would choose and why. The recommendations are one reviewer's judgment, marked as such; where a published source was read, it is named, and where none was, it says so.
Written 2026-12-12.

A change to a component (CMP-082, 086, 043, 075, 080) also means running the full component audit set before it is pushed: the behavior audit, `wcag-audit.js`, `keyboard-audit.js` and every
mutant.

## CMP-086 · An inverted date range is swapped silently

- **Question.** When the end date is before the start date, the picker swaps them. Nothing tells the person the dates moved.
- **Options.** (a) Keep the silent swap. (b) Swap, and say so: a visible message and a status announcement. (c) Do not swap; show an error and let the person fix it.
- **Evidence.** GOV.UK's Date input guidance, read, calls for an error message here (c). No source was read that supports a silent swap, which is why the rule is Experimental.
- **Recommendation: (b).** It keeps the saved effort the rule is after and removes the part the rule's own Why cannot defend, a change nobody is told about. If the owner prefers to follow GOV.UK, (c).
- **Cost.** One component change and an update to the `drp-swap` behavior check.

## CMP-023 · The card's surface is not available without its structure

- **Question.** The rule says to offer the card's surface (background, border, radius, elevation) alone. `<rfg-card>` renders a header and footer only when given content, so its nearest thing
  is a card with no `heading`, `subtitle` or `actions` (the `SurfaceOnly` story), and no separate primitive exists.
- **Options.** (a) Ship a surface-only primitive, and name it. (b) Keep the rule and the story, and state in the Default that the story is the answer. (c) Soften the rule.
- **Evidence.** No published source; the argument is about copied utility classes drifting.
- **Recommendation: (b) for now.** Build (a) when an adopting team is seen copying the surface classes, which is the problem the rule names; until then the rule is accurate and the Default already says what exists.
- **Cost.** (b) is documentation only. (a) is a new component, its story, a behavior-check file and a row in the catalog.

## CMP-082 · Tag input values submit as one comma-separated field

- **Question.** The comma is the separator the app this was extracted from used. A server that expects another cannot change it: `tag-input.js` has no `separator` attribute.
- **Options.** (a) Add a `separator` attribute, default `,`. (b) Leave the comma, and say in the Default that a server must split on it.
- **Evidence.** A compatibility choice, not a published convention.
- **Recommendation: (a).** It is backward compatible, and without it the Decide field names a choice the component cannot make.
- **Cost.** A small component change, a story and a `tag-form` check for a second separator.

## CMP-043 · Opening a popover moves focus into it

- **Question.** `<rfg-popover>` moves focus to the first focusable element in its panel.
- **Options.** (a) Keep. (b) Leave focus on the trigger and let the person Tab into the panel.
- **Evidence.** The WAI-ARIA Authoring Practices dialog pattern moves focus into a modal dialog. MDN's page on the Popover API, read, says the keyboard order is updated so the popover is next in sequence, and does not describe focus moving. Practice for non-modal panels is split; that is stated in the rule.
- **Recommendation: (a).** A person who opens a panel to use what is in it should not have to find it; menu and combobox already override it. This is the component's choice and the rule already records the platform's.
- **Cost.** None to keep.

## CMP-075 · A combobox opens its list on focus

- **Question.** Focusing the box opens the list, which covers what is below it for a person tabbing through a form.
- **Options.** (a) Keep, opening on focus. (b) Open on typing, on Down Arrow, and on a click.
- **Evidence.** The Authoring Practices combobox pattern does not say it should open on focus. I did not survey other systems.
- **Recommendation: (b).** The rule's own Why names the cost, and opening on a click or a key keeps the list one action away.
- **Cost.** A component change, and the behavior check in `combobox.js` that asserts focusing the textbox opens the listbox, which would be inverted; the checks that focus and then press Down Arrow still open it.

## CMP-080 · A tag input's Backspace removes the last chip at once

- **Question.** Backspace in the empty box removes the last chip immediately, where other tag inputs are described as marking it first.
- **Options.** (a) Keep, removing at once. (b) Two steps: the first Backspace marks the chip, the second removes it.
- **Evidence.** Convention only. React Aria's TagGroup documentation, read, names no keys for removal, so there is no source for either.
- **Recommendation: (a).** Every chip also has a remove button, and a removed chip is quick to add back. (b) is the safer choice if a person typing might press Backspace by habit on an empty box.
- **Cost.** None to keep; (b) is a component change and an update to the `tag-remove` check.

## FND-017 · Icon-only controls belong to repeated sets

- **Question.** An icon-only control is allowed for an action repeated on each row, where the row supplies context. A single, one-off action gets a visible word.
- **Options.** (a) Keep the exception. (b) Drop it: every action gets a visible label. (c) Keep it, and require a visible label on hover or focus.
- **Evidence.** Nielsen Norman Group's Icon Usability, read, says to always include a visible text label and names no exception for repeated actions. The exception is this system's choice.
- **Recommendation: (a).** It matters only for dense tables. Whatever is chosen, an accessible name stays required (A11Y rules); this decision is about a visible label.
- **Cost.** None to keep; (b) touches every row action in the components and stories.

## COPY-016 · Every claim about behavior is checked against the implementation

- **Question.** Whether this belongs in the spec as a rule, or in the Adopting chapter as process guidance.
- **Options.** (a) Keep it in the Copy chapter. (b) Move it to Adopting. (c) Drop it.
- **Evidence.** No published guide states it; it is review practice. Its status is now Beta (it was Stable, which GOV-002 does not allow for a rule without a source).
- **Recommendation: (a).** It is a rule about what a sentence may say, and its manual procedure already exists. Moving it would retire its ID (GOV-001) and issue a new one.
- **Cost.** None to keep.
