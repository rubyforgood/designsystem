# Ruby for Good: Design System

> **Status: being rewritten as a generic spec.** The previous `design.md` described a single
> application and has been archived. This file is the placeholder for the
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
| Accessibility rules (WCAG 2.2 AA) and the 55-criterion coverage table | [`spec/accessibility.md`](spec/accessibility.md) |
| Type, color, spacing, radius, elevation and icon rules | [`spec/foundations.md`](spec/foundations.md) |
| Link text, button labels, voice and the copy audit | [`spec/copy.md`](spec/copy.md) |
| Hand-checking the criteria automation cannot see | the `wcag-conformance` skill in [`plugin/skills/`](plugin/skills/) |
| The original spec this is being generalized from (historical) | [the archived original](archive/human-essentials/design.md) |

## Chapters

Rules are written in the format described in [`spec/README.md`](spec/README.md), each with a stable
ID. The map from the archived spec to these chapters, section by section, is
[`docs/portability/rewrite-inventory.md`](docs/portability/rewrite-inventory.md).

| Chapter | Status |
| --- | --- |
| [Accessibility](spec/accessibility.md): WCAG 2.2 AA, 24 rules, the coverage table | Written (pilot, awaiting review) |
| [Foundations](spec/foundations.md): typography, color, spacing, radius, elevation, iconography, 22 rules | Written (awaiting review) |
| [Components](spec/components.md): Button, Status pill, Callout, Flash message, Empty state, Stats, Numbered step, Icon tile, Avatar, Card, Page header, Tabs, Segmented control, Breadcrumbs, Pagination, Modal, Popover and Tooltip, Menu, Disclosure and Conditional reveal, Field, Error summary, Combobox, Tag input, Date range picker, Table, Filter bar and Components in a page so far, 101 rules; the rest are being written in groups | In progress |
| [Patterns](spec/patterns.md): forms (validation, structure, inputs, saving), page actions, row actions, and table paging, export and sorting, table selection and pinned columns, filtering in place, navigation and app shell, and page composition so far, 70 rules | In progress |
| [Copy and content](spec/copy.md): links, labels, voice, supporting text, review, 17 rules | Written (awaiting review) |
| [Responsive behavior](spec/responsive.md): reflow at 320, target size, containers, layout tiers, scans per layout, overlays, short viewports, clipped text and collapsed navigation, 12 rules | In progress |
| [Auditing](spec/auditing.md): how every rule is checked, and how the checks are checked, 13 rules | In progress |
| [Adopting](spec/adopting.md): decide, record, adapt, audit, migrate, 14 rules | In progress |
| [Governance](spec/governance.md): stable IDs, weak rules, evidence, citations, versioning, the cold read, 14 rules | In progress |
