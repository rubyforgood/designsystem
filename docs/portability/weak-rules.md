# Rules to review and update later

A running list of rules in `spec/` that are weaker than the rest: no published source, a source that
only partly supports them, or practice taken from one product. They are written down and marked
(Beta or Experimental, usually with an **Evidence** line) so nobody mistakes them for settled. This
list is where they are tracked until each one is strengthened, changed or removed.

Add a row when a rule is written with a gap, in the same commit. Remove a row when the gap is closed,
and say how in the commit message. A rule that is still on this list after the chapter is reviewed
needs a decision: find the source, measure it, or drop it.

| Rule | Status | What is weak | What would settle it |
| --- | --- | --- | --- |
| A11Y-007 | Beta | The clause about script-set state has no published source; it comes from one product. | A published source, or a measured demonstration of the failure. |
| A11Y-011 | Beta | "Disable only when pressing would cost something" is a judgment; no standard states the threshold. | A cited usability study, or recast as a Decide slot. |
| A11Y-016 | Beta | WCAG 1.4.1 asks that an inline link differ from its text by more than color; a cue on hover and focus is only advisory (C15). That cue is this system's practice. | Accept as practice. |
| COPY-005 | Beta | The principle is published (Microsoft: focus on people, not disabilities); the guide does not list the idioms named here, so the word list is ours. | A published list, or the word list moves to the adopter's Decide. |
| COPY-006 | Beta | Published guides disagree on "please". | Nothing: it stays a slot. Revisit if the guides converge. |
| COPY-007 | Beta | The screen-reader effect is real but inconsistent (WebAIM, one reported case). | Measure with the current VoiceOver, NVDA and JAWS. |
| COPY-008 | Beta | Apple and Material back the verb; "generic button label" list is this audit's. | Check the list against more guides. |
| COPY-009 | Beta | The redundancy argument is reasoning, not a published finding. | A usability source, or a screen-reader reading test. |
| COPY-010 | Beta | Guides disagree on which voice; only "do not mix" is shared. | Stays a slot. |
| COPY-011 | Beta | Guides agree on the core and differ on exceptions. | Stays a slot. |
| COPY-013 | Beta | No published guide states it; from one product's review. | A source, or a test with users. |
| COPY-014 | Beta | No guide states it directly; Microsoft's "make every word count" is nearest. | A source. |
| COPY-015 | Experimental | No published guide states it; from one product's review. | A source, or drop. |
| COPY-016 | Beta | Review practice, not a style rule. | Decide whether it belongs in the spec or in the Adopting chapter. |
| COPY-018 | Beta | One published source (GOV.UK); the list of framework phrasings the audit flags is this system's. | Accept; extend the list as new defaults are met. |
| FND-002 | Beta | Reasoning only; no cited evidence that one-treatment-per-role reduces drift. | Evidence, or accept as design practice. |
| FND-004 | Beta | One case convention is this system's practice. | As above. |
| FND-010 | Beta | A spacing scale is conventional; the claim about alignment is not cited. | A source. |
| FND-017 | Experimental | NN/g says always include a visible label; this rule is an exception this system chooses. | A decision: keep the exception or drop it (see docs/todo.md). |
| FND-019 | Beta | No published source; reasoning from an example (Import and Export arrows). | A source. |
| FND-020 | Experimental | No published source; reasoning about what a glyph on a submit button distinguishes. | A source, or drop. |
| CMP-001 | Stable | The two-axis split is this system's structure; only the consistency argument supports it. | Compare how other systems divide it. |
| CMP-007 | Beta | Carbon supports not adding an indicator where no action is needed; the scarcity half is this system's judgment. | Accept as judgment. |
| CMP-008 | Stable | The announcement behavior of emoji varies by platform and was not measured here. | Measure in VoiceOver, NVDA and TalkBack. |
| CMP-010 | Stable | Live-region announcement was not measured in screen readers. | Measure in NVDA, JAWS and VoiceOver. |
| CMP-011 | Stable | Whether a given message may time out is a judgment; only the component default is checked. | Nothing more to automate; keep the manual procedure. |
| CMP-012 | Beta | No published source requires a pause on hover or focus. Its earlier citation of WCAG 2.2.1 was wrong. | A source, or accept as a courtesy. |
| CMP-014 | Stable | The three-way split by cause is uncited, and `kind` cannot be audited. | A usability source on the split. |
| CMP-015 | Beta | No published source; reasoning about clutter. | A source, or drop. |
| CMP-016 | Stable | Neither source names statistics; that the label-first order reads better is reasoning. | Test with a screen reader. |
| CMP-018 | Beta | No published source. | A source on stating the scope of summary figures. |
| CMP-019 | Stable | A layout-quality rule with no standard behind it; the check samples every 32px from 320 to 1920 and the breakpoint edges, not every width. | Accept as practice. |
| CMP-020 | Beta | Applies W3C's decorative-image guidance to a numeral by analogy; double announcement not measured. | Measure in a screen reader. |
| CMP-022 | Beta | No published source; not tested with readers. | A source or a test. |
| CMP-023 | Beta | No source; and the shipped layer has no surface-only primitive (see `docs/todo.md`). | Ship the primitive, or soften the rule. |
| CMP-024 | Stable | The destination and no-breadcrumbs parts are GOV.UK's alone, and not checkable here. | A second source. |
| CMP-025 | Stable | The activation-on-focus recommendation depends on panel latency, which no check measures. | Nothing to automate; keep as a Decide. |
| CMP-026 | Stable | Segmented controls are not an Authoring Practices pattern; radio group is the nearest, and published systems are split. | A second authoritative source, or measure screen-reader output. |
| CMP-027 | Beta | No published source. | A source, or accept as practice. |
| CMP-029 | Beta | One product's measurement; NN/g supports a fixed strip in general but does not mention content above it. | A second measurement, or accept. |
| CMP-032 | Beta | No published source. | A source on showing totals. |
| CMP-034 | Beta | GOV.UK states the conditions; "grows without limit" is inference. | Nothing more. |
| CMP-038 | Stable | The backdrop-click default is this system's choice; Escape and a visible close have sources. | Accept. |
| CMP-039 | Beta | One usability article's examples. | A second source, or accept as judgment. |
| CMP-040 | Beta | MDN describes dismissal and no focus trap, but not non-modality in those words; "so no aria-modal" is reasoning. | The ARIA specification's `aria-modal` text. |
| CMP-041 | Stable | MDN does not say a closed panel leaves the accessibility tree; HTML `hidden` does. | Nothing more. |
| CMP-042 | Beta | MDN supports Escape, the focus return and the outside-click close; where focus goes after an outside click is reasoning. | Accept. |
| CMP-043 | Beta | The platform's own popover does not move focus in on open; practice is split. | A decision on the default (see docs/todo.md). |
| CMP-044 | Beta | No standard; Floating UI documents the method the component uses. One story tested. | Accept, or more stories. |
| CMP-046 | Beta | The Authoring Practices tooltip page is a work in progress without consensus. | The pattern reaching consensus. |
| CMP-047 | Beta | Hiding a bubble that repeats the name differs from the Authoring Practices' pattern; not tested with a screen reader. | A screen-reader test. |
| CMP-051 | Stable | The check proves no short timer, not that there is none. | Nothing more. |
| CMP-054 | Stable | Home and End are described by the pattern only for non-wrapping menus; supporting both is our choice. | Nothing more. |
| CMP-057 | Stable | The earlier comment contradicted the pattern; corrected. | Nothing more. |
| CMP-058 | Stable | "Never a link" is reasoning from the role. | Nothing more. |
| CMP-059 | Experimental | The Authoring Practices state it for toggle buttons, not disclosures; MDN is ambiguous. | A source on disclosures. |
| CMP-061 | Beta | Read from GOV.UK's example markup; the check proves one story. | A source on placement. |
| CMP-062 | Beta | No source. | A source or accept as practice. |
| CMP-063 | Beta | The attribute rule is verified with axe only; the announcement problem is unsolved. | A tested way to announce a revealed field. |
| CMP-065 | Beta | No source; the checks cannot see a flash. | A frame-level capture of first paint. |
| CMP-067 | Beta | NN/g and GOV.UK disagree on the asterisk; the default is a recorded decision (2026-12-09). | Accept: decision recorded. |
| CMP-068 | Stable | `aria-describedby` and `aria-invalid` are in use, but MDN points to `aria-errormessage`, untested here. | A screen-reader comparison. |
| CMP-069 | Beta | Order read from GOV.UK's example markup only. | Nothing more. |
| CMP-071 | Stable | The sequence is run by a story's own script, which stands in for a host; no real host app is checked. | Accept: the component cannot check a host. |
| CMP-072 | Stable | The sequence is run by a story's own script, which stands in for a host; no real host app is checked. | Accept: the component cannot check a host. |
| CMP-073 | Stable | The sequence is run by a story's own script, which stands in for a host; no real host app is checked. | Accept: the component cannot check a host. |
| CMP-075 | Beta | Opening on focus and "contains" matching are this component's choices; the pattern does not specify them. | A usability check of focus-opens against open-on-Down. |
| CMP-076 | Beta | A design choice with no published rule. | Nothing; it stays a choice. |
| CMP-077 | Experimental | Chip removal and Backspace-on-empty have no published source. | A published pattern, or a screen-reader test. |
| CMP-078 | Beta | Whether a screen reader announces a disabled "No matches" option usefully is untested. | A screen-reader test. |
| CMP-079 | Experimental | No standard defines a tag input; keys come from a web search of common implementations. | A published pattern or a read of a mature implementation's docs. |
| CMP-080 | Experimental | Convention only; immediate removal on Backspace loses a value on a stray press. | A usability check of one-step against two-step removal. |
| CMP-081 | Beta | Reading an add or remove as a 4.1.3 status message is ours; no screen reader was run. | A screen-reader test. |
| CMP-082 | Beta | A compatibility choice for the app it was extracted from. | Move the separator to a Decide slot, or retire. |
| CMP-083 | Experimental | House practice; no published source covers a preset range picker. | A published pattern. |
| CMP-084 | Experimental | `aria-current` on a button has no tested screen-reader outcome; `aria-pressed` may serve better. | A screen-reader test. |
| CMP-085 | Experimental | The 350 ms delay is a guess; WCAG 3.2.2 does not forbid an in-place update on change. | Measure, or accept. |
| CMP-086 | Experimental | GOV.UK's guidance is an error, and the swap is silent. | A decision: error, announced swap, or keep. |
| CMP-089 | Beta | Right-alignment is GOV.UK's; tabular digits have no source read. | A source for tabular digits, or accept as practice. |
| CMP-090 | Experimental | No published source; reasoning from how a wrapped row looks. | A source, or accept as practice. |
| CMP-091 | Beta | The button is Carbon's pattern; the three-line limit is this system's choice, no source gives a number. Carbon swaps the label open and closed, which CMP-059 forbids. | Nothing more to read; the line count and which columns clamp are the adopter's Decide. |
| CMP-095 | Experimental | The threshold of two is one app's measurement. | Accept, or a source. |
| CMP-096 | Experimental | Practitioner blog posts from a search, none read in full. | A published guide (Baymard, NN/g). |
| CMP-097 | Experimental | Measured on one story; no published rule. | Accept. |
| CMP-098 | Beta | Two practitioners' posts agree; no standard says it. | Accept, or a source from a design system that publishes the rule. |
| CMP-099 | Beta | The cascade sentences are read; the reset used is shaped like Tailwind's preflight, not run through every reset in use. | Run the sweep against a second reset. |
| PAT-001 | Beta | One published source; GOV.UK also says not to add `required`, which this system does not follow. | Accept, or read the research GOV.UK says it lacks on screen readers and `required`. |
| PAT-002 | Beta | One published source; other guidance recommends checking some fields on leaving them. | Accept as the default; the Decide slot holds the exceptions. |
| PAT-004 | Experimental | No source states one announcement per failure; screen-reader behavior is not tested. | A screen-reader run of the manual procedure (see docs/todo.md). |
| PAT-005 | Experimental | Generalized from one application's practice; no published source states the split. | Accept, or find a published source for state failures. |
| PAT-006 | Experimental | No source states it; it follows from WCAG 3.3.2 and 4.1.2. | Accept. |
| PAT-007 | Beta | One source for the grouping; the group-requirement half is this system's practice. | Accept, or find a source for marking a group required. |
| PAT-008 | Beta | One study; the right-aligned practice of other design systems was not read. | Read a right-aligned system's own guidance, or a second study. |
| PAT-009 | Beta | Reasoning from the HTML specification's definition of the form owner. | Accept. |
| PAT-011 | Beta | One source. | Accept. |
| PAT-012 | Stable | The tokens and the criterion are the specifications'; `off` for someone else's address is reasoning. | Accept. |
| PAT-013 | Beta | GOV.UK for number input and inputmode; "identifier" is reasoning; the leading-zero claim was not found in a source and is not relied on. | Accept. |
| PAT-014 | Experimental | No source found; reasoning from what each mode promises. | Find a source, or accept as a default. |
| PAT-015 | Experimental | No source found. | Find a source for blur-save with a timer backstop. |
| PAT-016 | Beta | WCAG 4.1.3 for the status role; region-present-from-load is common practice, not measured. | [Screen-reader sheet](../../spec/screen-reader-sheet.md). |
| PAT-017 | Experimental | Nielsen's response-time limits applied to a save indicator; live-region repainting is reasoning. | [Screen-reader sheet](../../spec/screen-reader-sheet.md). |
| PAT-018 | Experimental | Reasoning from PAT-003, PAT-005 and WCAG 4.1.3; whether a failed save should take focus is unsettled. | [Screen-reader sheet](../../spec/screen-reader-sheet.md). |
| PAT-019 | Experimental | WCAG 3.2.2 is read, not quoted, for a replaced container. | Find a source for keeping focus through a recalculation. |
| PAT-020 | Experimental | No source found; reasoning. Manual only. | Accept. |
| PAT-021 | Beta | One source (MoJ Add another); no source on focus after adding or removing a row. | Research focus management after row removal. |
| PAT-022 | Beta | One source for the page half (Polaris); the card half, the form half and the last-thing test are reasoning. | Find a source for the card half. |
| PAT-024 | Beta | Carbon says three and Polaris four; the menu counting as one and its naming are this system's. | Accept, or find a source on menu naming. |
| PAT-025 | Beta | Three sources that disagree on first or last; reading them as an alignment rule is this system's. | Check how Carbon and Primer align their rows. |
| PAT-026 | Experimental | No source says a page may have no primary or that a destructive action must not be last. | Find Primer's or another system's destructive-button guidance. |
| PAT-027 | Experimental | No source found; reasoning. Manual only. | Accept. |
| PAT-028 | Beta | GOV.UK supports the confusion; the placement rule and the count test are this system's. | Accept. |
| PAT-029 | Experimental | NN/g supports a path from an empty list, not the conditional export. Manual only. | Find a source on conditional actions. |
| PAT-030 | Beta | One design system (Carbon) and WCAG 2.1.1, which does not mention hover. | Read other systems' row-menu pages. |
| PAT-031 | Beta | WCAG 2.4.4 is about links; whether a screen reader says the row header on Tab is unknown. | [Screen-reader sheet](../../spec/screen-reader-sheet.md). |
| PAT-032 | Beta | Carbon's threshold; the varying-set rule is this system's. | Read PatternFly's and Ant Design's own pages for a number. |
| PAT-033 | Experimental | No source found. | Accept. |
| PAT-034 | Beta | MDN states the behavior; "unstyleable" is not quoted. | Accept. |
| PAT-035 | Experimental | GOV.UK for avoiding disabled controls; the rest is reasoning from one product. Manual only. | Find a source on offering an action and explaining a refusal. |
| PAT-036 | Experimental | Elastic gives one default (25) and a user setting; the row-height bands and the two-to-three-screen target are one app's measurement. Manual only. | Find a source that varies page size by row height. |
| PAT-037 | Beta | Shopify's export dialog offers "current page" as a choice; no source says all is the default. | Accept, or read other products' export dialogs. |
| PAT-038 | Beta | The filters half rests on Shopify and reasoning; "the control names its count" is this system's practice. | Find a source on naming an export's scope. |
| PAT-039 | Beta | NN/g's response-time limits, applied to a download by this system. Manual only. | Find guidance on long-running downloads. |
| PAT-040 | Beta | APG states the placement and the button; the reversal on a second press is this system's behavior, and a link in place of a button is its extension. | Read other systems' sortable-table pages for the second press. |
| PAT-041 | Experimental | No source found; one report. Manual only. | Read other systems' list pages for where sort sits. |
| PAT-042 | Experimental | Carbon says what batch actions are, not to leave selection out without one. Manual only. | Find a source on when to offer selection. |
| PAT-043 | Beta | MDN and APG for the header box and WCAG 4.1.3 for the count; how a native `indeterminate` is announced is untested. | [Screen-reader sheet](../../spec/screen-reader-sheet.md). |
| PAT-044 | Experimental | Only third-party descriptions of Gmail; keyboard click-with-Shift tried in Chromium only. | Read an official page; try Firefox and Safari. |
| PAT-045 | Experimental | One report; Carbon's bar is at the top and disables row actions, which this rule does not decide. Manual only. | Read other systems' batch bars. |
| PAT-046 | Experimental | No source; the half and the widths are this system's. | Find guidance on frozen columns. |
| PAT-047 | Experimental | No source for the signal; measured on one app. Manual only. | Read other systems' scrolling-table pages. |
| PAT-048 | Beta | WCAG 2.4.11 is about sticky headers and footers; a frozen column is this system's reading, and "entirely hidden" lets a half-hidden control pass. A check for the half-hidden case was tried and not kept: scroll-padding did not clear it in Chromium (PAT-048 Evidence). | Find a remedy for a control partly under a right-frozen column, then add the check. |
| PAT-049 | Beta | WCAG 4.1.3's own example ("18 results returned"), GOV.UK's 2014 post and VA.gov agree on a live-region count; VA.gov also describes moving focus instead, and its filtering guidance points that way. Whether the count is heard once is untested. | [Screen-reader sheet](../../spec/screen-reader-sheet.md) (T7). |
| PAT-050 | Beta | MDN says establish the region first and that behavior varies; no source says a replaced region announces nothing. | [Screen-reader sheet](../../spec/screen-reader-sheet.md) (T2). |
| PAT-051 | Experimental | No source gives a delay; 400 ms is one app's, 350 ms is CMP-085's guess. | Find guidance on input delay. |
| PAT-052 | Experimental | Nielsen's limits applied to a filter's loading state. | Accept, or find filter-specific guidance. |
| PAT-053 | Experimental | CMP-092's reasoning applied to the in-place case; no source read on updating the address. | Read the History API guidance. |
| PAT-054 | Experimental | Reasoning from a defect one app had. | Accept. |
| PAT-055 | Experimental | One app's report; no source. | Read other systems' filter rows. |
| PAT-056 | Beta | MDN's one-only sentence and WCAG 2.4.8's techniques are read; 2.4.8 is AAA and the open-group half is this system's reasoning. | Read a design system's side-navigation page. |
| PAT-057 | Experimental | Reasoning from the cost of the mistake; no standard or design system found that says it. | Find a design system's guidance on tenant context. |
| PAT-058 | Experimental | MDN shows hiding navigation for print and does not say a page must; 816 px ignores paper margins. | Accept, or find print-layout guidance. |
| PAT-059 | Experimental | One app's report; no source on icons within a level. | Read other systems' navigation pages. |
| PAT-060 | Experimental | One app's report; no source. | Accept. |
| PAT-061 | Experimental | One app's report; the disclosure-versus-depth claim was not checked. | Read other systems' navigation pages. |
| PAT-062 | Experimental | The number seven is one app's; no source gives one. | Find guidance on menu size. |
| PAT-063 | Experimental | Reasoning; the several-products claim was not checked. | Read other systems' navigation pages. |
| PAT-064 | Beta | W3C and MDN read; W3C does not prescribe a redirect for a removed page, so that step is this system's. | Find a design system's guidance on retired pages. |
| PAT-065 | Experimental | One app's removal of four pages; no source. | Read other systems' guidance on summaries. |
| PAT-066 | Experimental | One app's measurement; no source. | Accept. |
| PAT-067 | Experimental | Link half is COPY-001; the qualifier half is one app's. | Read hub pages in other systems. |
| PAT-068 | Beta | GOV.UK and MDN on the element; the grouping advice is one app's. | Accept. |
| PAT-069 | Beta | GOV.UK names a link for a missing value, not a dash; the omission half is one app's. | Read other systems' empty-value guidance. |
| PAT-070 | Experimental | One app's reversal; no source. | Accept. |
| RSP-001 | Beta | 320 is the standard's; "breaks at the switch" and the widths either side are one app's. | Find guidance on test widths. |
| RSP-003 | Beta | WCAG's note covers the table in its own container; the audit does not see content clipped by an `overflow: hidden` ancestor. | Extend the check to clipped ancestors. |
| RSP-005 | Experimental | WCAG 2.5.5 is AAA for all targets; "made for touch" is this system's narrowing. | Accept. |
| RSP-006 | Beta | MDN's two statements read; the failure shape is one app's report. | Audit this system's own components against it. |
| RSP-007 | Experimental | Reasoning and one app's design. | Find guidance on breakpoint counts. |
| RSP-008 | Beta | Measured in a fixture; how axe treats hidden content was not read in its documentation. | Read axe's documentation on hidden elements. |
| RSP-009 | Experimental | One app's audit; 640 is its height. | Port the overlay audit. |
| RSP-010 | Experimental | One app's thresholds; the nearest standard is 1.4.10's 256 height. | Port the chrome audit. |
| RSP-011 | Beta | One sentence of WCAG; the audit is not ported. | Port the clipped-text check. |
| RSP-012 | Experimental | One app's finding; no source. | Accept. |
| AUD-001 | Beta | This system's convention and one app's record; no published source. | Accept. |
| AUD-002 | Beta | This system's convention and one app's record; no published source. | Accept. |
| AUD-003 | Beta | This system's convention and one app's record; no published source. | Accept. |
| AUD-004 | Beta | This system's convention and one app's record; no published source. | Accept. |
| AUD-005 | Beta | This system's convention and one app's record; no published source. | Accept. |
| AUD-006 | Beta | This system's convention and one app's record; no published source. | Accept. |
| AUD-007 | Beta | One clause of the abstract read; the study mutates code, this system mutates the audit. | Accept. |
| AUD-008 | Beta | One app's record and this repository's tooling; no published source. | Accept. |
| AUD-009 | Beta | One app's record and this repository's tooling; no published source. | Accept. |
| AUD-010 | Beta | One app's record and this repository's tooling; no published source. | Accept. |
| AUD-011 | Beta | One app's record and this repository's tooling; no published source. | Accept. |
| AUD-012 | Beta | One app's record and this repository's tooling; no published source. | Accept. |
| AUD-013 | Beta | Fixtures and the reference-app harness pass in Playwright's Firefox and WebKit on Linux; not Safari. | Compare what each audit said in each engine, not only its exit code. |
| ADP-001 | Beta | This repository's practice; no published source. | Accept. |
| ADP-002 | Beta | The method is one app's; no published source. | Accept. |
| ADP-003 | Beta | Nygard writes about architecture decisions, applied here to design decisions. | Accept. |
| ADP-004 | Beta | One quotation read on Keep a Changelog; the same-commit practice is one app's. | Accept. |
| ADP-005 | Beta | One app's record; the check finds a private `signIn` by source text. | Accept. |
| ADP-006 | Beta | Measured on one adapter; not tried on a second adopter's. | Run it on a third adapter. |
| ADP-007 | Beta | One app's record; no published source. | Accept. |
| ADP-008 | Experimental | One app's advice; no second adopter has tried it. | Wait for a second adopter. |
| ADP-009 | Beta | One app's record and this repository's sweeps. | Accept. |
| ADP-010 | Experimental | One app's way of working; no source. | Accept. |
| ADP-011 | Experimental | One app's order; no source. | Accept. |
| ADP-012 | Beta | One app's record; Rails paths only, no fixtures. | Port it or write fixtures. |
| ADP-013 | Beta | One app's practice; no published source. | Accept. |
| ADP-014 | Beta | One app's record; no published source. | Accept. |
| GOV-001 | Beta | This repository's convention; the lint cannot see a rule deleted from the end of a prefix. | Accept. |
| GOV-002 | Beta | This repository's policy; no published source. | Accept. |
| GOV-003 | Beta | ADR 17; a leak in words not on the list is not found. | Accept. |
| GOV-004 | Beta | This repository's practice; no published source. | Accept. |
| GOV-005 | Beta | This repository's way of writing; nothing looks for a value in a Rule line. | A check for a pixel value in a Rule line. |
| GOV-006 | Beta | One app's record; no published source. | Accept. |
| GOV-007 | Beta | One app's record; the audit finds claims by their form and cannot tell whether one is true. | Accept. |
| GOV-008 | Beta | This repository's practice. | Accept. |
| GOV-009 | Beta | One page read on decision records; the rule for a claim in a spec is this system's practice. | Accept. |
| GOV-010 | Beta | Two sentences of Semantic Versioning read; the patch promise is this repository's own and stricter. | Accept. |
| GOV-011 | Experimental | Stated in CONTRIBUTING.md, never tested; nothing checks it. | Test that an unchanged version is not updated, or a check that a skill edit bumps it. |
| GOV-012 | Beta | The guard is read, not run against a mismatched tag. | Run it. |
| GOV-013 | Experimental | No chapter has been read cold yet. | The first cold read. |
| GOV-014 | Beta | This repository's practice; no published source. | Accept. |
| GOV-015 | Beta | One repository's record: about 120 dead citations after the chapter move, five more found by the audit. | A relative path in code is not followed. |

## Not rules, but also unfinished

- `components/` carry unverified claims in their own comments that predate the spec (for example, the
  Human Essentials-specific measurements cited in `button.js`). They are not normative, but they are
  read as evidence. Check each against the spec as its component's rules land.
- The cold read of each chapter has not happened. Foundations, Copy and Components are "Written
  (awaiting review)".
