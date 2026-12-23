# Unreleased: changes since v0.1.10, held for 0.2.0

A draft of the release notes, written 2026-12-11 from the commits that touched `components/` and `tokens/` since the `v0.1.10` tag. Nothing here is
released: the version bump and the notice to adopting apps are held until the chapters have been read (see [`todo.md`](todo.md)), and the policy for
what a minor release may break is in [`CONTRIBUTING.md`](../CONTRIBUTING.md) and GOV-010. Each row is one change as its commit message states it; read the commit
before publishing a row. The upgrade notes for the breaking ones are in [`components/README.md`](../components/README.md).

## Breaking

| Component | Change | Commit |
| --- | --- | --- |
| `<rfg-callout>` | No live-region role by default. It gave `alert` and `status` roles to every callout, including those already on the page at load, which MDN advises against. Set `role="status"` or `role="alert"` for one inserted after load; `role="none"` still works. | `f6f2d75` |
| `<rfg-error-summary>` | Its messages are links to their fields, and it takes focus: the host passes `autofocus`. The list's line height is 1.75 so stacked links meet the 24px target size. | `61b6266` |
| `<rfg-segmented-control>` | A radio group (`role=radiogroup` and `radio`, `aria-checked`, roving tabindex, arrow keys with wrap), where it was a group of `aria-pressed` buttons. | `37ae161` |
| `<rfg-combobox>` | Focusing the text box no longer opens the list (CMP-075, decided by the owner 2026-12-14). A click on the box, typing, or Down Arrow opens it, so a person tabbing through a form is not covered by a list. A host that relied on focus opening it, or a test that focuses and then expects the list, clicks the box or presses Down Arrow instead. | `1f6d9fd` |
| `<rfg-date-range-picker>` | Renders into light DOM, not a shadow root. Its trigger was drawn as the browser's gray default button, because `<rfg-button>` takes its styles from the document and a shadow root keeps them out; it is now the secondary small button (CMP-083). A test or script that reached the trigger or panel through `.shadowRoot` queries the element itself instead. | `7024ad4` |
| `<rfg-conditional-reveal>` | Sets no margin on itself (CMP-098). A host that relied on the old top margin adds its own. | `5ec9337` |
| `<rfg-table>` | Free text in a `.clamp` element is limited to three lines, with a "Full text" button where it is cut; a one-line ellipsis cut is now the opt-in `.clip` class, and `.notes` only lets text wrap. A column that used `.notes` to clip now wraps. | `e18fbfc` |

**Status of the rules behind two of these.** Two of the breaking rows follow rules whose status in the spec is Beta (see [Statuses](../spec/README.md#statuses)), not Stable: CMP-026 for the segmented control and CMP-098 for
the conditional reveal's margin. For the segmented control, the radio group is the Authoring Practices' one-of-several pattern, but the Authoring Practices do not name segmented controls, and the rule's Evidence records that
some published systems ship `aria-pressed` buttons for a view switch and some keep a single Tab stop per segment. This release takes the radio group, and the rule may change if a second source settles it; an app that
prefers toggle semantics can read the Evidence in [CMP-026](../spec/components.md) before it adapts. CMP-098 rests on two practitioners' posts and no standard, and its Evidence line says so. (Written 2026-12-14.)

## Fixes and additions that change what an adopter sees

| Component | Change | Commit |
| --- | --- | --- |
| `<rfg-button>` | A button with no icon has its label centered (CMP-101). The empty icon slot used to take the gap, so every text-only button had 6px more space before its label than after it. A text-only button is now 6px narrower; a test that asserts a button's width, or a layout that was tuned to the old width, will see it. A button with an icon is unchanged. | `a757c5f` |
| `<rfg-callout>`, `<rfg-flash-message>`, `<rfg-status-pill>` | With no icon, the empty icon slot no longer takes its gap (CMP-101). A callout's text started 27px from its left edge and 16px from its right; a flash message's text started 10px further in than it should; a status pill had 4px extra on its left. Each is now even. A callout, flash message or pill with an icon is unchanged. A test or layout that depends on their old widths will see the difference, and a new "With an icon" callout story shows the slot in use. | `96ef64e` |
| Stories | The form stories (the autosave and form-validation patterns, and the error summary's form) space their fields with `--spacing-field-gap` (CMP-102, new, Experimental); they had 0px between fields. This changes the documentation pages only, not a component: a component still sets no margin (CMP-098), so spacing between your own fields is yours to set, and the token is there for it. | `48ee29e` |
| `<rfg-date-range-picker>` | The custom range's From and To fields are `<rfg-field>`s (CMP-083): a 14px dark label where it was a 12px gray one, and the field default look. The panel's custom column puts the field gap (16px) between its fields, where it was 8px, so the panel is taller. The date control itself is the browser's (36px tall in Chrome). Importing the picker now also imports `field.js`. | `da260e3` |
| `<rfg-popover>` | The panel is never larger than the screen: `max-width` and `max-height` are the screen less 1rem, and the position is sized to the room on the side it landed on (Floating UI's `size`), so a panel taller than that scrolls inside its box and ends at the screen's edge (RSP-009). A panel whose content is wider than the screen scrolls sideways inside it; a panel whose content fits is unchanged. This also applies to `<rfg-menu>` and `<rfg-combobox>`, which use the same panel. | 7820482 |
| `<rfg-date-range-picker>` | Below 30rem wide the presets and the custom range stack, where side by side they made a 344px panel that a 320px screen cut off. Wider screens are unchanged. | 7820482 |
| Stories | A popover story, "Larger than a small screen", for a panel 30rem wide and about 43rem tall. | 7820482 |
| `<rfg-field>` | In Safari a wrapped `<select>` was drawn at the browser's own 22px height, 12px shorter than a text input beside it, and ignored the field's padding. The field now draws the select without the native appearance and draws its arrow itself, in the text color, so a select is 34px in every engine we ran. In forced-colors mode (Windows high contrast) the browser's own select is kept. If your app already styles its selects, nothing changes (the rule has no specificity). | `8406410` |
| `<rfg-field>` | A text input and a select have the same height (34px). The default look gave a select a 33px height and a text input 31px, so the two beside each other did not line up. Both now have a 34px minimum; an app that already styles its inputs is unaffected (the rules have no specificity). | `fa36cb3` |
| `<rfg-filter-bar>` | The gap between its rows of fields is the field gap (`--spacing-field-gap`, 16px), where it was 12px (CMP-102). The folded "Filters" trigger is 34px tall, where it was 40px, to line up with `rfg-field` controls. A bar whose own controls are another height will see the trigger off center by the difference, and the part is not reachable from outside the bar to change it. | `fa36cb3` |
| Stories | The filter bar stories use `<rfg-field>` for their labels and controls, where they used hand-written styles (40px controls, 12px gray labels). The bar looks the same as any other form in the system now. The component is unchanged: a bar still takes any controls, one wrapper element per field. | `fa36cb3` |
| `<rfg-field>` | Gives the control it wraps a default look (CMP-100): the system typeface, a `neutral-500` border, the control radius, a focus ring, and a `danger` border on error. It has no specificity, so any rule your app writes for its inputs wins, and an app that styles its inputs sees no change; an app that did not now sees styled inputs. The hint sets its own typeface. | `30522ed` |
| `<rfg-date-range-picker>` | The preset buttons use the system typeface, not the browser's default. | `30522ed` |
| `<rfg-field>` | Keeps the control's own `aria-describedby` when there is no error, where it deleted it and removed any hint the page had added; adds a `hint` property, listed before the error. | `61b6266` |
| `<rfg-error-summary>` | Its list keeps its indent and bullets under a CSS reset (CMP-099). | `5ec9337` |
| `<rfg-menu>` | Tab closes the menu and moves focus out; it walked down the items and left the menu open. | `a8e63fd` |
| `<rfg-combobox>` | `aria-expanded` is on the text box and not on a div, the list closes on Tab with half-typed text, and an empty listbox has no non-option child. | `32e5597` |
| `<rfg-tag-input>` | A live region announces adds, removals and refusals; a duplicate is refused with "is already added" and not silently; pasted text with commas becomes separate values, because the form submits them joined by commas. | `32e5597` |
| `<rfg-tag-input>` | A `separator` attribute, a comma by default (CMP-082): the values submit joined by it, pasted text splits on it, and a comma is then an ordinary character in a value. Nothing changes for an app that does not set it. | `1f6d9fd` |
| `<rfg-date-range-picker>` | An inverted range is still swapped, and now a status message says so (CMP-086): "The end date was before the start date, so the two were swapped." It clears when the dates are edited again. | `1f6d9fd` |
| `<rfg-popover>` | An unlabeled popover has no name and warns in the console, instead of a placeholder name. | `0e031e1` |
| `<rfg-modal>` | Warns in the console when it has no heading. | `fd81e05` |
| `<rfg-table>` | A table wider than its box can be scrolled from the keyboard: the scroll box is a named stop while it overflows. | `8bc5b56` |
| `<rfg-stats>` | Each `<dt>` comes before its `<dd>`, as the HTML content model requires; the column is reversed in CSS so the figure is still drawn above its label. | `89a9a46` |
| `<rfg-button>` | A disabled button looks the same in every variant: flat neutral fill, muted label (4.35:1), hairline border, no hover change; it was the variant's color at 55% opacity, about 1.8:1. | `e8ecc3c` |
| `<rfg-button>` | `variant="danger"` is a white button with a danger-colored label (6.03:1) and fills with danger on hover and press (4.53:1); it was filled at rest. | `28f077c`, **superseded**: reverted the same day, see the next row |
| `<rfg-pagination>` | A disabled First, Prev, Next or Last is drawn like a disabled button (flat neutral fill, 4.35:1 label) instead of at 60% opacity (2.88:1). | `843f8f7` |
| `<rfg-button>` | `variant="danger"` is still filled at rest; on hover it goes to `--color-danger-text` (the 700 step, 6.03:1), as primary goes from `brand-600` to `brand-700`, instead of `filter: brightness(0.92)`. | `6ece3dd` |
| `<rfg-button>` | A `ghost_danger` button's hover label is `--color-danger-text` (4.91:1 on its tint), not `--color-danger` (3.69:1). | `f765c6e` |
| `<rfg-flash-message>` | The close button is a solid `--color-neutral-700` (`-900` on hover), not faded with `opacity: 0.7`; its focus ring was 2.75:1 and is now 4.6 to 4.7:1. | `259607d` |
| `<rfg-combobox>` | A combobox over a disabled `<select>` is drawn disabled: neutral fill, muted label (4.35:1), hairline edge, not-allowed cursor. It looked like an enabled field. | `259607d` |
| `<rfg-combobox>` | An option the pointer is over is highlighted, as the keyboard's highlight was. It had a pointer cursor and no hover look. | `8a72ad5` |
| `<rfg-field>` | A disabled input, select or textarea is drawn disabled (flat neutral fill, label 4.35:1, not-allowed cursor, full opacity), not the browser's 30% wash or a select at 0.7 opacity. Written in `:where()`, so an app's own rule wins. | `8a72ad5` |
| `<rfg-tabs>` | The tab strip is drawn before the panels. It was rendered after them, so the selected panel's content sat above its own tabs. | `939d3e6` |
| `<rfg-tabs>`, `<rfg-page-tabs>`, `<rfg-pagination>` | The row wraps onto a second line when it does not fit; the page no longer scrolls sideways at 320px. Panel tabs: the gap on one line is unchanged (1.25rem, from a 0.25rem gap plus a 1rem margin). | `939d3e6` |
| `<rfg-tabs>` | `<rfg-tab-panel disabled>` draws a disabled tab: reachable with the arrow keys, never selected, neutral fill and muted label (4.35:1). New. | `f1cf61d` |
| `<rfg-segmented-control>` | A `disabled` segment is skipped by the arrow keys and cannot be checked; before, an arrow key could check it with focus unable to follow. Drawn muted, with a not-allowed cursor. | `f1cf61d` |
| `<rfg-tag-input>` | A `disabled` attribute (and a disabled `<fieldset>`) disables it: no typing, no remove buttons, value left out of the form, drawn disabled. New. | `f1cf61d` |
| `<rfg-field>` | Placeholder text on an input or textarea is neutral-500 at full opacity (A11Y-025, new, Beta); it was the browser's own: Safari's is 2.3:1 on white. It is `:where()`, so an app's own `::placeholder` rule wins. | `c591b34` |
| `<rfg-field>`, `<rfg-date-range-picker>` | An empty `<input type="date">` in a field (the picker's two included) has neutral-500 segments and the focused segment brand-700 with white text (A11Y-025); in Safari an empty field was today's date in pale blue, 2.54:1, and in Chromium `mm/dd/yyyy` in full ink. The field puts a `data-empty` attribute on the control while it has no value, and keeps it as the user types; a script that sets `.value` should dispatch `input`. Other date and time input types are unchanged. | `461aa95` |
| `<rfg-error-summary>` | The box is a 6% danger tint with a 30% danger border, like a danger callout; it was a full-strength red 1px stroke that looked like another invalid field. The icon keeps the saturated red. | `9ebb4d1` |
| `<rfg-field>` | The empty look of A11Y-025 also covers `datetime-local`, `time` and `month` inputs (neutral-500 segments while empty, brand-700 focused segment), and the am/pm segment in WebKit (`-webkit-datetime-edit-meridiem-field`). `week` is not covered. | `0583de2` |
| Docs | The text Storybook shows for every component is plain language: each component's description says what it is and how it behaves, without spec section names, and the `no-portal` setting on `<rfg-popover>` says when to set it. No behavior changed. | `7a37dee` |
| Docs | Copy review of the Storybook examples: the two "Submit" buttons are now "Create project" and "Save", a field error says what to enter instead of "can't be blank", the danger callout's body matches its heading, the flash messages read cleanly, and story names are sentence case. No behavior changed. | `bcaa5f8` |
| Docs | The copy audit now runs against every Storybook story in CI: it reads the rendered words (including text a component draws inside its shadow root) and checks error messages for framework-default wording (COPY-018). It found one sample sentence with no sender, now reworded. No component behavior changed. | `6aeaf2f` |
| Tokens | New `--color-{success,warning,info,danger}-text` (the 700 step); `icon-tile`, `callout` and `flash-message` color their icons with them, so warning icons meet 3:1 on their tint. | `93e3b1c` |
| `<rfg-flash-message>` | No behavior change: the claim that WCAG 2.2.1 requires pausing on hover and focus was wrong and is corrected in the component, its README and its stories. | `6b588cb` |

## Not in the package

Audits, fixtures, the spec chapters and the Storybook site changed a great deal in the same period; the audits are not part of the component API. The `viewportSize`
option that ten audits passed to Playwright was ignored (the option is `viewport`), so their width settings had no effect; that is fixed in `0a4e7da`.
