# Foundations

The decisions every component inherits: type, color, spacing, radius, elevation, and icons. Rule IDs
are `FND-nnn`; see [how a rule is written](README.md).

Most of the *values* here are slots. The principle is required and the value is yours: a rule says
"one typeface", never "this typeface". Each rule's **Default** names what this system ships in
[`tokens/`](../tokens/README.md) so a team can adopt without deciding everything first. Where the
shipped tokens have no entry yet, the Default says so.

Accessibility rules that touch these decisions (never color alone, non-color link cues, non-text
contrast) live in [Accessibility](accessibility.md) and are not repeated here.

## Typography

### FND-001 · One typeface, self-hosted

**Rule.** The product uses one typeface family for interface text, served from the product's own
origin. Rendering text does not require a request to a third party.
**Why.** A second family doubles the font payload and makes hierarchy a matter of which face was
picked, not which role the text has. A third-party font request adds a network dependency, a privacy
disclosure, and a failure mode (text that renders late or in the wrong face) to every page.
**Verify.**
- audit: `foundations-audit.js#one-typeface`
- audit: `foundations-audit.js#font-origin`
- manual: [load a page and read the network panel](manual-checks.md#fnd-001)
**Decide.** Which family, and the fallback stack that is acceptable while it loads.
**Default.** `--font-sans` in [`tokens/tokens.css`](../tokens/tokens.css): Figtree, with a system
fallback stack. Ship the font files yourself.
**Refs.** n/a.
**Status.** Stable.

### FND-002 · Each text role has one treatment, defined once

**Rule.** Text roles (page title, section title, body, secondary, meta, field label) each have exactly
one size, weight, and color treatment, defined in one place and applied by a component or class. A
page does not choose its own.
**Why.** When every page decides, the same role drifts into five slightly different sizes and nobody
can say which is correct. A role defined once can be changed once.
**Verify.**
- manual: [list the treatments in use per role](manual-checks.md#fnd-002)
**Decide.** The roles your product needs, and the size, weight, and color of each.
**Default.** Six role tokens in [`tokens/tokens.css`](../tokens/tokens.css), each with size, weight and
line height in `rem` so browser zoom works: `--text-title` (1.5rem), `--text-heading` (1rem),
`--text-subheading`, `--text-body` and `--text-label` (0.875rem), `--text-meta` (0.75rem). Secondary text
is body size in a quieter neutral, so it has no token. The sizes suit a dense data application; a
content-heavy product should raise `--text-body`.
**Refs.** [Carbon, Typography](https://carbondesignsystem.com/elements/typography/overview/); [Paste (Twilio), Typography](http://paste-dsys.com/foundations/typography/).
**Status.** Beta.
**Evidence.** Sources read 2026-12-16. Carbon: "Type tokens are pre-set configurations of typographic elements such as font size, weight, or leading (line height)", and "Selecting the appropriate type style is determined by layout or template structure". That supports a role being a named, fixed configuration that a component or template selects. It does not say a page may not choose its own, or that one treatment per role reduces drift; that claim is reasoning. Read again 2026-12-20: Paste (Twilio), Typography: "This is why we have created type components, so they have style built into them." (the role is applied by a component, not chosen by the page) and "We like to keep type styles consistent for customers to be able to quickly scan content and create visual hierarchy." That is a second system applying type by component and giving consistency as the reason; it does not say that a page must not choose its own treatment. Primer's typography page says only "Prefer font shorthand tokens or use the individual tokens from the text styles when possible." (read 2026-12-20, not cited as a Ref: it prefers tokens, it does not define roles). The Material 3 and Apple pages returned no body text and are not counted. What would settle it: a source that says it, or accepting it as design practice.
### FND-003 · Heading level is structure, not size

**Rule.** A heading's level (`h1` to `h6`) says where it sits in the document outline. Its size is set
separately, by a class or token. A heading is never given a different level because it should look
smaller.
**Why.** Assistive technology navigates by the outline. A heading dropped two levels for its looks
breaks it, and a screen reader user hears a structure that does not match what the page means.
**Verify.**
- axe: `heading-order`
- manual: [read the heading outline](manual-checks.md#a11y-003)
**Decide.** Nothing: holds as written.
**Default.** n/a.
**Refs.** WCAG 1.3.1. See [A11Y-003](accessibility.md#a11y-003--one-h1-per-page-and-no-skipped-heading-levels).
**Status.** Stable.

### FND-004 · One case convention, enforced on what the reader sees

**Rule.** Interface text follows one case convention (for example sentence case) across headings, buttons, labels, table headers, navigation, and messages, with a short list of exceptions for proper nouns and acronyms. Machine-readable output, such as a header row in an export, is not interface text and may follow its consumers' needs instead.
**Why.** A convention that is checked only on headings survives everywhere else. Capitals applied by
CSS read exactly as capitals typed, whatever the source says.
**Verify.**
- audit: `foundations-audit.js#text-transform`
- manual: [scan rendered labels and computed `text-transform`](manual-checks.md#fnd-004)
**Decide.** The convention, and the proper-noun and acronym exceptions.
**Default.** Sentence case, with `text-transform: none` set explicitly wherever a library would otherwise apply one. The convention is checked on *rendered* text, so `text-transform` cannot quietly reintroduce a case the source avoided: capitals applied by CSS read exactly as capitals typed, whatever the source says. No token: it is a content convention. The audit sees only CSS transforms (a typed capital in source text stays a manual check); the adapter's `FOUNDATIONS.allowTransform` names text that may be uppercase.
**Refs.** [GOV.UK style guide, A to Z](https://www.gov.uk/guidance/style-guide/a-to-z-of-gov-uk-style); [Atlassian Design System, Button usage](https://atlassian.design/components/button/usage).
**Status.** Stable.
**Evidence.** Sources read 2026-12-16. GOV.UK: "Always use sentence case, even in page titles and service names." Atlassian, of button labels: "Use sentence-case capitalization." Both choose sentence case; neither names the other surfaces (table headers, navigation) one by one, so "across" them is the Rule's own generalization of "always", and the convention itself (sentence case) is a Default, not part of the Rule. Checking rendered text, not source, is this system's audit design.
## Color

### FND-005 · Semantic tones carry exactly one meaning each

**Rule.** A fixed, small set of semantic tones (success, warning, danger, info) each means one thing
everywhere. A tone is never used for decoration or brand emphasis, and a fifth tone is a recorded
decision, not a default.
**Why.** Once green sometimes means "healthy" and sometimes means "category B", color stops carrying
information at all. The count stays small so each tone stays learnable.
**Verify.**
- manual: [list where each tone is used](manual-checks.md#fnd-005)
**Decide.** The tones you need, the one meaning of each, and the hue of each.
**Default.** Four tones, `--color-success`, `--color-warning`, `--color-danger`, `--color-info` in
[`tokens/tokens.css`](../tokens/tokens.css).
**Refs.** See [A11Y-015](accessibility.md#a11y-015--color-is-never-the-only-signal) for the
requirement that a tone is never the only signal.
**Status.** Stable.

### FND-006 · Text and icon color is measured against its own background

**Rule.** Every text and icon color is measured against the surface it sits on and meets the WCAG
contrast minimum (4.5:1 for text, 3:1 for large text and for icons that carry meaning). A step
that passes on one surface is not assumed to pass on another.
**Why.** Contrast is a property of a pair. A hue that clears 4.5:1 on white can fail on a tinted
surface, and a step that is safe for an icon can fail as the text beside it. The shipped tokens show it:
four tones from one scale, one that passes as text and three that do not.
**Verify.**
- axe: `color-contrast`
- manual: [measure the pairs axe cannot see](manual-checks.md#fnd-006)
**Decide.** The surfaces your product uses, and the text step allowed on each.
**Default.** Each tone has two tokens. `--color-success`, `--color-warning`, `--color-info` and
`--color-danger` are the 600 step, for borders and fills. As text on white they measure 3.67:1, 3.19:1,
4.02:1 and 4.51:1 (computed from the token values), so only danger clears 4.5:1, and by a hair. The
`-text` companions (`--color-success-text` and the rest) are the 700 step, for anything that has to be
read or recognized, and measure 5.37:1, 5.06:1, 5.85:1 and 6.06:1 on white. On a tint of the tone the
600 step falls further: measured in Chromium, warning was 2.76:1 on a 15% tint and 2.95:1 on an 8% tint,
below the 3:1 an icon that carries meaning needs. The components now color their icons with the `-text`
tokens, at 4.34:1 to 5.56:1 on their own tints (see FND-022).
**Refs.** WCAG 1.4.3, 1.4.11.
**Status.** Stable.

### FND-007 · A dark-scheme style is live whether or not there is a dark mode

**Rule.** Any style that applies under `prefers-color-scheme: dark` (including a framework's `dark:`
variant) is live for every visitor whose operating system is set to dark, whether or not the product
ships a toggle. Each one is verified against the colors actually painted in that scheme.
**Why.** "We have not built dark mode" does not mean no dark style can render. Tailwind 4.3.5 compiles
`dark:` to `@media (prefers-color-scheme: dark)`, so one stray variant fires for every visitor whose
operating system is dark. Contrast is then a property of what is painted: `slate-400` text is 6.79:1 on
`slate-900` and 2.51:1 on `slate-50`, so the same variant passes or fails depending on whether the surface
beneath it also changed.
**Verify.**
- audit: `foundations-audit.js#dark-scheme-live`
- audit: `foundations-audit.js#dark-scheme-contrast`
- manual: [search for dark-scheme styles and measure the pixels](manual-checks.md#fnd-007)
**Decide.** Whether the product supports a dark scheme, and if not, whether it declares
`color-scheme: light` so the browser does not partly apply one.
**Default.** Light only. The shipped tokens define no dark values. The audit reads an adapter's
`FOUNDATIONS.darkScheme`: false (the default) fails any style that changes under the dark scheme;
true runs the contrast rule under it.
**Refs.** WCAG 1.4.3.
**Status.** Stable.

### FND-008 · Components reference roles, never raw values

**Rule.** A component or page names a color, size, radius, or shadow by its token (`brand-600`,
`--color-success`), never by a hex code, a palette name, or a literal length.
**Why.** A role resolves in one file, so retheming is one edit. A raw value is a decision hidden in
a component that no later change will find.
**Verify.**
- manual: [search the source for literal color values](manual-checks.md#fnd-008)
**Decide.** Nothing: holds as written.
**Default.** [`components/`](../components/README.md) consumes `tokens/tokens.css` only.
**Refs.** n/a.
**Status.** Stable.

### FND-009 · Every token reference resolves

**Rule.** Each token a stylesheet refers to is defined. An undefined reference is a failure, not a
fallback.
**Why.** A reference to a variable that does not exist is not an error anywhere: the property is
invalid at computed-value time and quietly falls back to its initial value. One such reference
rendered every pill and avatar square for several releases.
**Verify.**
- audit: `theme-tokens-audit.js#token-references-resolve`
**Decide.** Nothing: holds as written.
**Default.** `--plain <file.css>` checks any token file: every `var()` must name a property that file
defines, and a fallback does not excuse a miss. With no argument the audit compiles
`tokens/theme.css` with the Tailwind v4 compiler and checks every `var()` against what comes out.
**Refs.** n/a.
**Status.** Stable.

## Spacing, radius, and elevation

### FND-010 · One spacing scale

**Rule.** Spacing (gaps, padding, margins) comes from one scale. A component does not invent a
one-off length for a gap.
**Why.** A scale makes alignment a consequence of the system. Ad hoc values produce a page where
nothing quite lines up and nobody knows which value to copy.
**Verify.**
- manual: [list the distinct gaps in use](manual-checks.md#fnd-010)
**Decide.** The scale, and the specific values for page gutter, gap between cards, card and cell
padding, and field spacing.
**Default.** A 4px base scale, which is the framework's own, plus six named slots for the values that
vary between products: `--spacing-page-gutter` and `--spacing-card-gap` (1.5rem),
`--spacing-card-padding` (1.25rem), `--spacing-cell-padding-x` and `-y` (1rem and 0.75rem), and
`--spacing-field-gap` (1rem). A full numeric scale is not shipped, because it would duplicate the
framework's.
**Refs.** [Atlassian Design System, Spacing](https://atlassian.design/foundations/spacing/); [Carbon, Spacing](https://carbondesignsystem.com/elements/spacing/overview/); [GOV.UK Design System, Spacing](https://design-system.service.gov.uk/styles/spacing/).
**Status.** Stable.
**Evidence.** Sources read 2026-12-16. Atlassian: "Our spacing system is built around a base unit of 8 pixels. This base unit determines the spacing scale and ensures visual consistency across apps." and "Each spacing value is a multiple of the base unit". Carbon: "Carbon's spacing system provides a consistent approach to layout design" and its scale uses "multiples of two, four, and eight". GOV.UK: "The Design System uses two different spacing scales" (a responsive and a static one, each a fixed list of values). Three systems ship one scale and say it makes the layout consistent. They differ on the base unit (8px, a 2x grid, and a 5px multiple), which is why the base is this system's Default and not part of the Rule. The Why's further claim, that ad hoc values leave nothing lining up, is reasoning; the sources say "consistency", not that.
### FND-011 · Elevation is a small named set, and the edge is a border

**Rule.** Elevation is a small, named set (for example surface and overlay), and each name means one
thing. A card's edge is a 1px border in a slightly darker neutral; a shadow, where used, only hints
that something is raised.
**Why.** An open-ended shadow scale stops saying anything. A border defines an edge on every display
and in forced-colors mode: in Chromium 153 with forced colors active, a card's computed `box-shadow` was
`none` and its border stayed solid.
**Verify.**
- audit: `foundations-audit.js#elevation-set`
- manual: [list the shadows in use](manual-checks.md#fnd-011)
**Decide.** The named elevations and what each is for.
**Default.** Two: `--shadow-surface` for cards and `--shadow-overlay` for dialogs and menus. Nothing
else has a shadow. The audit counts distinct drawn shadows against the adapter's
`FOUNDATIONS.maxShadows` and does nothing until it is declared.
**Refs.** n/a.
**Status.** Stable.

### FND-012 · Radius is a small named set

**Rule.** Corner radius comes from a small named set keyed to the kind of thing (surface, control,
pill), not chosen per component.
**Why.** Mixed radii read as unfinished. Keying radius to the kind of element keeps a control the
same shape wherever it appears.
**Verify.**
- audit: `foundations-audit.js#radius-set`
- manual: [list the radii in use](manual-checks.md#fnd-012)
**Decide.** The set, and which kind of element takes which.
**Default.** `--radius-surface` (cards and dialogs), `--radius-control` (buttons, inputs, menus),
`--radius-pill` (pills and avatars). The audit counts distinct radii against
`FOUNDATIONS.maxRadii`, and does nothing until it is declared.
**Refs.** n/a.
**Status.** Stable.

## A value is not a style

### FND-013 · Markup carries a value, never a declaration

**Rule.** Presentation lives in a class or a stylesheet. Markup may carry a *value* the server alone
knows, as a CSS custom property (`style="--fill: 37.2%"`), and a stylesheet rule picks it up. An
inline declaration (`style="width: 37.2%"`) is a defect whether or not it was computed. Give the
property a fallback that fails safe: a missing figure should draw an empty bar, not a full one.
**Why.** A custom property styles nothing by itself, so the exception is narrow and checkable. The
alternative is a class interpolated at runtime, which a build step that scans source for class names
cannot see. The test is what the attribute does, not how the string was assembled.
**Verify.**
- audit: `foundations-audit.js#inline-declaration`
- manual: [find inline declarations in the rendered DOM](manual-checks.md#fnd-013)
**Decide.** Nothing: holds as written.
**Default.** n/a.
**Refs.** n/a.
**Status.** Stable.

## Iconography

### FND-014 · One icon set, self-hosted

**Rule.** The product uses one icon set, served from its own origin, with no third-party request at
render time. Removing or replacing a set is paired with a build-time check for stale references.
**Why.** Two sets mix stroke weights and metaphors. A removed icon class does not error: it renders
an empty element, which is a silent gap in the interface.
**Verify.**
- manual: [network panel and a search for stale classes](manual-checks.md#fnd-014)
**Decide.** Which set.
**Default.** None shipped in `tokens/`. [`components/`](../components/README.md) inline their own
SVG.
**Refs.** n/a.
**Status.** Stable.

### FND-015 · An icon is either decorative or it carries the name

**Rule.** An icon beside its own visible label is decorative and hidden from assistive technology. A
control with only an icon carries its own accessible name. There is no third state.
**Why.** An icon that is neither hidden nor named is announced as nothing, or as its file name. An
icon-rendering helper that hides every glyph by default is right for the first case and leaves the
second with no name at all, so check what yours does.
**Verify.**
- axe: `button-name`
- axe: `link-name`
- audit: `tooltip-audit.js#named`
- manual: [inspect the accessibility tree for each icon pattern](manual-checks.md#fnd-015)
**Decide.** Nothing: holds as written.
**Default.** n/a.
**Refs.** WCAG 1.1.1, 4.1.2. See [A11Y-006](accessibility.md#a11y-006--every-control-has-an-accessible-name).
**Status.** Stable.

### FND-016 · An icon-only control is a real button

**Rule.** A control that does something and shows only an icon is a native `<button>`, never a link
styled as one. Inside a form it has an explicit `type`, since a bare button submits.
**Why.** An anchor activates on Enter and ignores Space, and a control that announces itself as a
button and then ignores Space fails WCAG 4.1.2. Checked in Chromium 153: on a focused link, Enter
fired a click and Space did not; on a button, Space did. A scanner reads markup, not behavior, so it cannot
see this.
**Verify.**
- manual: [press Space on each icon-only control](manual-checks.md#fnd-016)
**Decide.** Nothing: holds as written.
**Default.** [`<rfg-button>`](../components/README.md) renders a native button.
**Refs.** WCAG 4.1.2.
**Status.** Stable.

### FND-017 · Icon-only is for a repeated row action, not a one-off

**Rule.** An icon-only control belongs to a repeating set, such as an action on each row, where
repetition and the item beside it supply the context a label would. A single, non-repeated action
gets a visible word.
**Why.** Many identical "remove" icons down a column read as a column of removes. A lone destructive
icon in a page header reads as nothing.
**Verify.**
- manual: [classify each icon-only control as repeated or single](manual-checks.md#fnd-017)
**Decide.** Whether this rule stays as written. (Decided by the owner on 2026-12-14: keep the exception for a repeated row action. Options are in [`docs/owner-decisions.md`](../docs/owner-decisions.md).)
**Default.** n/a.
**Refs.** [Nielsen Norman Group, Icon Usability](https://www.nngroup.com/articles/icon-usability/).
**Status.** Experimental.
**Evidence.** NN/g's guidance points the other way: "always include a visible text label", with no exception named for
repeated actions, and labels not hidden behind hover. This rule is an exception this system makes for a repeating row
action, where the row supplies the context. It is a choice to keep or drop, not a rule the evidence supports.

### FND-018 · One glyph, one meaning, from a declared vocabulary

**Rule.** A product keeps a lexicon mapping each meaning to one glyph, read by both people and a
check. A label has one glyph wherever it appears, across every screen that renders it. A new glyph is
declared before it is used. One glyph serving many labels is allowed, and reported rather than failed.
**Why.** A team can follow every markup rule and still ship the same action wearing three different
glyphs on three screens. The vocabulary has to be checked, not only the markup.
**Verify.**
- audit: `icon-audit.js#one-label-one-glyph`
- audit: `icon-audit.js#glyph-in-lexicon`
**Decide.** The lexicon: which glyph means what, and any documented exceptions with their reasons.
**Default.** `bin/design/icon-lexicon.json`, a starting vocabulary. The audit finds buttons and
glyphs through an adapter's `ICON_SCHEME` (a button selector, a glyph selector, and how a glyph is
named), and falls back to Tailwind class names and Bootstrap Icons class names without one. An
adapter on another icon set exports its own scheme, directions and lexicon.
**Refs.** [Nielsen Norman Group, Icon Usability](https://www.nngroup.com/articles/icon-usability/).
**Status.** Stable.
**Evidence.** NN/g says icons carry different meanings across interfaces, that even a slight difference in meaning or function
undermines a person's ability to rely on an icon later, and that consistent reuse helps. The declared vocabulary and
the audit that reads it are this system's way of enforcing that.

### FND-019 · Directional glyphs share one frame of reference

**Rule.** For a set of directional glyphs, the product picks one frame of reference and holds it.
Import and export are movements in and out of the app; upload and download are movements to and from
a server. A row that mixes the two frames inverts half of its glyphs whichever way the reader looks.
**Why.** An Import button wearing an arrow that leaves a tray, beside an Export that enters it, contradicts
its own word whichever frame the reader assumes. Fixing a mixed row means choosing the frame once.
**Verify.**
- audit: `icon-audit.js#direction-matches-word`
**Decide.** The frame, and which words follow it.
**Default.** Import points in and export points out. A download keeps its own glyph, because the two
can share a page.
**Refs.** [Eclipse, UI graphics style](https://wiki.eclipse.org/UI_Graphics_:_Design_:_Style).
**Status.** Beta.
**Evidence.** Sources read 2026-12-16. The nearest published guide is Eclipse's UI graphics style, one project's: of its Import glyph, "Location and direction are important here to convey that an object will be imported from another location into the workbench", with Export following "the action-on-the-left convention" in the opposite corner. That is the same frame this rule picks (the application) and an import arrow that points in with an export arrow that points out. It does not say a product must hold one frame across a set, and the Default's upload and download keeping their own glyph is this system's. A search for guidance in Material, Carbon and Polaris found none; the rest were issue trackers and forums that agree on in for import and out for export but not on one rule. Searched again 2026-12-20 (queries on import and export arrow direction, and on upload and download arrow frame of reference, across design-system and icon-guideline pages): no design system or standards body states a reference frame for these glyphs; the results were icon libraries, issue trackers and forums, none counted here. The Eclipse page is still the only guide. What would settle it: a second style guide, or reading tests of the two framings.
### FND-020 · A generic form verb carries no glyph

**Rule.** A word that only means "commit this form" or "abandon it" (Save, Cancel, Submit, Continue,
Close, Update, a wizard's Next) carries no glyph. A word that names a specific action keeps its glyph
wherever it appears, including when it is also a submit button.
**Why.** A form has one filled submit button, so a glyph beside it distinguishes it from nothing. The
line is between a word that names what happens and a word that only says "commit".
**Verify.**
- audit: `icon-audit.js#generic-verb-no-glyph`
**Decide.** The list of generic verbs for your product's language.
**Default.** The list in `icon-lexicon.json`.
**Refs.** [Atlassian Design System, Button usage](https://atlassian.design/components/button/usage); [Elastic EUI, Button](https://eui.elastic.co/v107.0.0/docs/components/navigation/buttons/button/); [VA.gov Design System, Button](https://design.va.gov/components/button/); [EU Component Library, Button usage](http://ec.europa.eu/component-library/eu/components/button/usage/).
**Status.** Beta.
**Evidence.** Sources read 2026-12-16. The nearest published line is Atlassian's: "Most buttons don't need an icon. Use an icon to add additional affordance where the icon has a clear and well-established meaning." That supports leaving a glyph off a button where it adds nothing; it does not name generic form verbs, and a floppy-disk glyph on Save has a well-established meaning, so the source could be read the other way. The split in the Rule (a word that only says "commit" or "abandon" carries none, a word that names an action keeps its glyph) is this system's. Read 2026-12-20, and the reason the status moved from Experimental to Beta: Elastic EUI, Button: "An icon for "Save" button typically is not needed.", because "Save buttons should be visually dominant, making an icon less necessary compared to other actions." That is a published design system saying one generic form verb carries no glyph, so the rule is supported in part (Save only; EUI also notes exceptions such as an inline edit with no label). VA.gov, Button: "Use Icons in buttons only when they add clarity and are highly relevant to the action." and "Don’t use icons for decoration." is general, as Atlassian's is. The EU component library's button page (read 2026-12-20) says "Do not use an icon when it is not relevant or necessary to the action" and names no verb. No source read names Cancel, Close, Continue, Update or Next, or draws the line between a word that only says "commit" and a word that names an action. What would settle it: a source that states it, or dropping it.
### FND-021 · A label that means two things is a labeling fault

**Rule.** One label means one thing across the product. A glyph cannot fix a label that means "abandon
this form" on one screen and "destroy this record" on another; the label has to change.
**Why.** The word is what the user reads first, and a glyph beside it is read as confirmation of
whichever meaning they already assumed.
**Verify.**
- manual: [list every use of each action label](manual-checks.md#fnd-021)
**Decide.** Nothing: holds as written.
**Default.** n/a.
**Refs.** n/a.
**Status.** Stable.

### FND-022 · Icon contrast is checked with the text beside it

**Rule.** An icon that carries meaning meets 3:1 against its background. Inside a banner, alert, or
callout, the icon inherits the surrounding text's color (`currentColor`) instead of setting its own.
Where a wrapper colors an icon and its adjacent text as one unit, both are measured.
**Why.** General-purpose scanners are built around text and do not reliably evaluate icon fills. A
tone that is safe as an icon at 3:1 can fail as the text beside it at 4.5:1, so a wrapper that
colors both can pass for one and fail for the other. Inheriting the color means the check on the
text covers the icon.
**Verify.**
- audit: `bin/design/adapters/storybook/behavior-checks/icon-tile.js#icon-contrast`
- audit: `bin/design/adapters/storybook/behavior-checks/callout.js#icon-contrast`
- audit: `bin/design/adapters/storybook/behavior-checks/flash-message.js#icon-contrast`
- audit: `bin/design/adapters/storybook/behavior-checks/flash-message.js#dismiss-glyph`
- manual: [measure icon and text separately](manual-checks.md#fnd-022)
**Decide.** Nothing: holds as written.
**Default.** `components/icon-tile.js`, `callout.js` and `flash-message.js` color the icon with the tone's
`-text` token. Their Storybook behavior checks measure the painted icon against its background for every
tone, because axe does not evaluate icon fills.
**Refs.** WCAG 1.4.11. See [A11Y-018](accessibility.md#a11y-018--non-text-contrast-applies-to-a-boundary-only-when-it-is-the-sole-signal).
**Status.** Stable.
