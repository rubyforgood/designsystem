# The spec

The normative rules of the Ruby for Good design system, written to be adopted by any application.
The index is [`design.md`](../design.md). Each chapter is one file in this folder.

## How a rule is written

Every rule has a stable ID, so audits, the plugin and citations can point at it without depending
on a heading that might be reworded. The ID never changes and is never reused. A retired rule keeps
its ID, marked `Status: Retired`, with a pointer to what replaced it.

```
### A11Y-006 · Every control has an accessible name

**Rule.**      what must be true, in one or two sentences.
**Why.**       the WCAG criterion, the research, or the failure this prevents.
**Verify.**    how it is checked: an audit in `bin/design/`, an axe rule, or "manual".
**Decide.**    what an adopting team has to decide, or "Nothing: holds as written."
**Default.**   what this system ships or recommends for that decision, and where it lives.
**Refs.**      WCAG criteria and other sources.
**Status.**    Stable | Beta | Experimental | Retired.
```

| Field | Why it exists |
| --- | --- |
| Rule | The part that holds on any stack. If it names a framework, a class, or a pixel value, it belongs in Default, not here. |
| Why | A rule with no reason cannot be weighed against a real constraint, and gets dropped the first time it is inconvenient. |
| Verify | A rule nobody can check drifts. "Manual" is an honest answer; blank is not. |
| Decide | The part that is the adopter's. A team's answer is recorded in its own decisions log, not by editing this spec. |
| Default | Lets a team adopt without deciding everything first. A default is a starting point, never a requirement. |
| Status | Lets a rule be introduced without being presented as settled. |

A rule whose **Decide** is "Nothing" is a *requirement*. A rule with a real decision is a *slot*: the
principle is required, the value is yours.

## ID prefixes

| Prefix | Chapter |
| --- | --- |
| `A11Y` | [Accessibility](accessibility.md) |

More prefixes are added as chapters land, per [ADR 17](../docs/architecture/decisions/0017-archive-the-human-essentials-docs.md).

## Checked in CI

[`bin/design/spec-lint.py`](../bin/design/spec-lint.py) holds every chapter to this format and
generates [`rules.json`](rules.json) and [`coverage.md`](coverage.md), which lists the rules no audit
verifies. Run `python3 bin/design/spec-lint.py --write` after changing a rule. The lint checks that
what a rule names exists, not that the claim is true.

## Provenance

Each rule is generalized from a rule in the archived original spec, or says it is new. The
mapping lives in [`docs/portability/rewrite-inventory.md`](../docs/portability/rewrite-inventory.md).
