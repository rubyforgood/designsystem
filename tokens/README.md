# Tokens

The first piece of Phase 4 (see `docs/portability/design-md-tagging.md`) — pulling the Local
*values* the Foundations chapter ([`spec/foundations.md`](../spec/foundations.md)) states (indigo, Figtree, Bootstrap Icons, a specific
4px spacing scale) apart from the Portable *rules* those values happen to satisfy, so a team
adopting this system can keep the rules and replace the values without hunting through prose to
find every place a hex code or a font name is buried.

`theme.css` is the shipped default — Human Essentials' actual palette, unmodified — implemented
as a Tailwind v4 `@theme` block. Swap its **values**, not its **structure** (the role names on
the left): the spec's component rules refer to roles (`brand-600`, `--color-success`), not to
"indigo" or "emerald" by name, so as long as every role still resolves to *something*, retheming
is a find-and-replace in one file, not an edit to the spec.

`tokens.css` is the same values as plain `:root` custom properties, with no `@theme` at-rule —
for an app with no Tailwind at all (including the `components/` package, which imports this file
rather than `theme.css`, since it can't assume Tailwind is present on every adopter's page). It
was generated once by compiling `theme.css` through the real Tailwind v4 engine and reading off
the resolved values, not hand-transcribed — see the file's own header comment. If `theme.css`
changes, regenerate `tokens.css` the same way (`@import "tailwindcss"; @import "./theme.css";`
through `@tailwindcss/cli`, forcing every role utility class into scope with a throwaway
`@source` file so nothing gets tree-shaken) rather than hand-editing it to match a guess.

## Tone ink tokens

Each semantic tone has a `-text` companion (`--color-success-text`, `-warning-text`, `-info-text`,
`-danger-text`): the 700 step of the same hue, for text and for icons that carry meaning. The tone token
itself is the 600 step, for borders and fills. See FND-006 in [`spec/foundations.md`](../spec/foundations.md)
for the measurements. `tokens.css` carries the resolved values, read off the Tailwind v4 compiler.

## Type and layout tokens

`theme.css` and `tokens.css` carry six type roles (`--text-title`, `-heading`, `-subheading`, `-body`,
`-label`, `-meta`, each with `--line-height` and `--font-weight` companions) and six layout slots
(`--spacing-page-gutter`, `-card-gap`, `-card-padding`, `-cell-padding-x`, `-cell-padding-y`,
`-field-gap`), added for rules FND-002 and FND-010 in [`spec/foundations.md`](../spec/foundations.md).
Both are Beta. The `tokens.css` values were checked against what the Tailwind v4 compiler resolves from
`theme.css` (24 declarations, identical). The component layer does not consume them yet.

## Rules vs. defaults, by category

### Color

**Portable:**
- Never color alone (WCAG 1.4.1) — every colored signal carries a word, usually an icon too.
- Semantic tones carry exactly one meaning each: success, warning, danger, info. Four is the
  count that's held up in practice; adding a fifth is a decision to write down, not a default to
  expect.
- Text/icon color needs to clear WCAG AA contrast (4.5:1) against its background. Human
  Essentials measured its `-700` step against white specifically — that number is an artifact of
  *this* palette and this background; a different hue or a dark-mode surface needs its own
  measurement, not an assumption that "the 700 step" is universally safe.
- Depth comes from a hairline border, not a shadow. A shadow is a hint; the border is the edge.
- **A `dark:` utility is live the moment it's used, whether or not the app has a dark-mode
  toggle.** Under Tailwind v4, `dark:` compiles to a real `@media (prefers-color-scheme: dark)`
  query — it fires on any visitor whose OS is set to dark mode, unconditionally, independent of
  any in-app setting. "We haven't built dark mode" is not the same claim as "no `dark:` utility
  can currently render." Measured with Tailwind 4.3.5: `dark:text-slate-400` is 6.79:1 on `slate-900`
  but 2.51:1 on `slate-50`, so the same variant fails when the surface under it did not also go dark.
  A single stray `dark:` utility, added once for one component and forgotten, is enough.

**Local (this default's answer):**
- Brand hue: indigo. Neutral: Tailwind's slate. Semantic hues: emerald/amber/rose/sky.
- Measured for the shipped tone tokens (the 600 step) as text on white: success 3.67:1, warning 3.19:1,
  info 4.02:1, danger 4.51:1. Only danger clears 4.5:1, so use the `-text` tokens (`--color-success-text` and
  the rest, the 700 step: 5.37, 5.06, 5.85 and 6.06:1) for tone-colored text and icons. These
  are evidence for *that* pairing, not numbers to cite for a different one — see `evidence-discipline`.

### Typography

**Portable:**
- One typeface, self-hosted, no CDN request — the rule is about not shipping two font stacks
  and not taking a network dependency on rendering text, not about which face.
- Heading level is document structure, not size. A heading's rank communicates position in the
  outline; visual size is a separate class, chosen independently.
- Each text role (title, body, secondary, meta, field label) gets one consistent treatment
  system-wide, not a per-page judgment call.

**Local (this default's answer):**
- Figtree. The specific class combinations in the Typography rules of [`spec/foundations.md`](../spec/foundations.md) (`text-2xl font-bold
  tracking-tight text-slate-900` for an h1, etc.) are this default's expression of "one
  consistent treatment," in this default's utility vocabulary.

### Iconography

**Portable:**
- One glyph, one meaning, applied consistently — a symbol shouldn't mean one thing on one screen
  and another thing on the next.
- An icon beside its own label is decorative (`aria-hidden`); an icon-only control needs its own
  accessible name — there's no third option.
- An icon-only interactive control is a real `<button>`, not an anchor styled to look like one —
  this is a WCAG 4.1.2 keyboard-behavior requirement (Enter vs. Space), not a style preference.

**Local (this default's answer):**
- Bootstrap Icons, specifically. Any icon set works as long as it's used consistently and the
  rules above hold.

### Spacing, radius, elevation

**Portable:**
- One spacing scale, applied consistently, rather than ad hoc pixel values chosen per component.
- A small number of named elevations (this default uses two: surface, overlay) rather than an
  open-ended shadow scale — the discipline is "elevation means something," not the specific count.

**Local (this default's answer):**
- Tailwind's default 4px scale, unmodified. The specific values in the Spacing rules of [`spec/foundations.md`](../spec/foundations.md)
  (page gutter, card padding, table cell padding, field spacing) are this app's answers within
  that scale, not universal constants — `design-system-migration`'s own writing-rules guidance
  tags exactly this shape of value as Local ("pick a size and enforce it — the value is yours").

## Retheming checklist

1. Edit `theme.css`'s values, then regenerate `tokens.css` from it (see above) so the two never
   drift apart. Leave the role names alone unless you're also rewriting which component rules
   reference which role.
2. Re-check contrast for anything at the `-700`-equivalent step against your actual background —
   don't assume a different hue clears 4.5:1 at the same scale step Human Essentials measured.
3. If you change spacing scale, radius, or elevation counts, revisit the Portable rules above —
   they describe a discipline (consistency, a small controlled set), not a tolerance for how far
   you can drift from Tailwind's defaults before something else in the audit suite (`table-audit.js`,
   `disclosure-audit.js`) starts reading your new values as a defect. See
   `docs/portability/adapter-reference-app.md` for what happened the one time this was tried for
   real — a reasonable, different spacing choice on a second app tripped several Local pixel
   thresholds baked into the audits themselves, not just the spec.
4. Before using even one `dark:` utility anywhere in the app — not only when deliberately building
   a dark mode — grep for `dark:` across the codebase and verify every match has a real, measured
   (painted-pixel, not declared-value) contrast pairing. "No dark mode has been built" is not
   evidence that no `dark:` utility can render; it can, unconditionally, on any OS-dark-mode
   visitor, whether or not the app ever intended to support the mode at all.
