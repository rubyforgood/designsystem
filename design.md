# Ruby for Good: Design System

> **Status: being rewritten as a generic spec.** The previous `design.md` described one
> application, Human Essentials, and has been archived. This file is the placeholder for the
> generic replacement, which is being written chapter by chapter. See
> [ADR 17](docs/architecture/decisions/0017-archive-the-human-essentials-docs.md) for the decision
> and the plan.

This system exists to move other organizations' applications onto a shared, accessible design
language. The spec will be a short index here, with the chapters in `spec/`, and every rule will
carry a stable ID so audits, the plugin, and citations can reference rules instead of section
names.

## Where to look in the meantime

| You want | Go to |
| --- | --- |
| Design tokens (color, type, spacing, radius, elevation) | [`tokens/`](tokens/README.md) |
| Components you can install | [`components/`](components/README.md) |
| Audits you can run against your app | [`bin/design/README.md`](bin/design/README.md) |
| How to run a migration | the `design-system-migration` skill in [`plugin/skills/`](plugin/skills/) |
| WCAG 2.2 conformance | the `wcag-conformance` skill in [`plugin/skills/`](plugin/skills/) |
| The original spec this is being generalized from (historical) | [`archive/human-essentials/design.md`](archive/human-essentials/design.md) |

## Planned chapters

1. Foundations: typography, color, spacing, radius, elevation, iconography
2. Accessibility: WCAG 2.2 A/AA, and how each criterion is verified
3. Components: purpose, when to use, anatomy, states, content, accessibility, status
4. Copy and content
5. Responsive behavior
6. Patterns: forms and validation, tables, filtering, navigation and app shell, empty states
7. Auditing: how every rule is checked, and how the checks are checked
8. Adopting: assess, decide, install, adapt, audit, migrate
