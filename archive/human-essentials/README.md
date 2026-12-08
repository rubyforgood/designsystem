# Archive: Human Essentials' own docs

**Historical. Not normative. Do not build from these, and do not link to them from the docs an
adopter reads.**

These are the documents this design system was written *inside*: the original `design.md`, the
Human Essentials onboarding guide, its domain model, its migration map, its table audit, and the
mockups shown to that app's maintainers before anything was built. They describe one Rails
application (a diaper-bank inventory system) and its decisions, written during a live migration.

They were archived on 2026-12-08 (see
[ADR 17](../../docs/architecture/decisions/0017-archive-the-human-essentials-docs.md)) because the
design system's purpose is to migrate *other* organizations and applications onto it, and a
reader looking for how to do that should not have to separate what holds anywhere from what held
for one app. The last state before the archive is the git tag `he-design-md-final`.

## What is here

| Path | What it is |
| --- | --- |
| [`design.md`](design.md) | The original 6,266-line spec, with every rule tagged Portable or Local. The Portable/Local split is the input to the generic rewrite. |
| [`docs/onboarding.md`](docs/onboarding.md) | Onboarding for Human Essentials' maintainers and users (roles, domain, how to run the app). |
| [`docs/domain-model.md`](docs/domain-model.md) | How Human Essentials' records relate. |
| [`docs/migration-map.md`](docs/migration-map.md) | What replaced the markup that predated the design system, in that app. |
| [`docs/table-audit.md`](docs/table-audit.md) | A table-by-table audit of that app. |
| [`docs/mockups/`](docs/mockups/) | 68 self-contained HTML proposals, the record of what was offered and chosen. |

## What it is still good for

- **Evidence.** `docs/design-decisions.md` and `docs/changelog.md` (still in the main tree, as
  [ADR 13](../../docs/architecture/decisions/0013-genericize-the-design-system.md) intended) link
  here for the measurements behind decisions.
- **Provenance for the rewrite.** Every rule in the new spec traces back to a rule here, or says
  it is new.
- **A worked case study.** What a full migration of a real app looked like, including the
  mistakes.

Links inside these files that point at the rest of the repository were repointed on archiving.
Links that point at one another are unchanged, because the original layout is mirrored here.
