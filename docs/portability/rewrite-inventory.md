# Rewrite inventory: archived `design.md` to the generic spec

Phase 2 of [ADR 17](../architecture/decisions/0017-archive-the-human-essentials-docs.md). Every
section of the archived spec ([`archive/human-essentials/design.md`](../../archive/human-essentials/design.md))
is assigned a chapter in the generic spec and one disposition. This is the provenance map: each rule
in `spec/` traces back to a row here, or says it is new.

**Dispositions.** *keep*: holds as written, moves with light edits. *generalize*: the rule holds,
the examples, measurements, helper names and domain nouns are replaced. *slot*: a value the adopter
decides, with a shipped default from `tokens/` or `components/`. *drop to archive*: specific to one
application or stack, stays in the archive only.

**Measured, not recalled.** The line counts and tag counts below were computed from the archived
file's headings on 2026-12-08 by counting `**Portable` and `**Local` markers inside each section.
A section's tags are a rough guide, not a rule count: the rule-level pass happens as each chapter is
written, and `docs/portability/design-md-tagging.md` has the earlier approximate rule counts.

## Totals by target chapter

Leaf sections only (a parent heading's lines are not counted twice).

| Chapter | Sections | Archived lines | Status |
| --- | --- | --- | --- |
| Accessibility | 2 | 307 | Pilot written (24 rules): [spec/accessibility.md](../../spec/accessibility.md) |
| Foundations | 5 | 296 | Written (22 rules): [spec/foundations.md](../../spec/foundations.md) |
| Components | 23 | 2634 | In progress (Button, Status pill, Callout, Flash message, Empty state, Stats, Numbered step, Icon tile, Avatar, Card, Page header, Tabs, Segmented control, Breadcrumbs, Pagination, Modal, Popover, Tooltip, Menu, Disclosure, Conditional reveal, Field, Error summary, Combobox, Tag input, Date range picker, Table, Filter bar, Components in a page: 99 rules): [spec/components.md](../../spec/components.md) |
| Patterns | 20 | 2173 | In progress (Forms and validation, Form structure, Form inputs, Saving, Page actions, Row actions, Tables: paging, export and sorting, Tables: selection and pinned columns, Filtering in place, Navigation and app shell, Page composition: 70 rules): [spec/patterns.md](../../spec/patterns.md) |
| Copy | 2 | 113 | Written (17 rules): [spec/copy.md](../../spec/copy.md) |
| Responsive | 4 | 66 | In progress (Reflow, Target size, Containers, Layout tiers, Scans per layout, Overlays, Short viewports, Clipped text, Collapsed navigation: 12 rules): [spec/responsive.md](../../spec/responsive.md) |
| Auditing | 2 | 64 | In progress (13 rules): [spec/auditing.md](../../spec/auditing.md) |
| Adopting | 1 | 12 | In progress (14 rules): [spec/adopting.md](../../spec/adopting.md) |
| Governance | 0 | 0 | In progress (14 rules): [spec/governance.md](../../spec/governance.md); new, not carried from a section |
| Archived only (dropped) | 10 | 283 | Not carried forward |
| **All** | **69** | **5948** | |

Of 5948 archived lines in leaf sections, 283 (5%) are dropped outright as specific to one app or stack. That understates the cut. Most "generalize" sections are mostly measurements, examples and helper names (see the `Local` column), and those shrink substantially when generalized, so the generic spec will be considerably shorter than the archived one. Do not read the dropped share as the share of text that survives.

## Section map

`Port.` and `Local` are counts of `**Portable` and `**Local` markers inside the section (including subsections).

| Archived section | Lines | Port. | Local | Chapter | Disposition | Note |
| --- | --- | --- | --- | --- | --- | --- |
| What this app is, and what the UI has to do | 19 | 0 | 0 | Archived only (dropped) | drop to archive | one app's domain description |
| Status | 22 | 0 | 0 | Archived only (dropped) | drop to archive | state of one migration; replaced by the repo README and changelog |
| &nbsp;&nbsp;Typography | 35 | 4 | 3 | Foundations | generalize | type roles and semantics kept; sizes become tokens with a shipped default |
| &nbsp;&nbsp;Sentence case | 57 | 4 | 6 | Copy | generalize | the rule is portable; the enforcement is stack-specific |
| &nbsp;&nbsp;Color | 55 | 5 | 4 | Foundations | generalize | never-color-alone kept; palette becomes tokens |
| &nbsp;&nbsp;Spacing, radius, elevation | 23 | 2 | 1 | Foundations | slot | each value is a slot with a token default |
| &nbsp;&nbsp;A value is not a style | 43 | 1 | 1 | Foundations | keep | no inline style except custom properties; stack-neutral |
| &nbsp;&nbsp;Address fields | 102 | 5 | 3 | Patterns | generalize | autocomplete tokens and 1.3.5 kept; the app's own fields dropped |
| &nbsp;&nbsp;Iconography | 140 | 11 | 5 | Foundations | generalize | one glyph one meaning, named icons; the lexicon is a slot |
| &nbsp;&nbsp;Accessibility | 261 | 16 | 7 | Accessibility | keep | DONE in the pilot: A11Y-001 to A11Y-024 and the coverage table |
| &nbsp;&nbsp;Buttons | 37 | 2 | 2 | Components | generalize | variant and size axes kept; helper names dropped |
| &nbsp;&nbsp;Row actions | 848 | 3 | 0 | Components | generalize | collapse rule and tooltip contract kept; measurements are slots |
| &nbsp;&nbsp;Filters | 514 | 1 | 0 | Patterns | generalize | debounce, no Apply, live region kept; grid widths are slots |
| &nbsp;&nbsp;Stats | 60 | 5 | 4 | Components | generalize |  |
| &nbsp;&nbsp;Numbered steps | 14 | 2 | 2 | Components | generalize |  |
| &nbsp;&nbsp;Status pills | 35 | 3 | 1 | Components | generalize | word not only a hue |
| &nbsp;&nbsp;Icon tiles and avatars | 34 | 4 | 3 | Components | generalize |  |
| &nbsp;&nbsp;Cards | 32 | 2 | 1 | Components | generalize |  |
| &nbsp;&nbsp;Page header | 64 | 5 | 2 | Components | generalize |  |
| &nbsp;&nbsp;Conditional reveal | 312 | 1 | 0 | Patterns | generalize |  |
| &nbsp;&nbsp;Where a button goes | 246 | 14 | 10 | Patterns | generalize | placement rules; page-specific examples dropped |
| &nbsp;&nbsp;Tabs | 88 | 8 | 1 | Components | generalize | ARIA tablist contract kept |
| &nbsp;&nbsp;Segmented controls | 28 | 2 | 0 | Components | generalize |  |
| &nbsp;&nbsp;Filter bar | 230 | 9 | 6 | Patterns | generalize |  |
| &nbsp;&nbsp;Date range picker | 78 | 5 | 2 | Components | generalize | commit-on-selection kept; wire format and presets are slots |
| &nbsp;&nbsp;Tables | 200 | 10 | 5 | Components | generalize | caption, scope, focus-on-clip kept; measurements are slots |
| &nbsp;&nbsp;Forms | 75 | 2 | 0 | Patterns | generalize | field takes grid width kept; form-builder specifics dropped |
| &nbsp;&nbsp;Autosave | 55 | 7 | 0 | Patterns | generalize |  |
| &nbsp;&nbsp;Rich text editor | 49 | 2 | 2 | Archived only (dropped) | drop to archive | entirely tied to one editor and toolbar; stack recipe at most |
| &nbsp;&nbsp;Line item rows | 96 | 8 | 2 | Patterns | generalize | label once not per row kept |
| &nbsp;&nbsp;Modals | 41 | 2 | 2 | Components | generalize | dialog and showModal semantics kept |
| &nbsp;&nbsp;Popovers | 96 | 12 | 2 | Components | generalize | Escape, focus return, outside click kept |
| &nbsp;&nbsp;Flash messages | 39 | 3 | 1 | Components | generalize | status and alert split kept; tone mapping is a slot |
| Copy | 184 | 15 | 2 | Copy | generalize | second person, sentence case, no gendered or ableist language kept; exact strings dropped |
| &nbsp;&nbsp;Reviewing copy | 56 | 1 | 0 | Copy | generalize |  |
| &nbsp;&nbsp;What the audit taught, twice | 13 | 0 | 0 | Auditing | generalize | methodology; fold into the audit-suite skill reference |
| Responsive | 36 | 4 | 1 | Responsive | generalize | reflow at 320, straddle testing kept; breakpoints are slots |
| &nbsp;&nbsp;Components size against their container | 23 | 1 | 0 | Responsive | generalize |  |
| &nbsp;&nbsp;The document never scrolls sideways | 17 | 3 | 1 | Responsive | keep |  |
| &nbsp;&nbsp;How to measure it | 15 | 1 | 0 | Responsive | generalize |  |
| &nbsp;&nbsp;Tap targets | 11 | 2 | 0 | Responsive | keep | 24px floor from WCAG 2.5.8 |
| &nbsp;&nbsp;Row actions are not Turbo's | 9 | 1 | 1 | Archived only (dropped) | drop to archive | framework quirk; stack recipe at most |
| &nbsp;&nbsp;Keyboard | 46 | 5 | 1 | Accessibility | generalize | inert for closed drawers, no positive tabindex, focusable scroll regions; add as A11Y rules |
| &nbsp;&nbsp;select2 names nothing it builds | 14 | 1 | 1 | Archived only (dropped) | drop to archive | one third-party widget |
| &nbsp;&nbsp;Forms: required fields and validation errors | 273 | 22 | 0 | Patterns | generalize | error summary plus inline, aria-describedby wiring kept |
| &nbsp;&nbsp;A long export downloads in the background | 27 | 3 | 1 | Patterns | generalize | drop the app's export; keep the pattern if it generalizes |
| &nbsp;&nbsp;A message raised after the page loaded | 31 | 3 | 1 | Patterns | generalize | live regions |
| &nbsp;&nbsp;A record's details are a `<dl>`, and long ones are banded | 30 | 3 | 1 | Patterns | generalize |  |
| &nbsp;&nbsp;Tag input | 129 | 5 | 4 | Components | generalize |  |
| &nbsp;&nbsp;Comboboxes | 96 | 3 | 1 | Components | generalize |  |
| &nbsp;&nbsp;Callouts | 62 | 5 | 1 | Components | generalize |  |
| &nbsp;&nbsp;Disclosures | 463 | 1 | 0 | Components | generalize |  |
| &nbsp;&nbsp;Empty states | 44 | 4 | 1 | Components | generalize |  |
| &nbsp;&nbsp;Tabs | 13 | 1 | 1 | Components | generalize | ARIA tablist contract kept |
| &nbsp;&nbsp;Pagination | 125 | 8 | 0 | Components | generalize | three page-size bands are a slot |
| &nbsp;&nbsp;Charts | 8 | 1 | 1 | Components | drop to archive | defers to one charting library; usage guidance only |
| App shell | 12 | 0 | 0 | Patterns | generalize | navigation and shell as slots |
| &nbsp;&nbsp;Sidebar rules | 64 | 7 | 8 | Patterns | generalize |  |
| &nbsp;&nbsp;Bank shell — `layouts/essentials_app.html.erb` | 27 | 0 | 0 | Archived only (dropped) | drop to archive | one app's information architecture |
| &nbsp;&nbsp;Partner shell — `layouts/essentials_partner.html.erb` | 6 | 0 | 0 | Archived only (dropped) | drop to archive | one app's information architecture |
| &nbsp;&nbsp;Auth shell — `layouts/essentials_auth.html.erb` | 9 | 1 | 0 | Patterns | generalize | auth page conventions only |
| Key patterns | 2 | 0 | 0 | Patterns | generalize |  |
| &nbsp;&nbsp;Turbo is opt-in per action | 7 | 1 | 1 | Archived only (dropped) | drop to archive | Rails stack recipe |
| &nbsp;&nbsp;Stimulus first | 25 | 1 | 1 | Archived only (dropped) | drop to archive | Rails stack recipe |
| &nbsp;&nbsp;Multi-tenancy is visible | 10 | 1 | 1 | Patterns | generalize | show the tenant everywhere; app specifics dropped |
| &nbsp;&nbsp;Print | 5 | 0 | 0 | Patterns | generalize |  |
| Build | 43 | 0 | 0 | Archived only (dropped) | drop to archive | one app's toolchain; replaced by stack recipes in the adopter guide |
| Citing another system | 51 | 1 | 0 | Auditing | keep | already generic; moves nearly verbatim |
| Building or changing a page | 30 | 0 | 2 | Adopting | generalize | checklist; audit script names stay |
| &nbsp;&nbsp;When the system does not cover it | 12 | 1 | 1 | Adopting | keep |  |
| &nbsp;&nbsp;A summary belongs on the page that holds the data | 17 | 2 | 0 | Patterns | generalize |  |
| &nbsp;&nbsp;Cards in a grid | 25 | 3 | 0 | Patterns | generalize |  |
| &nbsp;&nbsp;Figures in a band | 8 | 1 | 1 | Patterns | generalize |  |
| &nbsp;&nbsp;Building a form page | 44 | 4 | 2 | Patterns | generalize |  |
| Backlog | 84 | 0 | 0 | Archived only (dropped) | drop to archive | a punch list for one app; a generic backlog lives in docs/todo.md |

## Accessibility, rule by rule (pilot)

| New rule | Generalized from (archived Accessibility section) |
| --- | --- |
| A11Y-001 | one landmark of each kind |
| A11Y-002 | skip link first, visible on focus, no layout shift |
| A11Y-003 | one `h1`, no skipped levels |
| A11Y-004 | page titled (from the coverage table, 2.4.2) |
| A11Y-005 | `lang` bound to the rendered language; viewport never locks zoom |
| A11Y-006, A11Y-007 | every control has a real accessible name; `<label for>` on custom elements |
| A11Y-008 | label in name (from the coverage table, 2.5.3) |
| A11Y-009 | disclosure state announced |
| A11Y-010 | a link cannot be disabled |
| A11Y-011 | a control that leads nowhere is disabled only when pressing costs something |
| A11Y-012, A11Y-013 | focus always visible; ring color set explicitly |
| A11Y-014 | focus not obscured (`scroll-padding`) |
| A11Y-015 | color is never the only signal |
| A11Y-016, A11Y-017 | link cue on hover and focus; permanent cue inside prose |
| A11Y-018 | 1.4.11 applies to a boundary only when it is the sole signal |
| A11Y-019 | user-supplied URLs validated and sanitized at render |
| A11Y-020 to A11Y-024 | the Keyboard section |
| Coverage table | the 55-criterion table, with the "Verified by" column rewritten for this suite and a column added for the adopter's own applicability |
| How the checks are checked | "Every check is tested twice"; now a short pointer to the `audit-suite` skill, which already holds the full method |

What was deliberately not carried into the pilot: the helper names, the CSS class names, the exact
contrast ratios and counts measured against one app (for example how many hand-written link styles
existed before one shared definition), and the account of the specific injection bug that was found.
Those stay in the archive as evidence. The archived Keyboard section (it sits in the Responsive part of the archived spec) is now carried as
A11Y-020 to A11Y-024: test every layout that behaves differently, `inert` for off-screen content, focusable
scroll regions, click-only elements are not tab stops, and no positive `tabindex`.
