# 17. Archive the Human Essentials docs and rewrite the spec as a generic one

Date: 2026-12-08

## Status

Accepted. Builds on [13. Genericize the design system into an independent
project](0013-genericize-the-design-system.md) and revises one of its decisions (item 5, below).
ADR 15 names an ADR 16 for a future decision (migrating a second real app); this record is numbered
17 so as not to take that slot.

## Context

ADR 13 forked `design.md` and its supporting docs out of Human Essentials, tagged every rule
Portable or Local, and kept the Human Essentials evidence in place. Measured on 2026-12-07, that
left the reader-facing documents mostly about one app: `design.md` is 6,266 lines of which about
35% of the rules are Portable and about 65% Local, and `docs/onboarding.md` (1,682 lines) is
entirely Human Essentials' own onboarding, with no Portable tags at all. This repository's goal is
to migrate *other* organizations and applications onto the system. A reader who arrives for that
has to separate what holds anywhere from what held for one Rails app, which is the cost ADR 13 was
meant to remove and only partly did.

## Decision

1. Move the Human Essentials documents to `archive/human-essentials/`, mirroring their original
   layout so relative links between them still work: `design.md`, `docs/onboarding.md`,
   `docs/domain-model.md`, `docs/migration-map.md`, `docs/table-audit.md`, and `docs/mockups/`. The
   last pre-archive state is the git tag `he-design-md-final`. The archive is excluded from the npm
   package and the plugin, and its internal links are still checked in CI.
2. Leave `docs/design-decisions.md` and `docs/changelog.md` in place as the dated evidence trail.
3. Replace `design.md` with a generic spec: a short index at the repository root, chapters in
   `spec/`, and a stable ID on every rule so audits, the plugin, and citations reference IDs and
   not section names. Each rule states the rule, why, how it is verified, the decision an adopter
   has to make, and the default this repository ships.
4. Replace the Human Essentials onboarding with an adopter's guide, built around the reference app.
5. No Human Essentials content in normative text. This revises ADR 13 item 5, which kept measured
   Human Essentials evidence alongside the rules. The evidence is still kept, in the archive and in
   one case-study document, and not in the spec itself. An executable audit enforces the boundary.

## Consequences

The adopter-facing path contains no Human Essentials content, and the history is not lost: it is
one directory and one tag away. The cost is a period in which `design.md` is a placeholder and
`components/` stories, audit comments and the README still cite section names from the archived
spec. Those citations move to rule IDs as each chapter is rewritten, not all at once, so the
rewrite can be reviewed a chapter at a time.

Archived documents will not be kept current. Anything that must stay true moves into the generic
spec; the archive is a record, and says so in its own README.
