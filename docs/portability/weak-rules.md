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
| A11Y-016 | Beta | WCAG 2.2 asks nothing about a hover or focus cue on links; this is house practice. | Keep as practice and say so, or retire. |
| COPY-005 | Beta | The principle is published (Microsoft); the specific word list is not. | A published list, or the word list moves to the adopter's Decide. |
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
| FND-002 | Beta | Reasoning only; no cited evidence that one-treatment-per-role reduces drift. | Evidence, or accept as design practice. |
| FND-004 | Beta | One case convention is this system's practice. | As above. |
| FND-010 | Beta | A spacing scale is conventional; the claim about alignment is not cited. | A source. |
| FND-017 | Beta | The icon-only-for-repeated-rows claim has no published source; it is reasoning from an example. | Test with users, or a published guide. |
| FND-018 | Beta | One glyph, one meaning is a consistency argument, not a measured one. | A source. |
| FND-019 | Beta | No published source; reasoning from an example (Import and Export arrows). | A source. |
| FND-020 | Experimental | No published source; reasoning about what a glyph on a submit button distinguishes. | A source, or drop. |
| CMP-001 | Stable | The two-axis split is this system's structure; only the consistency argument supports it. | Compare how other systems divide it. |
| CMP-004 | Beta | One published system documents the client-side guard, as optional; the server-side requirement is inference. | A source for the server-side half. |
| CMP-007 | Beta | No published source on when a pill should carry an icon. | A source, or a test. |
| CMP-008 | Stable | The announcement behavior of emoji varies by platform and was not measured here. | Measure in VoiceOver, NVDA and TalkBack. |
| CMP-009 | Beta | The persistent-versus-transient framing is this system's; GOV.UK separates by purpose. | Compare more systems (Material banner and snackbar, Carbon notification). |
| CMP-010 | Stable | Live-region announcement was not measured in screen readers. | Measure in NVDA, JAWS and VoiceOver. |
| CMP-011 | Stable | Whether a given message may time out is a judgment; only the component default is checked. | Nothing more to automate; keep the manual procedure. |
| CMP-012 | Beta | No published source requires a pause on hover or focus. Its earlier citation of WCAG 2.2.1 was wrong. | A source, or accept as a courtesy. |
| CMP-013 | Beta | GOV.UK covers page-level placement only; the section-level half is reasoning. | A source for the section half. |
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
| CMP-028 | Stable | The Authoring Practices page does not say when not to use tabs; this is inference from the pattern. | A source. |
| CMP-029 | Beta | One product's measurement; no published source. | A source, or a second measurement. |
| CMP-030 | Stable | `<ol>` is not required by the pattern text. | Accept, or soften to "a list". |
| CMP-031 | Stable | GOV.UK states only the ellipsis rule in prose; the landmark and `aria-current` come from example markup. | A second source. |
| CMP-032 | Beta | No published source. | A source on showing totals. |
| CMP-033 | Stable | Omit-versus-draw differs between systems; the stable-layout argument is not measured. | Measure the click-target shift, or leave it a slot. |
| CMP-034 | Beta | GOV.UK states the conditions; "grows without limit" is inference. | Nothing more. |
| CMP-038 | Stable | The visible Close control and the backdrop default are this system's choices; only Escape is from a source. | A source on a visible close control. |
| CMP-039 | Beta | One usability article's examples. | A second source, or accept as judgment. |
| CMP-040 | Beta | The definition is NN/g's; "so no aria-modal" is reasoning from the Authoring Practices. | A source on non-modal popovers. |
| CMP-041 | Stable | MDN does not say a closed panel leaves the accessibility tree; HTML `hidden` does. | Nothing more. |
| CMP-042 | Beta | The Authoring Practices state it for modal dialogs; extending it and the outside-click half are reasoning. | A source on non-modal panels. |
| CMP-043 | Beta | Stated for modal dialogs only; practice for non-modal panels is split. | A source, or decide the default the other way. |
| CMP-044 | Beta | No source; one story tested. | A source, or more stories. |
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
| CMP-067 | Beta | GOV.UK states "never asterisks" with no research cited; the asterisk is our default. | Research on required-field marking, or a decision to flip the default. |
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
| CMP-085 | Experimental | The 350 ms delay is a guess; no guidance covers native date fields. | Measure; or a source for a delay. |
| CMP-086 | Experimental | GOV.UK's guidance is an error, and the swap is silent. | A decision: error, announced swap, or keep. |

## Not rules, but also unfinished

- `components/` carry unverified claims in their own comments that predate the spec (for example, the
  Human Essentials-specific measurements cited in `button.js`). They are not normative, but they are
  read as evidence. Check each against the spec as its component's rules land.
- The cold read of each chapter has not happened. Foundations, Copy and Components are "Written
  (awaiting review)".
