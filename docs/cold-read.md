# Cold read: instructions for a reader

A cold read is a person who did not write the spec reading a chapter with no help, and writing down every place they
had to guess. No chapter has had one yet (GOV-013). A subagent read Auditing, Adopting and Governance on 2026-12-11
and found 21 problems; that was not a person, and these six chapters have had no reader at all.

You do not need to know this repository, and you should not ask the author anything while you read. If a sentence
needs explaining, that is the finding.

## What to do

1. Pick one chapter below. Read it from the top in [`design.md`](../design.md)'s order, in one or two sittings.
   Do not open the audits, the components or the other chapters unless the text sends you there.
2. Read each rule as if you were about to apply it to an app you had never seen. For every rule ask:
   *Could I tell, from this text alone, what to do and how to tell that I had done it?*
3. Write one row in the table at the bottom of this page for each place the answer was no. Use the marks below.
   A chapter with 40 rows is useful. A chapter with none is a result too, so write "no findings" with the date.
4. Note where you stopped reading carefully, and why (tired, bored, lost). Where attention drops is also a finding.

## Marks

| Mark | Use it when |
|---|---|
| **guess** | You had to guess what a word, number or rule meant (a term used before it is defined, "a few", "large"). |
| **stuck** | You could not tell what to do, or how you would know you had done it. |
| **conflict** | This rule says one thing and another rule or the same chapter says another. |
| **claim** | A statement of fact you do not believe, or that has no source and sounds like it needs one. |
| **tone** | It reads as an instruction to you from someone who does not know your situation, or it is too long to follow. |
| **typo** | A mistake in spelling, a link that goes nowhere, a count that does not add up. Spelling is US English. |

## The chapters

Counts are from [`spec/rules.json`](../spec/rules.json) on 2026-12-15. Line counts are the file's, and say how long
the reading is, not how hard it is.

| Chapter | Rules | Lines | Notes for the reader |
|---|---|---|---|
| [Accessibility](../spec/accessibility.md) (A11Y) | 24 | 501 | Start here if you can only read one. Many rules cite WCAG; read the rule, not the success criterion, and say if the rule makes sense without looking it up. |
| [Foundations](../spec/foundations.md) (FND) | 22 | 403 | Color, type, space, radius. Say where a value is stated without a reason. |
| [Components](../spec/components.md) (CMP) | 102 | 1959 | The longest. Two readers is better than one: one takes CMP-001 to CMP-050, the other CMP-051 to CMP-102. |
| [Patterns](../spec/patterns.md) (PAT) | 70 | 1500 | Combinations of components (forms, tables, selection, saving). Two readers is better than one: first and second half by rule number. |
| [Copy](../spec/copy.md) (COPY) | 18 | 358 | Wording rules. Say if an example you would not write is given as a good one. |
| [Responsive](../spec/responsive.md) (RSP) | 12 | 215 | Say if a breakpoint or measure is stated without saying what to do on either side. |

Each rule has the same parts: **Rule** (what holds on any app), **Why**, **Verify** (how a check or a person tells),
**Decide** (what an adopting team chooses), **Default** (this system's answer), and a **Status** of Stable, Beta or
Experimental. Beta and Experimental rules also have an **Evidence** line saying what is weak about them. Do not
mark the weak ones as a finding for being weak; mark them if the Evidence line does not say why.

## What happens to what you write

Every row is answered in the same change that records it: the text is fixed, or a reason it stays is written down
next to the rule. When a chapter has been read by a person, GOV-013's Evidence line and the chapter's status say so,
with the date and the reader's first name or initials if they agree.

## Findings

Add rows at the bottom. Do not edit a row someone else wrote.

| Date | Reader | Chapter and rule | Mark | What I read, and what I could not tell |
|---|---|---|---|---|
| | | | | |
