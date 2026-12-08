# Ruby for Good: Global Design System

> **Archived 2026-12-08. Historical, not normative.** This is the original Human Essentials-specific spec, preserved as evidence and as the input to the generic rewrite ([ADR 17](../../docs/architecture/decisions/0017-archive-the-human-essentials-docs.md), [archive README](README.md)). The live spec is [`design.md`](../../design.md) at the repository root.

This is Ruby for Good's global design system, originally built inside and still used by Human
Essentials. It is normative:
[ADR 0010](../../docs/architecture/decisions/0010-adopt-a-documented-design-system.md) makes this
document the reference for UI work, and
[ADR 0011](../../docs/architecture/decisions/0011-adopt-the-ruby-for-good-design-system.md) makes
Tailwind v4 the system it describes.

If you are building a page, skip to [Building or changing a page](#building-or-changing-a-page).
Otherwise:

| If you want | Read |
| --- | --- |
| To learn the app, as a contributor or a user | [docs/onboarding.md](docs/onboarding.md) |
| To know how the records relate | [docs/domain-model.md](docs/domain-model.md) |
| To know what replaced the old markup | [docs/migration-map.md](docs/migration-map.md) |
| To know what changed and when | [docs/changelog.md](../../docs/changelog.md) |
| To know why a call went the way it did | [docs/design-decisions.md](../../docs/design-decisions.md) |
| Whether a table conforms | [docs/table-audit.md](docs/table-audit.md) |

The components below make more sense once you know what a distribution is, so onboarding first
is not a formality.

## What this app is, and what the UI has to do

Human Essentials is inventory management for diaper banks and essentials banks. A **bank**
receives goods (donations, purchases, product drives), holds them across **storage locations**,
and sends them to **partner agencies**, who request what they need for the families they serve.

Three things about the domain shape almost every screen:

- **Everything belongs to an organization.** 22 models carry `belongs_to :organization`, and a
  user works inside exactly one bank at a time. The organization's name is on every page for
  that reason — see [Multi-tenancy is visible](#multi-tenancy-is-visible).
- **There are two audiences in one app.** Bank staff and partner agencies see different
  vocabularies, different navigation and different shells. A partner asks for "essentials
  requests"; the bank calls the same records "requests".
- **Inventory is a ledger, not a number.** Quantities are derived by replaying events
  (`DonationEvent`, `DistributionEvent`, `AdjustmentEvent`, and eleven more), so a screen that
  shows a quantity is showing a computed figure. That is why totals are rendered carefully,
  with `.numeric`/`.quantity` columns and delimited numbers, rather than as incidental text.

## Status

The migration off Bootstrap 5 + AdminLTE 3.2 is **complete**. Both are removed from the
`Gemfile`, the asset path and the importmap. Every controller except two renders on a design
system layout:

| Controller | Why it is not on a design system layout |
| --- | --- |
| `HistoricalTrends::BaseController` | Abstract. It has no views of its own; its three subclasses are migrated. |
| `StaticController` | `layout false`. The marketing home page and privacy policy are standalone public documents with their own stylesheet, not app screens. |

Anything else rendering `btn`, `card-body`, `form-group`, `col-md-*` or `fa-*` is a defect, not
a page waiting its turn: none of those classes are defined anywhere any more, so they draw
nothing at all. Grep for them — `bin/design/status.rb` reports coverage and
`bin/design/audit.js` audits a page in a real browser, but neither catches a migrated view that
passes a dead class into a partial. That is exactly how four icons stayed invisible on the
bank-side profile editor until after the migration was called complete.

Measured on 2026-08-18: 63 of 65 controllers on a design system layout, 299 of 392 views
carrying design system markup, 30 Stimulus controllers, and no undefined legacy classes left in
`app/views`. [docs/changelog.md](../../docs/changelog.md#current-state) keeps these current.

## Foundations

### Typography

**Portable — one typeface, self-hosted, no CDN request.** The rule is about not shipping two font
stacks and not taking a network dependency to render text — not about which face.

**Local — this default:** **Figtree**, self-hosted from `public/vendor/` and declared once in
`tokens/theme.css`. Every layout sets `font-sans` on `<body>`. There is no second typeface.

**Portable — each text role gets one consistent treatment, applied system-wide, not decided per
page.** **Local — this default's roles:**

| Role | Classes | Notes |
| --- | --- | --- |
| Page title (`h1`) | `text-2xl font-bold tracking-tight text-slate-900` | Exactly one per page, always via the page header partial. |
| Card title (`h2`) | `text-base font-semibold text-slate-900` | Emitted by the card partial. |
| Section title (`h3`) | `text-sm font-semibold text-slate-900` | Inside a card body. |
| Body | `text-sm text-slate-700` | The default reading size in this app. |
| Secondary | `text-sm text-slate-600` | Subtitles, descriptions. |
| Meta | `text-xs text-slate-500` | Timestamps, hints, counts. |
| Field label | `block text-sm font-medium text-slate-700` | Supplied by the simple_form wrapper. |

**Portable — heading level is document structure, not size.** Using a heading tag for its visual
size rather than its outline position (a smaller-looking heading dropped two levels because it
"looked right") breaks the document outline a screen reader relies on. Size is a class; level says
where you are in the document.

<a id="buttons"></a>
**Portable — a repeated destructive control shouldn't shout at rest.** A destructive action that
appears many times on one screen (a row of "Remove" buttons down a form) loses its signal if every
instance is loud — the word and the icon already say what the control does, and color repeating
that on every row says nothing at all. **Local — this default:** a destructive action with no fill
is `ghost_danger`, `slate-600` at rest, rose on hover and focus only. Do not compose `ghost` with
an ad hoc rose text color: two color utilities in one class attribute are resolved by the
cascade, not by attribute order, and the rose silently loses.

### Sentence case

**Local — this default's convention.** design.md's own tagging pass
(`docs/portability/design-md-tagging.md`) calls this out explicitly: picking **a** case
convention and enforcing it consistently is Portable practice; *sentence case specifically*, over
Title Case, is a defensible house-style choice, not a rule that generalizes. Kept as this
project's actual default rather than genericized away — see that tagging doc's "doesn't fit
cleanly" notes for the reasoning.

**Sentence case for everything a person reads**: headings, buttons, labels, table headers,
nav items, flash messages, empty states.

> New donation · Print unfulfilled picklists · Fair market value · Storage locations

Not `New Donation`, `Print Unfulfilled Picklists`, `FMV`. Proper nouns keep their capitals
(NDBN, Human Essentials, a partner's name). This is the house style across Ruby for Good and
it is the single most common review note on UI PRs here.

**Portable — a documentation cross-reference that goes nowhere should be caught mechanically, not
by a reader stumbling on it.** `bin/design/doc-link-audit.rb` resolves every `](#...)` in
`design.md` and `docs/**/*.md` against the headings and `<a id>` anchors of the file it points at,
and reports the ones that miss. (This lived inside `page-audit.rb` until it was extracted as its
own fully portable script — see `docs/portability/phase-3-source-audits.md` — since it has no
Rails dependency at all.) Seven had accumulated here at the time this rule was written, every one
a section that had been *renamed* rather than never written.

**Local — measured evidence for the case rule specifically:** the enforcement had to cover
headings *and* labels, not headings alone — it checked headings only until a specific date, which
is precisely how 52 Title Case labels survived the whole migration on a handful of screens: the
rule existed, nothing measured it, and **a rule with no audit is a suggestion.** The check reports
any capitalized word that is not the first word of the label, and holds two allow-lists for proper
nouns (one for headings, one for labels, the latter carrying ethnicity/nationality terms and a
form name). All-caps tokens are skipped, because an acronym is not Title Case.

**Portable — when you rename a field, search for the string it produces, not just the form
construct that names it.** A label fix alone can miss the same field rendered read-only elsewhere
(a show page, an export) under a different code path. **Local — measured:** fixing the form labels
left another 54 terms Title Case where the same fields were read back on two other screens.

**Portable — an interchange format's header is not UI copy, and the two should be allowed to
diverge deliberately.** A CSV export header is read by whatever downstream tooling keys on it, not
by a person browsing the app — applying a UI copy convention to it can break integrations for no
reader-facing benefit. **Local:** this app's CSV export headers were deliberately left alone,
independent of the views' case convention.

**Portable — a case rule is about what the reader sees, so it has to be enforced at the
presentation layer, not just in the source text.** A `text-transform: uppercase` breaks a
sentence-case rule exactly as much as typing the capitals directly would; enforcement has to check
computed presentation, not just literal strings, or the rule can be silently defeated by CSS.
**Local:** the one `text-transform` in this app's stylesheet is a deliberate `none`, overriding a
browser or library default that would otherwise reintroduce it.

**Local — this default's column heading treatment:** `text-xs font-semibold text-slate-500`, no
`uppercase`, no `tracking-wide`. Anything outside a `<table>` that heads a column has to match it
by hand, which is exactly the kind of duplication the portable rule above (enforce at presentation,
not just in source) exists to catch when it drifts.

### Color

Rules below are tagged **Portable** (hold for any app using this system) or **Local** (this
project's own values — see `tokens/README.md` for the full split and how to retheme). Values
throughout this section are bound through `tokens/theme.css`; a component rule names a role
(`brand-600`, `--color-success`), never a hex code or a Tailwind color name directly.

**Portable — never color alone.** Every colored signal carries a word, and usually an icon
too. A row that is below its minimum quantity says "Below minimum"; an audit's status says
what it is; a partner's state is a pill with a label. This is WCAG 1.4.1, and it is also just
readable — a red cell does not say *why* it is red.

**Portable — semantic tones carry exactly one meaning each**, and four is the count that has
held up in practice. Adding a fifth is a decision to write down, not a default to expect.

**Portable — depth comes from a hairline border, not a shadow.** A card is a light surface with
a 1px border in a slightly darker neutral; the shadow, where used at all, is a hint that
something is raised, not the thing that defines its edge.

**Local — this default's palette.** Brand is **indigo**, declared as a `--color-brand-*` scale
in `tokens/theme.css` so `bg-brand-600`, `text-brand-700` and friends work exactly like any
built-in Tailwind color. Neutrals are Tailwind's **slate**, not redeclared.

| Token | Use |
| --- | --- |
| `brand-600` | Primary button, active nav, focus ring, current page |
| `brand-700` | Primary hover, link text on white |
| `brand-50` / `brand-100` | Tinted surfaces, icon tiles, pills |
| `slate-900` | Headings, emphasized values |
| `slate-700` | Body text |
| `slate-500` | Meta text, muted values |
| `slate-200` | Hairline borders |
| `slate-100` | Dividers, hover fills |
| `slate-50` | Page background, row hover |

**Local — this default's four semantic hues:**

| Tone | Color | Means |
| --- | --- | --- |
| success | emerald | Completed, approved, healthy, nothing to do |
| warning | amber | Needs attention, awaiting someone |
| danger | rose | Destructive, failed, below minimum |
| info | sky | Neutral information, in progress |

<a id="contrast"></a>
**Portable — text and icon color must clear WCAG AA (4.5:1) against its background.** This does
not transfer as a number; it transfers as an obligation to measure your own palette against your
own background, because a ratio that holds for one hue-and-surface pairing says nothing about
another.

**Local — measured for this default:** text tones use the **-700** step; `rose-600` is 4.51:1 on
white, which passes 4.5:1 by a hair, so -600 is only ever used as a border or a filled background
with white text on it, never as small text on white. A different hue, a dark background, or a
different step needs its own measurement — see `evidence-discipline`.

### Spacing, radius, elevation

**Portable — one spacing scale, applied consistently**, rather than ad hoc pixel values chosen
per component. **Portable — a small, named set of elevations** (this default uses two: surface
and overlay) rather than an open-ended shadow scale — the discipline is that elevation means
something specific, not the count of two itself.

**Local — this default's scale:** Tailwind's 4px scale, unmodified. In practice:

| Thing | Value |
| --- | --- |
| Page gutter | `px-4 sm:px-6 lg:px-8`, `py-6` |
| Gap between cards | `gap-6` |
| Card padding | `p-5` (`px-5 py-4` in header and footer strips) |
| Table cell padding | `px-4 py-3` |
| Field spacing | `mb-4` between fields, `mt-1.5` label to input |
| Radius | `rounded-2xl` cards and dialogs, `rounded-lg` controls, `rounded-full` pills and avatars |
| Elevation | `shadow-sm` on cards, `shadow-xl` on dialogs. Nothing else has a shadow. |

A card is white on `slate-50` with `border-slate-200`; the shadow is a hint, not the edge — the
worked example of the hairline-over-shadow rule above.

<a id="a-value-is-not-a-style"></a>
### A value is not a style

**Portable — presentation lives in a class; markup carries a value, never a declaration**, with
exactly one exception: a CSS custom property, because a custom property alone cannot style
anything — some rule elsewhere has to pick it up, which is what keeps this a narrow, checkable
exception rather than a loophole. **Local — this project's enforcement:** `page-audit.rb` fails a
view that declares presentation inline.

The exception exists because two things on screen have a length only the server knows, and neither
can be a class. A share bar's fill is a continuous percentage computed per row, and Tailwind only
compiles the classes it can *see in the source* — so `w-[37.2%]` interpolated at runtime names a
class that does not exist. A Highcharts box's reserved height is worse than that: the same number
has to reach the box **and** the `height` in the chart's JSON config, so a class would be a second
copy of it, and the two disagreeing is exactly the fault [reserving the box](#reserve-the-space-for-what-arrives-late)
was added to prevent.

So the markup carries the **value** and the stylesheet carries the **declaration**:

```erb
<span class="share-fill" style="--share-fill: 37.2%"></span>
<div class="chart-box" style="--chart-height: 320px"></div>
```
```css
.share-fill { width: var(--share-fill, 0%); }
.chart-box  { min-height: var(--chart-height, 0px); }
```

**A custom property cannot style anything on its own** — some rule has to pick it up — which is what
makes this a line rather than a loophole. `style="width: 37.2%"` is a declaration in the markup and
is still a defect, interpolated or not; so is `style="--ok: 1px; color: red"`, because one of its
declarations is presentation. The audit checks every declaration in the attribute, and deliberately
does *not* ask whether ERB built the string: that would let `style="<%= "color: red" %>"` through
and would make the rule about how a value was assembled rather than about what it does.

**Give the property a fallback, and pick the one that fails safe.** `var(--share-fill, 0%)` draws an
empty bar when a row forgets it, so a missing figure reads as no share rather than the whole of it.

The rule used to be *no `style` attribute at all*, which is what the audit's own comment said it was
enforcing — "a hardcoded inline style" — and is not what it did. It counted the two data bindings
too, so the app carried two standing defects that were not defects, and a standing finding is how an
audit stops being read.

<a id="address-fields"></a>
### Address fields

**Reading note.** Unusually for this document, most of what follows is Portable — address input
is governed by WHATWG's `autocomplete` token spec and WCAG 1.3.5, neither of which are Rails or
Tailwind concepts, so the underlying rules transfer almost unchanged. What's Local is the specific
helper (`address_field`) that implements them and, in the second half of this section, this
project's own migration history away from freeform address strings — a fact about this codebase,
not a UI rule.

**Portable — an address is asked for the same way on every screen**, from one shared
implementation rather than each form writing its own labels and validation. **Local — this
default's mechanism:** the `address_field` helper supplies the label, the state list, the ZIP
pattern and the `autocomplete` token; a form that writes its own `label:` for a part of an address
has already drifted.

```erb
<%= f.input :street,  **address_field(:street) %>
<%= f.input :city,    **address_field(:city) %>
<%= f.input :state,   **address_field(:state) %>
<%= f.input :zipcode, **address_field(:zip) %>
```

| Part | Label | `autocomplete` |
| --- | --- | --- |
| Street | Street address | `street-address` |
| Two-line street | Address line 1 / Address line 2 | `address-line1` / `address-line2` |
| City | City | `address-level2` |
| State | State — a list of the 51, never a text box | `address-level1` |
| ZIP | ZIP code | `postal-code` |

**Portable — every address field carries `autocomplete`.** WCAG 1.3.5 Identify Input Purpose is a AA criterion
and the app was failing it everywhere: **17 address inputs measured across the 7 screens that
collect one, and not a single `autocomplete` attribute between them**. (The audit counts 50: it
visits the `new` and `edit` variants of the same forms, and the four freeform boxes have since
become four fields each.) It is also
the largest single usability gain available here: a browser fills a whole address from these tokens
and a diaper bank's volunteer is typing the same addresses repeatedly. The tokens are WHATWG's, and
they are not interchangeable — `street-address` is defined as a *multi-line* whole address, so a
form with two street lines uses `address-line1` and `address-line2` instead, and city and state are
`address-level2`/`address-level1`, named by administrative level rather than by American words.

**Portable — a postal code is text with a numeric input hint, never a number input.** A number input drops the
leading zero from every ZIP in MA, RI, NH, ME, VT, CT, NJ and Puerto Rico, refuses ZIP+4 outright,
and puts a spinner on a field nobody increments. `partner_profiles.program_zip_code` was an integer
*column*, which is where its `type="number"` came from — two of the five values in the seed database
had already lost their leading zero. **A ZIP is an identifier, not a quantity.**

**Portable — mark explicitly, not by omission, when a field is entering someone else's
information.** A caseworker typing a client's ZIP is entering someone else's address, and
autofilling the caseworker's own address into that record would be actively worse than not
filling it — so the field declares `autocomplete="off"` deliberately, rather than leaving the
attribute off and having that read as an oversight (this default calls the option `third_party:
true`). **Portable — one spelling per concept, consistently**, and an acronym stays capitalized
even under a sentence-case convention (`ZIP` here). **Local:** *Guardian ZIP code* is this app's
qualified-label pattern; *Zip code*, *Zipcode* and *Zip Code* were three competing spellings of the
same word before the copy audit caught them.

`pw bin/design/address-audit.js` checks all of it across every screen `route-targets.rb` knows
about, reading each field's role off its **name** rather than from a list of pages — the lesson from
[the tooltip audit](#the-audit-scoped-itself-blind), which carried a hardcoded page list and
reported zero while there were fourteen. **50 address fields, 0 findings.**

It also guards the decision below: **a single freeform `address` input is itself a finding.** No
model stores an address that way any more, so one appearing again means a form has gone back to the
shape the app moved away from, and that should be noticed the day it happens.

<a id="one-box-or-four"></a>
**Local from here on.** The rest of this section is Human Essentials' own migration history away
from freeform address strings — a real decision, with real measurement, but a fact about this
codebase's data model rather than a UI rule with a portable shape. Kept as a worked example of
what an evidenced backfill and its edge cases actually look like, not as something to reimplement.

**All seven screens store an address as parts. There is no freeform address box left.**

`Vendor`, `DonationSite`, `ProductDriveParticipant` and `StorageLocation` each kept a single
`address` string until 2026-09-01, against `Organization`'s four columns and the partner profile's
five. They keep `street`, `city`, `state` and `zipcode` now, through `StructuredAddress` — which is
`Organization`'s own pattern extracted, so `#address` still composes `"street, city, ST zip"` for the
geocoder and the four PDFs, and `#address_changed?` still answers `Geocodable`.

**`#address` is a method, not a column** — the freeform one was dropped by `20260901200000`. It
cannot appear in a query: `where(address: …)`, `find_by(address: …)` and `pluck(:address)` all
raise. Narrow on `street`, `city`, `state` or `zipcode`. `db/seeds.rb` was the one place that had
not noticed, because `ignored_columns` hides an attribute while the SQL keeps resolving against a
column that is still there — so it worked right up to the moment the column went.

**The CSV import templates did not change, and that was the point.** `import_csv` does
`new(row.to_hash)`, so `#address=` parses a whole address on the way in and a bank's saved template
file with one `address` column is still valid. Changing the templates would have been tidier and
would have broken a file 200+ organizations already have on disk, at the moment they are least able
to debug it. The alternative is recorded in `docs/design-decisions.md`.

**The parser never discards text.** It reads from the end inwards, because the end is the part with
a shape: a ZIP is unmistakable, a state is one of 51 known codes, and the last comma separates city
from street. Anything it cannot place stays in `street` whole — so the worst case is a record whose
city needs filling in by hand, never a record missing what somebody typed. It does not guess: a
two-letter word at the end that is not a state code stays part of the street, and an address with no
comma keeps its street intact rather than having a city invented from the last two words.

Measured over the backfill: **18 of 18 addresses compose back to exactly the string they were**, and
10 of 18 split into all four parts. The other 8 keep their text in `street`.

### Iconography

**Portable — one icon set, used consistently, self-hosted with no CDN request.** **Local — this
default:** **Bootstrap Icons**, compiled into the Tailwind bundle. Font Awesome is gone — an
`fa-*` class now renders an empty element: no glyph, no error, just a gap, which is itself worth
knowing before swapping icon sets: removing one without a build-time check for stale references
leaves silent gaps, not errors.

```erb
<i class="bi-plus-lg" aria-hidden="true"></i>
```

Rules — **all Portable**, and independent of which icon set or component library implements them:

- An icon that sits beside its own label is decorative and hidden from assistive tech. There is
  no third option between "decorative" and "carries the accessible name" — an icon is always one
  or the other.
- A control with **only** an icon carries its own accessible name (an `aria-label` or equivalent).
- **An icon-only control is a real `<button>`, never an anchor styled to look like one.** A native
  anchor fires on Enter and ignores Space; the ARIA button pattern requires both, so an anchor that
  *announces* itself as a button and then ignores Space fails **WCAG 4.1.2** — a real behavioral
  bug, not a style nitpick, and one automated accessibility scanning **cannot catch**, because it
  reads markup, not keyboard behavior. Inside a form, an explicit non-submit button type is not
  optional — a bare `<button>` defaults to submit.
- **Icon-only is for a repeating row action, not a one-off.** Repetition supplies the context a
  label would: many identical "remove" icons down a column read as a column of removes, with the
  item beside each one saying which. A single, non-repeated destructive action (in a page header,
  say) gets its words — that's the dividing line, not "icon vs. text" as a blanket preference.
- Icons are aligned once, in one shared place, rather than with per-call-site margins that drift.

**Local — this default's legacy shim:** `IconHelper#fa_icon` still exists and takes the old
icon set's names for ~40 remaining call sites, mapping them to the new set and always setting
the decorative attribute. New code writes the new icon set directly.

<a id="one-glyph-one-meaning"></a>
#### One glyph, one meaning

**Portable — the rules above say how to *mark up* an icon; they don't say which glyph means
what, and that's a separate, equally necessary discipline.** A team can follow every markup rule
correctly and still ship the same glyph meaning two different things on two different screens.
**Portable — machine-check the vocabulary, not just the markup:** a lexicon mapping meaning to
glyph, read by both the audit and the test suite, so the table and the app cannot drift apart, and
adding a new glyph means declaring it first rather than picking one by reflex. **Local — this
default's implementation and vocabulary:** `bin/design/icon-lexicon.json`, checked by
`bin/design/icon-audit.js` and a system spec. Seven real disagreements existed before this
existed. The table itself is entirely this app's own glyph choices:

| Meaning | Glyph | | Meaning | Glyph |
| --- | --- | --- | --- | --- |
| create | `bi-plus-lg` | | print | `bi-printer` |
| edit | `bi-pencil` | | filter | `bi-funnel` |
| view | `bi-eye` | | email | `bi-envelope` |
| delete or remove | `bi-trash` | | complete or approve | `bi-check-circle` |
| **import** | **`bi-box-arrow-in-down`** | | refuse or cancel a record | `bi-x-circle` |
| **export** | **`bi-box-arrow-up`** | | deactivate | `bi-slash-circle` |
| download a file | `bi-download` | | undo or reclaim | `bi-arrow-counterclockwise` |
| upload a file | `bi-upload` | | ask for it again | `bi-arrow-repeat` |
| invite a person | `bi-person-plus` | | promote / demote | `bi-arrow-up-circle` / `bi-arrow-down-circle` |
| remove a person | `bi-person-dash` | | more actions | `bi-three-dots-vertical` |
| manage people | `bi-people` | | change a person's access | `bi-person-gear` |
| reset a password | `bi-key` | | compare with another period | `bi-arrow-left-right` |
| a CSV | `bi-filetype-csv` | | copy to the clipboard | `bi-clipboard` |
| adjust an allocation | `bi-sliders` | | total something up | `bi-calculator` |
| a child | `bi-person-arms-up` | | | |

**Portable — pick one frame of reference for a set of directional glyphs and hold it consistently; do not mix two.** Import/export and upload/download are two different frames (the app's boundary vs. the server), and mixing their glyphs in one row inverts half of them regardless of which frame the reader assumes. **Local — this default's choice:** import points in, export points out, because import and export are movements in and out of a
box, and the box is the app. This app had them the other way round for the length of the migration:
`/donation_sites` shipped **Import wearing an arrow that leaves a tray and Export wearing one that
enters it**, and it was reported as the icons looking swapped, which they were.

The cause was two frames of reference in one row of buttons. *Upload* and *download* are measured
from the **server** — up to it, down to you. *Import* and *export* are measured from the **app** —
in to it, out of it. The words came from one vocabulary and the glyphs from the other, so whichever
frame you read the row in, half of it was inverted. Shopify Polaris ships `ImportIcon` as an arrow
down into a tray and `ExportIcon` as one up out of it; IBM Carbon draws `export` the same way and
ships `download` as a *separate* icon, so it is explicit there that an export is not a download.
Both were fetched and rasterised rather than recalled. `bi-download` stays in the lexicon and now
means only what it says — the **Download example CSV** button in the import dialog, which is on the
same page as an export and is the reason the two could not share a glyph.

**Portable — a generic form verb (commit/abandon this form, not a specific action) carries no glyph**, because a glyph beside the one filled submit button on a page distinguishes it from nothing else on that page. **Local — measured:** *Save*, *Cancel*, *Submit*, *Continue*, *Close*, *Update*
and a wizard's *Next* name no action — they say "commit this form" or "abandon it" — and a form has
exactly one submit, which is the only filled button on the page, so a glyph beside it distinguishes
it from nothing. Same argument this document already makes for [an icon repeated down a
list](#icon-tiles-and-avatars) and for a pill on every row. *Save* arrived carrying Font Awesome's `floppy-o` on
the twelve forms built through `submit_button` and nothing on the twenty-nine built through
`essentials_form_actions`, from a default argument no view mentioned. Measured after: **45 Save
buttons, no glyph on any of them**, and `bi-save` — a floppy disk — is used nowhere.

**Portable — a named action keeps its glyph wherever it appears, including when it's also a form submit.** The dividing line is whether the word names a specific action or only means "commit this form" — not whether the control happens to be a submit button. The filter bar's
*Filter* is a form submit and wears the funnel; the import dialog's *Import CSV* is a form submit
and wears the import arrow. The line is between a word that names what happens and a word that only
says "commit this form" — not between a button and a submit. The first draft of the audit drew it
in the wrong place and flagged both of those.

**Portable — one label, one glyph, checked by comparing a label's glyph across every screen that renders it — not just within one page.** *Invite user* reached three pages wearing `bi-person-plus`, `bi-envelope`
and `bi-plus-lg` between them, because nothing said which was right. The audit compares a label's
glyph across every page that renders it, and treats a menu trigger's trailing `bi-chevron-down` as
the disclosure affordance rather than part of the action. The opposite — one glyph across many
labels — is reported and never failed: twenty-five *New X* buttons sharing `bi-plus-lg` is the
lexicon working.

Two exceptions are carried in the lexicon with their reasons, because an undocumented exception is
indistinguishable from a bug:

- **Next** — the calendar's pager is a `‹ Prev` / `Next ›` pair and points; the request wizard's
  *Next* is a form step and does not.
- **Reject request** — the label toggles to *Close request* while a glyph could not, so a fixed
  `bi-slash-circle` was wrong on every closure. It carries none.

**Portable — a label that means two different things on two different screens is a labeling fault, not an icon problem**, and no glyph choice fixes it. `/requests` had a row
action called **Cancel**, which is the word this app uses on **122 pages** to mean "abandon this
form", while here it destroyed a record. It says *Cancel request* now, as the show page already did.

<a id="icon-helper-aria-defaults"></a>
**Portable — an icon-rendering helper's default accessibility behavior needs to be known and
stated explicitly, not assumed.** A helper that wraps an icon library commonly defaults to
`aria-hidden` on every glyph it renders, which is correct for a decorative icon and silently wrong
for an icon-only control — the control ends up with no accessible name at all, and `title` is not
a reliable substitute since it isn't announced on keyboard focus. Check what your icon helper
actually does by default before relying on it, and say so in your own iconography rules rather
than leaving the next person to discover it by testing a screen reader against a real button.

<a id="icon-contrast-has-no-automated-check"></a>
**Portable — icon contrast (WCAG 1.4.11) has essentially no automated tooling coverage, so a
clean axe/scanner report says nothing about it.** A decorative-looking icon can fail the 3:1
non-text contrast minimum on a page that otherwise reports zero violations, because general-purpose
accessibility scanners are built around text contrast and don't reliably evaluate icon fills or
strokes at all. One reliable structural fix, not a per-icon verification burden: an icon inside a
banner, alert or callout inherits the surrounding text's color (`currentColor`) rather than
setting its own — that locks the icon to whatever ratio the copy beside it is already being
checked against, so one verification covers both instead of needing a second, manual one.

**Portable — the same color token can be simultaneously safe as a decorative icon (clearing 3:1)
and unsafe as body text (failing 4.5:1) against the same background — watch specifically for a
wrapper component that colors both an icon and its adjacent text as one unit.** A shared "this
element is `tone-600`" pattern applied uniformly can pass for the icon inside it and fail for the
text beside it in the same breath, and neither an icon-contrast nor a text-contrast check alone
catches the combination — checking both together, on the same real component, is what does.

### Accessibility

**Reading note.** Target is **WCAG 2.2 AA**. This is the most Portable section in the document by
a wide margin — WCAG criteria and general accessibility mechanics don't belong to any framework —
but it's still worth reading the tags: several items below mix a Portable requirement with a Local
implementation of it (specific classes, specific helpers), and the two are worth being able to
tell apart even here.

These are the rules this app has actually had to enforce:

- **Portable.** One landmark of each kind per document, uniquely labeled if there's more than one
  `<nav>` — never two landmarks of the same kind with the same accessible name.
- **Portable — a skip link is the first focusable element, visible on focus, with real contrast.**
  **Local — this default:** `#222` on white (15.9:1). Deliberately not built with a technique that
  reveals the link via `position: static`, because that shifts the page layout as you tab into it
  — a real, generically-true implementation gotcha, not just this app's preference.
- **Portable.** One `h1` per page, no skipped heading levels below it.
- **Portable.** Every control has a real accessible name — a properly associated label, or an
  `aria-label`/`aria-labelledby`. A `<label>` with no `for` (or not wrapping its control) names
  nothing, silently. **`<label for>` also names nothing on a custom element** (a Web Component, or
  anything using an ARIA input role rather than a native form control) — native label association
  is a browser behavior tied to real form elements, and a custom one needs `aria-label` set
  directly. A second, sharper case for the same fix: a control whose checked/selected state is set
  by script after an async action (a save that completes later, say) should use `aria-label`
  rather than a native label too, even on a real form element — a native label's click-to-toggle
  behavior can race the script-driven state change and leave the two disagreeing about what's
  actually checked.
- **Portable — a link cannot be `disabled`; the HTML attribute doesn't exist for anchors, and an
  "unavailable" link still needs a real non-interactive treatment** (`aria-disabled` on a
  non-interactive element, not a dimmed but still-clickable link). **Local — this default:**
  `UiHelper` renders an unavailable link action as a `<span aria-disabled>` and an unavailable
  form action as a genuinely `disabled` `<button>` — the two cases need different HTML because only
  a real form control can take the `disabled` attribute at all.
- **Portable.** Focus is always visible, on every focusable element, with no exceptions carved
  out. Nothing removes the focus indicator without replacing it with an equally visible one.
  **A focus ring utility with no explicit color set can inherit a fallback that renders
  invisible** — Tailwind v4's ring utilities fall back to `currentColor` when no color is
  specified, so `focus-visible:ring-2` alone can render a same-color-as-text ring that's
  effectively invisible against a matching background, depending on what's inherited at that
  point in the page. Something this load-bearing for accessibility should never depend on an
  implicit fallback — set the color explicitly every time.
- **Portable — a link needs a non-color cue (an underline, typically) on hover and focus at minimum, because color alone often doesn't clear the contrast a link-identification technique requires against surrounding text.** **Local — this default:** one shared `.link-brand` class carries the color and the cue consistently, rather than each call site hand-writing color utilities that drift. The class carries the
  color and an **underline on hover and on `:focus-visible`**. It carries no weight, because weight
  belongs to the context: a table cell is already `font-medium` and the link inherits it, a list of
  nineteen item names should not be medium on every line, and a link in a sentence adds it.
  Hand-writing `text-brand-700 hover:text-brand-800` is a defect and `page-audit.rb` reports it —
  there were **71 of them in 13 different shapes** before the class existed.

  **Why the cue is not optional.** Measured against the prose these links sit in, the brand color
  is **1.04:1** on `slate-600`, **1.31:1** on `slate-700` and **2.26:1** on `slate-900`. WCAG
  technique G183 asks for **3:1** when color is the only thing marking a link, so color here is
  doing essentially nothing. Against white it is 7.90:1, so the links are perfectly *readable* —
  they were simply not *identifiable*. Before the class, 3 of 78 link strings had any hover cue and
  6 had any focus style.

- **Portable — a link inside running prose needs a permanent visual cue (not just hover/focus), because a reader scanning a paragraph has to recognize it as a link before pointing at it (WCAG 1.4.1).** A link that's its own visually distinct block (a table cell, a list item) doesn't need this — there's no adjacent body text to be confused with. **Local — this default:** `class: "link-brand font-medium
  underline"`. The hover cue is not enough inside prose: a reader scanning a paragraph has to know
  it is a link before pointing at it — WCAG 1.4.1, and axe reports it as `link-in-text-block`. A
  link that is its own block — a table cell, a list item, a card row — takes no *permanent*
  underline, because there is no adjacent body text to be confused with and a whole underlined
  column is noise; the hover and focus cue covers it.
<a id="user-supplied-links"></a>
- **Portable — user-supplied URLs are a real injection vector and need scheme validation *and* render-time sanitization, not one or the other.** A `javascript:` URL rendered through `link_to` executes in whoever views the page's session — this is a genuine, non-theoretical class of stored XSS, not a style rule. Validate at write time **and** guard at render time, because a row can reach the database by a path that skipped validation (import, console, a restored backup) — the render-time guard is what actually protects a reader. An unanchored scheme pattern (matching a substring rather than the whole value) is not real protection; it's defeated by a scheme prefix followed by a decoy. **Local — this default:** `essentials_external_link` for a
  link that is nothing but the URL, `essentials_safe_href` where the call site builds its own link
  and needs to keep its classes and accessible name. Both accept `http` and `https` and nothing
  else.

  This is not theoretical. `Organization#url` validated with `URI::DEFAULT_PARSER.make_regexp` and
  no scheme argument, which accepts **any** scheme, so `javascript:alert(document.cookie)` was a
  valid organization URL — and the organization page rendered that field with `link_to`. An
  organization admin sets it; anyone who views the page and clicks runs script in their own
  session. Brakeman's `LinkToHref` found it, at weak confidence, once a merge from `main` bumped
  its version.

  **And restricting the scheme is not enough on its own.** `format:` is not anchored, so the
  pattern matches a *substring*: `BroadcastAnnouncement#link` already restricted the scheme to
  `http https` and still accepted `"javascript:alert(1) http://decoy.example.com"` — a field
  rendered as the "More info" link on every user's dashboard. `HttpUrlValidatable::HTTP_URL` is
  anchored.

  Two layers, deliberately. The validation guards one write path; the helper guards the render, for
  a row that arrived by import, by console, or from a database restored from before the validation
  existed. A dangerous URL renders as **plain text rather than nothing**, because the reader should
  still see what the field holds — a bank looking at a nonsense URL is how it gets corrected.

<a id="inert-on-arrival"></a>
- **Portable — a control that leads nowhere is disabled only when pressing it would cost something.** A no-op control (a calendar's "Today" when already on today) is a smaller cost than a disabled control someone has to reason about — but only when the state a press would have led to is already visible some other way; a no-op with no visible confirmation is worse than either option. Several
  can be pressed before they can do anything: Today on a calendar that opens on today, "Reset
  search" before a search, [pagination's ends](#pagination). The line is what the press actually
  does.
  - **Costs something → disable it.** "Reset search" with nothing searched is a full page reload for
    no change; a pagination end is a navigation to where you already are. Both are links, and a link
    cannot be `disabled` — it stays focusable and clickable and announces nothing — so an
    unavailable one is a `<span aria-disabled>`, which
    `essentials_link_button(..., available: false, reason: "…")` renders with the reason as sr-only
    text.
  - **Costs nothing → leave it live.** Today on today calls an idempotent function and returns.
    Dimming it was tried and **reverted**: the case against disabled controls is aimed at ones that
    *gate* a task, and every calendar a reader already arrives with — Google, Outlook, Apple, Notion
    — keeps Today pressable. A no-op is a smaller price than a control someone has to reason about.
    The reasoning, and the measurements that nearly went the other way, are in
    [design-decisions.md](../../docs/design-decisions.md).
  - **A no-op is only tolerable when the state it would take you to is visible.** Today is marked in
    all three calendar views now; it was marked in *none* of the list view, and fixing that mattered
    more than the button ever did.
- **Portable.** Disclosure state is announced — an expand/collapse control carries the ARIA state attributes that say what it currently controls and whether that's open.
- **Color is never the only signal** (see [Color](#color)).
- **Portable — WCAG 1.4.11's 3:1 non-text contrast minimum applies to a UI component's boundary
  only when that boundary is the *sole* signal identifying it as a control** — it is not a blanket
  "every border needs 3:1" rule, and over-applying it produces false findings against controls
  that are already identifiable another way. A bare input or checkbox with nothing but a hairline
  border needs that border at 3:1, because the border is the only thing saying "this is
  interactive." An outlined button doesn't need its border alone to clear it — the label, padding
  and shape already identify it as a control, so the border is redundant reinforcement rather than
  the sole signal. A filled button has no border requirement at all, since its fill does the
  identifying. A card or table divider isn't a UI component in the criterion's sense to begin with,
  so 1.4.11 doesn't apply to it. Check what's actually doing the identifying before flagging (or
  clearing) a border on this criterion.
- **Portable.** The document's language attribute is bound to whatever actually decides the
  rendered language, not hardcoded — and the viewport meta tag never locks zoom.

The browser audit (`bin/design/audit.js`) checks the mechanical half of this — heading order,
unlabeled controls, nameless buttons, duplicate landmarks, leftover Bootstrap classes,
console errors — on any page you point it at. It does not replace reading the page with a
keyboard.

<a id="wcag-coverage"></a>
#### What is checked, and by what

**Portable — the criteria themselves and the discipline of tracking coverage explicitly.** **Local
— the "Verified by" column**, which names this project's own audit scripts. The criteria are WCAG
2.2 itself, not this app's — the table transfers as a coverage-tracking template for any app
targeting the same conformance level; what has to change per project is which tool verifies which
row, and "Not applicable" rows need re-justifying against your own app's actual feature surface,
not copied from this one's.

**WCAG 2.2 AA is 55 success criteria.** This is all of them, and what verifies each — because the
useful question about a suite reporting zero is not what it found but what it looked at.

| Criterion | Level | Verified by |
| --- | --- | --- |
| 1.1.1 Non-text content | A | axe · `tooltip-audit` (every icon-only control named) |
| 1.2.1–1.2.5 Media | A/AA | **Not applicable** — 0 `<video>`, `<audio>` elements in the app |
| 1.3.1 Info and relationships | A | axe · `page-audit` (table headers, `scope`) |
| 1.3.2 Meaningful sequence | A | axe · `keyboard-audit` (tab order follows the page) |
| 1.3.3 Sensory characteristics | A | `copy-audit` (no "click the button on the right") |
| 1.3.4 Orientation | AA | **Not applicable** — no orientation lock in CSS or the viewport tag |
| 1.3.5 Identify input purpose | AA | `address-audit` · `form-validation-audit` |
| 1.4.1 Use of color | A | design system rule — a status pill carries a word, not only a hue |
| 1.4.2 Audio control | A | **Not applicable** — no audio |
| 1.4.3 Contrast (minimum) | AA | axe, on 155 screens |
| 1.4.4 Resize text | AA | `wcag-manual --all` (200% zoom), on 139 screens |
| 1.4.5 Images of text | AA | **Not applicable** — no images of text; the one logo is an upload |
| 1.4.10 Reflow | AA | `wcag-manual --all` (320px), on 139 screens · `responsive-audit` |
| 1.4.11 Non-text contrast | AA | measured per component in this document; axe in part |
| 1.4.12 Text spacing | AA | `wcag-manual --all`, on 139 screens — what is clipped *only after* the spacing is applied |
| 1.4.13 Content on hover or focus | AA | `tooltip-audit` (hoverable, dismissible, persistent) |
| 2.1.1 Keyboard | A | `wcag-manual --all` on 139 screens · `keyboard-audit` on 142 |
| 2.1.2 No keyboard trap | A | `keyboard-audit` |
| 2.1.4 Character key shortcuts | A | **Not applicable** — the only document-level key is Escape, which is not a character |
| 2.2.1 Timing adjustable | A | **Exempt** — the session is 7 days, and 2.2.1 exempts limits over 20 hours |
| 2.2.2 Pause, stop, hide | A | **Not applicable** — no auto-updating or moving content; no `setInterval` |
| 2.3.1 Three flashes | A | **Not applicable** — nothing flashes |
| 2.4.1 Bypass blocks | A | `wcag-manual`, on 139 screens |
| 2.4.2 Page titled | A | `wcag-manual`, on 139 screens, including uniqueness across all of them |
| 2.4.3 Focus order | A | `keyboard-audit` |
| 2.4.4 Link purpose (in context) | A | `copy-audit` (no "click here") |
| 2.4.5 Multiple ways | AA | `wayfinding-audit` (nav, breadcrumbs, and every screen reachable and leavable) |
| 2.4.6 Headings and labels | AA | `page-audit` (sentence case, descriptive) · `copy-audit` |
| 2.4.7 Focus visible | AA | `wcag-manual --all` on 139 screens · `keyboard-audit` |
| **2.4.11 Focus not obscured (min)** | **AA** | **`wcag22-audit`** — see below |
| 2.5.1 Pointer gestures | A | `wcag22-audit`'s 2.5.7 check — the rail's drag has a click alternative |
| 2.5.2 Pointer cancellation | A | the rail acts on `pointerdown`, as a native scrollbar does, and is reversible |
| 2.5.3 Label in name | A | `tooltip-audit` (the tooltip and the accessible name agree) |
| 2.5.4 Motion actuation | A | **Not applicable** — nothing is operated by motion |
| **2.5.7 Dragging movements** | **AA** | **`wcag22-audit`** |
| 2.5.8 Target size (minimum) | AA | design system rule — 24px minimum, measured per component |
| 3.1.1 Language of page | A | `wcag-manual`, on 139 screens |
| 3.1.2 Language of parts | AA | **Not applicable** — one language per document, bound to `I18n.locale` |
| 3.2.1 On focus | A | `keyboard-audit` (focus alone changes nothing) |
| 3.2.2 On input | A | the filter bar applies on change into a frame: a change of *content*, not of context, and announced in a live region |
| 3.2.3 Consistent navigation | AA | `shell-first-audit` · `wayfinding-audit` |
| 3.2.4 Consistent identification | AA | `icon-audit` and its lexicon — one meaning per glyph across 124 screens |
| **3.2.6 Consistent help** | **A** | **`wcag22-audit`** |
| 3.3.1 Error identification | A | `form-validation-audit` |
| 3.3.2 Labels or instructions | AA | axe · `form-validation-audit` |
| 3.3.3 Error suggestion | AA | `form-validation-audit` |
| 3.3.4 Error prevention | AA | the confirmation dialog on every destructive action, `confirm-audit` |
| **3.3.7 Redundant entry** | **A** | **`wcag22-audit`**, over the request → distribution flow |
| **3.3.8 Accessible authentication** | **AA** | **`wcag22-audit`** — paste is not blocked, and the fields carry autocomplete tokens |
| 4.1.2 Name, role, value | A | axe · `tooltip-audit` · `disclosure-audit` |
| 4.1.3 Status messages | AA | the live regions on the filter bar and row selection |

4.1.1 Parsing is **not** listed: WCAG 2.2 removed it.

**The five in bold had no check of any kind until 2026-09-02.** The suite was built against WCAG
2.1 and reported zero for a long time — accurately, and against a version of the standard superseded
in October 2023. A clean report is a statement about the questions asked.

<a id="auditing-the-audits"></a>
#### Every check is tested twice, and the second test is the one that matters

**Portable, entirely — and already generalized.** This subsection is pure audit-writing
methodology with no Human Essentials content in it at all. It's kept here as the place this
project actually learned it, with this project's own real numbers, but the reusable version — the
same positive/negative-control discipline, the same "vacuous pass," "wrong metric" and "no
baseline" failure taxonomy — lives in this repo's `audit-suite` skill, already written for any
project rather than this one. Read it there if you're building checks for a different app; read
here for the evidence that it's not theoretical.

Five checks reported failures the app did not have, in two days. Every one had been "verified" the
usual way — plant the defect it is meant to catch, watch it fire — and every one passed that test.
**A check that fires when it should not still fires when it should.** Planting a defect proves a
check *can* report; it says nothing about whether it reports the right thing.

So `pw bin/design/audit-selftest.js` gives each check two controls:

- **Positive** — the page is broken in the way the criterion is about. The check must report. This
  catches a check that examines nothing.
- **Negative** — the page is changed in a way that is *not* a violation. The check must stay silent.

Every one of the five would have been caught by a negative control:

| Check | The benign case it wrongly flagged |
| --- | --- |
| 2.5.7 | a table that only just overflows, so the thumb fills the track |
| 2.5.7 | a region already scrolled to its limit by an earlier check |
| 3.2.6 | the same navigation on a page carrying five times the content |
| 1.4.12 | a label hidden with the `sr-only` technique, clipped by design |
| 2.4.7 | a focus ring that transitions in rather than appearing instantly |

The mutations are injected into a live page rather than written to app files: reversible, fast, and
impossible to leave behind in a working tree.

**And a check that examined nothing has not passed.** Each check in `wcag22-audit.js` counts what it
looked at and the run prints the tally — `2.4.11×150  2.5.7×20  3.2.6×143  3.3.7×1  3.3.8×3`. A zero
is a failure, not a silence. That is the shape 3.3.7 had when it was named in the audit's header and
printed in its pass line with no implementation at all, and the shape `consistentHelp` had when it
matched an href that only one of the three roles has.

**The failure modes worth knowing before writing the next check**, all observed here:

| | What it looks like |
| --- | --- |
| Vacuous pass | reports nothing because it examined nothing |
| No baseline | measures an absolute state, not the change the criterion is about |
| Read before settle | reads computed style in the same tick as the event that changes it |
| Order dependence | an earlier check left the page in a state this one depends on |
| Fixture assumption | a geometry or data shape that holds on the page it was written against |
| Wrong metric | measures a real quantity that is not the one the rule is about |

<a id="focus-not-obscured"></a>
**Portable — a page with any fixed/sticky chrome (a bottom bar, frozen table columns) needs to
compensate the browser's own focus-scrolling behavior, or a focused control can land completely
hidden underneath that chrome.** The browser scrolls a newly focused element only as far as the
edge of the viewport, which is exactly where fixed chrome sits — CSS's `scroll-padding` is the
general-purpose remedy WCAG 2.2's own understanding document names for this. **Local — this
default's measurements:** applied on `html` for the scroll rail and on `.table-scroll` for the
frozen columns, sized to this app's own rail height and column widths, discovered on
`/items/quantity_and_location` where a focused link was measured completely covered.

## Components

**Portable — components are the one definition of a repeated composite pattern, reached for
before writing a one-off utility string at each call site.** **Local — this default's
implementation:** Ruby helpers in `app/helpers/essentials_ui_helper.rb` and partials under
`app/views/shared/essentials/`.

### Buttons

**Portable — one treatment per role, decomposed as two independent axes: what the action *means*
(variant) and what *context* it appears in (size) — not decided freshly per button.**
**Local — this default's variants and sizes:**

| Variant | Looks like | Use for |
| --- | --- | --- |
| `:primary` | Filled indigo | The one action the page is for |
| `:secondary` | White, slate border | Everything else |
| `:danger` | Filled rose | Destroys or rejects something |
| `:ghost` | No border, tinted on hover | Row actions, toolbar actions |

| Size | Use for |
| --- | --- |
| `:sm` | Inside a table row or a dense toolbar |
| `:md` | Page and section actions (default) |

```erb
<%= essentials_link_button "New donation", new_donation_path, icon: "bi-plus-lg" %>
<%= essentials_action_button "Deactivate", deactivate_partner_path(partner),
      method: :put, variant: :danger, confirm: "Are you sure?" %>
<button class="<%= essentials_button_classes(variant: :secondary, size: :sm) %>">Filter</button>
```

**Portable — a control that changes state is never a plain link (a GET).** State-changing actions
need a real form submission (correct HTTP verb, CSRF protection, a double-submit guard) — a link
styled as a button is still, mechanically, a navigation. **Local — this default's split:**
`essentials_link_button` is a `GET` that navigates; `essentials_action_button` goes through
`button_to`, handling the verb, CSRF token and `disable_with` automatically.

**`UiHelper` is the older API and it still works.** `new_button_to`, `edit_button_to`,
`delete_button_to`, `submit_button` and the rest have ~100 call sites; they now emit design
system classes and Bootstrap Icons, and their `type:`/`size:` options map onto the variants
above. Its own comment still holds: *anytime a button or pseudo-button is displayed, it
should be through one of these methods.*

### Row actions

**Reading note.** This is the single largest section in this document (~700 lines) and — per
`docs/portability/design-md-tagging.md`'s tagging pass — the most Local-heavy: dense with exact
pixel measurements (`349px`, `size-7`, `168–273px`), Human Essentials' own Rails helper names
(`essentials_row_icon_link`, `essentials_action_button`), and page-specific evidence (`/vendors`,
`/organization`). Tagging every sentence individually would be both unreliable at this density and
beside the point — this section's value *as a section* is that it's a single, fully-worked case
study of a real migration, evidence and all, and that's worth keeping intact rather than
dissolving into isolated rule fragments.

What follows instead: the rules below that hold regardless of stack, framework, or component
vocabulary, surfaced up front with links into where each is argued in full. Everything else in
this section — including most of what these same paragraphs say — is Local: a real, working,
evidenced answer for *this* app's implementation, worth reading as an example of how to reach a
decision like this, not as a rule to inherit unmodified.

**Portable, surfaced from this section:**

- A varying action set forces the menu regardless of how few actions there are at any one moment
  — judge *whether it can vary* from the code, not from what one seed of data happens to show
  ([collapse threshold](#collapse-by-table), [judged from code not a seed](#varies-in-code-not-in-a-seed)).
- A chart's series count is a decision the design makes, never a number the data hands it
  ([series count](#series-count-is-a-constant)); break a chart down by a grouping the data
  already has, not a cut invented for the chart
  ([grouping](#stack-by-a-grouping-the-bank-maintains)).
- A chart answers one question and a table beside it answers the rest; a chart with more series
  than its palette has colors to distinguish them is not a chart; a chart that draws nothing
  until a button is pressed has already failed ([chart answers one question](#a-chart-answers-one-question)).
- Color is never the sole distinguisher between data series, and there's a hard ceiling on how
  many series a palette can distinguish at all — this is a measured constraint, not a taste
  question (see the in-place correction under [series count](#series-count-is-a-constant)).
- A sparkline or share bar that conveys meaning through its shape/fill alone needs a text
  alternative beside it — `aria-hidden` on the visual, the actual figure or a described peak in
  text ([sparkline](#a-sparkline-per-row), [share bar](#a-share-bar-goes-in-the-row)).
- The cell that identifies a table row is a real header cell (`<th scope="row">`), not styled to
  merely look like one ([row header](#a-row-header-is-a-cell)) — a WCAG/semantics rule, not a
  visual preference.
- Bounded, one-row-per-entity data (a report) doesn't need pagination; unbounded, one-row-per-event
  data (an index/ledger) does ([reports don't paginate](#reports-do-not-paginate)).
- An icon-only control gets its accessible name from a real attribute (`aria-label` or
  equivalent) and, if it also carries a visual tooltip, that tooltip is a genuine hoverable,
  focusable, dismissible mechanism — never the browser's native `title`, which is inaccessible on
  several axes at once ([tooltips](#tooltips), WCAG 1.4.13). A tooltip and an accessible name that
  say the same thing shouldn't both be announced — hide the visual tooltip from assistive tech
  once the name already carries it.
- A menu trigger that opens a *known* menu (a kebab, an overflow) doesn't need its own tooltip —
  the thing it opens already names its contents. A dismiss control whose action is self-evident
  from context (it sits inside the exact thing it removes) can skip a tooltip too, but only when
  that's declared explicitly on the element, never inferred from "it happens to sit near text"
  ([kebab](#tooltips), [chip dismiss](#tooltips)).
- An interactive control's visibility can't depend on hover — there's no hover on touch, and a
  keyboard user can't reach a control that doesn't exist yet. Reveal-on-hover is not an acceptable
  way to reduce visual clutter.
- A `position: fixed` element trapped inside an ancestor with its own stacking context needs to
  escape that ancestor by actually moving in the DOM, not just visually — `overflow` and stacking
  context are two different escapes and fixing one doesn't fix the other
  ([portalled panel](#a-fixed-panel-is-portalled)).
- A destructive or state-changing action should be confirmed through the app's own UI, not the
  browser's native `confirm()` — the native dialog is unstyleable, blocks the main thread
  synchronously, and can't be intercepted or tested the way real UI can
  ([app confirms](#the-app-confirms-not-the-browser)).
- Every interactive control needs an accessible name that's actually distinct from its siblings —
  a page with four controls all announcing the identical name is a real defect a screen reader
  user can't work around, even if it looks fine visually
  ([named by its row](#a-row-action-is-named-by-its-row)).
- Prefer *offering* an action that might fail and explaining the failure clearly over silently
  disabling it — disabling a control removes information from everyone to protect against a
  state only some records are in; the one exception is when there's no request to make at all (the
  action doesn't apply to *you*, not to the record's state), which is the one case actually worth
  disabling for ([offer and explain](#offer-it-and-explain), [disable only for who you are](#disable-only-for-who-you-are)).

The rest of this section is the Local, worked-through detail behind each of those, plus a great
deal more that's specific to this app's own components, measurements, and Rails implementation —
read on for the case study; read the list above for what travels.

**Every action in a table row uses `:ghost`, whatever it does.** A table is read down a column,
so a second weight implies a hierarchy that does not survive the next row — on a partner list
"Review profile" and "Request recertification" are each the main thing to do for their own row,
and emphasizing one of them tracks the action's name rather than its importance. Destructive row
actions use **`:ghost_danger`** — `slate-600` at rest, rose on hover and focus. Not `:ghost` with
`extra: "text-rose-700"`, which is what 27 views did and what none of them got: two color
utilities in one class attribute are resolved by the cascade, not by attribute order. The
confirmation is what protects the user, not the color.

`:primary` belongs in the page header, once. If a row action looks like the page's main action,
the page has as many main actions as it has rows.

<a id="collapse-by-table"></a>
**The threshold is per table, not per row — and a varying action set is itself a reason to
collapse.** Both halves were learned the hard way, from a column that was reported as jarring:

- **If any row in a table can reach three actions, every row in that table gets the menu.** Applied
  per row, one table ends up with three inline buttons on some rows and one on others.
- **Or drop to two, where one of the three was a View the first cell already provides.** The rule is
  about reaching three, not about the menu being the only cure, and both barcode tables show the
  cheaper answer: `/barcode_items` and then `/admin/barcode_items` carried View, Edit and Delete
  inline — 349px, once the widest actions column in the app — and the View goes because the record's
  name in the first cell links to it. That leaves a settled pair, always both present, so they stay
  inline: two clicks saved over a menu, and the column cannot move because nothing in it is
  conditional. Prefer this where it applies; a menu holding two unconditional actions is the thing
  `row-actions-audit` files as an advisory.
- **If *which* actions exist depends on status, role or state, use the menu whatever the count.**
  `/partners` chose its actions from a five-branch `case` on partner status, so reading down one
  screen the column measured **170, 120, 170, 241, 0 and 170px** — a different label, a different
  width, and sometimes nothing at all. The trigger is the same 28px on every row whatever sits
  inside it, which is the entire point: the column stops moving. `/organization`'s users table did
  the same thing by role.
- **Below that, actions stay inline.** A table with a settled one or two keeps them visible and one
  click away. `/barcode_items` showed **View, Edit and Delete** inline for **349px** — the widest
  actions column in the app; dropping the View (its first cell links to the record) leaves a pair
  that is always both present, so those stay visible.

<a id="varies-in-code-not-in-a-seed"></a>
**Judge "does the set vary?" from the code, not from one screen.** `bin/design/row-actions-audit.js`
reports a menu holding two or fewer as **advisory**, not a failure, and this is why: `/items` builds
*Delete*, *Deactivate* or a **disabled** *Deactivate* from the item's state, and on seed data every
row happens to land in the same branch. Rendered once it looks like a settled pair inside a menu —
the shape the rule says to open up — and it is correctly collapsed. The audit sees one render; the
`case` in the row partial is the answer.

<a id="row-action-heights"></a>
<a id="every-chart-has-a-table"></a>
**Every chart has a table of the same figures beside it, and reserves its own height.** Both were
half-kept. The activity graph was the last chart in the app with no table under it, and the only one
not going through `shared/_highcharts` — so it reserved no box at all, which is the exact shape of
the defect that measured **CLS 0.352** on the trend pages. It renders through the partial now, with
a three-row table beneath.

`shared/_highcharts` takes **one** height and uses it for the reserved box and the chart, so the two
cannot disagree. `spec/system/layout_shift_system_spec.rb` asserts *that they are equal* rather than
that either is a particular number — it hard-coded `850px` and broke the day the chart got shorter,
which is a spec pinning an implementation detail instead of the rule.

<a id="comparing-is-not-filtering"></a>
**Comparing is a view option, and it does not go in the filter bar.** A filter *narrows* what is
shown; *Compare with the previous period* adds a reference series and narrows nothing. It sits on
the chart card's `actions:`, as a link, so it works with no JavaScript and reads as what it does.

That distinction had a hard edge here. The bar **folds everything behind a disclosure past two
controls**, and that limit is measured — two plus the gap is about 530px against 656px of card at
the narrowest width the table stays a table, and three do not fit. Adding a comparison checkbox as a
third filter hid the month range behind a button, one change after the range had been given to the
page at all. **A third control in a bar does not cost a third of the row; it costs the whole row.**

**The comparison is the window shifted back by its own length** — twelve months becomes the twelve
before it, six becomes the six before. Not "the same months last year", which is a different
question and answers it wrongly for any window that is not a whole year.

It is drawn as **one dashed gray line over the columns**, not a second set of columns: two column
series a month is the crowding this chart was rebuilt to escape, at n=2. And it is in the **table**
as well — a `tfoot` row of the same figures, named with the window it covers — because a dashed gray
line is exactly the kind of thing a reader who cannot see it needs written down.

**The change is stated in words.** *"Total 167,278, up 241% on the previous period."* A percentage on
its own reads as a quantity, and a colored arrow is a signal only some readers get.

<a id="a-filter-fills-its-cell"></a>
**A filter control fills its grid cell.** The bar lays its controls out on a grid — 271px columns
with a 12px gap at the widest breakpoint — and a control with its own fixed width sits narrow inside
that cell, so the *visible* gap is the grid's plus whatever is left over. Both trend pickers carried
`sm:w-64`, which is 256 in a 271px cell: **12px of gap read as 27**, and it was reported as too much
padding. This document already said it — *"the inline controls use the panel's own grid, so a control
is the same width whether the bar folds or not"* — and two controls did it anyway.
`spec/system/filter_control_width_system_spec.rb` asserts the gap **equals the grid's own**, rather
than any particular number.

<a id="a-hint-is-a-sentence"></a>
**A hint is a sentence, and ends like one.** Measured when the rule was written down: **21 of the
app's hints ended in a full stop and 3 did not** — and two of those three were the same rule written
two ways, *"500 character maximum"* beside *"500 characters maximum."* `bin/design/copy-audit.rb`
has a check for it, with probes, so the 3 cannot come back.

The same audit's corpus is the place to look for the rest of the app's explanatory prose: **card
subtitles, page-header subtitles and filter hints**, 38 distinct strings across 129 pages at the time
of writing.

<a id="a-subtitle-answers-the-readers-question"></a>
**A subtitle answers the reader's question, not the writer's.** The table on a trend page said
*"Narrowed to what you are comparing"* — which names what the code did and leaves the reader to work
out what is left. It says **"27 of 47 items."** now, which is the app's own habit everywhere else:
*"10 donations, from July 1 to October 1"*, *"The 20 most recent of 23 users added in the last week."*
**Prefer a figure to a description of a state.**

The same fault, twice more, both fixed in the same pass:

- *"Cached, so it may be up to 24 hours behind"* — a sentence about our infrastructure, in a word
  most readers do not use, and untrue besides.
- **One spelling per thing.** *Zip code*, *Zip Code*, *Zip Codes Served* and *Zipcode* were four
  spellings of the same words across seven places, three of them Title Case against
  [sentence case](#sentence-case). They are all *Zip code* now.

<a id="a-hint-goes-under-the-control"></a>
**A hint goes under the control, in `FILTER_HINT_CLASSES`.** *"Whole months. Ends with the current
one."* under the date range; *"Up to 4. Leave empty for everything."* under Compare. Both say a rule
the control cannot show and an option label should not have to carry — an explanation inside an
option is re-read every time the list opens and is invisible while it is shut. They are wired with
`aria-describedby`, so a screen reader hears the rule with the control rather than after it.

<a id="say-what-the-page-is-not-how-it-is-built"></a>
**A subtitle says what the page is, not how it is built.** The trend pages read *"Cached, so it may
be up to 24 hours behind"* — a sentence about our infrastructure, in a word most readers do not use,
qualifying figures they came to trust. It was also **no longer true**: the nightly job that made it
true was writing a cache key the page had stopped reading. They say *"How much came in and went out,
month by month"* now, and the figures are recomputed every five minutes so there is nothing to
apologize for.

<a id="one-control-for-what-a-page-is-about"></a>
**One control for what the page is about, and it applies on close.** The trend pages had two — a
single-select category filter in the bar, and a checkbox on every table row — which are two answers
to *"what am I looking at"*. `shared/compare_picker` is one: a searchable, grouped, multi-select
list holding **categories and items together**, because somebody thinking *"how are nappies doing"*
should not have to know first which of the two nappies is.

**Ticking rows in a table was the wrong control, and the numbers say why.** Ticking the 21st of 47
rows lost **1,702px of scroll**, cost a full document reload, and left the row off screen. Four
choices were four reloads and four scroll-downs. The picker is **one request for four choices and no
scrolling at all** — measured.

- **Applied on close, not on change.** A range is one answer and commits on change; a *set* is not
  finished until you stop adding to it. `popover_controller` dispatches `popover:close` so a panel
  applying on close has one place to listen rather than three — it closes from the trigger, from
  Escape and from a click outside.
- **`event.stopPropagation()` on the checkbox.** These boxes are inside the filter bar's form and
  the bar submits on any change that reaches it: left to bubble, the first tick navigated
  immediately, which is the friction this control exists to remove, reintroduced one level down.
- **The count is in the control; the names are in a row beneath the bar.** Four chips are **659px**
  and the Compare cell is **256** — inside the field they wrapped to three rows, made the control
  **166px against the date range's 38**, and pushed the chart **120px down the page**. Under the bar
  they have **1,120px**, sit on one line, and cost a fixed **26px** however many there are. Carbon's
  `MultiSelect` puts a `selectionCount` badge in the field for the same reason; Polaris ships `Tag`
  for a row, and Material distinguishes an *input chip* inside a text field from a *filter chip* in
  a chip set. `shared/compare_chips` is the row.
- **The row is prefixed `Comparing:`**, so the relationship to the control a row above is carried by
  a word and not by position alone. Each chip carries its series' dash pattern, so the row is the
  chart's key as well.
- **Its chips are links, not form controls.** The row is outside the bar's form — it has to be, to
  have the width — and a link needs no JavaScript and no second controller. Each is the page minus
  that one selection.
- **`Clear comparison`, not `Clear all`.** The bar has its own *Clear all* and that one resets the
  date range too; two controls with the same word doing different things is the fault the row action
  called *Cancel* had.
- **A group heading is `text-xs font-semibold text-slate-500`** — sentence case, no `uppercase`, no
  tracking, exactly as [sentence case](#sentence-case) requires of any heading over a column. A
  heading over an empty group is hidden with it, because a heading over nothing is noise.

**The cap is four, and the number is measured.** Both non-color distinguishers run out there: four
dash patterns — solid, dashed, dotted, dash-dot — are the most that stay distinct at 2px, and on
real figures a fourth direct label is the first to collide (end-gaps of 55 and 18px at three lines,
**6px** at four, against the 16px a 12px label needs). **Color is not the distinguisher and cannot
be** — of 28 pairs from an eight-color candidate set, **none** clears 3:1 across normal vision and
deuteranopia, protanopia and tritanopia. Each line *is* ≥3:1 against the white plot, which is the
separate thing WCAG 1.4.11 asks.

At the cap the remaining boxes are disabled, in the browser *and* on the server, and the panel says
**"4 of 4 chosen. Clear one to add another."** The four already chosen stay tickable, so there is
always a way out. A box that lets you tick a fifth and then silently drops it is worse than one that
will not be ticked.

<a id="marker-shape-is-a-third-channel"></a>
**Portable — marker shape (circle, square, triangle, diamond) is a third channel, independent of
both color and dash pattern, worth reaching for before accepting a lower series cap.** Where dash
pattern alone is close to its own limit (the four-pattern ceiling measured above), a distinct
marker shape at each line's data points adds a second non-color distinguisher layered on top of
it rather than competing with it — the two are read differently (a dash pattern along the whole
line versus a mark at discrete points) and so don't collide with each other the way two colors or
two dash patterns would. Not yet measured against this app's own charts, so treat the cap above as
what's proven and marker shape as the documented next lever, not as a claim that the cap becomes
higher than four without checking.

<a id="choosing-from-an-unbounded-list"></a>
**A control for choosing from an unbounded list is a searchable popover, not a select.**
`shared/category_picker` is the same shape as the date and month range pickers — trigger, panel,
hidden field — with a filter box above the list, and the count in the label so the length is visible
before it is opened. Filtering happens in the browser: the whole list is already in the page, and a
round trip to narrow a list you are holding is slower than the typing that started it.

**This is not yet the app's general answer, and that is worth knowing.** Measured across 142 selects
on 98 pages: 81 have ten options or fewer, **54 have more than 50**, the longest is a **153-option**
time zone picker, and until now **none** had any search. GOV.UK maintains `accessible-autocomplete`
as a separate component for exactly this, and Carbon and Polaris both ship a `ComboBox` distinct from
their Select. If this pattern is right here it is right for those 54 too; extracting it is a
decision someone should take deliberately rather than let happen page by page.

<a id="series-count-is-a-constant"></a>
**A chart's series count is a constant the design picks. It is never a number the data supplies.**
The trend charts drew one series per item — 47 — and were rebuilt around that. Then the rebuild drew
one band per *item category*, which is four in this database and **unbounded in the app**:
`ItemCategory` has no count validation and no database constraint, any signed-in bank user can add
one, and with 46–55 items a bank could have 51. Changing what a series means did not change the
fault, because the count still came from the data.

Every analytics product meets this and none answers it with a better palette:

| | |
| --- | --- |
| Google Analytics 4 | the **table drives the chart** — tick rows to plot them, capped at a handful |
| Amplitude, Mixpanel, Datadog, Grafana | **top N with an explicit *Other***; Grafana says *"showing top 20 of 143 series"* |
| Stripe | **never breaks the chart down** — one total, composition in a table |

Before adding a breakdown to a chart, ask **what sets the number of series, and is it in the
design's hands or the user's**. "Four fits the palette" is the wrong thing to check; "what makes it
four" is the right one.

<a id="stack-by-a-grouping-the-bank-maintains"></a>
**Break a chart down by something the data already groups by, not by a cut you invent.** With no
category chosen the chart **stacks by item category** — four bands here, from a grouping the bank
maintains — and choosing one narrows to a single series. This is the composition view that
*top 8 and Other* was rejected for: a top-N cut is a choice the reader cannot see being made, and
here "Other" would have been a quarter of everything distributed.

- **`Uncategorized` is an option, not an omission.** 16 of the 51 items here have no category, so
  leaving it out would hide almost a third of the catalog behind a filter with no way to reach it.
- **It stacks only when there is more than one band with data.** An organization that does not use
  categories gets the single-series chart unchanged, which is also what you get the moment you
  narrow to one.
- **The band colors are capped by the palette**, `CHART_BAND_COLORS`, not by the data. Past about
  eight a legend stops being a key — the fault the 47-series chart was rebuilt to escape.

  > *Corrected 2026-08-31.* This originally added "ordered so adjacent bands differ in lightness as
  > well as hue". **That is false and I wrote it without measuring.** Sky is luminance 0.33 and teal
  > 0.37. Measured against WCAG 1.4.11's 3:1 floor under normal vision and three kinds of color
  > blindness, **all six pairs of the four bands this app draws fail**, the worst at **1.03:1**.
  > Worse, it cannot be fixed by choosing better colors: **at most three fills can be mutually 3:1
  > apart on white** — the luminance steps are 0.0, 0.10, 0.40 and the next is past white — and only
  > two of those are also 3:1 against the card. **Four bands distinguished by fill alone is
  > arithmetically impossible.** Options are at `docs/mockups/stacked-chart-accessibility.html`.
- The stack's **total** is printed on top, from `stackLabels`, so the same figure stays on screen
  whichever shape the chart is in.

<a id="a-period-chart-takes-a-period-range"></a>
**A period chart takes a period range.** The date filter on the six other report pages is
**day**-granular. Over a chart that buckets by **month** that produces **partial months at both
ends** — a first and last column short for a reason the chart cannot state, which a reader takes for
a fall rather than an artifact of the range. So the trend pages get
`shared/month_range_picker`: the same popover, the same presets-left / custom-right layout, the same
apply-as-you-choose behavior, and a native month field instead of a date one.

The industry splits on exactly this line, and every resolution of it is one of three:

| | |
| --- | --- |
| Xero, QuickBooks | month/year pickers on monthly reports — a partial month cannot be expressed |
| Grafana `TimeRangePicker`, Metabase | granularity is a control of its own, beside the window |
| Google Analytics 4 | day granularity kept, and the incomplete period **marked** |

**The current month is offered, not withheld until it completes.** *"How are we doing this month"* is
the question people ask most of a trend, and a control that cannot answer it sends them to count
rows. It is never silently compared with a whole month either — GA4's answer, and the app's:

- the column is drawn in a lighter fill with a border
- the table header for that month reads *"so far"* under the month
- the card subtitle says *"Sep 2026 is still running."*

Two of those are words. **A fill is a color by another name**, and this document does not allow
color alone; the fill is the least of the three signals rather than the only one.

**It is not on the axis, and that is deliberate.** *"so far"* under the last category put one label
on two lines — **29px against every other label's 14** — so a single column's label was twice its
neighbors' height and the axis 12px deeper for one word. Of the four places the marking was made,
the axis was the only one that cost symmetry and the only one not also carried in words, so it is
the one that went.

**What the window leaves out is said out loud.** A distribution can be dated ahead of itself — **10
of them here, 82 line items** — and a *trend* is what happened, not what is booked, so those records
are outside the series by design. The page says so in a callout and links to the distributions list.
Dropping them without a word would make the chart quietly wrong for anyone who knows they exist. The
callout does not appear on donations or purchases, which are recorded after the fact and have none.

**A filter goes in the filter bar, not in the page header's actions.** The month picker shipped in
`actions:` and came out **142px wide, hard right**, against the **271px, left-aligned** the same
control gets on the six report pages that already had one. That slot is a right-aligned flex row
sized for buttons; it shrinks a labeled control to its content. The picker brings **no form of its
own** either — like the date range picker it sits *inside* the bar's form and contributes one hidden
field, and the change dispatched on that field is what the bar's auto-submit acts on.

Two things a new control in the bar has to do, both learned by getting them wrong:

- **Mark what "unfiltered" means.** `data-default-value` on the hidden field, or the bar counts a
  range that is always set as a filter and shows *Clear all* on a page nobody has filtered.
- **Keep its own inner fields out of the count.** `filter_summary_controller` skips a `type="date"`
  inside `[data-controller~='date-range']`; `<input type="month">` is not `type="date"`, so the two
  fields inside the popover were each counted as a filter of their own until the rule was widened.

A long window is the one thing this does not yet handle well: 24 months is 27 columns and **653px of
overflow**. The table scrolls, which 1.4.10 exempts, but a line rather than columns is the better
answer past about 18 points, and it is not built.

<a id="a-chart-answers-one-question"></a>
**A chart answers one question, and the table beside it answers the rest.** The three trend pages
drew **one column series per item** — 47, 34 and 37 of them — each created `visible: false`, so the
page opened with an 850px box, a legend of 47 names, and nothing drawn. Pressing *Select all* was
worse: 47 series across 12 months in a 1034px plot is **about 1.8px a bar**, keyed by a **191px
legend** over a **ten-color palette**, so five different items shared every swatch and the legend
could not identify a bar even in principle.

They plot **one total per month** now: one series, one color, no legend, the figure printed on each
column so it can be read exactly rather than estimated off an axis. **55px bars at 1440, 10px at
320.** The chart says *how much, and when*; the table directly beneath says *which item*, in full.
A top-8-and-Other cut was drawn up and rejected for that reason — it would have set a partial answer
beside a complete one.

The rules that came out of it:

- **A chart with more series than the palette has colors is not a chart.** Bootstrap Icons aside,
  a legend can only identify a series if its swatch is unique. Past about eight, choose a different
  shape rather than a longer legend.
- **A chart that draws nothing until you press a button has already failed.** `Select all` and
  `Deselect all` are gone from `shared/_highcharts` with the reason they existed.
- **Height is part of the design.** 850px pushed the figures below the fold on every screen. 320
  leaves the table visible, which matters because the table is the accessible representation.

<a id="dense"></a>
**`.data-table.dense` for a table that is wide by construction.** 16px of horizontal cell padding is
right for five columns and is the single largest cost in fifteen: **32px a column, 480px of a
1,423px table**, more than a third of it spent on air. `dense` takes the horizontal padding to 10px
and leaves the vertical padding alone, so row height and the 24px target rules are untouched.

Reach for it only when the column count is fixed by the data — twelve months plus a name, a trend
and a total — not to squeeze a table that has too many columns for a different reason.

**Where the width actually goes.** The monthly trend table scrolled at 1440 by **305px**, and the
sparkline column was only 140 of it. **The twelve month columns were 1,054px** — 74% of the table —
and what set them was the *heading*, `Sep 2025`, eight characters over a five-character figure. The
three trims together, in the order they paid:

| | saved |
| --- | --- |
| `Sep 2025` → `Sep 25` (`last_12_months_short`) | ~190px |
| `dense` padding, 16px → 10px | ~180px |
| Trend column 124px → 64px, and the heading to one word | ~76px |

Measured after: **no scroll at 1366, 1440, 1512 or 1920**, and 1280 down from 465px of overflow to
81. Fifteen columns do not fit in 1280 and the table scrolls there, which is what `.table-scroll` is
for and what **WCAG 1.4.10 exempts data tables from**. The lesson is the one the first measurement
gave: **look at what is setting the width before trimming what looks widest.**

<a id="a-sparkline-per-row"></a>
**A sparkline gives every row a trend without spending a color.** `essentials_sparkline(values,
months:)` renders inline SVG on the server — 47 to a page, none interactive, so a charting library
would cost an instance per row and a layout shift with it. Shopify's `polaris-viz` ships
`SparkLineChart` as its own component for the same reason: a trend inside a row is a different
problem from a series inside a legend.

```erb
<td class="trend"><%= essentials_sparkline(item[:data], months: months) %></td>
```

**The drawing is `aria-hidden` and the cell carries an `sr-only` sentence naming the peak and its
month** — *"Peaks at 3,042 in Aug 2026."* That is not a restatement of the row, whose twelve figures
are already read out; it is the one thing the *shape* says that reading twelve numbers in order does
not hand you. An `aria-hidden` drawing with nothing beside it would leave the cell silent, which is
worse than no sparkline.

`.trend` fixes the column at 124px so the shapes line up into something you can read *down*. Ragged
sparklines are not comparable, which is the only reason to have them in a table at all.

<a id="a-share-bar-goes-in-the-row"></a>
**A share bar goes in the row, not in a chart above it.** `.share` is a track and a fill with the
percentage beside it, and it is the standard shape for *top N by a measure* — GA4's report tables and
Stripe's breakdowns both do it. It is also the shape that obeys
[the series-count rule](#series-count-is-a-constant): **a bar per row scales to any number of rows**,
where a series per row is a count taken from the data.

**The bar is `aria-hidden` and the percentage is its text alternative**, so the column says the same
thing to a reader who cannot see the fill — and on a phone, where the stacked layout collapses the
track to nothing, the figure is what survives. Pair it with `.rank`, which is a position rather than a
quantity and so is narrow and quiet.

<a id="every-report-is-a-table"></a>
**Every report is a table.** `/reports/manufacturer_donations_summary` was the one that was not: a
`<div class="manufacturer">` per row, with that class defined nowhere, so the only link into a
manufacturer rendered in near-black with no underline. **Four of its six faults were consequences of
having no columns** — the figure had no unit, the date the query already selected was never shown,
there was no total, and nothing lined up to be read down. A table fixed all four without computing
anything new.

The other two are worth naming because they are not table faults and would have survived one:

- **A page action belongs in the page header.** *New donation* sat in the card body, between the
  list and the footer, which is where a form's submit goes. `shared/filtered_card` takes an
  `actions:` local now, so every report can put one there.
- **A figure does not repeat its own label.** *"Manufacturers donating: 1 Manufacturer"* — the word
  twice, and a capital M mid-value against [sentence case](#sentence-case).

<a id="a-row-header-is-a-cell"></a>
**A row header is a cell, and takes a cell's padding.** `.data-table` styles `thead th`, `tbody td`
and `tfoot th`; it did not style `tbody th`, so a table that labels its rows with
`<th scope="row">` — which is what lets a screen reader say *"Kids (Size 2), March, 3,042"* instead
of reading a bare number — lost its padding and sat flush against the edge of the card. The three
historical trend tables did. Reported as *"padding missing on both sides"*, and it was missing on
both, because a cell with no horizontal padding has neither.

Use `<th scope="row">` for the column that identifies the row. It is the accessible thing to do and
it now costs nothing.

<a id="reports-do-not-paginate"></a>
**A report does not paginate; an index does.** Asked whether pagination had been applied to the
reports: no, and it should not be. Every report table here is **one row per item**, so its length is
bounded by the bank's catalog — dozens — while an index table is one row per transaction and
unbounded. Measured: 27, 46 and 47 rows on the itemized reports and 47 on the monthly trend. A
report is also read whole, exported whole and printed whole, and a pager breaks all three: you
cannot scan a year of an item's figures if a quarter of them are on page 2.
`spec/system/report_tables_system_spec.rb` pins the absence, so it reads as a decision rather than
an omission.

**Every visible control in an actions column is an icon at `size-7`.** `essentials_row_icon_link`
and `essentials_row_icon_action`, or `icon_only: true`. 28px is the kebab trigger's height, so a
column mixing the two does not step by 2px — that was visible on `/vendors` and `/requests`. **The
28 is ours**, derived from that trigger; Carbon and Salesforce both ship uniform icon-only row
actions, which is the part they evidence, at their own sizes.

**Two controls escaped this rule for the whole migration, each hidden by a different blind spot.**
The re-send invitation button on `/organization` is built in `UsersHelper`, not in a template, and
the check for classes that style nothing read `app/views` only — so it stayed at **14×20** with
`btn btn-outline-primary btn-xs` until 2026-09-08 while every audit reported clean. Markup built in
a helper is bound by every rule on this page, and `undefined-classes.py` reads `app/helpers` now.

The row disclosure on `/items/inventory` is the other, and it was *not* hidden — `responsive-audit`
reported it at every width. It hand-wrote a near-copy of `ROW_ICON_CLASSES` that dropped `size-7`,
giving **20×28**, and the report was ignored as noise because the same audit flickered between 8
and 9 findings for an unrelated reason. **A permanently noisy check is a check whose true findings
get filed as noise**; both were fixed the same day, the flicker first. `item_system_spec.rb` now
pins the 28×28.

<a id="row-actions-live-in-the-actions-column"></a>
**And it lives in the actions column, not loose in a data cell.** `/events` put its funnel inline in
the *Refers to* cell: a 34×30 ghost button three pixels from a 24px record link, in the table's
narrowest column (93px), on 24 of the 25 rows — the one without it being the snapshot row, which has
no record to narrow to. Reported as *"the alignment looks wrong"*, and it was three faults at once:
the wrong size, because it was hand-rolled rather than `essentials_row_icon_link`; the wrong place,
because a row action in a data cell has nothing to line up with; and a ragged column, because the
one row without it had a differently-shaped cell in the middle of the table.

Moving it made the table **narrower**, which is the opposite of what adding a column should do:
107px of hidden columns became **45px** at 1440. Two of the three columns it touched had been
stretched by content that did not belong to them.

A row that genuinely has no action still renders `<td class="cell-actions"></td>`. A row short of a
cell pulls the frozen column out of line, and `row-actions-audit.js` reports "some rows carry no
action" as an advisory rather than a defect — correct where the row has no record to act on, a
defect where one was forgotten, and it cannot tell which from one render.

**Icon-only is what makes the frozen column affordable.** A pinned column occupies its width
permanently, so the labels had to go somewhere. Measured at 1024, a labeled pair ran **168–273px**
and the same pair as icons is a uniform **94px** — narrower than three of the five kebab columns.
The alternative, collapsing everything into a menu, would have hidden a one-click action behind two
clicks on every row forever; [the collapse rule](#collapse-by-table) is unchanged and still decides
menu-or-not on its own terms.

<a id="tooltips"></a>
**An icon-only control is named by `aria-label` and `data-tooltip`, never `title`.** The `title`
attribute is browser chrome: unstyleable, different on every OS, silent on keyboard focus, gone on a
timer, and neither hoverable nor dismissible — three failures of WCAG 1.4.13, which is the argument
and is checkable on its own. Each of these ships a component for naming an icon-only control rather
than leaving it to `title`: Carbon's `Button` with `hasIconOnly` and `iconDescription`, Primer's
`IconButton`, MUI's `Tooltip` around an `IconButton`, Ant Design's `Tooltip`, Salesforce's
`lightning-button-icon` with `alternativeText`, Atlassian's `Tooltip`. Naming the components is the
evidence; "not one of them uses `title`" was a claim about six products I had not checked
exhaustively.

`tooltip_controller` is mounted on both shells and shows `.tip-bubble` on **hover and focus**,
dismissible with Escape, hoverable, persistent. Three rules:

- **The bubble is `aria-hidden` and the control keeps its `aria-label`.** They carry the same
  string; describing the control with the bubble as well would announce the action twice. The same
  rule, for the same reason, as [the clipped-cell bubble](#clipped-cell-bubble).
- **`title` is removed, not left alongside** — two tooltips for one control, ours immediately and
  the browser's a second later on top of it.
- **It opens below and flips left** when the window would clip it, which the frozen actions column
  makes routine. On scroll it is re-placed rather than dropped: moving focus to a control below the
  fold *scrolls*, and hiding then would starve the one case that most needs a name.

<a id="a-fixed-panel-is-portalled"></a>
**An open `fixed` popover panel is moved to `<body>`, and put back when it closes.**
`position: fixed` escapes an ancestor's *overflow* — which is what `popover-fixed-value` was added
for — but **not its stacking context**. The actions column is a `position: sticky` cell now, and
trapped inside it the panel's `z-30` resolved below the scroll rail's `z-index: 20`: measured in the
test environment, the rail spanned y=417–441, the *Deactivate* item's center was y=423, and
`elementFromPoint` returned `.table-rail-track`. The click never reached the menu.

This is the same move `table_scroll_controller` already makes for the rail itself, and for the same
reason: **the only reliable escape from an ancestor you do not control is not to be inside it.** A
comment node holds the panel's place so it returns exactly where it was, and `disconnect` removes a
still-portalled panel so a Turbo render cannot strand one on the body.

Two consequences worth knowing. The trigger carries **`aria-controls`** and the panel an **`id`** —
recommended by the ARIA menu-button pattern anyway, and now the only reliable way to pair them.
And a spec finds the trigger in the row but **the panel on the page**: `open_row_menu` does this
for you.

**Update, 2026-11-21 — this exact portal rule is now built into `<rfg-popover>` itself, and
`<rfg-menu>` is a portable component built on top of it.** The same Material/Carbon/Primer sweep
that promoted the tooltip above found this kebab menu already fully specified here too, with no
portable implementation. Building it surfaced a real gap in `<rfg-popover>` the Rails
`tooltip_controller.js`-style implementation never had to face: a `<slot>` only projects its
assigned content while it stays inside the physical DOM subtree of its own shadow host, so a first
attempt at the portal (moving the panel while it still contained one) silently broke real content
rendering inside it — confirmed against `<rfg-popover>`'s own pre-existing
`<rfg-date-range-picker>` consumer, not a new one. Fixed by rendering `<rfg-popover>` into light
DOM instead (the same fix `<rfg-button>` already needed for unrelated reasons) and moving real
captured children into marker positions rather than slotting them — see `components/README.md`.
`<rfg-menu>` extends `RfgPopover` as a real subclass (`role="menu"`, arrow-key navigation, closes
on selecting an item) rather than composing an instance of it, for the same reason: composing
through a second, forwarded `<slot>` reintroduced the identical breakage one level removed.

**Update, 2026-11-21 — `<rfg-menu>` now carries its own panel padding, found migrating Human
Essentials' real kebab/account menus onto it.** `<rfg-popover>`'s own panel padding (`0.75rem`,
uniform, built for arbitrary dialog-shaped content) insets a menu's items from the panel edge,
which breaks the edge-to-edge hover/click target this section's own markup always had (`py-1` on
the panel, each item's own padding running to the panel's full width). `<rfg-combobox>` had already
solved the identical problem for its own option rows with its own scoped override; `<rfg-menu>`
now does the same — its own small stylesheet, injected alongside `<rfg-popover>`'s, overriding
the panel to `0.25rem 0` padding and a `12rem` minimum width (a floor, not
`<rfg-segmented-control>`'s kind of fixed token — a consuming app can still widen one with its own
CSS).

**Correction, same day — the rule above never actually applied.** It was written as `rfg-menu
.rfg-popover-panel`, a descendant-combinator selector, and never verified against the one state
that matters: once open, `<rfg-popover>`'s own `open()` portals the panel straight to `<body>`
unconditionally, so it stops being a descendant of `<rfg-menu>` at all from that moment on —
confirmed by checking computed styles on a real, open account menu (`padding: 12px`, `<rfg-popover>`'s
own generic value, not the `4px` this section just described) rather than trusting the earlier
screenshot, which looked close enough at a glance not to raise suspicion. Fixed by matching the
panel's own `role="menu"` attribute instead, which travels with it wherever it's portalled. The
identical bug, same root cause, was found in `<rfg-combobox>`'s own equivalent rule at the same
time — see that section below.

<a id="menu-items-have-a-default-look"></a>
**Update, 2026-11-27 — menu items have a default look, and the panel uses the control radius.**
"Items are any markup" left every app to style them, and SkillRx didn't: its account menu showed
"Sign out" as an unstyled button (no padding, 16px text, no hover) in a 16px-radius panel that read
as a speech bubble. **Portable — a component that accepts arbitrary children still owes them a
default look, or the first app that forgets ships the browser's.** `<rfg-menu>` now styles
`[role="menuitem"]` in `@layer base` (below an app's own classes, above Tailwind's preflight), makes
a wrapping `<form>` a block, and gives the panel `--radius-control`. Checked by
`components-menu--under-a-css-reset`; the old component fails all three of its checks.

**The kebab trigger gets no tooltip.** It is a menu opener rather than an action, `aria-haspopup`
already identifies it, and "More actions for <this row>" repeated down every row is noise — the menu
it opens carries the labels.

**A chip's dismiss gets no tooltip either, and says so with `data-chip-dismiss`.** The rule exists
because a lone glyph is the only clue to what a control does; a chip's ✕ sits inside the label it
removes, so the label is already on screen and a bubble would repeat it. MUI's `Chip onDelete`,
Ant Design's closable `Tag`, Carbon's `DismissibleTag` and Primer's `Token` all ship the ✕ with an
accessible name and no tooltip. It still needs `aria-label`, and still gets checked for one.

The attribute is there so the exemption is **declared rather than inferred**. The obvious test —
*its parent has visible text* — would have exempted the `/events` funnel too, since that sat in a
cell beside a record link. An exemption a component opts into cannot widen behind anyone's back.

**Touch has no hover, so below the stacking breakpoint the labels come back as words.** A card has
room the row never had.

`pw bin/design/tooltip-audit.js` checks all of it — named, tooltipped, no `title`, tooltip agrees
with the name — and then, once in a real browser, that the bubble appears on keyboard focus, is
`aria-hidden`, and goes on Escape. **640 icon-only controls across 153 screens, 0 defects.**

**Update, 2026-11-21 — this is now `<rfg-tooltip>`, a portable component (see
`components/README.md` and the installable-component-layer ADR), not only a Rails/Stimulus
implementation.** A Material/Carbon/Primer comparison sweep found every rule above already
documented and already audited, here, in full — but never promoted past the Local
`tooltip_controller.js` this section was originally written from, despite auditing a pattern that
every one of those systems ships as a first-class component. `<rfg-tooltip>` is built from that
exact implementation (same hover/focus/Escape/hoverable behavior, same flip-left/flip-up
positioning, same aria-hidden-bubble-plus-aria-label rule), not re-derived — the bubble is still
appended straight to `<body>`, never through the component's own shadow root, for the identical
reason the portalled-panel rule below exists.

<a id="the-audit-scoped-itself-blind"></a>
**It used to read `main .cell-actions` on 25 hardcoded pages, and reported 0 defects while there
were 14.** Both halves of that scope were wrong in the same way. The rule is about an *icon-only
control*, not about where one sits, so a funnel in a data cell on `/events` was never looked at;
and a hardcoded page list goes stale in silence, so nine `/new` and `/edit` forms carrying a
barcode-scan button were never visited. It walks every screen `route-targets.rb` knows about now
and reads every control whose visible text is empty — 153 screens against 25, and 640 controls
against 364.

It is not the first. `route-targets.rb` skipped `devise/`, so the route sweep never visited the two
screens serving 200 OK with no layout at all; `row-actions-audit.js` read the last cell of every
table and called `/events` ragged; the confirm audit pressed the controls it knew about. **An
audit's scope is a claim, and it is the claim least likely to be checked** — a clean report says
nothing about what was never visited. When one reports zero, the question to ask is what it looked
at.

<a id="actions-column-header"></a>
**The actions column header is `<th scope="col" class="text-right">Actions</th>` — visible.**
Always present, always `scope="col"`, always right-aligned, on all 43 tables. Four variants were in
use before: 33 hidden and plural, **8 visible**, one `<th>Action` with no `scope` and no alignment,
and one hidden and singular.

**Industry is split, and it splits on what the column holds.** Salesforce Lightning uses assistive
text, GOV.UK uses `govuk-visually-hidden`, Carbon and Atlassian render it empty with an accessible
name; **Ant Design shows it**. The W3C tables tutorial only requires that every column *have* a
header, visible or not.

**Visible, because most of these columns are now a single unlabeled glyph.** When a column held
labeled buttons — *Edit*, *Delete* — it described itself and the header was redundant, which is the
case the hidden convention is built for. Collapsing nine tables turned most of them into one "⋯".
A column whose entire visible content is one glyph is where the header does real work.

It costs **15px** on `/partners` and `/items` and 18px on `/donation_sites` — measured, after an
earlier version of this rule justified hiding it on width and overstated that.

**Three or more row actions collapse into a menu.** `shared/essentials/row_actions`. Five labeled
buttons made the actions column **331px** on `/distributions` — wider than Total items, Total value
and Status together, and the second-widest column in the table. Collapsed it is **60px**. This is a
named pattern rather than a convention: Carbon ships an `OverflowMenu` documented for table rows,
Salesforce Lightning calls it *row-level actions*, Polaris renders them as an `ActionList` in a
`Popover`, and GitHub, Drive, Gmail, Notion, Linear and Stripe all end a row with a kebab.

- **A visible primary only where the row does not already link to its record.** `/vendors` and
  `/requests` keep a **View**; `/distributions`, `/items` and `/purchases` do not, because their
  first cell is already a link to exactly that page — a View button beside it is two controls with
  one destination, which is what the tab-actions pass removed.
- **Always visible, never hover-revealed.** Several of the consumer apps reveal the kebab on hover.
  There is no hover on a phone, and a keyboard user cannot reach a control that does not exist yet.
- **The disclosure pattern, not the ARIA menu pattern.** A popover of links moved through with Tab.
  `popover_controller` gives Escape, focus back to the trigger, `aria-expanded` and click-outside;
  it does not do arrow-key movement, and promising `role="menu"` without that is worse than not
  promising it. The trigger takes `aria-haspopup` and a label naming the row — *"More actions for
  distribution 24"* — or a screen reader hears "button" once per row.
- **`data-popover-fixed-value="true"`.** The menu lives inside `.table-scroll`, whose
  `overflow-x: auto` forces `overflow-y` to compute to `auto` as well, so an absolutely positioned
  panel is clipped on **both** axes and the last row's menu was cut off by the bottom of the table.
  Fixed positioning is opt-in, because the account menu and date picker have no clipping ancestor
  and moving with the page is the better default.
- **`size-7`, not the 38px control height.** A row action is `sm` everywhere else; a 38px trigger
  made every distribution row 10px taller. 28px still clears WCAG 2.5.8's 24×24 floor.
<a id="the-app-confirms-not-the-browser"></a>
**The app confirms, not the browser.** `data-confirm` on any control opens the design system's
`<dialog>` — `shared/essentials/confirm_dialog`, one per shell, filled in by
`confirm_dialog_controller.js`. No call site changed: all 44 carry `data-confirm` and always did.

The dialog names the action on its confirm button — **Delete**, not "Continue" — and reddens it for
a destructive variant. Both are derived from the control's own tone, so a call site cannot put a red
button on a harmless action.

<a id="why-intercept-the-click"></a>
**It intercepts the click rather than overriding `Rails.confirm`.** rails-ujs's confirm hook is
**synchronous** — it must return true or false immediately — and a `<dialog>` resolves when someone
presses a button. There is no way to answer synchronously from one. So the click is caught in the
*capture* phase before rails-ujs sees it, and replayed if the answer is yes.

Two details that are easy to get wrong and were:

- **`stopImmediatePropagation`, not just `preventDefault`.** rails-ujs binds on `document`; merely
  preventing the default still lets its handler run and raise its own native confirm.
- **The replay removes `data-confirm` from the element first.** Marking it as already-answered is
  not enough — rails-ujs still sees the attribute on the way past. It goes back afterwards so the
  next click asks again.

`window.essentialsConfirm({message:, title:, label:, tone:})` returns a promise, for the one place
that cannot use `data-confirm`: `utils/donations.js` guards a large donation from inside its own
click handler. Anything else should use the attribute.

**And it is checked by pressing it.** `pw bin/design/confirm-audit.js` walks every page as three
roles, finds every `data-confirm`, opens the menu it is behind, **presses it, and dismisses it** —
**59 confirmations on 22 pages**, reporting any that raises a native box, opens nothing, arrives
with an empty message, or is destructive without the red button. It never accepts, so nothing is
deleted. `spec/system/confirm_dialog_system_spec.rb` pins the same contract in CI.

This is here because it was reported: *Delete* on `/product_drives/:id` drew the browser's own box.
The controller, the partial and the test helper had all been rolled out of the working tree at once,
and the layouts with them — and nothing failed, because nothing looked. Thirteen spec files drive
this dialog through `spec/support/confirm_dialog.rb`, but only at the call sites they happen to
exercise, and that one had no spec. **A mechanism that only one call site's spec would notice is a
mechanism nobody is watching.**

<a id="a-row-action-is-named-by-its-row"></a>
**A row's menu is named by something no two rows share.** The trigger's label is *"More actions
for X"*, and X has to identify the row. `/organization` passed `User#display_name`, which falls back
to the literal string *"Name Not Provided"* — so **four triggers on that page had the same
accessible name**, indistinguishable to a screen reader and to anything automating the page. It
passes `preferred_name` now, which falls back to the email. The cell still *shows* "Name Not
Provided"; that is a fine thing to display and a useless thing to be called.

<a id="a-menu-item-is-not-a-button"></a>
**A menu item is not a button — do not render one through `essentials_action_button`.** That helper
applies `essentials_button_classes`, which is `inline-flex justify-center` plus the size's own
padding, and wraps the form in `form_class: "inline-block"`. In a menu that is wrong twice:
`inline-flex` beats the item's `flex w-full`, and an inline-block form inside the actions cell —
which is `text-right` — shrink-wraps and floats to the right edge.

Measured on `/vendors` before the fix: *Edit* at **x=1 across 222px**, *Deactivate* at **x=117,
106px wide**, in the same 224px menu. Every enabled action in every row menu looked like that. A
menu item is a plain `button_to` carrying `item_classes` and `form_class: "block"`.

Keep `data-turbo=false` when you do: these submit from inside a results turbo-frame, and Turbo
intercepting them is what made *Reactivate* silently do nothing about half the time.

<a id="offer-it-and-explain"></a>
- **An action that will fail is offered anyway, and the server explains.** Do not disable a row
  action because of the record's *state* — offer it, let the request be made, and answer with a
  flash that gives the reason **and the next step**.

  ```
  Adult Briefs (Medium/Large) still has stock in a storage location, or belongs to a kit.
  Move or distribute the remaining stock and remove it from any kits, then deactivate it.
  ```

  This went through two earlier shapes and both were worse. **Omitting** the action made the column
  ragged and answered nothing. **Disabling** it with the reason as `sr-only` text meant a screen
  reader heard the explanation and everyone else saw a grayed-out word — reported as confusing, and
  worth remembering as a rule: *optimizing an affordance for assistive technology is not a reason to
  withhold it from everyone else.* Making that reason visible fixed the silence but not the shape: a
  line under a label has room for a phrase, and what a user needs is **what to do about it**.

  **And it does not confirm first.** A confirmation guards a destructive act that is about to
  happen; nothing is about to happen on this branch, so there is nothing to guard. Asking "are you
  sure you want to deactivate this?" about something that cannot occur — and only revealing that
  it never could *after* the answer — is two steps to a dead end. The `confirm:` goes on the branch
  that can succeed and is omitted from the one that cannot. Same button, same label; one asks
  because something will happen, the other does not because nothing will.

  The cost is honest: the click is spent before the answer arrives. It buys a menu whose items are
  all live, all one line, and a reason with room to be useful. GOV.UK take the same position and
  avoid disabled controls entirely.

<a id="disable-only-for-who-you-are"></a>
- **Disable only when there is no request to make.** The exception is an action unavailable because
  of *who you are* rather than the record's state — you cannot change your own membership on the
  organization's users table. There is no attempt to send and therefore nothing for a flash to
  answer, so it stays a disabled item with a visible reason under the label. A form action gets a
  genuinely `disabled` `<button>` and a link action a `<span aria-disabled>`; only a form control
  can be `disabled`.

  **Dim the label, not the item.** `opacity-60` on the whole row painted the reason at **2.32:1**
  against white. [1.4.3](#contrast) exempts an inactive control, and that exemption is no argument
  here — the point of showing a reason is that it gets read. The reason stays slate-500 at
  **4.75:1**.
- **The honest cost:** every action but the first becomes two clicks, and which one deserves to stay
  visible differs by who uses the page. A warehouse user printing picklists all afternoon will feel
  *Print* moving behind a menu.

**A row's actions are one unit and do not wrap.** `flex justify-end gap-1.5 whitespace-nowrap`,
never `flex-wrap`. Five row partials wrapped, and on a wide table the actions column gets squeezed
until the buttons stack one per line: `/distributions` had **155–171px** rows with its two visible
actions on two lines in a 114px cell, and `/items` **121px** with three on three. Not wrapping
makes the column take the width it needs and the table scroll inside `.table-scroll`, which is
what that region is for. Measured after: distributions **85–105px**, items **65–85px**, every
action on one line. Modal footers are the exception — those *should* wrap.

Do not reach for the legacy `edit_button_to` / `delete_button_to` / `view_button_to` shims in a
row: they map onto `:primary` and `:danger`, which are filled.
[docs/table-audit.md](docs/table-audit.md) lists the rows that still do.

### Filters

**Reading note.** Like Row actions, this section's heading undersells its scope — ~450 lines
covering filter controls, modal centering, button/control height, a scroll-rail implementation
saga, and a full FullCalendar/select2 restyling case study, none broken into their own
subheadings. Same treatment as Row actions: the rules below hold regardless of stack; everything
else is a genuinely valuable, heavily Local worked example, left intact rather than dissolved.

**Portable, surfaced from this section:**

- Auto-apply a single filter on change; keep an explicit apply action once several filters are
  live at once — auto-applying each of many controls fires a query per control while someone is
  still describing what they want.
- When a filter set has an unambiguous reset (e.g. the first/default option), don't also offer a
  separate "clear" control for the same effect — two ways to undo the same thing is one too many.
- Keep an option's visible label short; put any qualifying rule in real hint text wired to the
  control (`aria-describedby`), not inside the label — a rule inside a closed list is invisible
  exactly when someone needs it.
- Don't rely on a browser-drawn sub-element (like a `<select>`'s `<optgroup>` label) for anything
  contrast-sensitive — its rendering isn't under your stylesheet's control at all.
- A scrollable region gets exactly one scroll affordance. Two competing ones (a native scrollbar
  plus a custom one, say) read as a rendering bug even when each is individually correct.
- A custom-drawn interactive element (a scrollbar thumb, a custom control) needs its contrast
  checked by hand — automated scanners only hold *recognized controls* to contrast requirements,
  and a `<div>` styled to act like a scrollbar isn't one as far as they're concerned
  ([scrollbar contrast](#scrollbar-contrast)).
- A dialog/modal needs centering that's robust to whatever spacing context it's rendered inside —
  test it by toggling the parent's own layout classes with the dialog open, not just by eyeballing
  one page ([modal centering](#modal-centering)).
- Every visual variant of the same control keeps the same box model contributors (border width,
  etc.) even where a border is invisible — otherwise variants silently differ in height
  ([control height](#control-height)).
- A CSS custom property that fails to resolve (a typo, a token removed from a later version of a
  framework) fails **silently** — nothing renders wrong in an obviously broken way, a declaration
  is just dropped. Worth actually verifying that every custom property your CSS references
  resolves in the running app, at least once ([the pill-radius incident](#rail-radius)).
- A status belongs on the same line as the thing it describes, not mixed into a list of actions —
  a status isn't an action, and placing it among actions makes it read as one that's been disabled.
- Two independent variables (e.g. "how long a view covers" and "how it's laid out") deserve two
  independent controls. Conflating them into fewer buttons that each encode multiple dimensions
  produces a control that's inert or mislabeled in some combination you didn't think through
  ([one label answers one question](#one-label-one-view)).
- State that changes what's rendered belongs in the URL, not client-only storage, so a view is
  something you can link, bookmark, and share — and land on the same thing the sender saw.
- When several related pieces of state are shown/changeable together, changing one should write
  all of them to the URL — leaving the others to an ambient default (like viewport width) means
  the same link renders differently for different people.
- A view that silently omits empty entries needs to say what range it covers and how much of that
  range is empty — one visible row is otherwise indistinguishable from "there has only ever been
  one."
- Prefer a native form control over a custom widget when you can't actually verify the custom
  one's cross-browser behavior in your own testing setup — a claim about a widget you tested in
  one engine isn't a claim about the browsers you didn't have installed.
- Check a third-party library's *actual installed version* against the option/API names your code
  passes it — a renamed or removed option is silently ignored by most libraries, not an error, so
  the failure is invisible until someone measures the actual behavior.
- A vendored stylesheet injected outside your normal cascade layers needs restyling that accounts
  for that — matching its own unlayered specificity or reaching for `!important` — because a
  normally-layered override loses to unlayered CSS regardless of selector specificity.

The rest of this section is the Local, heavily-measured detail behind each of those, plus this
app's own filter-select classes, its FullCalendar and select2 restyling, its Service Area card,
and its scroll-rail implementation — read on for the case study; read the list above for what
travels.

**One filter: apply on change, no button.** Several filters: keep the Filter button. Auto-applying
each of five controls fires a query per control while the user is still describing what they
want; making them press a button to change one select is friction with nothing on the other side
of it. Four index pages filter on one thing and pass `auto_submit: true`; twelve filter on two to
nine and do not.

**The first option is the reset, so a single-filter bar drops "Clear filters"** (`clear: false`).
Two ways to undo the same thing is one too many. Where "everything" is meaningfully different
from the default view, say so with its own option — the partner list defaults to `Active (6)`
and offers `All (7)` separately, because deactivated partners are hidden by default and were
previously unreachable alongside the rest.

Counts belong in the option label — `Awaiting review (1)` — not in a separate strip.

**Keep option labels short and put any rule in hint text.** `Active (6)`, not
`Active, excluding deactivated (6)`. An explanation inside an option is re-read every time the
list is opened, and it is invisible while the list is shut, which is exactly when someone is
wondering what the current selection means. `filter_select` takes `hint:`, renders it as meta
text and wires up `aria-describedby`.

**No `<optgroup>`.** Its label is drawn by the platform rather than by this stylesheet — macOS
renders it around 2.6:1 — so its contrast is not ours to guarantee. Grouping also implies a
hierarchy that a filter list rarely has.

Two things that bite:

- A select submits `""` where an absent link submits nothing. `Filterable#class_filter` skips
  blank values, so a blank option falls through to *unfiltered* rather than the default scope.
  Compact the params in the controller.
- `SELECT_CLASSES`, not `FILTER_CONTROL_CLASSES`, for a `<select>`. The browser draws the
  chevron inside the right padding, so a select needs `pr-10` where a text input needs `px-3` —
  and it needs `.select-chevron` to turn the browser's own arrow off. Seven selects in the app
  had been given the text-input constant and kept the native arrow because of it.
- **`essentials_inline_select_classes` for a select in a toolbar**, not `SELECT_CLASSES`. The form
  constant carries `mt-1.5 block w-full` — layout for a field stacked under its label — which in a
  row of buttons means full width, a stray top margin, and 38px beside neighbors at 30px. The
  inline helper is the same surface and the same `.select-chevron`, sized from `BUTTON_SIZES`, and
  `CONTROL_SURFACE_CLASSES` is the look the two share with no size or layout in it. Measured on the
  calendar: month select, year select, Today, Prev and the view switcher all 30px, tops and bottoms
  flush. `pr-10` at both sizes on purpose — the chevron is positioned from the right edge rather
  than from the padding, so trimming the padding slides the text under it instead of moving it.

<a id="compare-in-words"></a>
**A card that exists for a comparison should make the comparison**, in its `subtitle:`, not leave
two facts near each other. The Service area card holds what a partner *declares* — counties, with
the share of their clients in each — beside where their families *actually* are. Its first version
put those in two columns and said nothing: measured, the right column was **273px tall holding one
number**, about 85% empty beside a four-row table, under two headings and two captions. It reads
*"They serve 4 counties. Their families live in 13 zipcodes."* now, which is the sentence a bank
would otherwise have to assemble.

**Stacked, not columned**, for the same reason: a table and a list are not parallel shapes and were
never going to balance, and full width lets "Berkshire County, Massachusetts" sit on one line. The
table sorts by share, so the county most of their clients are in reads first.

**The zipcodes are shown, not hidden behind a dialog.** Measured across the bank: **max 13, median
8** per partner. Truncation kicks in only when it saves something — a flat `first(12)` rendered
"and 1 more" for a partner with 13, which is a dialog to save one line — so the list shows whole up
to 16 and truncates beyond that. Below the threshold the dialog is not rendered at all.

<a id="code-boxes"></a>
**A set of codes is a row of bordered boxes**, square-cornered, neutral, `font-mono` with
`tabular-nums`, and nothing to click. Space-separated digits give the eye nothing to say where one
code ends and the next begins — which is the complaint the zipcode list drew.

**Square, specifically, and that is the whole distinction.** Both chip-shaped things this app already
has are `rounded-full`: a [status pill](#status-pills), which carries a tone color and which is *a state*,
and a filter chip, which carries an `×` and means a filter you can remove. A square uncolored box
that does nothing when clicked is a third object and reads as one. `font-mono` is the treatment
barcode values already get — a code you read a character at a time.

**An aligned grid was recommended first, and withdrawn.** The argument was that columns give the eye
a rail; measured at the real card width they do not exist. 1144px fits twelve five-digit codes
across, so thirteen rendered **12 × 2** — one row stretched by `1fr` with ~90px between neighbors,
and the thirteenth orphaned on a line of its own. Columns only help a list long enough to wrap into a
block, and at a median of 8 this one never is. A grid would be right for fifty.

<a id="five-digit-zipcodes"></a>
**A zipcode is five digits.** `Partner#family_zipcodes_list` truncates and deduplicates; **35 of 67**
stored values carry a `-NNNN` suffix, which names a block rather than an area. This was a counting
bug as much as a display one — two families at `45612-123` and `45612-126` live in one zipcode and
were counted as two — and the model spec asserted that pair *and* that count, so the wrong answer had
been pinned down rather than caught.

<a id="page-header-status"></a>
**A status goes on the title line, not in `actions`.** `status:` on the page header renders the pill
beside the `<h1>`. The partner page used to pass its pill *into* `actions`, where a pill among
buttons reads as a button that has been grayed out — and `actions` is documented as at most three,
exactly one primary, which a status is none of. A status belongs to the thing, which is where
GitHub, Linear and Stripe put it.

<a id="one-scrollbar"></a>
**A scrollable table gets one scrollbar, and it is the rail.** `.table-scroll` forces a persistent
native scrollbar; `.table-rail` builds a floating one. Both were on, both permanent, so a scrollable
table carried **two horizontal bars** — measured on `/distributions` at 1280, the rail's top edge and
the region's bottom edge both at **637**, the native bar occupying the last ~10px inside the region
and the rail beginning immediately below it. Because the rail rides the fold and travels down to
meet the table's end, the second bar appeared to arrive and leave: reported as *"a ghost scroll bar
appears above the actual scroll bar and then it disappears"*.

The native one is hidden under **`[data-railed]`**, which the controller sets only once it has built
a rail. No JavaScript, or a table that does not overflow, and the native scrollbar is untouched —
this hides a scrollbar only after its replacement is on the page.

<a id="a-rail-outlives-its-table"></a>
**A rail outlives its table unless something goes looking for it.** The second bar came back through
a different door: the rails live on `document.body` and are kept in a `Map` keyed on the region they
scroll, and `markAll` only ever visits regions still in the document — so a region Turbo swapped out
left its rail behind, fixed where it was, scrolling nothing. Every filter applied added one.
Measured on `/events`: one rail before filtering, **two** after, at y=876 and y=832. Reported as
*"the scroll bar is stuck on the item drop down"*, because the item filter was the one being used.

`sweep()` drops every rail whose region is no longer connected, and runs at the top of `markAll`.
The invariant to test is **one rail per overflowing region and no others**, not a count: the
filtered page held a single row that did not overflow, so one stranded rail plus no live one came
to the same total as one live rail, and two versions of the spec passed with the bug in place.

**The rail is a track and a thumb — plus a ground, but only while it floats.** It carried a 25px
bar, a 92%-white backdrop over a table row, and a hairline border permanently: six elements
including the native bar, for a control that needs two. The bar is gone for good. The height stays
**24px**, because the track is the pointer target and 2.5.8 asks for 24; the bar you see is 6px of
it, and at rest the visible bar covers **no rows** (measured: 0.1px of sub-pixel contact with the
24px band, none with the 6px bar).

<a id="rail-backdrop"></a>
The backdrop and hairline came off entirely first, and that was **right for one of the rail's two
states and wrong for the other**. At rest the rail sits in a strip the card reserves for it with
nothing behind it, so a backdrop there only washes out the card. But it is at rest for the minority
of the scroll: traced down `/distributions`, which scrolls 611px, the rail rides the fold for **448
of them — 73%** — lying across live table rows the whole way. A 6px bar on row text with nothing
between them is what was reported as *"it hovers in an odd way"*.

So they come back **gated on `data-floating`**, which the controller sets from the same test that
places the rail. The hairline is an **inset shadow rather than a border**: `box-sizing` is
`border-box` here, so a border would take the track from 24px to 23 and put 2.5.8 a pixel short in
exactly the state where the control is hardest to hit.

<a id="rail-strip"></a>
**The reserved strip is 24px — the rail exactly fills it — the card footer drops its own rule where
the rail settles, and the settled bar sits at the bottom of its track rather than centered in it.**
Those three go together, and the spacing below a table is wrong without all of them. It took four
attempts to land, reported each time, so the failures are worth keeping:

| Strip | What was wrong |
| --- | --- |
| 24px | Rail's bottom edge **0.14px** above the footer's rule. |
| 32px | Still read as stuck: the bar sat **18px** from the rule where the card's other lines are 53–62px apart. |
| 44px | Rule gone, but the pager now had **42px** of air above it and **12px** below. |
| **24px + bottom-aligned bar** | **13px above the pager, 12px below.** |

**The unit that matters is the pager, not the strip.** Every one of the first three tried to fix
this by changing the strip's height, and the strip is not what anyone is looking at: the rail carries
**9px of dead space** beneath a centered 6px bar, so the strip's height and the visible gap differ by
a constant nobody can see. Measure from the bar to the pager's controls.

At 24px the strip was exactly the height of the thing that goes in it, leaving the rail's bottom edge
**0.14px** above the footer's border. Widening it to 32 was still reported as stuck, and scanning
every full-width line the card paints says why:

| Line | Weight | Gap to the next |
| --- | --- | --- |
| row divider | 1px, `slate-200` | 53px |
| row divider | 1px, `slate-200` | 62px |
| **the bar** | **6px, `rgb(122,140,166)`** | **18px** |
| footer rule | 1px, `slate-200` | — |

The bar is the darkest and thickest full-width line in the card, and it sat **18px** from the footer
rule in a card whose every other line is **53–62px** apart. A thing groups with whatever is nearest,
so it read as belonging to the pagination rather than to the table it scrolls. Padding alone cannot
fix that: closing the ratio would need a strip near a **row's height**, and a strip that tall reads
as an empty row.

So **the duplicated line goes**. One boundary gets one line, and the bar is the heavier of the two.
This app had already made exactly this call: `shared/essentials/_pagination` draws no border of its
own because doing so *"put the pager inside two stacked hairlines twelve pixels apart"*.

Removing the rule is also what lets the strip come back down to 24. The strip was widened to 44 to
separate the bar from a line that no longer exists, and with the pair gone that width was simply air
above the pager — **42px of it, against 12px below**. So the strip returns to 24, and the last 9px
come from the bar's own placement.

<a id="rail-bar-alignment"></a>
**Settled, the bar sits on the bottom edge of its track.** The track must stay 24px for
[2.5.8](#tap-targets), and a centered 6px bar leaves 9px of dead space under it — dead space that is
still a pointer target, so it cannot be allowed to reach the pager's controls or a click meant for
*Next* jumps the table sideways. That sets a floor: with the bar centered, the closest it gets to the
pager without the track overlapping a control is **22px**, against 12px below. Sitting the bar on the
track's bottom edge spends the dead space *upward* into the strip, where there is nothing, and the
gap becomes **13px against 12px** with 13px of clearance left.

Only when settled. While the rail rides the fold its bottom edge is the bottom of the window, so a
bar sitting there would be jammed against the screen edge; floating, it stays centered and 9px clear.

Gated on **`[data-railed="settled"]`**, not on `[data-railed]`: while the rail rides the fold it is
not above the footer, and the footer would lose its separator with nothing replacing it.

That cannot happen, and now for an exact reason rather than a comfortable margin. **The strip and the
rail are both 24px**, so "the rail's bottom sits at the fold" and "the footer's top sits at the foot
of the window" are the same boundary: floating means `region.bottom > innerHeight - 24`, and the
footer's top is `region.bottom + 24`, therefore always below `innerHeight`. The footer is never on
screen without the bar directly above it. The margin is *strictly* positive but can be a fraction of
a pixel, which is exactly why the gate is written down rather than relied on — verified across four
pages × four viewport heights at every scroll position: **0** positions where the footer has neither
a rule nor a bar above it. It carries `!important`, because the border is a Tailwind utility and a
utility beats a rule in `@layer components` whatever its specificity.

<a id="rail-radius"></a>
**The track and the thumb are pills, written as `calc(infinity * 1px)`.** Not `var(--radius-full)`:
**that token does not exist**. Tailwind v4's radius scale stops at `--radius-2xl` and `rounded-full`
compiles to the literal, not to a variable — so the declaration was invalid, the browser dropped it,
and both parts rendered as sharp rectangles from `015da3b36` until it was written out. Measured 0px
on each. Resolving every custom property `application.css` references against the running app,
**30 referenced, 28 resolve**, and the other unresolved one is `--pin-width`, which the controller
sets per element at runtime and is correct. One bad token, not a pattern — but a `var()` naming a
token that does not exist fails **silently**, so a value that must render is worth measuring once.

<a id="scrollbar-contrast"></a>
**The thumb has a contrast floor, and it is not a preference.** A custom scrollbar thumb is author
content, so 1.4.11 applies and asks 3:1 against what it sits on. Against the `slate-100` track:

| Thumb | Ratio | |
| --- | --- | --- |
| `slate-300` | 1.36:1 | fails — and this is what "match the app's resting weight" would suggest |
| `slate-400` | 2.40:1 | fails — what the bar shipped with first |
| `oklch(0.636 0.044 257.1)` | **3.13:1** | **what it is now**, painting `rgb(122, 140, 166)` |
| `slate-500` | 4.35:1 | passes, and was reported as very dark |

The floor decides which values are *available*; it does not pick one. slate-500 cleared 3:1 by 1.35
and was chosen only because the Tailwind scale **has no step between slate-400 and slate-500** — so
the value above is that missing step, solved for rather than picked: the lightest slate-hued value
that still clears the floor. Hover and drag stay on the scale at `slate-600` and `slate-700`, which
are darker, so the ramp stays monotonic.

The ratios above are sampled off **painted pixels**, not computed from the declarations, which is
why slate-400 reads 2.40 here against the 2.34 recorded when this table was first written — that
figure came from Tailwind v3's hex for slate-400, and this app is on v4.

**axe cannot catch any of it.** Nothing in the markup says that div is a control, so no automated
check knows to hold it to 1.4.11. It was found by computing the ratio, which is the only way it was
going to be.

<a id="modal-centering"></a>
**A modal keeps `margin: auto` whatever it is rendered inside.** `.modal-surface` on the dialog,
with `!important`. A native `<dialog>` is centered by the browser's own auto margins, and a spacing
container replaces them: measured on the partner page, `top: 0` and `margin: 0px 464px 24px` against
a healthy modal's `339.5px 336px`. Proven by toggling `space-y-6` on the parent with the dialog
open — **0, then 453 centered, then 0** — in the top layer throughout. The `!important` is required
because `.space-y-6 > :not([hidden]) ~ :not([hidden])` is three class-level selectors to this rule's
one. Five of the app's six dialogs were correct only by accident.

<a id="control-height"></a>
**Every button variant carries a border**, transparent where it is not meant to be seen. `border`
is 1px top and bottom, so without it a `:primary` is 36px next to a 38px `:secondary`. Measured
across 17 pages before the fix: 25 secondary at 38px, **16 primary and 4 ghost at 36px**. It was
invisible while headers carried enough buttons to wrap; two buttons on one row showed it at once.
`button-audit` checks the height now.

**The control height is 38px**, and it is not a Tailwind step. It falls out of `py-2` plus a
14px line box plus two 1px borders, so anything that has to sit level with an input — an icon
button beside it, a third-party widget, a grid column holding one — is `2.375rem` and not a
spacing utility. Three things in the app are that number by hand: `.select2-selection`, the line
item row's icon buttons, and the scan bar's joined button.

<a id="the-calendar"></a>
**The calendar is restyled too, and its toolbar is ours.** FullCalendar ships the same vintage of
defaults select2 does — measured on `/distributions/schedule` before this: buttons filled
`rgb(44,62,80)` at a **4px radius and 16px text**, a 28px/400 month title, day-of-week headings at
16px/700 where a table heading is 12px/600, day numbers at 16px, and grid lines in
`rgb(221,221,221)`, a gray outside the palette, with square corners inside a 16px card.

**The font was never the problem**, though it looks like it: the calendar renders in Figtree like
everything else. What reads as another typeface is **16px at weight 400 against the app's 14px at
500**.

The grid is restyled in CSS. The **toolbar is not** — `headerToolbar: false`, and Today, Prev and
Next are ordinary `:secondary, size: :sm` buttons in the view, driven by `calendar_controller`
through `today()`, `prev()` and `next()`. Three filled dark buttons were a page's worth of
primary-looking chrome for moving the month, on a page whose real action is a quiet secondary; and
three buttons are cheap to own outright, which means a library upgrade cannot silently revert them.
"‹ Prev" and "Next ›" rather than bare chevrons, because [icon-only](#iconography) is for a repeating row
action and this is the shape the pager already uses for the same job.

<a id="calendar-views"></a>
**Two axes — a duration and a layout — and both live in the URL.** How long: Month or Week. How it
looks: Grid or List. There was no view switching at all before this; FullCalendar's default toolbar
carries none unless asked, and the only view decision was made *for* the reader by window width.

<a id="one-label-one-view"></a>
**One label answers one question, and that took three goes.** It shipped as two buttons, where
"Week" meant `dayGridWeek` above 992px and `listWeek` below it — and because the list was *also* the
narrow default, Week arrived already pressed, `switchView` returned early, and the button did
nothing at all. Month worked, so only Week looked broken. Measured at 1440, 1200, 1000, 991, 900,
768 and 375: every width below 992 was inert. **992 is not an unusual window** — a 1440 screen at
150% scaling is 960 CSS px, and any window that is not maximized can land under it.

Then it became three buttons, Month / Week / List — which fixed the dead button and left a subtler
version of the same fault: **"List" named a shape where its neighbors named a duration**, so
nothing on it said how much time it covered. It is a week; measured, the week of 7 September drew a
single row under a heading reading "Sep 7 – 13".

Splitting the two questions is the fix, and it reaches a fourth view that three buttons could not
express: **a whole month as one list**, which is the obvious thing to want for a monthly
reconciliation. FullCalendar has all four already — `dayGridMonth`, `dayGridWeek`, `listMonth`,
`listWeek` — so it costs no plugin. Its own toolbar labels these by duration for exactly this
reason: in the library, a list is a rendering of a range rather than a range.

The mapping was the mistake rather than the threshold. A list is a *third view*, not a narrow
rendering of a week, so it is a third button. **The threshold is separately wrong and left
alone on purpose**: 992 is Bootstrap's `lg`, the only place in `app/` that number outlived ADR 0011,
and it asks `window.innerWidth` when the sidebar docks at 1024 and takes 256px — so the grid is
narrowest at 1025 (94px day cells) and roomiest at 1023 (133px). Measured in
[design-decisions.md](../../docs/design-decisions.md); changing which view a width defaults to needs a
preview first. The regression test was run against the old controller
and fails there on `.fc-dayGridWeek-view`, which is the only way to know a regression test regresses
anything.

**No Day view, and that is a measurement.** Over a year: **22 days** had any distribution, mean
**1.9**, and **13 of those 22 held exactly one**. A day view is twenty-four rows of hour axis to say
what a month cell says in one line. Week earns its place on the same numbers — mean **3.5**, peak
**16** — because a crowded week is exactly what the month grid handles worst, and it is the horizon
the page exists for.

**Week is `dayGridWeek`, not `timeGridWeek`**, which is the more interesting call:

| | |
| --- | --- |
| The times are real | The form takes `as: :datetime, minute_step: 15` — a bank does record a 9:00 pick-up. |
| But there is no end | `created_at`, `updated_at`, `issued_at`. On an hour axis every event is a zero-length block. |
| And half a fresh database has no time | **24 of 48** rows sit at **00:00**, because `db/seeds.rb` writes a date and no time. A time grid stacks those at midnight and shows *missing data* as an appointment. |

It also needs no new plugin or importmap pin, on a library this app has already been caught trailing
a major version of. If banks start recording times on everything, `timeGridWeek` becomes the better
answer and the change is a view name.

<a id="calendar-url"></a>
**The parameter is `layout`, not `format`** — `format` is reserved by Rails routing for the response
MIME type, so `?format=grid` reached the action as a request for a "grid" representation and raised
`ActionController::UnknownFormat`, a 406, before anything rendered.

**Clicking one axis writes both.** A link that carried only the axis you changed would leave the
other to a default that depends on the *reader's* window width — the sender's view on the sender's
screen and something else on the recipient's. `?view=` from before the split is still honored, so
links shared while it existed open on what they meant.

**The view is a URL parameter, not `localStorage`.** [Page tabs](#tabs) already settled this: *"it is
also how a tab becomes something you can link to, bookmark and go back from."* A view is a tab by
another name, and the URL is the only option that can answer "why does mine look different from
yours". `pushState` rather than `replaceState`, because Back has to actually return to the previous
view — otherwise the rule delivers two thirds of its own sentence. The parameter is `month`/`week`,
not the library's view names, so a shared link does not carry FullCalendar's vocabulary or break
when it changes.

**A narrow window defaults to a Week, as a List** — which is what the page already fell back to
before there was any choice about it. Both grids are still reachable there; they are squeezed, not
broken.

<a id="list-caption"></a>
**A list says what it covers and how much of it is empty.** `Monday, September 7 – Sunday,
September 13 · 1 of 7 days has a distribution`. A list draws only the days that hold something —
FullCalendar has no option for the empty ones, confirmed against its list-view documentation — so a
week with one distribution renders one row, and one row is indistinguishable from "there is one
distribution, ever". The caption is hidden in the grids, where the empty days are already on screen
as empty cells and the sentence would only restate the picture.

Built from `Intl.DateTimeFormat.formatRange`, which drops the parts the two ends share and does it
per locale. The first attempt asked for `{weekday, day}` on the near end and added the month only
when the range crossed one; Intl has no sensible pattern for a weekday and a bare day, and en-US
rendered it `24 Monday – Sunday, August 30`.

**The two list views order a day heading differently** — `listWeek` leads with the weekday,
`listMonth` with the date — and that is left alone because it cannot be fixed from here. Overriding
`listDayFormat` at all makes `listDayAltFormat` mirror it, globally or per view, so every heading
renders its own date twice: `Sunday | Sunday`. A heading that reads in a different order is a
smaller problem than one that says the same thing twice.

<a id="calendar-jump"></a>
**Month and year are two native selects.** Prev and Next move one step, so before this March next
year was **seven clicks** away and last December five, with no other route to either.

**Not `<input type="month">`**, which is the tidier control and the one this nearly picked. It is a
real picker in Chrome and Edge and degrades to a bare text box expecting `2026-08` in desktop
Firefox and Safari — and only Chromium was installed where this was measured, so the cross-browser
claim could not be made at all. Two selects need no such claim. It is the same argument that
[deleted Litepicker](#date-range-picker): native controls over a widget.

**The year list is bounded by the organization's own distributions**, `MIN(issued_at)` to
`MAX(issued_at)`, always including this year so a new bank with nothing in it still gets a usable
control. Prev and Next can walk off either end, and `ensureYearOption` inserts the year in sorted
position rather than leaving the select naming a year the calendar is not on.

**The selects follow the calendar as well as drive it.** Today, Prev, Next and a view change all
move the range, and a control reading August while the grid shows October is worse than no control.
They sync from `view.currentStart`, so a week straddling two months names the one it *starts* in —
pick March, land on the week of 23 February, and the selects say February. That is the honest
answer: the week really is mostly February.

**The month on screen is deliberately not in the URL, although the view is.** Prev, Next and Today
move the range without touching it, so putting only the select's jumps there would make two thirds
of the page's navigation linkable and one third not. If position should be shareable it should be
shareable however you arrived at it.

**Today stays pressable, and does nothing while today is on screen.** That is the deliberate
answer, not an oversight — it was dimmed for a day and reverted. See
[inert on arrival](#inert-on-arrival): pressing it costs nothing, and the alternative asks the reader
to work out why a control is grayed. What makes the no-op fair is the marker below.

**Today is marked in the list view now, and was not marked at all.** FullCalendar does put
`fc-day-today` on the list row, but `--fc-today-bg-color` only reaches day *cells* — measured, the
row painted `rgba(0, 0, 0, 0)` and its header plain white like every other day. The list is the
default view on a phone, so on a phone nothing said which day was today and the Today button was the
only thing that could. Same brand-50 / brand-700 pair as the grids.

**Prev and Next are labeled from the controller**, because they step a month in the month view and
a week in the other two — one fixed "Previous month" is wrong in two views out of three. The visible
word stays inside the accessible name, which is what 2.5.3 asks.

**A date *range* is not on this page.** The grid draws a month or a week; hand it "3 March to 19
August" and there is nothing to render. `/distributions` is the same data as a list and already
carries the [range filter](#date-range-picker), so the subtitle links to it instead.

Three things this taught that the select2 note does not cover:

- **`!important` is required, and for select2 it is not.** FullCalendar injects its stylesheet into
  `<head>` at runtime, unlayered and later in source order than anything `application.css` can emit.
  select2's is imported into this file, so leaving `@layer` is enough.
- **A palette swap breaks the contrast pair you did not change.** Setting `--fc-today-bg-color` to
  `brand-50` put the existing slate-500 day number at **4.0:1**, and axe caught it on the first run.
  The text color was untouched; the background under it moved. Today's date is `brand-700` now,
  which is the pair the event chips already use.
- **The "+N more" link is an anchor pretending to be a widget.** FullCalendar renders it as an `<a>`
  with no `href`, carrying `aria-expanded` and an **empty `aria-controls`** — neither allowed on an
  element with no role, and axe reports it CRITICAL. It only appears once a day is crowded enough to
  overflow, which is why it went unseen until `db:seed:calendar` made one. `moreLinkDidMount` adds
  `role="button"` and drops the dead attribute. The behavior was already right: **measured, Enter
  and Space both open the popover** — unlike `add_element_button`, where the same shape of markup
  also swallowed Space.
- **Check the library's version against its option names.** `defaultView` and `eventLimit` are
  FullCalendar **4** spellings on a **6** install, so both were silently ignored — the mobile list
  view had never once rendered. Verified by running the new spec against the old code, which
  reported `fc-dayGridMonth-view` at 375px. A wrong option name is not an error, it is nothing.

**select2 is restyled, not vendored as-is.** It ships a 28px-tall, 4px-radius, 16px-text control
in a `#aaa` border, and the app's is 38px, 8px and 14px in `slate-300`. Six selects across five
views use it — two single, four multiple — and beside a plain input all six read as a control
from a different application. `application.css` restyles the box, the arrow, the value's padding
and the focus ring, all **unlayered**, because the vendored stylesheet is imported unlayered and
a layered rule loses to it however specific it is. The multi-select takes `min-height`, not
`height`, because it is supposed to grow as chips are added.

### Stats

**Portable — a figure and the words that say what it counts are a description-list relationship,
semantically, and should be marked up that way** (a `<dt>`/`<dd>` pair or equivalent), not a
generic `<div>` pair. **Local — this default:** `essentials_stats` renders it.

```erb
<%= essentials_stats([
      {label: "Items distributed this month", value: 1_284},
      {label: "Scheduled for future distribution", value: 310}
    ], title: "Totals", subtitle: essentials_stats_scope(@donations.size, "donation")) %>
```

**Portable — a group of statistics needs a header naming what they are; a bare row of numbers,
or a time period with nothing to anchor it to, reads as ambiguous or as belonging to whatever's
printed above it.** **Local — this default's scope-subtitle pattern:**

> 13 donations, from June 19, 2026 to September 19, 2026
> 4 donations **matching these filters**, over the last 30 days
> No distributions, today

It says "matching these filters" only when something *other than the date range* is set. A date
range is always set, so counting it would make every page claim to be filtered when the user has
touched nothing. There is no leading "The": it does not survive the edges — "The 1 donation" and
"The 0 donations" both read as though a machine wrote them.

**Portable — a summary band is one reading, not N separate objects.** A filled box around each
individual figure turns a single coherent reading into a row of competing cards. This is the
metric-strip pattern Stripe, Shopify and Linear all use, corroborating rather than justifying it.

The separators are a `gap-px` grid showing a `slate-200` backdrop through the gaps between white
cells. That draws a hairline between **every pair of neighbors — rows as well as columns**,
which `divide-x` cannot: in a grid of more than one row `divide-*` borders by DOM order rather
than by grid position, so a 2×2 arrangement comes out wrong.

**Portable — a responsive grid of figures should never orphan a lone cell at any breakpoint it
actually ships**; map figure count to column count deliberately rather than using one flat
responsive class regardless of count. **Local — this default's mapping:**

| Figures | Columns |
| --- | --- |
| 2 | 1 → 2 at `sm` |
| 3 | 1 → 3 at `sm` |
| 4 | 1 → 2 at `sm` → 4 at `lg` |
| 5 | 1 → 5 at `lg` (five columns at 640px leaves ~128px, which a currency figure does not fit) |
| 6 | 1 → 2 at `sm` → 3 at `lg` |

This was a flat `sm:grid-cols-2 lg:grid-cols-3` whatever the count, which orphaned a tile on
**every** page that had a band — four figures went 3 + 1 at desktop, three went 2 + 1 at tablet.
An empty cell matters more now than it did then: with the separators drawn by a backdrop showing
through, a missing cell shows as a gray block rather than as whitespace.

**Portable — a statistic is data, not a section name, and shouldn't be marked up as a
heading.** A heading placed on a data value puts that value into the page's navigable outline —
someone navigating by heading hears the figure read out as document structure, not as data. If
the visual size of a data value happens to exceed nearby real headings, that's a sizing choice
independent of the semantic tag, and letting the two diverge (a heading-sized `<p>` beside
real headings styled smaller) inverts the visual hierarchy relative to the semantic one.
**Local — measured:** six figures here were marked up as `<h2>` before this was caught.

### Numbered steps

**Portable — a visual step number beside an ordered-list item is decorative and hidden from
assistive tech**, because the number is already carried by the list's own semantics — showing it
to assistive tech too means the position gets announced twice. **Local — this default:**
`essentials_step_number(n)`, extracted after its class string was duplicated five times, the case
this document argues generally under Components' opening rule.

**Portable — two components can look nearly identical and still deserve separate
implementations, when merging them would require a size-and-semantics argument at every call
site.** Visual similarity alone isn't sufficient reason to share code. **Local:** the numbered
step disc and the initials avatar in this app's top bars are exactly that pair — kept deliberately
separate.

### Status pills

**Portable — a pill communicates state, not action: it's never focusable and never looks
pressable.** Reusing a state-communicating visual language for an actual control (a chip you can
click) produces a control that looks like data, which is a category error a reader has no way to
detect visually — see [badge the exception](#badge-the-exception) for the same exceptional-only
discipline applied to table columns.

**Portable — an icon on a pill is decorative and only earns its place when the pill itself is
rare.** The word already carries the meaning (which is also what keeps the pill from relying on
color alone); a column where every row is badged should drop the icon entirely, since several
identical icons in a row is clutter rather than signal. **Local — this default:**

```erb
<%= essentials_status_pill "Awaiting review", tone: :warning, icon: "bi-hourglass-split" %>
```

Tones: `:neutral` `:info` `:success` `:warning` `:danger` `:brand`. Each pairs a tint with a
word; pass an `icon:` when the pill is doing real signaling work rather than labeling. Pills
never wrap; a wrapped pill leaves its icon centered across two lines, reading as misalignment
rather than a wrap.

<a id="no-emoji-as-status"></a>
**Portable — a status is never a literal emoji character, only a real pill (or icon +
word).** A tone-colored pill and an accessible icon do everything a status emoji is reached for
and get it right; a literal ✅/🕗/❌ or similar in a model method or a heading gets it wrong on
every count at once: OS emoji render inconsistently across platforms and fonts (the same
character can look meaningfully different, or fail to render at all, depending on the reader's
system), a class-based audit that greps for design-system markup cannot see plain text and so
never catches it, and an emoji alone carries exactly one signal — color by another name — with
no second channel the way an icon-with-`aria-hidden` beside real text has. Two independent
sightings elsewhere of exactly this pattern (a status method returning a raw emoji character, a
decorative emoji dropped into a heading) is what earns this its own callout rather than being
folded into the icon rules above.

### Icon tiles and avatars

```erb
<%= essentials_icon_tile "bi-box-seam", tone: :brand %>
<%= essentials_icon_tile "bi-graph-up", tone: :brand, size: :sm %>
<%= essentials_avatar_initials current_user.name %>
```

**Portable — reuse the same size vocabulary across related components** (here, the icon tile's
sizes are named the same as button sizes), so a reader doesn't have to learn a second scale.
**Local — this default's two sizes:** `md` (36px, `rounded-xl`) is the default and stands
beside a figure or a `text-base` heading. `sm` (28px, `rounded-lg`) is for a compact card header,
where the larger tile beside a `text-sm` heading reads as heavy. Never build one by hand: the
reports hub did, and drifted on all three of size, radius and text color before anyone noticed.

**Portable — reserve two distinct visual vocabularies for "a stat or status" versus "a
person," and never let them overlap** — a shape convention (a soft-colored tile vs. a circular
avatar) that stays legible specifically because it's applied with no exceptions.

**Portable — a repeated visual element earns its place by varying meaningfully between
instances; an identical element repeated down every row of a list is noise, not signal, and
belongs at the container level instead (once, in a header) rather than once per row.**
**Local — the mechanical test this default uses:** is the icon a literal value passed in, or is
it the same hardcoded icon inside a loop? The former varies per row and stays; the latter doesn't
and moves to the card header.

**Portable — a piece of chrome that appears identically on every page competes with the page's
own content for attention at every width, and is a strong candidate to move one layer deeper**
(behind a click) rather than staying permanently visible. **Local — this default:** the account
menu's trigger is the avatar alone — initials and a chevron, no name — with the name, email and
role surfacing once the panel opens. Since the avatar itself is decorative, the trigger is an
icon-only control and carries the name in its own accessible name instead, per the icon-only
rules above.

### Cards

The surface everything sits on: white, hairline border, `rounded-2xl`, `shadow-sm` — this app's
values for [surface elevation](#spacing-radius-elevation).

**Portable — separate "the surface" from "the component," when other things legitimately need
the surface's visual treatment without the component's full structure (a title/subtitle/actions
header).** Forcing every surface-user through the full component either bloats the component with
options nobody wants together, or produces copy-pasted utility strings that drift the moment one
copy is edited without the others. **Local — this default:** the surface is `.card-surface`, one
class, checked for accidental duplication by `page-audit.rb`.

**Portable — reach for the lighter primitive (the surface class) when you only need the visual
treatment; reach for the full component when you actually want its structure.** Needing to avoid
the component's header is a legitimate reason to use the surface alone — needing a second card is
a sign to render the actual component instead of re-deriving its look.

```erb
<%= render "shared/essentials/card",
      title: "Filters",
      subtitle: "Narrow this list down.",
      actions: capture { essentials_link_button("Export", exports_path, variant: :secondary, size: :sm) },
      footer: essentials_pagination_footer(@paginated_donations),
      padded: false,
      card_id: "donations" do %>
  …
<% end %>
```

`padded: false` when the body is a table that should meet the card edges. `card_id` when
something needs to find the section — a spec, or an in-page anchor.

### Page header

Every page renders this, so the spacing cannot drift.

```erb
<%= render "shared/essentials/page_header",
      title: "New donation",
      subtitle: "Record essentials coming in from a donor.",
      back: {path: donations_path, label: "Back to donations"},
      actions: capture { essentials_link_button("Import CSV", …) } %>
```

It owns the page's only `<h1>`. Shape rules, measured rather than eyeballed: the back link
and title are one block with an 8px gap; `items-end` when there is no subtitle so a 40px CTA
sits on the `h1` baseline; `items-start` when there is one, so the CTA cannot be dragged down
to the subtitle's baseline.

<a id="radio-spacing"></a>
**Portable — target size and inter-target spacing are two separate variables; a row already at
the WCAG 2.5.8 minimum needs a gap added, not the row itself inflated, to create visual
separation.** Meeting the size floor exactly is compliant but reads as flush/cramped without a
gap between rows; growing the row itself past what the floor requires is a different, needless
change. **Local — this default's numbers:** 24px rows, 8px gap, a 32px pitch, set once so no page
decides for itself.

**A citation-honesty note, preserved from the original:** the comparator systems named for these
values (Carbon, Ant Design, Atlassian, Bootstrap 5's `.form-check`) were *recalled, not measured*
— unlike every other cited figure in this document — and that gap is flagged explicitly here
rather than corrected silently, per this project's own evidence-discipline standard. The actual
decision rests on the WCAG floor, not the citations.

<a id="render-the-state-do-not-correct-it"></a>
**Portable — the server renders the correct initial state; client-side script may reveal, never
un-draw.** Any script that hides an element after mount has already let the reader see it —
between first paint and the script initializing, it's genuinely on screen, however briefly. Give
the element its hidden state in the initial markup, computed from the same value the script itself
would read, rather than rendering it visible and having script correct that after the fact. This
generalizes to any progressively-enhanced conditional UI, regardless of framework — see
[the scroll rail](#the-rail) and [tag input](#tag-input) elsewhere in this document as two more
instances of the identical pattern.

**Portable — when the initial state has more than two branches (including "unset" or
"neither"), the server-rendered state must match the script's logic for every branch, not just
the obvious ones.** A fix that maps an unset value to one visible default, when the client script
actually treats "unset" as "hide everything," reintroduces the exact flash it was meant to fix —
just for the previously-overlooked branch.

<a id="reserve-the-space-for-what-arrives-late"></a>
**Portable — reserve layout space for anything that will arrive after initial render, sized to
what it will actually draw at.** This is the same problem as an `<img>` with no width/height
attribute, generalized to any late-arriving content (a chart library that inflates a container
on mount, an async widget, a lazy-loaded embed) — an empty container that only takes its real
size once content lands causes a measurable layout shift (CDS/CLS) for anything below it on the
page. **Local — measured:** an unreserved chart container here threw a table card and two buttons
850px down the page after initial paint, measured at CLS 0.352 against a 0.1-good/0.25-poor
threshold.

**Portable — an audit that excuses a whole category of element by name ("selects don't need this
check, a known library swaps them out") needs to verify the *actual* runtime behavior it's
excusing, not just the element's tag.** A blanket exemption by tag name will excuse genuine
instances of the exact defect it exists to catch, the moment any of those elements are handled
differently than assumed.

<a id="conditional-reveal"></a>
### Conditional reveal

**Reading note.** A third mega-section under one stale heading — conditional field reveals,
barcode scanning (including camera-failure messaging), navigation-destination rules, breadcrumbs,
page-wrapper structure, and form width/alignment, none broken into their own subheadings. Same
treatment as Row actions and Filters.

**Portable, surfaced from this section:**

- A field that only applies to one answer in a set is revealed directly below/after the control
  that reveals it (in DOM order, so keyboard focus reaches it next), never beside it in a parallel
  column — a named pattern in several government and enterprise design systems, not an invented
  one ([reveal placement](#conditional-reveal)).
- A revealed field needs a visual marker (an indent, a rule) tying it to the specific option that
  revealed it — unmarked, it reads as belonging to every option in the group.
- Verify which ARIA state attributes are actually valid for your trigger's specific role before
  applying one uniformly — `aria-expanded` is not allowed on some roles at all, and what actually
  carries reveal/hide behavior to assistive tech is DOM order, not a state attribute for its own
  sake.
- Server-render the correct hidden/shown state ([render the state, don't correct it](#render-the-state-do-not-correct-it)
  applies here too, not just to the earlier flash-of-hidden case).
- A failure state should say what happened and what to do about it, in place of the thing that
  failed to appear — never fail silently or leave a blank/dead area where content should be.
  Distinguish causes that need genuinely different remedies (a permissions problem vs. a hardware
  problem vs. an insecure-origin problem) rather than one generic error.
- A joined pair of controls that must always render the same height (an input with an attached
  button, say) should be built as one visual unit sharing a border, not as two independently
  positioned elements — independently positioned pairs drift the moment either one's surrounding
  context changes.
- When a component can appear more than once on the same page, target its parts through their
  containing region/scope, not through global element IDs — an ID that's meant to be unique will
  collide the moment the component repeats, and whichever instance matches first silently wins.
- A destination belongs in exactly one navigation surface. The same link reachable from two
  different places in the same UI, gated identically, is unnecessary duplication even though
  neither instance is individually wrong.
- A breadcrumb trail follows a real standards pattern where one exists (here, the W3C ARIA APG
  breadcrumb: an ordered list because order carries hierarchy, ancestor links, the current page as
  plain text with `aria-current="page"`) — implement the standard shape, and treat other systems'
  visual variations (separator, spacing) as decoration on top of it, not as the part that matters.
- Every page reachable inside the app should also be *leavable* — reachable via a nav root,
  a breadcrumb, or a sibling link — not just reachable by the browser's back button.
- Structural containers (a page's outer padding wrapper) get rendered exactly once per page.
  Nested or duplicated instances of the same structural wrapper are invisible to markup validators
  and rendering checks, and only show up as additive spacing that looks like a design defect.
- A form's width and alignment follow its own content and its page's layout, not a default
  "center everything" assumption — centering belongs to standalone pages with no surrounding
  navigation chrome to align against (a sign-in screen); a form embedded in a page that has a
  heading and surrounding furniture should align with that heading, so navigating between views of
  the same resource doesn't visibly shift the page title sideways.
- Pair short, related fields on one line only when both conditions hold: full width would be
  visually absurd for the content, *and* the fields are genuinely related enough that reading them
  as a pair (including in DOM/tab order, which is what a screen reader user actually experiences)
  is correct — pairing unrelated short fields for layout convenience costs a screen-reader user
  more than it saves anyone else.

The rest of this section is the Local, heavily-measured detail behind each of those, plus this
app's own barcode-scanning implementation and page-wrapper/form-width specifics — read on for the
case study; read the list above for what travels.

A field that only applies to **one answer** is revealed under the answer that needs it.

```erb
<%= render "shared/essentials/conditional_reveal", id: "shipping_cost_div",
      shown: f.object.delivery_method.to_s == "shipped",
      data: {distribution_delivery_target: "shippingCost"} do %>
  <%= f.input :shipping_cost, wrapper_html: {class: "mb-0"} %>
<% end %>
```

Locals: `id` and `shown` are required; `data`, `class` and `marked` are optional.

- **It goes below the control that reveals it, never beside it.** Three systems ship this as a
  named pattern and are the evidence: GOV.UK's **"Conditionally revealing a question"**, and NHS
  and USWDS, both forked from it. Carbon, Material and Polaris have **no named component for it**,
  so what they show is dependent fields following their trigger in reading order — an observation
  about their forms, not a rule they publish, and it is recorded here as the weaker thing it is.
  I have not found a system that puts a dependent field in a parallel column, which is not the
  same as none existing. The shipping cost field on `/distributions/new`
  was in a second grid beside the radios: **529px** where every other field on the card was
  **346px**, a left edge at x=858 that landed on no column line, and **94px above** the *Shipped*
  radio that produces it — so a keyboard user tabbing off *Shipped* was thrown back up the page.
- **The indent and the 4px left rule are what say *this belongs to that one option*.** Flush under
  a three-option group, a field reads as belonging to all three.
- **The numbers are derived from our own control, not copied.** GOV.UK's 18/4/33 is sized to a
  40px radio. Ours is 16px with a `gap-2` to its label, so the rule is centered under it at
  `ml-1.5` (6px = 16/2 − 4/2) and `pl-3.5` (14px) lands the content at 24px — exactly the left
  edge of the label above it. Copying 55px would have indented it to nowhere.
- **The trigger gets `aria-controls` and never `aria-expanded`.** Measured with axe: `aria-controls`
  alone is clean, and adding `aria-expanded` to three radios raises `aria-allowed-attr` ×3, because
  ARIA 1.2 does not list it for `role=radio`. It *is* allowed on a checkbox — also measured — but
  using it on some triggers and not others would split the pattern for no gain, and on a `<select>`
  it would be wrong outright: on a combobox `aria-expanded` means the listbox is open. What
  actually carries the behavior is that the revealed field **follows its trigger in the DOM**, so
  Tab reaches it next.
- **It is server-rendered hidden**, per [the rule above](#render-the-state-do-not-correct-it).
- `marked: false` for content that **already carries its own box** — a callout. Two markings for
  one relationship is noise. It still sits under its trigger and still starts in the right state.
- **A table cell is exempt.** The unit select on a partner request is shown or hidden by the item
  chosen beside it, but a column's position *is* the relationship, and there is nothing to indent
  from.
- **When the trigger is a `<select>`** there is no single option to hang the rule under, so the
  6px is simply an indent — carried over so the app has one number rather than two shapes.

`pw bin/design/disclosure-audit.js` checks every reveal on every form: below its trigger, after it
in the DOM, marked, and hanging 6px off its left edge. It exits non-zero on a defect. **10 reveals,
0 defects.**

<a id="a-camera-that-will-not-start-says-so"></a>
**A camera that will not start says so, in the viewport.** Quagga's init callback used to do
`console.log(err); stop()` — and `stop()` hides the viewport, so a refused camera opened and shut
the panel in one frame and left nothing on screen. Reported as *"clicking it does not trigger the
camera"*, which is exactly what it looked like.

Each failure now writes a sentence where the picture would have been, and each says what to do
rather than naming the exception:

| Cause | What it says |
| --- | --- |
| `NotFoundError` | No camera found on this device. Type the barcode instead. |
| `NotAllowedError` | The browser blocked the camera. Allow camera access for this site… |
| `NotSupportedError` | …usually a blocked permission, or a plain http address — the camera needs https. |
| `NotReadableError` | The camera is in use by another application. |
| no `mediaDevices` at all | branches on `window.isSecureContext`, because that is the difference between "this browser cannot" and "this address cannot". |

**The insecure-origin case is the one to expect in development.** Browsers only expose
`navigator.mediaDevices` on `https` or `localhost`, so reaching the app through a port forward or a
tunnel on plain `http` removes the camera API entirely — see
[the tunnel note](docs/onboarding.md#behind-a-proxy-or-tunnel).

<a id="barcode-scan-field"></a>
**A barcode field is `shared/essentials/barcode_scan_field`.** One partial, used by the barcode
form and both barcode modals. The field and the button are **joined** — one rounded rectangle
sharing a border — which is the same rule the [line item scan bar](#line-item-rows) follows, and
for the same reason: as separate boxes they cannot come out different heights.

```erb
<%= render "shared/essentials/barcode_scan_field", f: f,
      hint: "Scan the barcode on the box, or type the digits printed under the bars." %>
```

Measured against the inventory audit's bar after the change, the two are identical: input `1px`
on all four sides, button `1px` with `border-left: 0`, a **0px** seam, both **38px** tall.

**The overlay it replaced was broken, and broken in the way the joined rule predicts.** Three
copies rendered the button `absolute right-2 top-8` over a `pr-10` field: a 38px field, a **36px**
button, sitting **4px below** the field's bottom edge and not vertically centered. The offset was
tuned to one form's label height, so it drifted the moment the markup was pasted onto a form with
different spacing. The tap target was 28×36; it is 38×38 now.

**It is hand-rolled rather than `f.input`**, because simple_form stacks label, input and error as
three blocks and the button has to sit *inside* the row. Everything the `:essentials` wrapper
supplies is reproduced deliberately: the label, the `field-error` paragraph in the wrapper's own
classes, `aria-invalid` and `aria-describedby`. If you change the wrapper, change this too.

<a id="barcode-scanner"></a>
**A barcode field gets the camera scanner.** Wrap the input in a `[data-barcode-scan]` region with
the button and a `[data-barcode-viewport]`:

```erb
<div data-barcode-scan>
  <div class="relative">
    <%= f.input :value, label: "Barcode", input_html: {class: "pr-10"} %>
    <button type="button" class="barcode-scanner absolute right-2 top-8 …"
            aria-label="Scan a barcode with the camera" aria-expanded="false">
      <i class="bi-upc-scan" aria-hidden="true"></i>
    </button>
  </div>
  <div class="mt-2 hidden …" data-barcode-viewport role="status"></div>
</div>
```

`utils/barcode_scan` is imported by `application.js` on every page and quagga is pinned, so nothing
else is needed. The scanner finds its input and its viewport **through the region** — there is no
id, deliberately: three partials once carried `id="barcode-scanner-btn"` and a donation form renders
two of them, so pressing one button drew the camera inside another.

A button outside a `[data-barcode-scan]` region does nothing at all, which is what makes this worth
asserting in a spec rather than eyeballing.

<a id="one-destination-one-place"></a>
**A destination appears in one navigation surface, not two.** "Organization" was pinned to the foot
of the sidebar *and* listed in the account menu, behind the identical `can_administrate?` gate — the
same link, for the same people, in two places. Neither entry was wrong on its own, which is why
nothing caught it; `wayfinding-audit.js` checks for it now.

<a id="the-avatar-menu-is-personal"></a>
**The account menu is about the person; the sidebar is about the work.** Account settings, the roles
you can switch to, and sign out. Not the organization's settings, not a list of your co-workers.

**Observed, not published**: Slack, GitHub, Linear, Notion, Stripe, Atlassian and Shopify each keep
workspace or organization settings out of the avatar menu. I have found no published rule for it in
any of them, so this is a description of seven interfaces rather than a convention anyone states — and one
counter-example would not overturn the decision, which rests on the duplication measured here. Where those settings *do* live splits two ways — pinned to the foot of the
sidebar (Shopify, and this app), or under the workspace name at the top where that name is also a
switcher (Slack, Notion, Linear). This app's sidebar header already shows the organization's name,
so the pinned footer entry is the one that fits.

<a id="breadcrumbs"></a>
**Every page that is not a nav root carries a breadcrumb.** It sits above the `<h1>`, 8px clear of
it, and `page_header` renders it — no page draws its own.

```erb
<%= render "shared/essentials/page_header",
      title: "Itemized donations",
      back: {path: reports_path, label: "Back to reports"} %>
<%# => Reports › Itemized donations %>
```

The `back:` local is unchanged at all 99 call sites: the parent's name is derived from the label,
which is `Back to <noun>` everywhere in the app — checked before relying on it. `breadcrumb:` takes
an explicit `[[label, path], …]` when a trail is deeper than one level.

**The structure is the W3C ARIA APG "Breadcrumb" pattern**, which is the source and is
normative: a `<nav>` with an accessible name, an **ordered** list because the order is the hierarchy,
links for the ancestors, and the current page as **plain text** carrying `aria-current="page"`.
GOV.UK, Carbon, Material and Bootstrap each ship a breadcrumb built on it; they differ in separator,
spacing and whether the current page is a link, so they illustrate the pattern rather than evidence
a single rendering. The separator is a generated `aria-hidden` glyph — a literal `/` between two
links is announced as "slash". 14px, slate-500 for the trail and slate-700 for the current item,
each link 24px tall.

**It replaced a "Back to X" link, and subsumes it.** The first ancestor is the same destination, and
the trail also says *where you are*, which the back link never did. That is why there is one pattern
here rather than two.

<a id="every-page-is-leavable"></a>
**A page is finished when it can be left.** `bin/design/wayfinding-audit.js` checks every screen in
three roles: it must be a nav root, carry a breadcrumb, or have page tabs linking a sibling. It
found **10 real orphans**, of which the whole reports section was five — every report is reached
from the hub, none is in the sidebar, and none linked back, so the browser button was the only way
out.

<a id="one-page-wrapper"></a>
**One `px-4 py-6 sm:px-6 lg:px-8` per page, and the header goes inside it.** The gap between the
heading and the first card is **24px** — the header's own `mb-6`, and nothing else. Do not override
`wrapper_class`, and do not close the wrapper after the header to open a second one for the content:
that stacks the first wrapper's bottom padding on the second's top padding, and the measured gap
becomes **72px**.

This is worth stating because it was the single most common defect on the branch, and it is
invisible to every check: **14 templates** had two page wrappers, and each renders, validates and
passes the sweeps. `/organization` was reported by eye; the other thirteen were found by counting
the wrapper in the templates once the first one was understood. Below the header, a page with more
than one block spaces them with `space-y-6` — 24px again, from one mechanism rather than from two
paddings meeting.

```erb
<div class="px-4 py-6 sm:px-6 lg:px-8">
  <%= render "shared/essentials/page_header", title: "Users" %>

  <div class="space-y-6">
    <%= render "shared/essentials/card" do %>…<% end %>
    <%= render "shared/essentials/card" do %>…<% end %>
  </div>
</div>
```

Count them before believing a page is fine:

```bash
for f in $(grep -rl 'px-4 py-6 sm:px-6 lg:px-8' app/views --include=*.erb); do
  n=$(grep -c 'px-4 py-6 sm:px-6 lg:px-8' "$f"); [ "$n" -ge 2 ] && echo "$n  $f"
done
```

<a id="form-width"></a>
**A form is left-aligned at the page gutter, and its width follows its layout.** This had no rule at
all until now — thirty-six views set their own max-width and had drifted into two.

| | Width | For |
| --- | --- | --- |
| One column | `max-w-2xl` (672px) | Forms with nothing worth pairing — kits has three fields |
| Two columns | `max-w-4xl` (896px) | Forms with short fields that belong together, paired with `essentials_field_row` |
| Full | `max-w-none` (1120px) | Line-item forms: donations, purchases, transfers, adjustments, distributions |

**The content container is deliberately uncapped.** `<main>` is `flex-1` with no max-width, so a
page fills the monitor. That was measured and left alone on purpose: beside a form it wastes 22% of
the width at 1440 and 60% at 2560, and the distributions table renders at 2238 for content needing
1505. Capping it at 1600 was built, screenshotted and declined — see
[design-decisions.md](../../docs/design-decisions.md). Do not treat the emptiness beside a form as a bug in
the form.

**Left-aligned, and centering is ruled out by a measurement rather than a preference.** Every `h1` in
this app sits at **288**, on every index, show and form page. Centering a form moves its heading with
it: **144px** at `max-w-4xl`, **256px** at `max-w-2xl`. Clicking "New item" from the items list would
slide the page title a quarter of the screen sideways, between two views of the same resource.

It is also not the convention it is assumed to be. Centering belongs to **standalone** pages — sign
in, checkout, onboarding — which have no surrounding furniture to align against. GOV.UK publishes this — its form pages left-align a
one-column form under the heading — and GitHub, Stripe, Shopify and Atlassian are observed doing the
same. The argument that decides it is the one below: this app's own auth screens are not centered
either. This app's own auth screens are not centered either: a split panel, form at
`left 888`.

<a id="field-row"></a>
**`essentials_field_row` puts two short fields on one line.** A price beside a quantity, a start date
beside an end date, a minimum beside a recommended. It exists because the alternative way to fill a
wider form is to stretch every input, which gives a twenty-character name an 896px box.

Two conditions, both of them real:

- **Short enough that a full-width input would be absurd.** A name, an address or a select of long
  option labels stays full width.
- **Related enough to read as a pair**, because the DOM order is the order the fields are announced
  and tabbed. A pair that is not really a pair costs a screen-reader user more than the layout saves
  anyone else.

A lone short field gets a row to itself, so it takes half a line rather than all of one. The row
stacks below `sm`. The `:essentials` wrapper already carries `mb-4`, so the helper adds the
horizontal gap and nothing else.

<a id="where-a-button-goes"></a>
### Where a button goes

**Portable — a button's placement is decided by what pressing it affects (its scope), never by
where it looks visually tidy.** Three scopes cover almost every case: the page/record as a whole,
one card's own contents, or the whole form. **Local — this default's three homes:**

| If pressing it… | It belongs to | Where it goes |
| --- | --- | --- |
| acts on the page or the record as a whole — *New item*, *Export*, *Deactivate* | the **page** | the page header's `actions:`, right-aligned |
| acts on **that card's own contents** — *Add another item*, *View all users*, a pager | the **card** | the card's `actions:` (header) or `footer:` slot |
| **commits or abandons the whole form** — *Save*, *Cancel*, *Submit request* | the **form** | `essentials_form_actions`, **below the card**, no divider |

<a id="form-actions"></a>
**Portable — a form's commit/abandon controls belong to the form's scope, not to whichever card
happens to visually contain the last field.** A form can legitimately span several cards; putting
its submit inside one of them attaches form-level meaning to a container that doesn't own it.
**Local — this default:** `essentials_form_actions` renders the row:
`mt-6`, left-aligned, and **no divider of any kind**. Off the surface, the card's own edge is the
boundary; a rule under it would be a second mechanism for one job.

The reason is scope, not looks. A card groups related content; the submit commits the *form*, which
on seven of these forms spans two or three cards and belongs to none of them — donations, purchases,
distributions, transfers, audits, adjustments and kits all worked this way already. The other 33
forms drew the row inside the card under a divider, and that divider was the visible symptom:
measured on `/items/new`, **854px of rule in an 896px card, inset 21px each side**, because it was
drawn inside the card's 20px body padding. Every other divider in the app is full bleed. It was the
only rule in the app that did not reach the edges of what it divided.

**This means the form wraps the card, not the other way round.** 31 views had `card > form`, which
cannot put a submit outside the card and inside the form at once. Swapping the nesting is the part
that needs care rather than the styling: a form boundary in the wrong place puts fields outside the
form they submit, which is invisible to a request spec and to the eye. Both have happened here
before — `profiles/edit` and `partners/requests/new` each carry a comment about it. **Verified in a
browser across 12 form pages: 0 orphaned controls, every submit inside its form and outside its
card.**

<a id="buttons-inside-a-card"></a>
**Portable — the exception to the rule above is exactly what the rule predicts: a button lives
inside a card when the card genuinely is its scope** (it changes what's in that card, not the
whole form). **The test that generalizes: would pressing it be the last thing you do on the
page?** If yes, it's a form action and belongs outside every card, at the form's own scope. If it
only changes one card's contents, it stays in that card. **Local — this default's examples:** *Add another item* sits
in the line item card's footer because it adds a row to that card. *View all users* sits in the
admin dashboard card's footer because it expands that card's list. A pager sits in the table card's
footer because it pages that table. These are right where they are, and they use the card's
`footer:` slot, whose rule **is** full bleed. The distinction to hold onto: **a card action changes
what is in the card; a form action commits the whole form.** If pressing it would be the last thing
you do on the page, it is a form action and it goes below.

**And it never competes with the page header.** A form page's header carries navigation — *Back to
items* — and no submit, so the two rows never appear on one page arguing about which is primary.

<a id="status-is-not-an-action"></a>
**Portable — a status indicator is not an action and doesn't belong in a container reserved for
actions** — visually mixing the two makes a status read as a disabled button. Where a status
*does* go depends on whether the page's own heading already names the thing the status describes:
if it does, the status can ride the title line; if the heading names a page rather than an entity
(a dashboard, a section), there's no subject to attach the status to, and it needs a different
treatment (a callout stating the consequence, or nothing, rather than a decorative pill repeating
an enum value nobody asked to see every time they load their own dashboard). **Local — this
default's application:** That container is "at most three,
exactly one primary", which a status is none of, and a pill among buttons reads as a button that has
been grayed out. Where it goes depends on whether the heading names the pill's subject:

- **The title names the thing** — `partners/show`, whose h1 *is* the partner — so the pill rides the
  title line via `status:`, which is where GitHub, Linear and Stripe put an entity's state.
- **The title names a page** — a portal's *Dashboard*, *Distributions* — and there is no subject in
  the heading to attach to. `status:` would render "Distributions Approved". Retitling the page to
  the agency's name was tried and reverted: a spec asserts `h1` text "Dashboard" to prove a redirect
  landed there, which is a fair use of a heading that names its page.
- **So on a page-titled page the status becomes a [callout](#callouts) — or nothing.** A pill saying
  *Approved* on your own dashboard every day is noise. A pill saying *Awaiting review* is
  load-bearing but bad at the job: on the partner dashboard the request options card is hidden
  outright for an unapproved partner, and the pill was the only thing explaining that, in one word,
  in a corner, with no statement of consequence. It is a callout now, shown only when there is
  something to say, naming the consequence — *you cannot make requests* — rather than the enum
  value. `partners/profiles/show` already answered `recertification_required` this way.

Four partner-facing headers carried a pill in `actions:` after the bank's partner page was fixed for
it. `bin/design/button-audit.js` did not catch them, and could not: it counts `a, button`, and a pill
is a `span`. `spec/system/page_header_status_system_spec.rb` counts spans in the container instead.

<a id="counts-are-not-pills"></a>
**Portable — the same reasoning applies at the card level, and a count is a third, distinct thing
from both a status and an action.** A count belongs in explanatory text (a subtitle), and only
earns its place there by saying something the content below it doesn't already show — a count
that merely restates the length of the visible list is redundant. **Local — measured:** The admin dashboard
put `essentials_status_pill("20 new users")` in two card headers' `actions:` slots. Three faults in
one control: a count is not a status, a status is not an action, and **the number was wrong** —
`@recent_users` is `.limit(20)`, and `.count` on a limited relation returns the *cap*, so the card
read "20 new users" when 23 had signed up. A page size presented as a total, which is the failure
[the pagination summary](#pagination) exists to prevent.

A count belongs in the card's **`subtitle:`**, where the third card on that same page already put its
explanatory line — and it earns its place only by saying something the list below does not. The
organizations card's count *equalled* the length of the list directly beneath it, which is the
redundancy that killed the `<tfoot>` totals. So `essentials_recent_subtitle` states the period, which
nothing did before (it appeared only in the *empty* state, so a reader who saw a list was never told
what "recently" meant), and states a total only where the list is truncated: **"The 20 most recent of
23 users added in the last week."** `total:` is optional and defaults to the shown count, so adding a
`.limit` later forces the caller to say whether the number is the whole of it.

<a id="primary-position"></a>
**Portable — a primary action's position follows the row's own alignment edge, so two
apparently-opposite placements (primary last in a right-aligned row, primary first in a
left-aligned one) are actually the same rule applied consistently.** Getting this backwards is an
easy, non-obvious mistake precisely because only one of the two directions tends to get written
down explicitly. A page header's actions are right-aligned, so its primary is **last**. A form's action row
is left-aligned, so its primary is **first** — `[Save] Cancel`, which is what every form in this app
does: measured across twelve, the six carrying a primary and a secondary all read that way. Getting
this backwards is easy, because the header rule is the one written down; the calendar profile form
shipped `Save progress` before `Save and review` for exactly that reason.

`button-audit` checks the header rule only. The form rule holds by construction, since
`essentials_form_for` renders the submit before anything a view appends.

**Portable — a bounded action count (roughly three), at most one primary, with overflow
collapsing behind a named menu rather than growing the row indefinitely.** Name a collapsed menu
after what's actually inside it, not with a generic label — a specific name tells the reader what
they'll get before they click; a generic one only tells them something is there. Everything else is
`:secondary` or `:ghost`. Past three, the least-used collapse behind a menu — and **name the
menu after what is in it**. `/requests` had four, the only page in the app that did; its two
outputs became one `Export` menu. "Export" says what is inside, "More actions" only says that
something is.

<a id="not-every-page-needs-a-primary"></a>
**Portable — "at most one primary," never "exactly one." A page with no natural main action
should not invent one just to satisfy the rule.** Forcing a primary onto a page that doesn't have
one pushes some other, usually more consequential, action into the primary's visual slot by
default — often the most destructive action on the page, arrived at by elimination rather than
intent. This
said *exactly* one for months and the app has never worked that way: measured across 101 bank
pages, **63 have no header actions at all**, and of the 38 that do, **11 have no primary** — almost
all of them record pages, whose job is to be read. Polaris's `primaryAction`, Material's FAB, and
Carbon's and Atlassian's `PageHeader` components (`@carbon/ibm-products`, `@atlaskit/page-header`)
each leave their action slot optional; none of the four forces a page to show one.

The cost of requiring one is concrete. `/product_drives/:id` had `[Export] [Make a correction]
[Delete]` and no primary, so **Delete inherited the last slot** — the most destructive action on the
page sitting where the main one belongs. Reported as the buttons looking reversed, and it was.

<a id="a-records-own-actions"></a>
**Portable — actions that operate on a record as a whole belong to the page's scope, not to any
one card or form on it** — but they still count against the same action-count limit as everything
else in the page header, including a menu, which is one slot regardless of how many items it
holds. **Local — this default's implementation:** They
act on the record as a whole, so they belong to the page rather than to a card or a form — but not
beside the primary, because a menu counts as one of the three and because the last slot is the
primary's. Donations, purchases and distributions had them at the **foot of the page**, below the
last card, which is where a form's Save goes.

- **One item is not a menu.** With a single action — a distribution has an Edit and no Delete, and
  a non-admin sees Edit alone — it renders as an ordinary secondary button, placed before the
  primary. `menu_button` makes the same call for the same reason.
- **The kebab, not a named menu.** design.md asks that a menu be named after its contents, which
  works for two exports and not for "edit and delete". A menu holding the record's remaining
  actions is the same kebab a table row uses; `row_actions` takes `size: :md` so it stands 38px
  beside the header's buttons instead of 28.

<a id="edit-not-make-a-correction"></a>
**Portable — a control's label shouldn't imply something isn't true.** A label carried over
unchanged from before a rewrite, without being re-examined for whether it still fits, can end up
asserting something false about the record (that it needed "correcting," i.e. was wrong) when the
actual action is more neutral. **Local:** Thirty places in the app say so; four said *"Make a correction"*, which was
pre-migration wording carried through the migration rather than chosen. It is also a claim: a
correction implies the record is **wrong**, when you may be adding a tag or fixing a date. Where a
record genuinely cannot be changed, the callout says so in prose — and that prose follows the
control, so it now reads "cannot be edited or deleted" rather than "cannot be corrected".

The actions container carries `data-page-header="actions"` so a spec can count what is in it
without walking ancestors — and **`bin/design/button-audit.js` does**, across 27 page headers and
three roles. It has to run in a browser: half these actions are conditional on a role or on a count
being above zero, so `/requests` shows one action to an ORG_USER and two to an ORG_ADMIN. The rule
had been written here for weeks with nothing enforcing it, which is how the fourth button arrived.

**A page has one place for its main action.** If a fourth button appears, that is the signal
that something else is wrong — usually a section of the page wanting an action of its own. Do
not tuck it above a table; see the tabs rule below.

<a id="import-and-export"></a>
**Portable — an action that starts something (import, create) should be offered unconditionally;
an action that operates on existing content (export) is conditional on that content existing.**
Gating the starting action behind the presence of content it's meant to create makes it
unreachable in exactly the state it's most needed — an empty list. The five index pages
that take a CSV — vendors, donation sites, storage locations, product drive participants, partners —
all carry `Import X`, `Export`, `New X` in that order, primary last.

Four of them used to make Import the `else` of the Export branch, so **the moment a bank had one
row the importer became unreachable**. Taking on a batch is not something that only happens to an
empty list. `/partners` had it right and the rest match it now.

Export stays conditional: an empty CSV is not a useful file, and the import modal carries its own
template, so there is nothing an empty export would give you.

<a id="menu-button"></a>
**Portable — a menu of related actions is one component with one definition of what a menu item
is** (roles, tones, disabled-state handling), shared across every place a menu appears in the app,
rather than redefined per menu. **Local — this default:** A labeled trigger with a chevron,
`:secondary` at the normal control height, and a `role="menu"` panel — the page-level counterpart to
[`row_actions`](#row-actions), which is a kebab because a table row has no room for a word. A page
header has room, so it uses one.

```erb
<%= render "shared/essentials/menu_button", label: "Export", icon: "bi-download", items: [
      {label: "Requests as CSV", path: requests_path(format: :csv), icon: "bi-filetype-csv"},
      {label: "Unfulfilled picklists, PDF (12)", path: …, icon: "bi-printer"}
    ] %>
```

It **counts as one action** against the limit of three, which is the whole point of collapsing into
it. Both menus render their items through `shared/essentials/menu_items`, so what a menu item is —
its roles, its tones, and the difference between a disabled link and a disabled form control — has
one definition rather than two that drift.

**Portable — a menu that would only ever hold one item should collapse to a plain button
instead.** A single-item menu costs an extra click to reach the one thing inside it, with that
thing's actual label hidden behind a generic trigger word — strictly worse than just showing the
button. **Local — the component knows it:** given a single item it renders a plain
button instead. Menu contents are usually conditional — the picklist on `/requests` only exists
while something is unfulfilled — so an organization with requests but none outstanding would
otherwise get a menu holding one entry, which is strictly worse than the button it replaced: a click
to reach one thing, with its label hidden behind a general word.

It collapses to the **menu's** label, not the item's, and that is only safe because a menu is named
after its contents — so its name fits any one of them. It is also the verb: "Export" says what will
happen where "Requests as CSV" is a noun phrase. GitHub's Download menu does the same.

**How many items before it stops being the right control.** Two to about four closely related
outputs belong in one menu, each item naming what it produces — the content and the format, as
"Requests as CSV" and "Unfulfilled picklists, PDF (12)" do. Past that, or for anything that is not a
straight download, it belongs in the [reports hub](docs/onboarding.md#reports) rather than a page header: `/reports`
already carries Distributions, Donations, Purchases, Requests, Compliance and Activity. A page
header menu is for getting *this page's* data out, not for browsing a catalog of reports.

It is `popover-fixed-value`, so the panel is placed against the viewport and clamped to it. At 320px
a page header's actions wrap, which puts the trigger near the left edge, and a panel right-aligned
to a trigger there starts at a negative x. The overlay audit caught that at 320×640.

**Portable — a control that only affects one card's contents is a card action, however
page-header-worthy it looks, and the scope test from the top of this section still applies without
exception.** **Local:** "Show product totals" on `/requests` was the fourth
button in the page header, and it does not act on the page — it summarizes the rows in the card
below it. It sits on that card now, as `:secondary, size: :sm`, which is what a card action is
everywhere else. No card title with it: the page `h1` is already "Requests", and a card repeating it
says nothing.

### Tabs

**Portable — the ARIA tab pattern (`role="tab"`, a tablist) makes a specific promise to
assistive tech: activating this swaps a panel in the current document. If a "tab" actually
navigates to a new URL, using the ARIA tab pattern for it is an accessibility bug, not a style
choice** — the tablist also intercepts arrow keys that a normal link list wouldn't. A tab that
navigates should be a plain link with `aria-current="page"`, not an ARIA tab. **Local — this
default's two components:**

| | Use when | Component |
| --- | --- | --- |
| **Panel tabs** | Panels swap in place, same URL | `shared/essentials/tabs` |
| **Page tabs** | Each tab is its own URL | `shared/essentials/page_tabs` |

<a id="slotted-styles-survive-resets"></a>
**Portable — a component's styles for slotted children must survive the page's CSS reset.** A page
rule beats `::slotted`, so Tailwind's preflight erased `<rfg-page-tabs>`' padding, color and
underline (SkillRx Jobs, 2026-11-26). Slotted declarations that make the component look like itself
are `!important`; apps restyle through tokens. Each such component has a story under a reset.

`role="tab"` tells a screen reader that activating this swaps a panel in the current document.
If the tab loads a page, that promise is false, and the tablist takes the arrow keys from the
browser on the way. Page tabs are a `<nav>` of links with `aria-current="page"` on the current
one.

**Portable — prefer URL-backed tabs when a tab needs its own page-level action or needs to be
linkable/bookmarkable.** A panel-swap tab has no URL for the page header (or anything else) to
follow, and nothing to link, bookmark, or return to via browser back.

<a id="the-strip-does-not-move"></a>
**Portable — a tab strip's position must not shift between tabs.** A tab is a place, and a place
that moves when you arrive reads as broken, however small the shift — measured evidence in this
case, but the principle holds regardless of the actual pixel amount. Structurally: put any
per-tab furniture (filters) *inside* the frame that changes, never in a container that sits above
or beside the strip, so the strip's own position is invariant across every tab in the set. A tab is a place, and a
place that shifts when you arrive reads as broken. Reported on Partner agencies: *"the group tab
does not have a filter so the card jumps up and down. It is very odd visual experience."* The filter
bar sat **above** the card holding the strip, so a tab with filters put the strip at **y=228** and a
tab without at **y=174** — a **54px jump** on every switch, on two tab sets.

`in_card: true` puts the bar inside the card, under the strip, and the **frame goes around the table
alone**. Then the strip is at the same height on every tab and only the table changes, which is what
a tab is for. Ant Design, Material and Carbon each ship a `Tabs` component built that way — the tablist is
chrome and the content goes in the panel — and GitHub, Jira, Linear and Notion are observed keeping
per-view controls below a fixed strip. The measurement is what decides it: a 54px jump between two
tabs of the same set.

- **Portable — don't add a control to every tab in a set purely for symmetry.** Add it to the
  one tab that actually needs it, on its own merits.
- **Portable — don't reserve empty space to visually compensate for an inconsistency, either.**
  A permanently blank band pays the cost of the problem forever instead of fixing the underlying
  inconsistency once.

**Portable — nothing sits between a tab strip and its content except controls that actually
filter that content.** A filter earns the space because it changes what's rendered below it; an
action doesn't change anything by existing there, and an action that seems to want that position
is the signal that the tabs should be URL-backed page tabs instead, with the action living in the
page header. A filter that lives there is
still the `filter_bar` component, and it **must apply into a frame**: a full reload re-renders
the tab strip with whichever tab the server marked selected, which throws away the tab the
person was on.

<a id="a-tab-keeps-the-rail-honest"></a>
**Portable — every real destination behind a piece of persistent navigation chrome (a sidebar,
a top nav) needs to actually mark that chrome as active while you're on it** — including every
tab in a tabbed section, not just the first one a naive implementation happens to check. Missing
one is invisible in testing unless every single tab is checked, and reads as the nav being
actively wrong (collapsing, or claiming you're nowhere) rather than just visually inconsistent. The rail decides both
from the current *controller*, and `active_on` listed only the first tab's — so `/partner_groups`
and `/item_categories` had **nothing** active and the whole section shut underneath the reader,
reported as *"when the user clicks on groups, it automatically collapses the side nav."* Every tab's
controller goes in `active_on`. GitHub, GitLab, Jira and Linear are each observed keeping the
section open while you are inside it, and I have found no published rule for it in any of them. It
is a bug fix here either way: the rail was claiming the reader was nowhere.

`pw bin/design/tab-set-audit.js` checks both — the strip's height across a set, and the rail still
marking where you are. **7 tabs across 3 sets, no findings.** The item catalog had this on
four of five tabs — a 55px strip holding one secondary button, and on two of them that button
was the page header's own "New item" a second time. It is five page tabs now: `/items`,
`/item_categories`, `/items/quantity_and_location`, `/items/inventory`, `/kits`, each with the
primary action for what it shows.

A page tab may lead somewhere that is also a destination in its own right — "Kits" is both the
fifth tab of the catalog and a sidebar entry. When it is, the page keeps its own title rather
than borrowing the strip's, because the sidebar has to be telling the truth about where it just
sent you. Render the strip there anyway, so the tab is a way back as well as a way in.

<a id="segmented-controls"></a>
### Segmented controls

```erb
<%= render "shared/essentials/segmented_control", label: "Calendar range",
      value: @range, segments: [["month", "Month"], ["week", "Week"]] %>
```

A connected row of buttons that switch between a few views of the **same** data, in place — not a
tab (which navigates to a different screen) and not a radio group (which commits a choice for a
form to read later). `/distributions/schedule` is the one place in the app that needs this today:
a calendar range (Month/Week) and a calendar layout (Grid/List), each its own group.

**Portable — `role="group"` with real, independently-focusable `aria-pressed` buttons, not
`role="radiogroup"` with roving tabindex.** These toggle a state rather than submit a value, which
is also why there's no arrow-key navigation between segments the way [Tabs](#tabs) has between
tabs — there's nothing here modeled on the ARIA radio-group pattern to begin with. Two groups on
one screen, not three buttons in one, because these answer two separate questions ("how much
time" and "how it looks") — a single row where one label named a duration and its neighbor named
a shape said nothing about how much time either one covered.

**Portable — the chosen value lives in the URL, not client-side state.** The same argument
[Tabs](#tabs) already settled for page tabs: a view becomes something you can link to, bookmark,
and return to from the back button, and it's the only option that can answer "why does mine look
different from yours" when two people compare screens. Changing a segment navigates (a real
`?layout=grid`-style parameter), it doesn't just repaint client-side state — `format` is reserved
by Rails routing for the response MIME type, so the parameter name here is something else
(`layout`), not a name that happens to collide with it and raise a 406 before anything renders.

### Filter bar

```erb
<%= render "shared/essentials/filter_bar", url: donations_path, frame: "donations-results" do %>
  <div class="min-w-0"><%= filter_select scope: :by_source, collection: Donation::SOURCES %></div>
  <div class="min-w-0"><%= render "shared/date_range_picker" %></div>
<% end %>
```

**Portable — filters submit as GET requests, so a filtered view is a real URL**: shareable,
bookmarkable, and returned to correctly by the browser's back button. Submitting filter state any
other way (a POST, client-only state) breaks that for no compensating benefit. **Local:** a plain
(borderless) bar sits 16px above the table it filters; wrap it in a card only when it is a
section in its own right.

<a id="a-filtered-list-says-so"></a>
**Portable — a filtered list must look filtered.** When filters fold behind a disclosure, the
disclosure starts open whenever any filter is set, so nobody mistakes a filtered list for the whole
list. A search box is the exception to folding: it is the filter people reach for first, so it
stays visible in the row. **Local:** "set" means a text field with a value, a select on anything
but its first ("any") option, or a checked checkbox; `<rfg-filter-bar>` does this, and its
`search` slot holds the always-visible fields. Added 2026-11-25, from SkillRx's topics list, where
six filters folded with nothing to show that one was applied.

<a id="the-row-stays-put"></a>
**Portable — a filter people change on most visits stays visible beside the search box, and opening
the folded filters never moves the row.** The always-visible fields share the first row; the folded
panel opens below the whole row, from its left edge. A field placed outside the bar to keep it
visible drops a line when the panel opens and leaves the panel indented under the search box, which
was reported as "wonky". **Local:** `<rfg-filter-bar>`'s `search` slot takes any number of fields,
20rem each, wrapping on a narrow screen (v0.1.7). Added 2026-11-26, from SkillRx's Provider filter.

<a id="sort-is-not-a-filter"></a>
**Portable — sort is not a filter.** A filter changes *which* records are listed; sort changes only
their order. So sort doesn't fold with the filters, doesn't count toward "a filtered list must look
filtered", and Clear filters leaves it as it was: someone who chose "Oldest first" and clears a
language filter still wants oldest first. It sits at the far end of the filter row, where GitHub,
Gmail and Shopify Polaris put it. **Local:** `<rfg-filter-bar>`'s `end` slot (v0.1.7). Added
2026-11-26: with sort folded among SkillRx's filters, the six-field panel wrapped one field onto a
line by itself at laptop width, and Clear filters reset the order.

<a id="a-bar-that-fits-on-a-line-is-shown"></a>
**A bar whose controls fit on one line shows them; only a bar that does not fold.** Two is the
threshold, because two is what fits: the panel is a four column grid whose cells are 261px at 1440,
so two plus the gap is about 530px against 1078px of card, and it still fits at the narrowest width
the table stays a table — 656px of card at a 690px viewport. Three would not.

A disclosure in front of one or two controls is a click that buys nothing. On `/vendors` the single
control is a **checkbox**, and on `/items` it is one select plus an *include inactive* toggle — which
is a modifier of the first filter rather than a second one. Reported twice, the second time exactly:
*"the only filter is NDBN reporting category"*.

Measured across the eighteen filtered pages: **4 have one control**, 6 have two, 3 have three, and 5
have four or more, up to **9 on `/donations`** — so ten pages show their filters and eight fold them.

This is still one rule, which is what the objection was when the old five-filter threshold went:
*the bar shows its filters; when there are more than fit on a line, it folds them.* That objection
was about a reader learning where things are **hidden**, and a filter that is simply visible teaches
nothing wrong.

- **The count is taken from the rendered cells**, so a page that gains or loses a filter cannot
  forget to say so.
- **The inline controls use the panel's own grid**, so a control is the same width whether the bar
  folds or not. Wrapping them in one fixed-width box instead stacked two of them vertically, 38px
  apart — the alignment fault this section exists to fix, reintroduced sideways.
- **No chips inline** — a chip repeating a filter you can already see and change is duplication. The
  chips exist to say what is applied while the panel is *shut*. "Clear all" still appears the moment
  something is applied.
- **No trailing margin on the row.** Its `mb-3` exists to separate it from the panel, and inline
  there is no panel: it made the band bottom-heavy, measured at 16px above and 29px below on
  `/partners`, and was reported as the padding not being equal. Inline the band is **16/16**.

<a id="a-checkbox-sits-on-the-control-line"></a>
**A filter checkbox sits on the line of the control beside it, not at the top of its cell.** A
labeled filter brings 26px of label above a 38px control, so in a stretched grid cell its control
lands at the bottom; a checkbox has none and landed at the top. Measured on `/items`: the select's
center at **y=327** and the checkbox's at **y=292** — 35px apart, which read as a ragged row and as
padding missing above the checkbox. `filter_checkbox` is now the grid cell itself and bottom-aligns
a 38px row inside it, so it lands on its neighbor's center line whatever the cell's height. Four
views had been closing the gap with a hand-tuned `pb-2`; they no longer need it.

**Portable — reach for a grid, not a flex row, whenever cells need equal, breakpoint-driven
widths rather than content-driven ones.** A flex item sizes to its own content (the longest option
in a select, say), so a row of flex items produces as many different widths as there are
different content lengths — a grid's columns are sized by the layout, not by what's inside them.
**Local:**

```
grid-cols-1 · sm:grid-cols-2 · lg:grid-cols-3 · xl:grid-cols-4
```

A flex item sizes to its *content* — the longest option in the menu — so `flex-wrap` with
min-width boxes gave six different control widths across four pages (208 to 289px) and packed
each line left, leaving 337px, 793px and 852px of ragged space at the ends. Equal columns fix
both: the width follows the breakpoint, not the text, and a long option truncates rather than
pushing its column past its share.

**Every cell is one column, including the date range**, which is a popover: one trigger showing
the current range, opening a panel with the presets on one side and a custom range on the other.
Stripe, Shopify, Google Analytics, Metabase and Linear are each observed doing this, and the reason
that decides it here is measured rather than counted: inline, choosing *Custom* turned a 64px cell
into a 216px one and added **152px** to the bar at every width. A panel is over the page, so it
costs nothing under it.

The actions are an ordinary cell with `self-end`, so they follow the last filter. On
`col-span-full` they took a row of their own on every page, including the ones with a single
filter.

**Every bar collapses** behind a Filters button, whatever its size. This was a threshold — five
filters or more — and two behaviors across sixteen pages is worse than one whichever one it is:
learning the filter bar on donations and then meeting something else on transfers teaches nothing
transferable.

| Page | Filters | Before all of this | Now |
| --- | --- | --- | --- |
| `/donations` | 9 | 264px, 4 rows | **38px** |
| `/distributions` | 7 | 188px | **38px** |
| `/transfers` | 3 | 112px | **38px** |
| `/partners` | 1 | 112px | **38px** |

The collapsed bar **shows what is set**, as chips built by `filter_summary_controller.js`: a count
on the button, one dismissible chip per active filter, and *Clear all*. That is the price of
collapsing at all — a filter set that hides both itself and its effect is how someone concludes
their records have disappeared. The chips are built in the browser, not rendered by the server,
for the same reason the export link is: the bar is outside the frame and does not re-render when a
filter applies.

**One Clear, beside the chips.** It used to be duplicated inside the panel, where it is invisible
exactly when the panel is shut. It hides itself when nothing is set.

The date range counts as set only when it is not the range the page would have shown anyway; its
select carries `data-default-value` to say which that is.

<a id="a-filter-the-bar-cannot-see"></a>
**Portable — every filter narrowing what's shown must be visible and reversible in the same UI
that applies other filters, regardless of how it was triggered.** A narrowing applied by clicking
something in the results (rather than choosing from an explicit filter control) is still a filter,
and a reader has no way to know it's active or how to undo it unless it's represented the same way
every other active filter is. Some narrowings arrive by
clicking something in the results rather than by choosing from a menu — the funnel on a `/events`
row, which shows one record's history. That one submitted `?eventable_id=…` as a bare param
*outside* the bar's form, so nothing counted it, no chip appeared, *Clear all* could not undo it,
and the only way back was the browser's Back button. Reported exactly that way: "it is not clear
what happens when this is pressed and how to reverse this action."

Such a filter goes in the form as a **hidden field**, through `hidden_fields:` — inside the form so
it submits, counts and clears, outside the grid so it takes no cell. Two attributes make it
readable: `data-filter-label` names it, and `data-filter-display` gives the chip something to say
when the submitted value is an id (`eventable_id=12` chips as *Refers to: Adjustment 12*). Where a
filter needs more than one field, `data-filter-group` clears the set as one thing and only one of
them carries the label, so it is one chip rather than two.

**Portable — an empty submitted value is not the same as an absent one, in any language where
an empty string is truthy** (Ruby included) — clearing a field client-side produces an empty
string, not `nil`, and code checking bare truthiness treats "cleared" as "still filtering by
nothing," silently returning zero results. Check for actual presence, not truthiness.

**Filters apply on change. There is no Filter button.** Pass `frame:` and the bar submits into
that Turbo Frame, so only the results are replaced:

```erb
<%= render "shared/essentials/filter_bar", url: donations_path, frame: "donations-results" do %>
  …controls…
<% end %>

<%= turbo_frame_tag "donations-results", target: "_top", data: {turbo_action: "advance"} do %>
  …summary card, table, pagination…
<% end %>
```

Four things about that snippet are load-bearing, and all four were found by breaking them:

| | Why |
| --- | --- |
| **`target: "_top"`** | Without it, every link *inside* the frame navigates the frame. Row actions then fetch a page with no matching frame and Turbo discards the response: *"The response (200) did not contain the expected `<turbo-frame>`"*. This broke 66 specs. |
| **`data-turbo: true`** on the form (set by the partial) | Turbo Drive is off app-wide. Turbo only ignores that for elements *inside* a frame, and this form targets one from outside, so without an opt-in the browser does a **silent full page reload** — silent because the filter still works. |
| **`turbo_action: "advance"`** | Keeps the URL in step, so a filtered view stays shareable and bookmarkable. |
| **The form stays outside the frame** | Inside it, the controls are replaced on every change and focus is lost mid-filtering. |

The **Export link** is in the page header, outside the frame, so `auto_submit_controller`
rebuilds its query string from the form on every frame load. Exporting the previous filter's rows
is a worse failure than a stale table, because the file looks right and nothing on screen says
otherwise.

That controller listens on the **document** and resolves the frame when it needs it, not in
`connect()`: the form is parsed before the frame it targets, so resolving it early can return
null and leave the export link — and the announcement — silently dead.

The flash is **not** cleared when a filter applies. It was, briefly; removing 56px from above the
results moves everything below it under a cursor that is often already over a row action, and a
layout shift in response to an unrelated action is a hazard. A stale message describes something
that did happen, and it clears on the next navigation.

**Portable — any in-place content update with no navigation and no focus change is silent to a
screen reader unless it's explicitly announced.** A live region needs updating *in place* (its
text content changed) to announce anything — a live region that gets wholesale replaced along with
the content around it announces nothing, because assistive tech never sees it persist to attach
to. **Local:** a `role="status"` region outside the update boundary, written into by the
controller on each result; a brief delay before showing a loading state so a fast response never
visibly flickers.

Text filters debounce at 400ms; selects, checkboxes and dates apply immediately. Choosing
*Custom* in the date range does **not** fire a request — it only reveals the two date inputs, and
the range has not changed yet.

**Portable — a test driving an async UI needs to wait on the actual condition that signals
completion, not on a proxy for it** (a fixed sleep, an attribute that can be set and unset faster
than the test polls) — and the wait period needs to genuinely exceed any debounce the UI itself
applies, or the test can observe a mid-debounce state as final.

`FilterHelper` builds the controls (`filter_select`, `filter_text`, `filter_date`,
`filter_checkbox`) and gives each one a UUID-suffixed id with a matching label, so a filter
control is always named. `EssentialsUiHelper::FILTER_CONTROL_CLASSES` is the single definition
of what one looks like.

**Two of them submit under `filters[…]` and two do not, and the split is not arbitrary.**
`Filterable#class_filter` walks that hash and calls `public_send(key, value)` on the model, so
every name inside it has to be a real scope. `filter_checkbox` and `filter_date` submit a bare
param because what they carry — "include inactive", "at this date" — is not a scope, and putting
it under `filters[…]` would turn a filtered index into a `NoMethodError`.

`filter_date` is a single date, not a range: use the date range picker below when the question
is "between when and when", and this when it is "as it stood on". It takes `min:`, `max:` and
`hint:`.

The date range picker owns its own label, for the same reason. Callers used to add
`label_tag "Date Range"`, which pointed at `date_range` while the input's id was
`filters_date_range` — the label named nothing and clicking it did nothing, at all fourteen
call sites.

### Date range picker

```erb
<%= render "shared/date_range_picker" %>
```

One trigger showing the current range, opening a popover with the presets on one side and two
native `<input type="date">` fields on the other. No calendar widget and no third-party
dependency: it is built from the same `FILTER_CONTROL_CLASSES` as every other filter, so it
matches the rest of the bar by construction rather than by being re-themed.

**Portable — commit on selection rather than requiring a separate Apply, when what the control
needs is already unambiguous.** An Apply button is a second click for something the user has
already said. This is a genuine choice, not a law — a counter-example exists and is the one people
complain about — but three specific things have to be true for commit-on-selection to actually
work well with a two-field range rather than a calendar:

- **The panel stays open** while custom dates are edited, so the range can be adjusted without
  reopening it. Only choosing a preset closes it — a preset is a complete answer.
- **A 350ms debounce**, so setting From and then To costs one request, not two. That was the real
  argument for the Apply button, and it is a timing problem rather than a reason to ask twice.
- **The From/To fields stop their `change` from bubbling.** They sit inside the filter bar's form
  and the bar submits on any change reaching it, so without this, editing a date fired a query
  carrying the *previous* range and then a second with the new one. Measured: three requests
  became one.

**Portable — prefer silently correcting an unambiguous input inversion over blocking with an
error.** An end date before a start date has exactly one sensible interpretation (swap them); an
error state that requires the user to notice and manually fix an inversion the system could
resolve itself is friction with no corresponding benefit.

**Portable — the one thing a control exists to communicate is the last thing that should get
truncated.** A trigger whose entire job is showing the current state needs a format that reliably
fits its available space — check this explicitly rather than discovering it truncated in
production. **Local:**

The presets come from `DateRangeHelper#date_range_presets` and are computed **server-side**, in
`Time.zone`. They are ordered shortest window to longest with the catch-alls last, and named in
sentence case like every other option in the app.

The wire format is a single string, and changing it is a bigger job than it looks:

| Parameter | Carries | Read by |
| --- | --- | --- |
| `filters[date_range]` | `"June 19, 2026 - September 19, 2026"` — one hidden field | `#selected_interval`, which splits on `" - "` and parses with `strptime` |
| `filters[date_range_label]` | the preset name, straight off the select | `#date_range_label`, which downcases before matching |

The `date-range` Stimulus controller exists only to keep that hidden field in step with the
visible controls. It does no date arithmetic — the server hands it the preset dates — and it
writes two formats: `:date_picker` for the wire and `:date_picker_short` for the trigger.

**Portable — restate an active filter/control's state in words somewhere nearby, not only in
the control itself.** A visual-only representation of state (a picker's current selection) is
easy to miss or misread; a plain-language restatement nearby removes the ambiguity for very
little cost. **Local:**

Two places use it, and a third deliberately does not:

| Place | What it says | Why |
| --- | --- | --- |
| `essentials_stats_scope` | *13 donations, over the last 30 days* — the summary card's subtitle | The band says how many; it never said how many **of what window** |
| The `:no_results` empty state | *No distributions over the last 30 days* | Answers "did I filter wrong, or is there nothing?" |
| A standalone "Showing 13 distributions…" line | — | Rejected: the summary card already shows the count |

Both are **sentence case**, not the uppercase-with-tracking eyebrow this slot usually attracts.
A period is read, not scanned as a category, and the rule above has no exception for small text.

Every preset in `date_range_presets` needs a clause in `date_range_label`. Without one it falls
through to `selected_range_described` and gets described by its dates instead of its name;
`spec/helpers/date_range_helper_spec.rb` fails if a preset is added without one.

**Portable — recompute derived UI state from the actual source of truth, never trust a
denormalized copy of it that arrived over the wire.** A URL parameter that names which preset is
selected can drift from the actual date values if the URL was hand-edited, bookmarked from an
older version, or constructed by something else entirely — decide the selected state by examining
the real values, and treat anything that doesn't match a known preset as a legitimate custom
state rather than an error.

### Tables

**Portable — a repeated composite pattern gets one definition, not a class string copy-pasted at
every call site.** Composing a table's markup from raw utilities at each call site means a
twelve-class string duplicated across every table in the app, and it drifts the first time one
copy is edited and the others aren't. One definition is what keeps two different tables looking
like part of the same system.

**Local — this default's implementation:** `.data-table` is a component class, not a utility
string:

```erb
<div class="table-scroll">
  <table class="data-table">
    <caption>Donations received in the selected period</caption>
    <thead>
      <tr>
        <th class="date">Date</th>
        <th>Source</th>
        <th class="numeric">Quantity</th>
      </tr>
    </thead>
    <tbody>…</tbody>
  </table>
</div>
```

Measured here: ~78 tables across 393 views would each have carried that twelve-class string
without it.

**Portable — give repeated column *types* (a number, a date, free text) a stable semantic
treatment, rather than re-deciding alignment and wrapping per table.** **Local — this default's
class names:**

| Class | Effect |
| --- | --- |
| `.numeric`, `.quantity`, `.percent` | Right-aligned, tabular figures |
| `.notes` | Free text of unbounded length: clipped to one line at 16rem |
| `.date` | No wrapping |

<a id="cells-align-to-the-top"></a>
**Portable — every table cell aligns to the top of its row, not the browser default center.**
`vertical-align: middle` is invisible while every cell in a row is exactly one line tall, and
becomes a real, recurring defect the moment any cell in that row wraps to two lines: every
single-line cell in the row (a checkbox, an icon-only action button) visibly floats relative to
the wrapped one, off the baseline everything else in the row sits on. This is easy to miss in
review because it only shows up on rows that happen to contain a wrapping cell, and it is worth
setting unconditionally, table-wide, rather than fixing row by row as each one is noticed — the
trailing actions cell is the one most often missed, since a hand-rolled actions `<td>` frequently
skips whatever shared token would otherwise carry the rule.

<a id="one-style-for-a-numeric-column"></a>
**Portable — a numeric column gets exactly one visual treatment, applied uniformly, zeros
included — no per-cell emphasis, and never a drill-through link on the figure itself.** The whole
point of a numeric column is letting a reader compare magnitude down the list at a glance; any
per-cell variation (a color, an extra weight, turning some numbers into links and not others)
introduces a second, competing signal in the one place a reader is scanning purely for size. Where
a row genuinely needs a drill-through, it belongs on a row action or the row's other cells, never
on the numeral — a number that's sometimes a link and sometimes isn't makes the reader check every
cell to find out which.

**Portable — every table gets a caption** (visually hidden is fine) naming what it lists — this is
a WCAG/semantics requirement, not a style choice. **Portable — a table that doesn't fit its
container scrolls; it is never squeezed** until its content is unreadable (WCAG 1.4.10 is the
relevant exemption for data tables specifically). `.table-scroll` is this default's scroll
container implementation.

<a id="column-of-links"></a>
**Portable — clipping text is not available to a cell of links.** CSS text-clipping hides overflow
visually but leaves a clipped anchor fully present and focusable — a sighted mouse user sees a
tidy column while a keyboard user tabs through links they cannot read, which is a keyboard trap
dressed as a layout fix, not a tidy column. **Local — this default's answer:** a column of links
shows the first three, then "+N more" to a page that actually lists the rest — a truncation
pointing nowhere is a broken promise, so the linked-to page grew a card listing the remainder
before the index was allowed to stop printing everything. Measured on `/item_categories`: printing
every link ran to **19 links, 710 characters and a 439px row**; truncated to three, **127px** a
row.

<a id="badge-the-exception"></a>
**Portable — in a column whose values genuinely divide into "normal" and "worth noticing," badge
only the exception.** A badge marks a state worth flagging; a neutral pill on every ordinary row is
decoration that makes the whole column look flagged, which defeats the reason to have a badge at
all. This doesn't apply to a column whose values are all equally informative (a **status** column
with five genuinely distinct states, say) — the test is whether the values split into "normal" vs.
"exceptional," not how many rows happen to carry a badge. **Local — measured:** a two-state
"Send reminders?" column here pilled both `Yes` and `No`; `No` is now plain muted text, and the
affirmative keeps its pill and icon.

<a id="columns-worth-scanning"></a>
**Portable — a column earns its place in an index by being worth scanning down a list, which is a
different test from whether the data matters.** When a table doesn't fit its container, decide what
to cut by that test, not by data importance — and keep cut data reachable (a detail page, an
export), because dropping a column from an index view is not the same as deleting the data. **Local
— measured:** this app's widest table was 1,521px against a 1,118px budget; three low-scan columns
(source inventory, shipping cost, comments — often blank or free text, never scannable in a
column) were dropped from the index, remain on the record's own page, and remain in the CSV export.

<a id="selection"></a>
**Portable — selection (checkboxes + a batch action) solves a different problem than pinning the
actions column does.** Freezing the actions column removes the *travel* to reach a row's controls;
selection removes the *repetition* of doing the same action to many rows one at a time. Reach for
selection only where a genuine batch action exists — it's not a substitute for the first problem.

```erb
<div data-controller="table-selection">
  <%= render "shared/essentials/selection_bar",
        actions: [{label: "Print picklists", icon: "bi-printer", path: ...}] %>
  ...
  <%= render "shared/essentials/selection_cell", record: row, label: "…" %>
</div>
```

The shape is Carbon's `TableBatchActions` — selecting rows raises a bar naming the count and what
can be done to them — which is what Gmail, GitHub, Linear, Jira and Airtable all do.

- **Only where the action is real.** `/requests` has it, because `PicklistsPdf` already takes a
  collection and printing several picklists is the case that used to mean opening each row's menu
  in turn. Most row actions in this app are per-record — View, Edit, Deactivate — and cannot be
  batched, and a checkbox column that leads nowhere is a column of noise.
- **The selection column is frozen with the identifier**, at `left: 0`, with `.pin-col` pushed clear
  by `--select-width`. A checkbox you have to scroll back to find is no better than an action you
  have to scroll forward to reach.
- **Shift-click extends a range**, bound to `click` and not `change`: **a `change` event carries no
  `shiftKey`**, and the first version selected the two ends and nothing in between. Space on a
  checkbox dispatches a click too, so the keyboard loses nothing.
- **The header box is `indeterminate` when only some are chosen** — a checked select-all with three
  of fifteen claims something untrue. It is a property, not an attribute, so only JavaScript can
  set it.
- **Escape clears**, and the count is `aria-live="polite"`: the bar appearing is a visual event and
  this is what makes it an audible one.
- **A batch action is an ordinary link.** The ids go on its query string, so it needs no fetch and
  no form, and opens in a new tab if that is what the reader asks for. The server scopes them
  through `current_organization` — an id from another bank selects nothing.
- **The bar is server-rendered `hidden`** and revealed, per
  [render the state](#render-the-state-do-not-correct-it).

<a id="the-bar-floats-over-the-list"></a>
**The bar floats over the list. It covers nothing and it moves nothing.** `position: fixed`, centered
at the bottom of the viewport, above the [scroll rail](#a-scrolling-table-says-so). Linear, Notion, Airtable and Google Drive are each observed doing
this. What decides it here is a measurement rather than the count: **selecting happens while
scrolling.** `/requests` is 1,289px against a 900px viewport, so a bar
pinned to the top of the list is out of reach exactly when you have finished choosing.

**The filters stay put and stay usable.** An earlier version replaced the filter row, on the strength
of Carbon's `TableBatchActions` — and that generalized from the one system that does it. GitHub's
batch header replaces a *list header* that sits below its filters; Gmail's action toolbar is not its
search bar; Linear and the rest cover nothing at all. Reported, and correctly: *"the filter and the
picklist action are not simultaneously present... they should not be mutually exclusive."*

**The layout argument for replacing was wrong on its own terms**, and is recorded here so it is not
made again: "an inserted row moves the table and a replaced one does not" treats a shift the reader
*caused* as if it were an unprompted one.
[`layout-shift-audit.js`](#reserve-the-space-for-what-arrives-late) skips those, because opening a
disclosure is supposed to move what is below it, and Chrome excludes them from CLS for the same
reason.

- **No idle state and no hint.** Nothing in Carbon, Gmail, GitHub or Linear tells you a checkbox can
  be ticked; the checkbox says that. When nothing is selected the bar is not there.
- **Dark, and it is the only inverse surface in the app.** A floating bar has to read as *over* the
  page rather than part of it, and it exists only while something is selected. Every system that
  floats one makes it dark for the same reason.
- **`bottom-12`, not `bottom-6`.** The scroll rail occupies the bottom 24px of the viewport on an
  overflowing table — measured at 876–900 in a 900px window — and at `bottom-6` the pill's own
  bottom edge landed on exactly 876, sitting on it. `z-40` clears the rail's `z-20`.
- **`role="toolbar"` with a name**, and the count is `aria-live="polite"`: the bar appearing is a
  visual event, and that is what makes it an audible one.

<a id="a-table-control-goes-on-the-filter-row"></a>
**A control that belongs to the table goes on the filter row, not in a band of its own.**
`filter_bar` takes `actions:` for the right end of its button row. On `/requests`, "Show product
totals" had a card header band to itself — **63px** of card, rule and all, for one 30px button —
while that row had **1,011px** of empty space at 1440. It belongs there twice over: the totals are
*"across every request matching the current filters"*, so they sit beside the filters that decide
them. The table starts 63px higher for it.

<a id="the-actions-column-is-frozen"></a>
**The actions column is frozen to the right edge**, as `.pin-col` freezes the first to the left.
Mark it `.cell-actions` on both the `<th>` and the `<td>` — 43 tables do — and the CSS does the rest.

Reported: *"having the action all the way at the end of a horizontal scroll for a user who is
processing multiple rows is a very frustrating experience."* Measured on `/distributions`: the
Actions header started **327px past** the right edge at 1440 and the cell needed **402px** of
scrolling; at 1024 it was **818px**. And it did not stay scrolled — acting on a row reloads the page
and a reload puts `scrollLeft` back to **0**, so a page of 15 rows cost **402 × 15 = 6,030px** of
dragging. Keyboard users never had this problem: one Tab from the row's first link reaches the menu
and the browser scrolls it into view. It was the pointer that paid. **0px off screen now, at every
viewport.**

- **Sticky is inert where nothing overflows**, so this costs the eleven tables that fit exactly
  nothing — including the widest actions columns in the app, whose width is the table stretching its
  last column rather than the buttons needing the room.
- **The separator is drawn only while something is hidden behind it**, keyed off
  `[data-overflow~="end"]`. Same discipline as the edge shadows: always-on is decoration, only-where-
  hidden is information.
- **The end-of-scroll shadow stops where the frozen column begins**, from `--pin-right-width`, which
  `table_scroll_controller` measures. Painting a gradient *over* a frozen column was a WCAG 1.4.3
  failure the first time it was tried at the start edge.
- **A card does not scroll sideways**, so below the stacking breakpoint the cell returns to
  `position: static`.

### Forms

`simple_form`, with `:essentials` as the **default wrapper** — a plain `simple_form_for`
already produces design system markup. `essentials_form_for` is a convenience that also sets
the wrapper mappings explicitly.

| Wrapper | Applies to |
| --- | --- |
| `:essentials` | Everything by default |
| `:essentials_boolean` | A single checkbox — control and label on one line |
| `:essentials_collection` | Radio/checkbox groups — a real `<fieldset>`/`<legend>` |

| `:essentials_file` | File inputs, styled through `::file-selector-button` |

```erb
<%= essentials_form_for @donation do |f| %>
  <%= essentials_error_summary(@donation) %>
  <%= f.input :source, required: true %>
  <%= f.input :issued_at, label: "Date received" %>
  <%= submit_button %>
<% end %>
```

- **Do not pass a block to `f.input` just to restyle the field.** A block tells simple_form
  to skip the wrapper's input, which is why several forms ended up with the wrapper's own
  class string copy-pasted in by hand.
- `essentials_error_summary` sits above the form: `role="alert"`, and names each field in a
  plain bulleted list.
- Error text on a **form field** is `slate-700` behind a `rose-600` glyph — the glyph signals and
  the sentence reads. See [required fields and validation errors](#forms-required-fields-and-validation-errors).
  `rose-700` remains the tone for error text that has no glyph beside it; `rose-600` is a border,
  a filled background, or a mark like the required asterisk.
- `required: true` sets the HTML5 `required` attribute regardless of `browser_validations`.
  Conditional validators are *not* inferred as required — mark them explicitly or not at all.
<a id="field-width"></a>
- **Portable — a field takes the width of its grid column by default; narrow it only where it
  sits in a visual column of other fields sharing that width.** Two real, both-correct industry
  approaches collide here, reconciled by one test: does the field have vertically-stacked
  neighbors sharing its left edge? If yes, a shared narrow width reads as deliberate rhythm; if
  the field stands alone in its own band, a narrow width just reads as unfinished. Carbon, Material, Polaris and Fluent fill the cell: the grid is the discipline, and
  a right edge lands on a line by construction. GOV.UK and USWDS ship fixed width classes
  (`govuk-input--width-10`, `--width-20`) for short values of known length, on the reasoning that
  width tells you how much is wanted, and accept a ragged right edge as the cost.

  **What decides it is whether the field has neighbors.** GOV.UK's narrow inputs sit in a column
  of stacked fields; the field above and the field below share the left edge, and that repetition
  is what makes a short width read as deliberate rather than unfinished. A control *alone* in its
  band has no such rhythm, so a short width reads as an accident.

  The line item scan bar is the worked example. It was a fixed `15rem`, sized to the 14-digit
  GTIN that is the longest barcode in common use — **138px** in Figtree at 14px. It aligned with
  nothing, and a fixed width cannot align to a fluid grid at more than one viewport: it was 106px
  short of the column at 1440 and **33px wider than it at 1024**, crossing a boundary every other
  control respects. It is on the same `gap-x-5 sm:grid-cols-2 lg:grid-cols-3` grid as the cards
  above it now and takes column one, so it lands on the storage location select's edges at every
  width. The content measurement did not go to waste — it is the check that the column is never
  *too small*: at 1024, the narrowest the grid gets, the field is 169px for 138px of barcode.

  Free text — a name, an address line, an item, a comment — has no known length and simply takes
  its column.

<a id="button-to-nested-in-a-form"></a>
**Portable — a form-generating button helper (Rails' `button_to` or any equivalent that renders a
whole `<form>` for a single button) silently breaks when nested inside another form.** Two
`<form>` elements cannot nest — it's invalid HTML — so the browser's parser drops the inner form's
opening tag rather than raising anything, and the button ends up submitting to the *outer* form's
action with the outer form's method instead of its own. This is invisible at every layer that
would normally catch it: correct in the source, renders with no visible error, and even a
controller test that POSTs directly to the intended route passes, because posting directly
bypasses the browser's actual HTML parsing that produces the bug in the first place. Only a real
browser rendering the real nested markup exposes it. Worth checking specifically anywhere a
form-generating helper is used inside a `form_for`/`form_with` block or another helper's own form
output — an empty-state action button inside a form-wrapped container is exactly the shape that
hides this.

### Autosave

**Portable — save on blur, with a debounce timer as a backstop, never a timer alone.** A field
committing only on a timer leaves a real window where an edit exists in the browser but not on the
server — long enough for a separate, destructive action elsewhere on the page (a "finalize" or
"submit" button acting on the record) to run against stale data. Saving on blur closes that
window structurally: by the time focus leaves the field, the save has already been requested, and
the timer exists only to catch the case of a reader who stops typing but never moves focus away at
all (closing the tab, say).

**Portable — bind the autosave listener once, on the form, never once per field.** A per-field
listener means whichever field was edited most recently is the one whose change event fires — a
different field's edit, made earlier and not yet submitted, is silently dropped from the request
depending on which field the browser happens to serialize last. Binding to the form and reading
its current full state on every save avoids the question of which field triggered it entirely.

**Portable — keep the steady state visually quiet.** A save status that repaints on every
successful save (a live-updating timestamp, a flashing "Saved") trains a reader to stop trusting
their own eyes about what just happened, and re-announces to assistive tech on every single save
even when nothing meaningful changed for the reader to know about. Show a transient "Saving…"
state only past a short delay threshold (so a fast save never flickers one in at all), and only
touch the text nodes that actually changed — both for the visible redraw and because an
`aria-live` region announces whatever text content changes inside it, whether or not the change is
one a reader actually needs to hear about.

**Portable — replace a derived element by updating it in place (by id), never by replacing its
whole container.** Replacing a container recreates every element inside it, including ones with
focus or an active text selection mid-edit — a reader typing in one field while a *different*
field's derived total updates should not lose their cursor position or selection because the
update happened to touch a shared ancestor. "Derived" includes anything computed from the edited
value, not just the obviously numeric — a contingent warning or validation message that depends on
the field is just as much a derived element as a recalculated total, and auditing "everything
derived from this field" (not just the one case that prompted the fix) is what catches the
sibling cases a narrower fix would miss.

**Portable — an autosave trigger must never be able to reach an irreversible action.** Autosave
exists to remove the cost of losing unsaved work; wiring it, even indirectly, to something that
can't be undone reintroduces a worse version of the risk it was built to remove.

**Portable — a form is either fully autosaving or fully explicit-save, never a hybrid.** A form
with autosave on some fields and an explicit Save button for others leaves a reader unable to
predict, without testing it, whether leaving the page loses anything — a fully autosaving form
drops the Save button and any "you have unsaved changes" warning entirely (there's never anything
unsaved to warn about); a fully explicit-save form has no autosave on any field. The mixed state is
the one to actively avoid, not a reasonable middle ground.

**Portable — test an autosave by waiting for the settled status text, not a fixed sleep.** A test
that sleeps a fixed duration and then asserts is either too short (flaky) or too long (slow) almost
by construction; waiting for the UI's own "Saved" state to appear ties the test to the actual
condition it cares about. Where the correct outcome is genuinely "nothing happens" (a validation
failure that should *not* autosave, say), a bounded wait is the honest fallback — but verify that
control the same way any negative control is verified: make the failure happen once on purpose and
confirm the test actually catches it, or the wait is only proving that nothing happened to happen
to fail within the timeout, which is a much weaker claim.

### Rich text editor

**Reading note.** A narrow, mostly Local case study in restyling a specific third-party widget
(Trix) to match a design system — most of its value is in the two portable gotchas tagged below,
not in the widget-specific pixel values.

Four screens have one: organization settings (two), the admin organization form, and the admin
question editor. It is Action Text on Trix.

The **editor body** was already styled to match a text input. The **toolbar** was not — it shipped
as Trix draws it, and that is the whole defect: the field looked like the design system and the
fourteen controls sitting directly above it did not. Measured before: `#bbb` borders, a **3px**
radius against the app's 8, `1.5vw` group margins, **42x26** buttons with no radius, and a
`#cbeefa` active state that appears nowhere else in this app.

| | Trix's default | Here |
| --- | --- | --- |
| Button | 42x26, no radius | **32x32**, ghost surface |
| Group | 3px radius, `#bbb` | `rounded-lg`, slate-300 |
| Active | `#cbeefa` | `bg-brand-50 text-brand-700` |
| Icons | 14 SVG data-URIs | **Bootstrap Icons** |
| Below 768px | shrinks to 19px wide | 32px, row scrolls |

**Portable — a vendored widget's own default icon set is still a second icon set, and the
one-glyph-one-meaning rule under [Iconography](#iconography) applies to it exactly as it would to
hand-written markup.** A widget shipping its own icons is easy to overlook precisely because
nobody wrote that markup directly. **Local:** Trix draws each button with an SVG data-URI
background image; this app retired Font Awesome specifically to have one icon set, and had
carried fourteen icons from a third one on four screens without anyone deciding to. They are Bootstrap Icons now, added as `bi-*` classes by
`trix_toolbar_controller.js` rather than written as CSS `content` codepoints — so the name is the
same one any view would write, and a missing glyph fails the way it would anywhere else instead of
silently drawing nothing. The toolbar does not exist until Trix has run, so nothing is lost by
doing it in JavaScript.

<a id="toolbar-buttons-shrink"></a>
**Portable — before overriding a property to fix unwanted shrinking/growing, confirm which layout
mechanism is actually responsible** (a flex/grid sizing behavior can override an explicit width
entirely, silently). **Local — the phone bug was flex, not width:** Below 768px Trix narrows the buttons with
`max-width: calc(0.8em + 3.5vw)` — about 22px at 375, under [2.5.8](#tap-targets)'s 24. Overriding
the width changed nothing, because width was never what was being ignored: the buttons are flex
children of `.trix-button-group` inside `.trix-button-row`, and fourteen 32px buttons do not fit a
375px row, so every one of them **shrank**. `flex: none` is the fix; the row is already
`overflow-x: auto`, so the toolbar scrolls sideways on a phone like every other editor toolbar.

Trix hides each button's label with `text-indent: -9999px`, which keeps the accessible name, so the
glyph is placed absolutely with the indent undone and the label stays where a screen reader reads
it. `trix_toolbar_controller.js` makes the toolbar an ARIA toolbar — one tab stop, arrow keys
within — because Trix ships all fourteen buttons as `tabindex="-1"`.

### Line item rows

**Portable — a repeating collection of structurally identical rows, each with several fields, is
a table, conceptually, regardless of whether it's marked up as a literal `<table>` — treat it as
one component with one definition, rendered by everything that needs it, not as N independent
hand-assembled forms.** **Local — this default's implementation:**

```erb
<%= render "shared/essentials/card", title: "Items in this donation", padded: false do %>
  <%= render "line_items/line_item_table", form: f, id: "donation_line_items",
        noun: "donation", object: donation_form.line_items %>
<% end %>
```

Four rules, all of which the hand-assembled version broke:

- **Portable — label repeating columns once, in a shared heading row, never once per control
  per row.** Not once per control per row. Three labels on a
  three-row form, not nine. The controls carry the same words as `aria-label`, because a control
  with no visible label still needs a name — and the heading row is `aria-hidden`, so it is not
  announced twice. Use the `:essentials_cell` / `:essentials_cell_select` wrappers: no label, no
  bottom margin, error still under the control.
- **Portable — an input that adds/finds an item within a collection belongs to the collection
  as a whole, not to each individual row of it.** Duplicating an entry-point control per row
  multiplies it by the row count for no benefit, and several real inventory/receiving products
  independently converge on exactly one entry point per collection.
- **The remove control is `remove_element_button`, the same one every other repeating row uses**
  — the trash glyph *and* the word, `ghost_danger`. It was icon-only here, which made this the one
  place in the app where the control had no label, while the partner request form — the same
  shape, a repeating row of item and quantity — rendered the words two screens away. Five call
  sites, one rendering. See [buttons](#buttons) for why `ghost_danger` is slate at rest.
- **Portable — an empty collection needs its own explicit state, and a heading row for zero
  columns is itself wrong and should disappear with the last row.** Don't duplicate an
  already-visible "add" affordance inside the empty state just because the state looks bare — one
  control doing a job is enough; a second one nearby doing the identical job is clutter, not help.
- **The footer carries a running total.** "2 items · 36 units", from `line_item_total_controller`.
  Every inventory app has one; this card had none, so a long donation could not be checked without
  adding it up by hand.
- **Portable — a divider separates rows of *text*; between rows of *interactive controls* it's
  usually redundant**, because each control already draws its own visible boundary (a border, a
  filled surface). Keep dividers that separate *bands* — a genuine change of kind (a heading strip
  from its content, content from a footer) — and drop the ones that would otherwise duplicate a
  boundary a control already provides. This doesn't apply to a table of plain text rows, where the
  rows genuinely are text and a divider is the only boundary that exists at all.
- **Portable — inter-row spacing should exceed intra-row (within-a-row) spacing, consistently,
  and a band's edge padding should match the inter-row gap rather than being smaller** — a
  boundary tighter than the rhythm it's supposed to bound reads as attachment to the wrong
  neighbor. **Local — this default's number:** `py-2.5` on the rows container and `py-2.5` on each row puts 20px
  between every pair of controls *and* 20px from either band border to the nearest one. The band
  edges must not be smaller than the gap between rows — at 12px against 20px the first row read as
  attached to the heading strip rather than as the first of a set, which is the grouping the
  divider had been papering over. Within a row, stacked below `sm`, the gap is 8px: between has to
  beat within.

The scan field and its button are **joined** — one rounded rectangle sharing a border — rather
than two controls with a gap between them. That is what keeps them the same height by
construction; as separate boxes they had drifted to 38px and 42px. The pair sits in **column one
of the same grid the cards above use**, not at a width of its own — see
[field width](#field-width).

**Below `sm` the row stacks** and the heading row disappears with it: item and the remove button
on the first line, quantity beneath. Four columns at 320px leaves the item picker **72px**, which
is not a control anyone can use, and 320 is the width [Reflow](#responsive) is defined at — the
stack takes it to 196px. Placement is explicit (`col-start-*`, `row-start-*`), because auto-flow
puts the remove button under the item rather than beside it. Each cell then carries **its own
label, `sm:hidden`**, since at that width there is no heading row to name it; the `aria-label`
stays on the control either way, which is what names it when the visible label is `display: none`.

**A camera scanner renders into its own viewport, never into the button that starts it.** Quagga
is given a `target` element and fills it with a `<video>` and a `<canvas>`; it used to be handed
the 38px button, which pushed the glyph 339px out of it, and on a successful read the code called
`.empty()` on that same button and deleted the glyph for good. Each scanner is a
`[data-barcode-scan]` region holding its input, its button and a `[data-barcode-viewport]`, and
the button toggles with `aria-expanded`. **Nothing is wired by id**: three partials carried
`id="barcode-scanner-btn"`, a donation form renders two of them, and the dialog's camera therefore
drew its picture inside the scan bar's button. axe will not catch that — `duplicate-id` was
deprecated in axe-core 4.9.

Two traps, both of which produced a defect here:

- **Portable — a `MutationObserver`'s callback must never itself trigger the exact class of
  mutation the observer is watching for, on the observed subtree, or it becomes an infinite
  loop.** This is a general hazard of any observer/callback pair over the same tree, not specific
  to this implementation. Assigning `textContent`
  replaces a text node, which is a childList mutation like any other, so a summary inside the
  observed subtree is an unbroken loop. The total observes the *rows* container and guards the
  write; the first version did neither and hung the tab on the first scan.
- **Portable — a value set through one JS abstraction (jQuery, a framework's reactive state)
  and an event listener registered through a different, lower-level mechanism (native
  `addEventListener`) can silently fail to see each other.** Setting a DOM property directly does
  not fire the events a library's own API would have dispatched alongside it — this bites anyone
  mixing libraries or migrating off one, not just this specific pairing. jQuery
  sets the property and runs its own handler list. Anything bound with `addEventListener` — every
  Stimulus controller — needs a real `dispatchEvent`, which is why the running total sat one scan
  behind the quantity it was adding up.

### Modals

**Portable — prefer the platform's native modal dialog element over reimplementing one**, when
your target environment supports it — a native implementation gives focus trapping, Escape
handling, background inertness and top-layer stacking for free, all of which hand-rolled versions
tend to get partially wrong. **Local — this default:** native `<dialog>`, opened with
`showModal()`.

```erb
<button type="button" data-action="click->dialog#open" data-dialog-id-param="csv-import-modal">
  Import CSV
</button>

<%= render "shared/essentials/modal", id: "csv-import-modal", title: "Import vendors" do %>
  …
<% end %>
```

`showModal()` gives the focus trap, the Escape handler, inert background content and the top
layer for free — all things the Bootstrap modal reimplemented in JS and got partly wrong. The
`dialog` Stimulus controller lives on the app shell, so any page can open a dialog by id; it
adds backdrop-click closing and restores focus to whatever opened it.

A trigger names its dialog with `data-dialog-id-param`. A trigger that names nothing is a
trigger that does nothing.

**Portable — a global CSS reset can silently undo native browser behavior you're relying on**
(a reset that zeroes all margins removes the native centering a `<dialog>` gets from its own
default `margin: auto`) — anything a reset touches needs to be checked against what you actually
depend on from browser defaults, not assumed neutral. **Local — this default's two restorations:**

| | Why it matters |
| --- | --- |
| `margin: auto` | A modal is centered by the UA's own `margin: auto`. Preflight sets `margin: 0` on every element, which put **every dialog in the app in the top-left corner** — 28 files. |
| `max-height` / `max-width` | Without them a long dialog grows past the viewport and its top scrolls out of reach. |

The dialog is `open:flex open:flex-col` — the `open:` variant, because a `display` utility applied
unconditionally would override `dialog:not([open]) { display: none }` and show it always. The body
scrolls rather than the whole dialog, so the header and footer stay put, and it carries
`tabindex="0"`: a scrollable region has to be reachable by keyboard (WCAG 2.1.1).

### Popovers

**Portable — a component's every instance should share one implementation of its interaction
contract, rather than each call site (re)implementing focus/Escape/outside-click handling.**
**Local — this default:** an anchored floating panel — the account menu, the date range filter —
all owned by one controller.

```erb
<div class="relative" data-controller="popover">
  <button type="button" aria-haspopup="dialog" aria-expanded="false" aria-controls="panel-id"
          data-popover-target="trigger" data-action="click->popover#toggle">…</button>

  <div id="panel-id" hidden role="dialog" aria-label="…"
       data-popover-target="panel"
       class="absolute left-0 z-30 <%= EssentialsUiHelper::POPOVER_SURFACE_CLASSES %>">…</div>
</div>
```

**Portable — a popover is not a modal, and the distinction is deliberate and functional, not
just visual: a popover must not trap focus or make the rest of the page inert**, because its
whole purpose is usually to stay in context with what it's acting on (filtering a list you can
still see, say) — trapping focus the way a modal correctly does would defeat that purpose. What a
popover *does* share with a modal is the rest of the interaction contract, and every part of it is
something a hand-rolled implementation tends to get wrong:

- **Portable.** Escape closes it and returns focus to the trigger, so keyboard focus never ends
  up somewhere no longer visible.
- **Portable.** A click outside closes it; a click inside does not — necessary for any popover
  whose content itself needs multiple sequential interactions (choosing two dates, say). Closing
  via outside click should *not* forcibly move focus, since the click that closed it already put
  focus wherever the user meant it to go.
- **Portable.** The trigger's expanded/collapsed state is tracked in a real ARIA state attribute,
  and the panel is actually removed from the accessibility tree while closed (not just visually
  hidden) — a merely-invisible-but-still-present panel can still be reachable by assistive tech
  navigation.
- **Portable.** The panel repositions (flips, shifts) to stay within the viewport rather than
  extending past its edge, computed from the trigger's actual position at open time.
- **Portable.** Opening moves focus into the panel, onto its first focusable control — the same
  half of the dialog contract "Escape returns focus to the trigger" already names, completed. A
  consumer that needs something more specific (a menu focusing its first item, a combobox whose
  focus never leaves its own textbox in the first place) overrides this rather than fighting it;
  the default exists for the common case, a dialog-shaped panel holding ordinary controls.

**Local, but worth naming: a consumer wiring its own behavior to this element asks `isOpen`, not
`_open`.** The leading underscore on the component's own internal state is a Lit convention, not a
contract — a real, public, read-only accessor is the actual seam for "is this open right now,"
needed the moment anything outside the component (a framework's own behavior layer attached to the
same host element, say) has to react to that state without reaching into an implementation
detail.

**Portable — the portal-to-`<body>` fix is opt-out (`noPortal`), not unconditional, because it has
a real cost the component cannot see from inside itself.** The fix exists to escape an ancestor's
stacking context (a `position: sticky`/`fixed` cell trapping the panel underneath something else) —
but nothing here needs escaping when no such ancestor exists, and portalling the panel in that case
only moves its content out of any *other* subtree-scoped observer watching it, for nothing in
return. Found live, not assumed, integrating this element with Stimulus controllers for the first
time: a controller attached to this same host element, with `static targets` resolving inside the
panel, silently lost every target the instant the panel portalled out from under it — Stimulus's
own target tracking is scoped to the controller's host subtree, and a `<body>`-child panel is a
different subtree entirely. The same reasoning that argues for portalling by default (most
consumers *do* sit inside a trapping ancestor, and the failure mode without it — a menu or dropdown
rendering underneath something else — is worse and less obvious than opting out when it turns out
unnecessary) argues for keeping the *default* unconditional; `noPortal` is the escape hatch for the
real, found exception, not a reason to flip the default.

**Portable — everything visually "above" the page shares one elevation treatment, distinct from
everything that's "in" the page** — the [two-step elevation scale](#spacing-radius-elevation)
established under Foundations, applied consistently here rather than accumulating a third,
unshared step.

**Portable — `noPortal` is a boolean property with an explicit `attribute: "no-portal"`, not Lit's
default.** Lit's own default attribute-name conversion for a camelCase property just lowercases it
(`noPortal` → `noportal`); it does not insert a hyphen. Declared without `attribute: "no-portal"`,
the HTML every consumer actually writes (`no-portal="true"`, matching every other multi-word
boolean attribute in this codebase and in HTML generally) silently never reached the property —
found integrating into Human Essentials, where `no-portal="true"` was present in the rendered
markup, the served JS had the `noPortal`-gated code, and the panel still portalled anyway.

**Portable — anything with a `slot` attribute, not only `slot="trigger"`, stays out of the panel.**
Any unslotted child is panel content; that was always the rule, and it is right for a menu or a
combobox's own list of items. But a popover used as a *filter* commonly needs a `<label>` for the
trigger, and sometimes a hint below it, that must stay visible and readable whether or not the
panel is open — and the only two buckets the component recognized were "the one clickable trigger"
and "the panel." An unslotted label landed in the second bucket by elimination, and sat hidden with
the panel until it opened. The fix widens the trigger-area bucket to anything carrying *any* slot
name, in the author's own order, while `_wireTrigger` still picks out the specific
`slot="trigger"` element for the click/aria wiring — so a label or hint rides alongside the
trigger without being mistaken for it. Found integrating into Human Essentials' date range, month
range and compare pickers, each of which has a label (and two of which have a hint) beside the
trigger.

**Portable — a check for an interactive overlay's behavior has to actually open it, not just
read its closed markup or scan the page as initially loaded.** A defect in open/interaction
behavior is invisible to any audit that never triggers the interaction — this generalizes past
overlays to any UI whose correctness only exists in a state a static scan never reaches.

### Flash messages

**Portable — a transient status message's severity decides its ARIA role: informational messages
use a role that announces politely, warning/error messages use one that interrupts** — so a
screen reader only interrupts the user when something has actually gone wrong, matching how a
sighted user would triage the same messages by visual weight. **Local — this default:**

```erb
<%= render "shared/essentials/flash" %>
```

Rendered by the shells inside a `turbo_frame_tag "flash"`, so a Turbo response can replace
it. A message bar gets a plain glyph, never an icon tile: a soft `-50` tile on a `-50`
surface is invisible, and a filled one shouts and adds height.

Keys map `success → :success`, `error → :danger`, `alert → :warning`, anything else `→ :info`.

<a id="flash-auto-dismiss-timing"></a>
**Portable — an auto-dismissing message's timer pauses on hover and on focus.** WCAG 2.2.1
(Timing Adjustable) is the reason: content that disappears on a fixed timer with no way to extend
it fails the criterion outright for anyone who hasn't finished reading when it fires, and
hover/focus pausing is the low-cost way to give a reader that control without adding a dismiss
button to every message. (This is a different exemption from the session-timeout case in the
[WCAG coverage table](#wcag-coverage) above — that one is exempt outright under 2.2.1's own
20-hour carve-out; a flash message has no such exemption and needs the real accommodation.) Removal
itself stays silent — a message disappearing is not new information worth interrupting anyone for,
only its arrival was.

**Portable — the test for whether a message may auto-dismiss is whether its *content* stays
needed for as long as the timer runs, not its tone.** Severity (success/warning/danger) is a
reasonable first approximation — an error usually does need to stay until acted on — but it's not
the actual rule, and treating tone as the rule misses the case tone doesn't cover: a "success"
message can carry information that exists nowhere else and cannot be recovered once it's gone (a
one-time generated credential delivered only via the flash, say). That message must not
auto-dismiss regardless of its tone, because the thing that matters isn't whether it's good news,
it's whether the reader has another way to get what it's telling them if they miss it. Ask what
happens if this specific message disappears unread before deciding its timer, rather than deciding
by tone alone.

## Copy

**Portable — the words are part of the design system, with mechanically checkable rules and
judgment calls both.** `bin/design/copy-audit.rb` (and its rendered-output sibling,
`bin/design/copy-audit.js` from Phase 3) checks the mechanical half of what follows; the rest is
judgment.

**Local — this default's "no please" convention**, per this document's own tagging pass: the
*practice* of having a house style and enforcing it is Portable; dropping "please" specifically is
a defensible, not universal, choice — GOV.UK, Mailchimp and Shopify are cited as corroboration for
this specific choice, not as proof it's the only reasonable one. Kept as this project's actual
default rather than resolved away, consistent with [Sentence case](#sentence-case)'s note.

<a id="button-labels"></a>
**Portable — a button label is a verb and its object; the surrounding page (a heading, a card
title) supplies context the label doesn't need to repeat.** Two or three words:
`New donation site`, `Promote to admin`, `Import storage locations`, `Invite user`. Measured across
the app, **41 distinct button labels: 31 are one word, 26 are two, 12 are three, and two are four.**
A create action is `New <noun>` — that is what nine of them say, so a tenth should not say
`Add New Organization`.

**Portable — a label shouldn't restate context already visible on screen** (a page heading, a
card title). WCAG 2.4.4's "in context" phrasing is specifically about the surrounding context
counting toward a link's purpose — the heading and the card genuinely are that context, and
repeating them in the label is pure redundancy, not extra safety. `Invite user to this organization` was the
longest label in the app at five words, in the footer of a card titled **Users**, on a page whose
`<h1>` is the organization's name — so three of its five words repeated what was already on screen
twice. WCAG 2.4.4 is Link Purpose *In Context*, and the card and the heading **are** that context.
Where a longer form genuinely helps, it belongs in the thing the button opens: this one's modal is
still headed "Invite a new user to {organization}", which is where naming the organization actually
tells you something.

Sentence case applies to buttons like everything else, and this is the rule that drifts quietest:
`page-audit.rb` checks Title Case in **headings only**, so four button labels sat outside it for the
length of the migration. The check that finds them is a scan of the button helpers —
`new_button_to`, `modal_button_to`, `essentials_link_button`, `essentials_action_button`,
`submit_tag`, `button_tag` — not of `label:`, which belongs to form fields and is a separate
question.

**Portable — a link says where it goes, on its own, without relying on surrounding prose** —
WCAG 2.4.4. "Click here", "this link", "read more" and "here" are
all the same failure: a screen reader can list every link on a page, and out of context those say
nothing. Name the destination: "NDBN member spreadsheet", not "this link".

  Where the visible label has to stay short — a compact card, a dense row — give the link an
  `aria-label` that *extends* the visible words rather than replacing them. `More info` with
  `aria-label="More info about the announcement of 22 August"` satisfies 2.4.4 and also
  **WCAG 2.5.3 Label in Name**, which requires the visible text to be part of the accessible
  name. Replacing the words outright breaks 2.5.3 and voice control with it.

**Portable — no instruction depends on the reader being able to perceive layout/position** —
WCAG 1.3.3. "The list above", "the link below",
"the button on the right" and "the green button" all fail for anyone who cannot see the layout,
and they go stale the moment the layout reflows — which on this app is at every breakpoint. Say
what the thing is called: "Confirm that this is what you want to distribute", not "confirm that
the list above is".

**Portable — avoid gendered and ableist wording**, checked mechanically rather than relied on
by memory. The value of an automated check here isn't catching a violation once — it's staying
clean as new copy is added by people who never read this document.

**Portable — an all-capital word is read out letter by letter by some screen readers, so visual
emphasis needs a real styling mechanism, never literal capitalization.** Acronyms are the
exception — genuinely spelled letter by letter either way — and belong on an explicit allow-list
rather than being worked around case by case.

**Portable — a button's label is the verb naming what will actually happen when pressed**, not a
generic acknowledgement word ("OK", "Submit") that names nothing about the specific action.

<a id="person"></a>
**Local — this default's second-person voice**, per this document's own tagging pass: *choosing a
voice deliberately and applying it consistently* is Portable; "always second person, never first
or third" as stated is a slight overclaim, since this document itself carves out legitimate
exceptions below (a genuine letter, legal text, marketing copy) — the actually-portable rule is
closer to "pick a voice on purpose, and know when a different one is genuinely warranted."
**This default:** Counted before this
rule existed: **49 strings second person, 8 first, one using both at once**, and no third person at
all — which was correct rather than an omission, since third person ("the user should…") is
documentation voice. GOV.UK's style guide, Shopify Polaris's content guidelines and Apple's Human
Interface Guidelines each specify second person, and Apple's warns specifically against mixing "my"
and "your"; Mailchimp's is observed doing the same. The count is what decides it: the app was already
49 to 8. It is **52 second person and nothing else** now.

Three cases, because the eight outliers were not one problem:

| The word meant | Rule | Example |
| --- | --- | --- |
| The reader's own thing | **Drop the possessive** where it adds nothing. A partner has one profile and one account, so nothing else it could be. | "Edit my profile" → **Edit profile** |
| Something that needs distinguishing | **Keep "your".** | "Our impact" → **Your impact**, against the bank's figures |
| The product or its maintainers | **Name the party, or drop it.** | "…and how to reach us" → **…and how to get in touch** |

<a id="interface-has-no-speaker"></a>
**Portable — the underlying test for when a first-person "we" is warranted: does this
communication have a genuine sender a reader would expect one from?** A transactional
notification doesn't; a real letter, correspondence, or a legal document stating a commitment
does. This is the actually-generalizable version of the "no we" rule above — a test, not a blanket
ban.

In the app, "we" is almost always filler in front of the actual news — "We're contacting you to
notify you that your password has been changed" is "Your password has been changed" with eleven
words of throat-clearing. Twenty-five such strings went, across the interface *and* the transactional
mailers, and every one of them got shorter.

Three places keep it, and each for a different reason:

| Kept | Why |
| --- | --- |
| **The onboarding welcome email** (14 lines) | Genuine correspondence with a voice — "We're delighted to hear from you", "We're supported by the non-profit Code for GoodOps". Stripping it produces a colder, worse email, and this is the one message that is a letter rather than a notification. |
| **The privacy policy** (13 lines) | A legal document, where "we" is the party making the commitment. Rewriting it into the passive changes what it says. |
| **The marketing page** (3 lines) | Brand voice on a public page, plus a **customer quotation**, which is someone else's words and not ours to edit. |

The mailers that lost their "we" were the ones announcing something — a change, a cancellation, a
rejection. What is left is the one that is genuinely a letter. If a fourth category appears, the test
is whether a reader would expect a sender: a notification has none, a welcome does.

**One grammar defect fell out of this.** The cancellation notification said "a essentials request"
in both its HTML and text parts, and had done since it was written; rewriting the sentence to drop
"We are emailing you to notify you that" removed it. Copy nobody reads aloud is copy nobody proofs.

**Portable — a page title is a phrase naming what the page is, not a question.** A question
reads naturally as something a specific *prompt or control* asks, not as a page-level label
naming a destination — using both shapes for equivalent things (a page title here, a feature name
there) produces two names for one thing. "Need help?" was the only page title in the app that was a
question, and the same feature was already called **Help** on the bank side — two names for one
thing, on both the page and the topbar link. A question is right in a *prompt*: the "Still need
help?" card on that page asks something and stays.

**Portable — instructional copy needs to describe the whole control it sits above, not just
the part that was top of mind while writing it.** Check the actual markup/form structure before
writing the sentence that describes it — a description that only covers one of several fields in
a compound control silently misleads about the rest. "Say how many of each item you
need" sat above a form whose every row is *two* controls — a "Select an item" dropdown and a quantity
— so it read as though the items were already chosen. It is "Choose the items you need, and how many
of each." Check the form markup before writing the sentence over it.

<a id="subtitles"></a>
**Portable — supporting text (a subtitle, a description) earns its place only by saying
something the primary label genuinely doesn't already convey.** Test it directly: read the title,
then the subtitle — if the subtitle adds nothing beyond what's already implied by the title, it's
filler regardless of how reasonable it looked in isolation. "Requests" over "Essentials requested by partner
agencies" is a heading and its own dictionary definition: anyone who can read the title already has
it. Measured before this rule existed — **all 40 index pages carried a subtitle and about 20 defined
their own heading**.

The test: read the title, then the subtitle. If the subtitle told you nothing you did not already
have, it is filler. By page kind:

| Page | The subtitle says |
| --- | --- |
| **Index** | What you do here, verb-led. "Review what partners have asked for. Fulfill a request to turn it into a distribution." |
| **Show** | Which record this is — source and date, name, location and status. **Twelve already did this**, and none changed. |
| **New and edit** | What submitting will do. "Record essentials coming in to X." |

**Portable — don't duplicate the same information across two nearby pieces of text just
because each one is individually a reasonable place to put it** — if something else on the page
already states the scope (a results count, a filter summary), a subtitle restating it is
redundant, however natural it would be to add in isolation. It is the obvious thing to reach for, and design.md says the
opposite for a *card* — "the title names the thing; the subtitle states the scope". A page is
different because the [pagination line](#pagination) already says "Showing 1–15 of 119 requests" on
every one of them. Two places saying overlapping things is worse than either alone, which is the
same call that removed the `<tfoot>` totals from `/distributions`.

**Portable — where a UI uses genuinely domain-specific vocabulary, explanatory text should
carry both the definition *and* the action, not the definition alone** — cutting the in-place
explanation to save a line is a false economy for any reader who doesn't already know the term,
and there's always a next reader who doesn't. "Items bundled to go out as one. Allocate a kit to change how many you have." This
app is run by volunteers at 200+ non-profits, and "kit", "product drive", "inventory audit" and
"base item" are not words anyone arrives knowing. Deleting the only in-place explanation to save a
line is a false economy.

**Portable — any claim a UI makes about what a control does or what content contains has to be
verified against the actual implementation, not assumed from how the sentence reads** — a
plausible-sounding claim about behavior is not the same as a checked one, and writing the claim
down is exactly the moment to check it. Writing these found two of my own drafts were
not: "what each of them is allowed to do" for `/users`, whose table is only Name and Email, and a
claim about vendors being required before a purchase. Check the view before describing it — six of
the seven claims in these sentences were verified against the code that implements them, and the
seventh was cut.

Eight are left as they were, because they already passed: `/reports` says how the reports work,
`/events` says the ordering, `/admin/account_requests` says the scope of *both* halves, the dashboard
says the purpose, and the four admin lists say which population they cover — something their
one-word titles cannot.

### Reviewing copy

**Portable, throughout both of these subsections.** This is a specialized instance of the same
review discipline `evidence-discipline` and `audit-suite` already state generically — prove a
check actually examined your file (plant a violation, confirm it's caught, revert), verify a claim
against the actual implementation rather than trusting how the sentence reads, an empty grep is
not evidence of absence, and know precisely what a check does and doesn't cover so a human knows
what's still their job. Kept here with this project's own real copy-review examples as a worked
instance of general review methodology.

Copy is reviewed like code, and in this order — the mechanical checks first, because they are free
and they are the ones that catch what review misses.

**1. Run the audit, then prove it looked at your files.**

```bash
ruby bin/design/copy-audit.rb        # six checks: 2.4.4, 1.3.3, gendered, ableist, please, shouting
```

`0 finding(s) across 0 check(s)` is the pass — the second number counts checks *with* findings. It is
also exactly what a broken audit prints, so **plant a violation and confirm it is caught in your
file**, then revert:

```
"Please review this, using the button below. It is insane."
   -> politeness filler 1, sensory instruction 1, ableist wording 1
```

That took ten seconds and is the only thing that distinguishes "clean" from "not looking". A
`copy-audit` run that reports zero because it never read the file is the same failure as an audit
reading a proxy.

**2. Then the judgment half, which no audit can do.**

| Check | Fails when |
| --- | --- |
| **[Subtitles](#subtitles) say something the title cannot** | It is a definition of the heading. "Requests / Essentials requested by partner agencies". |
| **[Buttons take a verb](#copy)**, and it is the verb that will happen | "Calculate product totals" when nothing is calculated on press. |
| **Every claim is true of the code** | "…and what each of them is allowed to do" on a page whose table is Name and Email. |
| **[One person](#person)** | Any "my" at all, or a "we" that could name its party instead. |
| **A title is a phrase, not a question** | "Need help?" where every other page is a noun or verb phrase. |
| **The sentence covers the whole control** | Copy above a two-control row that describes one of them. |

**3. Verify a claim by reading the code that implements it, not by grepping for it.**

Writing twenty-two subtitles produced two sentences that were false, and both read perfectly well.
The rule that catches them is to open the view and look. And **an empty grep is not evidence of
absence** — three of mine were wrong file paths, most memorably looking for a donation site field in
`donations/_form.html.erb` when the file is `_donation_form.html.erb`. A missing feature and a
mistyped path produce identical output.

**4. Check the partner portal separately.** It is a second product with a second audience — an agency
volunteer rather than a bank one — and it is easy to sweep the bank side and call the app done. When
this review ran, the bank side was complete and the portal still had **three pages with no subtitle
at all** and one defining "family". The audits do not distinguish the two, so a person has to.

### What the audit taught, twice

`copy-audit.rb` reads **copy**, not source, and it knows a **link** from a **heading**. Both cost
a rewrite, and both were caught by its probe table rather than by review:

- Grepping the repository cannot tell a sentence from an identifier. The first `he/she` pattern
  matched `render "organizations/header"` — "organization[s/he]ader" contains it.
- WCAG 2.4.4 is about link labels and nothing else. Run against all copy, the vague-text check
  reported all sixteen cards titled "Details", which are headings and entirely correct.

A third: in a Ruby `/x` regex, literal spaces are stripped, so the first `VAGUE_LINK` was quietly
looking for `clickhere`. Every multi-word branch now uses `\s+`, and every branch has a probe.

## Responsive

**Portable — test widths should straddle each breakpoint (one just below, one just above),
because a responsive layout that breaks usually breaks exactly at the switch, not in the middle
of a range.** **Portable — 320 CSS px is not an arbitrary small-phone width to spot-check; it's
WCAG 1.4.10 Reflow's actual defined width** (equivalent to 1280px at 400% zoom), so it's the
correct floor to test against, not just a conservative extra. **Local — this default's
breakpoints and audit:** Tailwind's unchanged `sm` 640, `md` 768, `lg` 1024, `xl` 1280, `2xl`
1536; the shell switches at `lg`.

Beyond the page geometry it checks the things that make a squeezed layout unusable rather than
merely ugly: content clipped with no ellipsis to say so, a nav drawer that cannot be opened
below `lg`, and fixed chrome covering more than half a short viewport. `overlay-audit.js` opens
every dialog and popover at **320×640 as well as 1360×900** — an overlay that fits on a desktop
tells you nothing about a phone, and that is where a 26rem panel runs out of room.

<a id="accessibility-scan-is-blind-at-other-viewports"></a>
**Portable — an accessibility scan run at one viewport is not merely *likely to miss* content
that only exists at a different one, it is structurally incapable of seeing it at all.** Content
hidden by a responsive utility (`md:hidden`, `lg:hidden`, or equivalent) below or above a given
width simply isn't in the rendered DOM at the width the scanner is running — there's nothing there
for it to evaluate, not a smaller chance of catching it. A desktop-only scan reporting clean says
nothing about a mobile-only alternative view (a card-list layout standing in for a data table
below a breakpoint, say) — that content needs its own scan, at the viewport it actually renders
at, or it has simply never been checked.

<a id="breakpoint-count-is-content-driven"></a>
**Portable — pick the number of layout tiers from how many times your content's actual *shape*
genuinely changes, not from a framework's default breakpoint count or habit.** A breakpoint that
exists but corresponds to no real change in layout is a place for two component implementations to
quietly drift apart from each other for no benefit — every additional tier is another version of
the layout to keep in sync. If a design only actually reshapes once (a sidebar collapsing to a
drawer, say), one breakpoint is the correct number, not however many a starter template ships by
default.

<a id="components-size-against-their-container"></a>
### Components size against their container

**Portable — anything that can render inside a card, a column, a modal or a table cell sizes
against its own *container*, via a container query, not against the viewport, via a media query.**
Viewport breakpoints answer "how wide is the window"; a component embedded somewhere narrower than
the window (a card in a two-column layout, a widget in a sidebar) needs to respond to *its own*
available width, which a media query cannot see. A recurring, well-evidenced failure shape across
Ruby for Good projects that have measured it: a component built and tested at the page level,
sized against the viewport, that then breaks the moment it's reused somewhere narrower — every
instance of "this broke when we put it somewhere else" traced back to exactly this. Reserve
viewport breakpoints for page-level layout — the shell, the overall grid — and reach for
`@container` for anything that has to work regardless of where it's embedded.

**The one documented exception, and why it's an exception rather than a reason to avoid container
queries generally:** `container-type: inline-size` computes to `contain: layout`, which makes the
container a containing block for **fixed**-positioned descendants — see
[why table-stacking here uses a media query instead](#why-not-container) for the specific case
this broke, a component whose escape mechanism (a row-action menu positioned `fixed` specifically
to get outside its card) depends on *not* having a new containing block introduced above it. This
is a real, narrow conflict between two portable techniques, not a reason to prefer viewport
queries generally — check for a `position: fixed` descendant that relies on escaping its ancestors
before reaching for `container-type` on anything that contains one.

### The document never scrolls sideways

**Portable — the document root itself never scrolls horizontally; a wide element that genuinely
needs 2D layout (a data table) gets its own scroll container, and only that container scrolls**
— WCAG 1.4.10 exempts exactly this kind of content, but exempts the element, not the whole page.

**Portable, and genuinely counterintuitive — a descendant's clipped/scrollable content can still
contribute to the document root's own scrollable overflow, even inside an ancestor that
correctly sets `overflow: hidden`.** A working scroll container nested inside a correctly-clipped
ancestor is not sufficient on its own to prevent the root from becoming horizontally scrollable —
only constraining the root's own overflow directly is reliable. This is a real, easy-to-miss
browser layout behavior, not specific to any one implementation.

**Portable — `clip` and `hidden` are not interchangeable for constraining a root's overflow: `hidden` makes the element an actual scroll container**, which can break `position: sticky`
descendants inside it — worth knowing before reaching for the more familiar of the two.
**Local:** `overflow-x: hidden` is kept as a fallback for older Safari, in front of `clip`.

### How to measure it

**Portable — several plausible ways to measure "does this scroll sideways" each answer a subtly
different, wrong question; only simulating the actual user gesture (a swipe/wheel event, then
reading the resulting position) answers the real one.** This generalizes past this specific
measurement — whenever a metric is a *proxy* for user-observable behavior, verify the proxy
against the real gesture at least once, rather than trusting that it's equivalent:

| Measure | Says |
| --- | --- |
| `document.documentElement.scrollWidth` | Counts clipped content no user can reach. Over-reports. |
| `document.body.scrollWidth` | Stays at the viewport width even when the page does scroll. Under-reports. |
| `window.scrollTo(9999, 0)` | Scrolls past `overflow-x: clip`, which a gesture cannot. Over-reports. |
| **A wheel gesture, then read an element's `left`** | What a person on a phone gets. |

### Tap targets

**Portable — WCAG 2.5.8's 24×24 CSS px floor has real, specific exceptions (inline targets
within text, and a spacing exception for adjacent small targets) that a check has to implement,
or it reports overwhelming, unusable noise instead of real findings.** A blunt implementation of a
correct rule is functionally the same as a wrong rule — measure both the target and its context.

**Portable — a control that only exists for touch interaction should meet the larger,
touch-specific target size convention (commonly 44×44), not just the WCAG AA floor.** The WCAG
minimum is a legal floor, not a recommendation for a touch-primary control.

### Row actions are not Turbo's

**Portable — a control whose result is a full-page navigation (a redirect, typically) should
opt out of a page's partial-update/AJAX-interception framework explicitly, rather than relying on
a fallback/rescue mechanism to promote it correctly.** A framework's "recover and promote to a
full navigation" path is a safety net, not a substitute for declaring intent — relying on it can
silently fail in edge cases (here, roughly half the time) where the explicit opt-out wouldn't.
**Local — this default:**

### Keyboard

**Portable — a keyboard/focus audit needs to run at every layout that behaves genuinely
differently, not just one representative width** — a defect that only exists in one specific
layout (an off-canvas drawer that only appears below a breakpoint, say) is invisible to a check
run exclusively at the other.

**Portable — content that's visually hidden via a transform (moved off-screen rather than
removed from layout) is still fully present to a keyboard and to assistive tech unless explicitly
marked inert.** A closed off-canvas panel hidden purely by a transform leaves its contents in the
tab order — a keyboard user tabs through an entire invisible navigation structure with no visual
indication of where focus has gone. Removing the element from layout instead would fix this but
breaks a sliding transition; marking the subtree `inert` (or the ARIA equivalent) removes it from
both the tab order and the accessibility tree while leaving the transform and transition intact.
**Local:** The sidebar below `lg` is moved out of
sight with `-translate-x-full`, which hides it from the eye and from nobody else: closed, its 27
links stayed in the tab order, so a keyboard user tabbed from "Skip to main content" through the
entire navigation — invisible, with no way to know where focus had gone — before reaching the
page. `display: none` would remove it properly but would also break the slide. `inert` takes the
subtree out of the tab order and the accessibility tree and leaves the transform alone.

`shell_controller` keeps it in step: set on close, cleared on open, and **recomputed on resize**,
because at `lg` the sidebar is a visible column and must not be inert whatever the drawer's last
state was.

**Portable — any independently scrollable region needs to be reachable by keyboard** — WCAG
2.1.1 / the `scrollable-region-focusable` rule most automated scanners implement. This is easy to
miss specifically when the region also happens to contain other focusable content (links), which
gives it an incidental way into the tab order that masks the region itself not being one. `.table-scroll` can be scrolled with a mouse and,
without a tab stop, by nothing else — axe's `scrollable-region-focusable`, WCAG 2.1.1. It only
showed up on the historical trend tables because every other table in the app contains links,
which give the region a way in by accident. A focusable region also needs a name and a role, and
a visible focus ring like anything else that takes focus.

**Portable — an element that's clickable purely as a convenience (a backdrop/scrim that
closes an overlay) is not thereby a control, and doesn't need a tab stop, as long as the same
action is genuinely available through a real control (Escape, a close button).** Adding
unnecessary tab stops for click-convenience elements clutters the tab order for every keyboard
user to marginally help a pattern that already has a proper keyboard path. The drawer scrim and a `<dialog>`'s
backdrop both close on click and are correctly *not* focusable: the scrim is `aria-hidden`, and
both actions are also on Escape and on a real close button. Adding a tab stop would put an
unnamed one in the way of everyone.

**Portable — never use a positive `tabindex`.** It takes an element out of document order and puts it in
front of everything without one. The audit fails on any.

### select2 names nothing it builds

**Portable — a widget that replaces a native form control with custom markup does not
automatically carry over that control's accessible name to its replacement parts, and needs to be
checked explicitly, not assumed.** A generated `aria-labelledby` that happens to point at a
container that's empty until interaction produces a control with no accessible name at all — a
subtle, easy-to-miss failure mode specific to widget libraries that hide-and-rebuild rather than
progressively enhance. **Local:**

`utils/select2_accessibility.js` names all three. It lives in a util rather than in
`select2_controller` because **select2 is initialized in two places**: the fix lived in the
controller for a while and the select on `/admin/users/new` is set up by `double_select_controller`
instead, so it kept the exact fault the fix was written for.

### Forms: required fields and validation errors

**Reading note.** One of the densest, most consistently portable sections in this document — form
validation UX and accessibility correctness barely varies by framework. Full inline tags below
rather than a synthesis block, given how load-bearing nearly every paragraph is on its own.

**Portable — an audit enumerating "every form" needs to include forms with no route of their own**
(modals, dialogs reached only through JS) — an enumeration based on routable pages alone is blind
to exactly the forms most likely to be checked nowhere else.

**Portable — a required field's state is marked two ways simultaneously: visually (for sighted
users) and programmatically (`aria-required` or equivalent, for assistive tech) — one without the
other is an incomplete implementation, not a partial one.**

| | Where | Who it is for |
| --- | --- | --- |
| a **red asterisk** — `<abbr class="required-marker" title="required">*</abbr>` | in the label | sighted users |
| `aria-required="true"` | on the input | screen readers |

**Portable — a semantic HTML element (like `abbr[title]`) carries browser default styling that
can visually defeat your own styling if not explicitly overridden, and a selector keyed to
translatable text content breaks the moment the app is localized.** Style by a stable class/attribute
your own code controls, never by the literal (and potentially localized) text content or the
browser's own default presentation of a semantic element.

**Portable — a widely-understood visual convention (a red asterisk for "required") doesn't need
a redundant legend explaining it, once it's established consistently across the whole app** — but
removing the legend is a UX decision to make deliberately and record, not a default, and the
underlying programmatic markers (a semantic `abbr[title]`, `aria-required`) stay regardless of
whether the visual legend does.

<a id="mark-optional-too"></a>
**Portable — on a form that mixes required and optional fields, mark the optional ones too, not
only the required ones.** A lone asterisk convention leaves every unmarked field ambiguous on a
form where most fields happen to be required — is a given field optional, or simply not yet
marked correctly? Marking both ends makes the split explicit per field rather than left for the
reader to infer from a pattern that mostly, but not always, holds.

**Portable — a visual convention that means something specific (a red asterisk = required) must
not be reused, even superficially, for something else** (a hand-written asterisk in a different
color meaning a different, unstated thing) — the reader has no way to distinguish "the real
convention" from "something that looks like it." Four labels on the product drive participant
form used to do this for conditionally-required fields, and say the condition in words as well —
the words stayed and the asterisks went.

**Portable — server-side and browser-native validation UI shouldn't compete for the same
field.** If the server is the authority on validity (because business rules the browser can't
express live there too), disable the browser's own validation UI rather than letting it show a
competing, possibly-inconsistent message alongside the server-rendered one — but preserve
whatever programmatic accessibility signal the browser validation would otherwise have provided,
since disabling the UI shouldn't also silently disable the accessibility semantics.

**Portable — a requirement belonging to a *group* (a set of radios, an either/or pair) is
marked on the group's own container (`<fieldset>`/`<legend>` or equivalent), not duplicated onto
each individual control** — a rule stated once, at the level it actually applies, rather than
copy-pasted into every field's own label/accessible name (which then has to repeat the same
condition on every affected field, bloating every individual field's accessible name with a rule
that isn't really about that one field alone).

```erb
<fieldset>
  <legend>Contact details <span>— a phone number or an email address is required</span></legend>
  <%= f.input :phone, label: "Phone" %>
  <%= f.input :email, label: "Email" %>
</fieldset>
```

`form-validation-audit` reads a legend for any field now, not only for a radio or checkbox, so a
condition stated there still counts as marked.

<a id="error-message-wording"></a>
**Portable — an error message says what to do, in the form's own words, not what the framework
found wrong.** "Enter a title", not "Title can't be blank"; "Choose a language", not "Language must
exist"; "Enter an email address in the right format, like name@example.com", not "Email is
invalid". This is GOV.UK's error message guidance, which the US Web Design System follows.
Framework defaults (Rails' "%{attribute} %{message}") fail it by construction: they name the
attribute (sometimes a column, as in "Password digest"), state a fault, and stack: a blank email
gets "can't be blank" *and* "is invalid".

- **One message per problem.** Skip format and length checks on a blank value (`allow_blank`), and
  check a required association once.
- **"Enter" for a field you type in, "Choose" or "Select" for one you pick from**, used the same
  way across the app.
- **A whole sentence, identical in the summary and at the field**, with no full stop. In Rails,
  `config.active_model.i18n_customize_full_message = true` and `format: "%{message}"` per
  attribute in the locale file.
- **Listed in the form's order**, so the summary reads top to bottom like the page.
- **US English, sentence case, contractions** ("can't", "don't").

**Portable — a validation error belongs to its specific field (marked invalid, described by
the message, both programmatically) in addition to appearing in any page-level summary — never
only in the summary.**

- `aria-invalid="true"` on the input, from simple_form's `html5` component.
- `aria-describedby` pointing at the message, from `EssentialsInputAria`. The message text is
  wrapped in a span with an id, because the `<p>` the wrapper builds cannot take a per-field one.
- `essentials_error_summary` above the form, listing every failure in one place.
- **Portable — a genuinely well-regarded reference pattern (GOV.UK's linked error summary) can
  still be the wrong choice for a different visual system**, if it violates that system's own
  established rules (here: block-level links take no underline; a third accent color inside a
  component already using two reads as noise, not signal). Borrowing a pattern means borrowing its
  *reasoning*, checked against your own established rules, not copying its exact implementation
  unconditionally. The functional benefit the links provided (getting to the field) is fully
  preserved another way — every message is duplicated at its own field, tied by
  `aria-describedby` — so nothing is actually lost by not linking.
- **The glyph sits in its own column, and the heading and list share the next**, so the bullets
  line up under the heading's text instead of under the glyph. The alignment is structural --
  a flex row -- rather than left padding measured against the icon, which is a number that goes
  stale the moment the type scale moves.
- The inline message is **slate-700 body text behind a `rose-600` glyph**, from `.field-error`.
  The glyph is the signal and the sentence is the words — which is what lets the sentence be
  slate rather than rose. It reads better (10.35:1 on white against rose-700's 6.29:1) and a
  form with six problems does not become six lines of red. It is still distinct from a hint in
  the same slot: the hint is slate-500 with no glyph.
- **Where the glyph sits on white it gets a `rose-50` chip; on a tinted surface it does not.**
  The inline error is on the card, so its glyph is a 16px rounded chip. The summary sits on
  `rose-50` already, and a `rose-50` tile on a `rose-50` surface is invisible — the same reason
  [Flash messages](#flash-messages) says a message bar gets a plain glyph and never a tile.
- **The summary's words are slate too**: `slate-900` heading, `slate-700` items, on the `rose-50`
  surface inside a `rose-200` border. The frame and the glyph carry the danger; coloring the
  sentences as well is the same signal three times.

**Portable — one failure produces exactly one alert-level announcement, from exactly one
mechanism.** Two independent alert mechanisms both firing for the same underlying event is a real
correctness bug (they can disagree about what happened, and assistive tech announces both), not
just visual redundancy. The summary said "Storage location must exist"; the
flash said `storage_location: must exist` on `/adjustments`, and "Something didn't work quite
right -- try again?" on eight others.

Use `flash_error_unless_summarized(record, message)` rather than `flash.now[:error] =` in any
action that re-renders a form. It sets the flash only when the record has no errors, which is
the case a flash is genuinely for: a service raised, or a business rule failed without putting
anything on the record — `can_deactivate?` on an item, an inventory shortfall on a distribution.
Operational failure gets the flash; validation failure gets the summary; never both.

**Portable — bypassing a form framework's field-rendering pipeline to "just tweak the
markup" silently drops everything else that pipeline was responsible for** (accessibility
attributes, wrapper classes, error/required state) — a targeted-looking shortcut with a
broad, invisible cost. It renders the label and then
the block, so the field never goes through the input pipeline: no wrapper classes, no
`aria-required`, no `aria-invalid`, no `aria-describedby`. It has been found three times — a
checkbox on the admin partner editor, a select on the account request form, and both fields of
the shared admin user partial, where the label said "Name *" and the input said nothing.

**Portable — a failed form submission must re-render the actual invalid object carrying its
validation errors, not a fresh object reconstructed from the same input** — reconstructing loses
the error state even when the visible field values look identical, leaving no visible sign
anything went wrong except a message the reader may have already dismissed.
Rebuilding loses the errors, so every field comes back clean and the only sign of trouble is a
sentence at the top. `items`, `kits` and `admin/users` each did this.

**Portable — a required-field marker with no actual validation behind it is a promise the form
doesn't keep, and it's worse than no marker at all** — it teaches users to distrust the required
markers on the rest of the form once they discover one is decorative. A
label asterisk and `aria-required="true"` with no validation behind them is a promise the form does
not keep — the cancellation reason carried both for years while a blank one saved and the partner's
email read "Reason Provided: N/A".

Making it true needed an **object to attach the error to**. The form was `essentials_form_for
:cancelation`, a bare symbol, so simple_form had nothing to hang an error on: no inline message, no
`aria-invalid`, no summary, and no way to report a fault except a flash and a redirect that
discarded what was typed. `Requests::Cancelation` is a three-line `ActiveModel::Model` that fixes
all of it. Pass `as: :cancelation` so the param key survives — `model_name.param_key` would
otherwise be `requests_cancelation`.

The validation lives on the form object and **not** in `RequestDestroyService`, which validates
states. That is the same retryable/not split as above: a missing reason is something the user can
fix, so it re-renders; "already canceled" is not, so it redirects. One rule, one owner, and the
owner is the one that can re-render.

**Portable — any message text with a code path direct enough to reach the user (a model
validation message, a service error) is effectively UI copy, whether or not it was written with
that in mind** — apply the same copy standards to it as to hand-written UI strings, since the
reader can't tell the difference. `partners/requests/_error` prints every
base error as a bullet and the flash interpolates `full_messages` straight in, so a validation
string is UI copy whether or not it was written as one. Read them as a partner would:
`"completely empty request"`, `"request_id is invalid"`, `"detected a unknown item_id"`.

Two of those are fixed. `Request#not_completely_empty` now says *"The request is empty: it has no
items and no comment."* — a sentence, describing the **state** rather than the remedy, because the
remedy differs by form and the callout's guidance line already gives it ("Choose at least one
child" on the family form, "every line needs an item selected" on the other two). Changing it meant
updating the three specs that assert the exact string, which is the whole cost and worth paying.

**Portable — distinguish a *retryable* failure (the user can change something and resubmit)
from a *state* failure (nothing the user resubmits will ever succeed, because the underlying
situation has already changed) — a retryable failure re-renders the form; a state failure sends
the user somewhere that reflects reality, never back to a control that can only fail again.** Re-rendering is right when the user
can change something and try again. When the failure is a *state* — the record is already gone,
already canceled, already claimed by someone else — returning them to the form puts them in front
of a control that can never succeed, and silently discards whatever they had typed into it.

`/requests/:id/cancelation` did this. `RequestDestroyService` fails only on "we could not find it"
and "it has already been canceled", neither of which retyping can fix, and the controller
redirected back to the cancellation form with a flash. Someone whose colleague canceled the
request first would write their reason again and get the same error, forever. It goes to the
request's own page now, which shows the Canceled status and the reason that *was* recorded — and
to the list when there is no request to show, because `request_path` on a missing id would answer
the failure with a 404.

The flash was never the problem: an operational failure is exactly what a flash is for. The
destination was. **Ask what the user should do next, and send them there** — if the answer is
"nothing, it is already done", the form is the one place they should not be.

**Portable — after a full-page re-render following a failed submission, focus needs to be
explicitly moved to the error summary** — a full page load resets focus to the top of the
document regardless of where the summary happens to render, leaving a keyboard user with no
indication anything failed unless they scroll to look. `essentials_error_summary` carries
`tabindex="-1"` and `data-controller="error-summary"`, and the controller focuses it on connect.
A failed submit re-renders the whole page — Turbo Drive is off app-wide — so the browser puts
focus on `<body>` and leaves the user at the top of a form that looks like the one they just sent.
Measured on `/manufacturers`, `/vendors` and `/storage_locations`: `document.activeElement` was
`BODY` on all three, with `scrollY` 0 whether or not the summary was on screen.

**Portable — a live region only reliably announces a genuine change to its subtree after the
accessibility tree already exists; content present on the very first render of a live region is
not a "change," so whether it's announced on a full page load varies by screen reader and can't be
relied on.** Explicit focus movement doesn't have this timing ambiguity, and additionally places
a keyboard user directly at the problem, which a live region announcement never does on its own.

**Portable — an alert-role live region should be nested inside the element that receives
focus, not applied directly to the focused element itself** — several screen reader/browser
combinations announce a focused element's own alert-role content twice. Focusing something that is itself
`role="alert"` reads its contents twice on several screen reader and browser pairings. The focused
container is a plain `<div>`; the `role="alert"` sits on the wrapper within it. This is the shape
the GOV.UK error summary settled on. What is verified in this repository is the mechanics — focus
lands, the page scrolls to it — because no screen reader can be driven from here.

The callout has a **`focusable:`** option that does the same two things together, for
`partners/requests/_error`: `tabindex="-1"` on the root and the role moved to the inner wrapper.
One local, because the two halves are only correct as a pair.

**Portable — programmatic focus-stealing should only happen when nothing more specific
already has focus** (e.g. focus currently sits on the generic document body/root) — forcibly
moving focus away from an element the user is actively interacting with (mid-typing, say) loses
their place for no benefit. The controller returns unless `activeElement` is `<body>` or
`<html>`. If a summary ever arrives in a frame update while somebody is typing, stealing the caret
would lose their place.

And it gets the ordinary focus ring — `focus-visible:outline-2 focus-visible:outline-offset-2`
in `brand-600`. Chrome matches `:focus-visible` on this programmatic focus and would otherwise
paint its own 1px outline; a keyboard user whose focus has just been moved for them is exactly who
needs to see where it went.

**Portable — when the same underlying concept is displayed on more than one screen, it needs
exactly one rendering implementation, shared by every screen that shows it — not independently
reimplemented per screen, which drifts both in appearance and, eventually, in the underlying
logic each reimplementation uses to compute the same nominal value.** Invitation status was
drawn two ways for the same `User`: the bank's organization table printed `user.invitation_status`
raw — the lowercase words "joined", "accepted", "invited", and an empty cell for a user never
invited — while the partner's user table ignored that method, recomputed from
`invitation_accepted_at`, and drew two pills. They disagreed as well as differed: a user who had
signed in read "joined" on one screen and "Accepted" on the other.

`essentials_invitation_status_pill(user)` is the single rendering. Joined and Accepted are
`:success`, Invited is `:warning` because it is the row an admin might act on, and a never-invited
account gets a neutral "Not invited" rather than an empty cell. When two screens show the same
state, the fix is a helper, not two views kept in step by hand.

**A shared error partial must not name fields the page does not have.** Where one error component
is rendered by several forms, its standing advice — the sentence above the list of specific
errors — belongs to the *caller*, because only the caller knows what it is asking for. Pass it in
and default to the common case. `partners/requests/_error` is rendered by three forms and told
every one of them "Every line needs an item selected and a quantity greater than zero. Items that
come in packs also need a unit chosen"; that is true of the two item-request forms and false of
`partners/family_requests`, whose only controls are a checkbox per child. A partner who submitted
with nobody selected was told to go and check the quantity on lines that were not on the screen.

The test for this is the one worth writing: assert the page **does not** contain the other form's
sentence. The positive assertion passes just as well with the default restored, because the
specific error in the list is unchanged — only the negative one catches the regression.

<a id="background-downloads"></a>
### A long export downloads in the background

**Portable — a slow synchronous download makes a page look hung, with nothing on screen to
explain why; redirect immediately and trigger the download separately, so the page stays
responsive.** **Local — this default:** a big CSV used to look like a hung page — the browser sat
on the request with nothing to show.
`handle_csv_export` redirects instead, with two things on the flash: a **notice**, which the flash
strip draws like any other message, and **`trigger_csv_download`**, a boolean the layout's
`shared/essentials/csv_download` partial turns into a hidden element that fetches the file and
saves it.

Two rules fall out of that, both learned the hard way:

- **Portable — a generic "render every message in this bucket" component needs an explicit
  allow-list of what counts as a displayable message**, or a non-message value (a boolean flag used
  for signaling, not display) gets rendered as if it were one — a flag is not blank, so a naive
  "skip blank values" guard doesn't catch it.
- **Portable — a URL that's programmatically rebuilt from a subset of known inputs (a form's own
  fields) needs to explicitly preserve any parameter that subset doesn't know about**, or that
  parameter silently disappears the first time the URL is rebuilt for any other reason — a
  parameter can vanish long after the code that depends on it was written and reviewed correctly.

The message is a flash rather than a pop-up **because there is no toast in this design system, and
`toastr` has been removed.** If a transient pop-up is ever genuinely wanted, it needs building here
rather than importing — see below for what happened to the last one.

<a id="messages-raised-after-load"></a>
### A message raised after the page loaded

**Portable — a message raised by client-side script after the page loads should render through
the exact same component the server uses for its own messages**, not a separate client-side-only
implementation — otherwise the two inevitably drift in appearance and behavior, and a reader
learns two different visual languages for what is conceptually one kind of message. **Local:**

**Portable — a container that's sometimes empty can hide itself via CSS based on its own
actual contents, rather than needing a script to remember to toggle a class on/off as content is
added and removed.** `.flash-strip:not(:has([data-flash]))`
is `display: none`, so an empty strip costs no space and appending a message is all it takes to
reveal it. CSS rather than a class the server toggles, so nothing has to remember to switch it back
off when the last message goes.

**A cautionary, still-portable-as-a-lesson example: a third-party notification library's UI
depends on its own CSS actually being loaded** — silently rendering with no styling, no visible
container, and no error, if that CSS isn't present. Verify a vendored UI library's visual
dependencies are genuinely present in your actual build, not just assumed from having imported the
JS. This exists because The essentials layouts load only `tailwind.css`; measured on `/donations/new`, **zero toastr
CSS rules load**, so the container rendered `position: static` with no background or padding,
appended at the foot of the document — **y=1284 on a 900px viewport**, below the fold. The scan
worked and said nothing. `toastr` is gone from the importmap and from `application.js` now, that
being its last caller.

**Portable — a test asserting on visible UI should assert through a mechanism that actually
requires visibility, not merely presence in the DOM.** A test that finds text anywhere in the DOM
passes identically whether that text is genuinely visible or invisible-but-present — exactly the
gap that let this specific defect ship with full test coverage.

<a id="detail-list"></a>
<a id="a-records-details-are-a-dl"></a>
### A record's details are a `<dl>`, and long ones are banded

**Portable — a record's field/value pairs are a description-list relationship, semantically**
(echoing the same rule already established for [Stats](#stats)). **Local:** `wide: true` spans
both columns, for a paragraph, a list or an image.

<a id="unfilled-vs-not-applicable"></a>
**Portable — distinguish "this field applies but hasn't been filled in" from "this field cannot
apply to this record at all," and treat them differently.** The unfilled case gets an explicit,
unambiguous placeholder (an em dash, or equivalent) from one shared helper rather than left for
each call site to reinvent — a hand-written fallback string ("Not defined") risks reading as real
content rather than as an absence. The cannot-apply case gets the whole `dt`/`dd` pair omitted
entirely, not a placeholder: a label with a blank or dashed-out value beside it reads as a bug, not
as an empty state, especially where an adjacent status already says why the field doesn't apply. A
volunteer-assignment card that always printed `Unassigned:` with nothing after it on every
*active* assignment — duplicating what a status pill right beside it already said — is the shape
of the mistake this distinction prevents. A placeholder answers "what's here"; omission answers
"is this even a field on this record," and conflating the two answers neither question cleanly.

**Past a handful of fields, group them into bands** rather than one long list —
`border-y border-slate-200 bg-slate-50 px-5 py-3` on the heading, `first:border-t-0` so the top one
does not double with the card header's rule. It is the line item card's band, marking a change of
kind, and it is the reason **a detail card needs no `<hr>` at all**.

<a id="a-band-has-no-last-case"></a>
**Portable — a repeated element's styling shouldn't special-case its last instance without
verifying the container actually compensates.** A "the last one doesn't need this padding, the
container will supply it" assumption is only correct if the container genuinely does — check that,
rather than assuming it by symmetry with a different layout elsewhere in the app.

### Tag input

```erb
<%= render "shared/essentials/tag_input",
      id: "organization_request_unit_names", name: "organization[request_unit_names]",
      label: "Custom request units", hint: "Type a unit and press Enter.",
      values: current_organization.request_units.map(&:name) %>
```

For a free-form list of short values — the custom request units are the one use today. Type a word
and press **Enter**; comma and Tab also commit, and Backspace on an empty box removes the last chip.
Duplicates are refused case-insensitively, so `Pack` cannot join `pack`.

**Portable — the native form control remains the actual source of truth and the thing that
submits; a richer visual layer (chips, a custom widget) only reflects and edits it, gated on its
own readiness.** With no JavaScript, the underlying native control is exactly the control it
always was — the same progressive-enhancement shape already established for
[the table rail](#the-rail) and [conditional reveal](#render-the-state-do-not-correct-it).
**Local:**

<a id="tag-input-hide-rule"></a>
**Portable — in a cascade-layer-based CSS architecture, an unlayered utility class beats a
layered rule regardless of the layered rule's specificity.** A hide/override rule targeting an
element that also carries utility classes needs to live at the same "unlayered" priority as those
utilities, or it silently loses despite looking more specific on paper. **Local:**

**Portable — a control that visually resembles a familiar pattern but behaves differently needs
its own visible affordance saying so, or users will confidently perform the familiar (wrong)
interaction with no feedback that anything went wrong.** It replaced select2 in free-tagging mode
with a hidden dropdown, which was reported as not intuitive and was: it looked like a select, so
the first thing anyone did was click it expecting a list, and nothing opened. Nothing on screen
said the interaction was "type, then comma." Measured
before: the remove target was **9&times;21** against [2.5.8](#tap-targets)'s 24&times;24, and the
chips were select2's own `#aaa` border on `#e4e4e4`, which appear nowhere else here. Now a 24px
button in a brand-50 chip. Options and reasoning in
[docs/mockups/request-units.html](docs/mockups/request-units.html).

<a id="cta-icons"></a>
**Every action CTA carries a leading icon.** Measured across 39 screens in three roles: **27 of 27**
page-header CTAs have one, and they agree on which — `bi-plus-lg` to create, `bi-upload` to import,
`bi-download` to export. A create action anywhere else takes the same treatment: the users card's
invite button was the one action button without one, and takes `bi-person-plus`, pairing with the
`bi-person-dash` already used to remove a user.

Two things are deliberately **not** CTAs and correctly have no icon: **pagination** controls, and
**"View all …"** links, which are navigation rather than action and are consistent among themselves
across five screens.

<a id="inline-code"></a>
**An inline literal is a tinted chip.** `<code>` had no styling at all, so the four substitutions in
the email hints — `%{partner_name}` and friends — rendered as bare monospace mid-sentence and read
as a templating bug that had leaked into the page rather than as something to type.

<a id="form-section"></a>
**A long form is banded the same way a long record is.** `shared/essentials/form_section` is the
detail band's counterpart: a full-bleed tinted `<legend>` and the fields under it, in a card
rendered `padded: false`. So the organization page and the settings form that edits it are
sectioned identically.

It is a real `<fieldset>` with a real `<legend>`, so the group is still announced.

<a id="never-border-a-fieldset"></a>
**Never put a border on a `<fieldset>` that has a `<legend>`.** A legend is rendered *in* its
fieldset's top border and the browser cuts a gap for it, so `border-t` on the fieldset draws a rule
that **starts where the legend text ends** and runs to the right edge. That is a fieldset rendering
artifact, and the settings page carried seven of them. A legend also shrink-wraps, which is why it
looks unstylable — `display: block; width: 100%` makes it an ordinary block, and then it can be the
band. Both are in `.form-section`.

<a id="shell-first-audit"></a>
**Portable — "nothing from the old system is present" and "this is actually built the way the
new system builds things" are different questions, and passing every check for the first doesn't
answer the second.** A page can be shell-first — migrated chrome around unmigrated content — and
pass every audit that only looks for legacy markers, since there are none left to find; a check
built to answer the second question has to look for the *positive* shape of correct construction,
not just the absence of the old one. **Local — this default's check:** It looks for a `<table>` that is
not `.data-table`, a bare `<hr>`, `float-*`, a `<br>` standing in for a margin, four or more flat
`<p>` label pairs where a `<dl>` belongs, a hand-written card header, a button's classes copied out
instead of `essentials_button_classes`, and a Font Awesome icon.

**Four of its checks were narrowed after they produced false positives**, which is worth knowing
before adding a fifth:

- **Mailers and `static/` are skipped.** HTML email is laid out in tables by necessity, and the legal
  pages are complete documents `StaticController` renders with `layout false` and their own
  `<style>`. Neither is built from this design system.
- **A `<br>` between two lines of text is correct HTML.** An address, a second line in a cell. Only
  a doubled `<br>` or one straight after a block closes is a margin in disguise — unnarrowed the
  check reported 31 and **29 of them were right**.
- **A detail pair needs `font-medium`, and four of them.** `text-xs text-slate-500` alone is the
  documented *meta* style for a timestamp; `font-medium` is what `essentials_detail` puts on a `<dt>`,
  so it marks a label *above* a value rather than a stat card's caption *below* a number.
- **A hand-written card header only counts when there is a card.** A modal's header is the same
  markup exactly — hairline rule, heading, close button — and matching markup alone reported all
  fourteen modals, every one of them fine. Three of those have their `<dialog>` in
  `confirmation_controller.js` rather than in the template, so looking for `<dialog>` would not have
  excluded them either.

Like `page-audit.rb` and `copy-audit.rb`, it **proves its detectors against a probe table before
reporting anything** and refuses to run if one is wrong — a check that silently matches nothing
reports a clean sweep, which is the failure mode that looks like success. The probe table earned its
place immediately: `"…px-5 py-4">\n<h2>"` in a single-quoted Ruby string is a literal backslash and
an `n`, not a newline, so the card-header detector was dead on arrival and said so.

<a id="never-a-bare-hr"></a>
**Portable — a CSS reset can change an unstyled native element's default rendering in a way
that's easy to miss until measured** (the same class of gotcha as the modal-centering and
`abbr[title]` cases elsewhere in this document) — an unstyled `<hr>` under a reset that sets
`border-color: currentColor` draws in the surrounding text color rather than any default gray.
**Local:** The organization page carried six of them and they rendered
`oklch(0.208 0.042 265.755)` — **slate-900**, six near-black rules through a card whose every other
divider is a slate-200 hairline. That page is the worked example for all of this: its shell was
migrated and its 28 fields were not, so it passed every automated check — 200, no legacy class, no
JS error — while looking nothing like the rest of the app. What it actually had:

| | Before | After |
| --- | --- | --- |
| Field markup | 28 `<p>` pairs, **zero `<dl>`** | 28 `<dt>`/`<dd>` in eight `<dl>` |
| Dividers | 6 `<hr>` in **slate-900** | 8 bands, slate-200 |
| Vertical gaps | **7 different** (24–93px) | **one**, 16px |
| Labels | **15 of 28** Title Case | sentence case |
| Icons | 14, one per row | none |
| Invalid nesting | `</address>` closed inside an `if`; **2 empty `<p>`** the browser made | valid |

**It did not get shorter, and that is worth recording** because the preview predicted it would:
1,519px to **1,516px**. The eight bands cost ~368px, almost exactly what two columns save. The
argument for the rebuild is consistency and the broken markup — not height.

<a id="comboboxes"></a>
### Comboboxes

```erb
<%= render "shared/essentials/combobox", label: "Storage location",
      select: f.select(:storage_location_id, @storage_locations.map { |s| [s.name, s.id] }) %>
```

A searchable, single- or multi-select dropdown — for a long, closed list of options, picked by
typing rather than scrolling a native `<select>`. **Local, named as such:** this app's own reason
it needs one is select2, still depended on for exactly this in 14 views (storage locations, items,
users on the admin forms and the line-item pickers) — a jQuery dependency from the AdminLTE era
(ADR 0011) this app hasn't yet fully left behind, and the friction already named elsewhere in this
document: `.select2-selection` needed its own hand-measured pixel values to line up with everything
else, and its stylesheet is the one thing in this app's CSS that needs `!important` to win against
it.

**Portable — wrap the native `<select>`/`<select multiple>`, never reimplement one.** The same
choice the required-field/validation-error wrapper above already makes for *any* native control: a
real, host-provided `<select>` stays in the DOM, hidden rather than removed, as the actual
form-submitting control. `simple_form`'s `f.select`/`options_for_select` output needs no change at
all to be wrapped this way, and the field still submits something — degraded, but real — if the
component's JS never loads. Contrast this with the tag input above: free-form comma-separated text
has no native HTML equivalent to lean on, so that one became its own form-associated custom
element instead; a `<select>` already *is* the native equivalent here, so wrapping is strictly less
to build and a real progressive-enhancement fallback, not a nice-to-have.

**Portable — `multiple` on the wrapped `<select>` decides single- vs. multi-select, not a second
attribute this invents.** A multi-select renders its chosen options as dismissible chips, reusing
the tag input's own chip/box visual vocabulary rather than a second multi-value look — same
24×24px remove target (WCAG 2.5.8), same rule that Backspace on an empty, nothing-typed query
removes the last chip rather than doing nothing.

**Portable — keyboard focus never leaves the textbox.** `aria-activedescendant` points at whichever
option is currently highlighted, rather than moving real DOM focus the way the row-action menu's
arrow-key navigation does above — because a combobox's whole point is typing *while* navigating
results, which moving real focus away from the input would break. This is the WAI-ARIA combobox
pattern's own reason for the two patterns differing, not an inconsistency between this section and
the row-actions one.

**Update, 2026-11-21 — the "14 views" figure above was wrong, measured against the real app
instead of recalled**: Human Essentials' own `docs/migration-map.md` puts the real, current count
at **six selects across five views** (one of the original fourteen moved onto `<rfg-tag-input>`
instead, named in `<rfg-tag-input>`'s own account above, and the figure was never updated after).
Corrected by annotation, not a silent edit, per this project's own evidence-discipline rule.

**A real defect found migrating the first of those five views, not assumed away:** this component
only ever observed the wrapped `<select>` via a `MutationObserver` watching attribute mutations
(`selected` written onto an `<option>`), which is not how a plain `select.value = …` assignment (or
jQuery's `.val(x)`) changes a select at all — that's a property write with no attribute mutation to
see. Reproduced directly against the Single Select story before trusting it: `select.value`
updated correctly, `<rfg-combobox>`'s own visible textbox did not, silently showing the native
implicit first option instead. Human Essentials' own barcode scanner does exactly this to the item
picker it wraps (`$(select).val(itemId).trigger('change')`), so this would have been a real,
silent regression on that view specifically, not a theoretical gap. Fixed by listening for the
wrapped select's own native `change` event directly, in addition to the existing observer — the one
signal every real cause (user interaction, jQuery's `.val().trigger('change')`, any other
programmatic `.value =` followed by a dispatched `change`) already fires, rather than enumerating
each cause's own DOM shape.

**Two more real gaps, found integrating the same view and a second one right after.** The
synthesized textbox's `aria-label` fell straight back to a generic `"Options"` whenever `label`
went unset — true for both views here, which suppress a *visible* label in favor of one already
carried by the field's own `aria-label` (`f.input ..., label: false, input_html: {"aria-label":
"Item"}`, several of these repeating in one row) — discarding the specific name the host actually
asked for. Now falls back to the wrapped `<select>`'s own `aria-label` before the generic string.
Separately, nothing here read the wrapped select's `disabled` property at all: `line_items`'
own item picker is conditionally `disabled` (an item pre-filled by a partner request, meant to
stay locked), and without this the synthesized textbox stayed fully interactive regardless —
it just wouldn't submit, a real functional regression for a field specifically meant not to be
changeable. A native `disabled` attribute on the synthesized input is sufficient on its own: a
disabled input can't receive focus at all, and `open()` is only ever reached through that same
focus listener.

**A third gap, the most serious of the four, found opening the same view's combobox for the first
time rather than just reading its markup.** The panel's own `max-height`/`overflow-y`/`min-width`
rule was written as `rfg-combobox .rfg-popover-panel`, a descendant-combinator selector, and never
actually applied once open: `<rfg-popover>`'s `open()` portals the panel straight to `<body>`
unconditionally, so it stops being a descendant of `<rfg-combobox>` at all from that moment —
confirmed by checking computed styles on a real, open panel (`max-height: none`, `overflow-y:
visible`, every option rendered at once in a 1900px-tall unbounded list) rather than assumed from
the CSS text alone. `<rfg-menu>`'s own equivalent rule had the identical bug, found at the same
time — see that section above. Both fixed by matching the panel's own `role` attribute instead,
which travels with it wherever it's portalled.

**A fourth, found immediately after fixing the third:** once the selector matched again, the
panel opened at the full viewport's width rather than the trigger's — `min-width: 100%` can only
ever mean "100% of this panel's own containing block," and once portalled to `<body>` with
`position: fixed` and no explicit width, that containing block is the viewport, not the box this
panel visually belongs to. `<rfg-combobox>` now overrides `_reposition()` to set a real pixel
width directly (matching `@floating-ui/dom`'s own documented pattern for the same need), and the
CSS `min-width: 100%` is gone — it would otherwise keep winning over the smaller JS-set width.
`box-sizing: border-box` was added alongside it: without it the JS-set width covers only the
panel's content box, with its own border and padding added on top, measured 8px wider than the
trigger before this.

<a id="callouts"></a>
### Callouts

**Portable — distinguish a notice that belongs to a specific request/action (a flash: "that
worked") from one that belongs to the page/record's persistent state (a callout: "this is how
things are here").** A flash appears once, for one event; a callout renders on every load for as
long as the condition holds — conflating the two mechanisms produces either a warning that
disappears when it shouldn't, or a one-time confirmation that inexplicably persists.

```erb
<%= render "shared/essentials/callout", tone: :warning do %>
  <p class="font-semibold">This cannot be undone.</p>
  <p class="mt-1">You are canceling the request made for …</p>
<% end %>
```

Locals: `tone` (`:info`, `:success`, `:warning`, `:danger`), `title`, `role`, `icon`,
`wrapper_class`, `callout_id`, `data`.

Tint, border and glyph come from `FLASH_STYLES`, the same map the flash strip uses, so the two
cannot drift into different shades of amber. The role follows the same rule — `alert` for
warning and danger, `status` otherwise — and `role: nil` is honored for a callout that is
plain page furniture and wants no live region at all.

<a id="callout-placement"></a>
**Portable — a callout's placement follows its scope, and scope is the only question worth
asking: a callout about an entire task/page goes before the content it qualifies, at the top; a
callout about one section sits directly with that section, not aggregated elsewhere on the
page.** A warning that arrives after the reader has already done the thing it warns about is not
functioning as a warning, regardless of how correct its wording is.

**Local — measured:** a new-kit form's warning sat below both cards, requiring a scroll past
the very content being composed to reach a warning that it was final.

**Portable — position alone doesn't decide whether a callout's placement is correct; scope
does.** A callout that happens to sit below a card isn't necessarily misplaced — the deciding
question is always what it's actually scoped to, checked per instance.

**Portable — a placement fixed by hand-editing one template survives exactly as long as that
template does, and regresses silently the moment anything reverts or rebuilds it.** Pin the rule
with an automated check (a system spec, an audit), not just a one-time template edit — this
callout's correct placement was fixed once, silently reverted by an unrelated rollback, and
shipped wrong a second time before a real check existed.

**Portable — a reusable component shouldn't know or assume where it sits on the page; spacing
relative to siblings stays the caller's responsibility, exposed as a narrow, explicit extension
point** (a class/style prop reserved specifically for margin), not baked into the component
itself.

Before this existed there were 21 copies of the same twelve-class string across 20 files, each
with its own margin baked in and no two agreeing on the role.

**Two traps, both of which bit while extracting it.**

Write the preamble with `local_assigns`, never `defined?()`. A partial that is rendered
somewhere with `role:` keeps `role` *defined* at the call sites that do not pass it — defined
and `nil` — so `defined?(role) ? role : default` silently drops the default. Every callout that
relied on it lost its `role` attribute, and nothing failed.

Do not put ERB tags inside an ERB comment. `<%# … %>` ends at the first `%>`, so an example
`<%= render … %>` in the documentation block terminates the comment and the rest of the file
becomes markup. The same mistake had already been made once in `_pagination.html.erb`.

### Disclosures

**Reading note.** Only the first ~30 lines are actually about disclosures (accordions); the
remaining ~330 are a deep responsive-table engineering case study — scroll signals, frozen
columns, table-to-card stacking, and text truncation — much of it a more technical continuation of
the scroll-rail material already covered under [Filters](#filters). Rather than re-derive rules
already surfaced there, this synthesis block covers what's genuinely new here plus the disclosure
component itself.

**Portable, surfaced from this section:**

- A disclosure's trigger is a real, focusable, toggleable control (a `<button>` with real ARIA
  state), never a link with a fragment identifier pretending to navigate — it toggles content in
  place, it doesn't navigate anywhere.
- **A disclosure trigger's accessible name describes what it controls, never its current
  action or state.** This is the WAI-ARIA APG disclosure pattern's own naming rule: `aria-expanded`
  already carries open/closed state programmatically, so a label that toggles between something
  like "Show"/"Hide" duplicates that state in words while describing nothing about what's actually
  behind the trigger. `<button aria-expanded="false">More filters</button>`, not
  `<button aria-expanded="false">Show</button>` — the label stays constant; the state attribute is
  what changes.
- Actions that operate on a disclosed section's *item* (edit, delete) render as siblings beside
  the trigger, never nested inside it — an interactive control inside another interactive control
  is invalid HTML and gets announced as one confused unit.
- A *set* of disclosures (several related, sibling accordions) should be individually navigable by
  heading level when they form a genuine outline, not just tabbable one at a time — a single
  standalone disclosure doesn't need this.
- Passing an automated accessibility check and being usable are not the same claim, and different
  checks cover different audiences: a check verifying a scrollable region has a name and is
  keyboard-reachable says nothing about whether a mouse-only sighted user has any visual cue that
  the region scrolls at all — those are genuinely different requirements, and a clean report on
  one says nothing about the other.
- A decorative visual technique (a fade/scrim indicating "there's more here") only works against
  content whose color contrasts with the scrim's direction — a fade to white does nothing over a
  white surface, and this isn't a tuning problem, it's the technique being inapplicable in that
  context entirely.
- When measuring whether a visual signal is perceptible, use the sharpest local contrast step, not
  an average change over the whole affected area — an aggregate/mean metric systematically rewards
  a broad, subtle smear and penalizes a small, sharp, genuinely visible line, which can rank the
  more visible option as "imperceptible."
- A decorative overlay effect sitting on top of real content must never be assumed not to degrade
  that content's contrast — verify the *painted* result, because an automated contrast checker
  that reads declared colors is blind to anything an overlay/gradient/pseudo-element paints on top
  afterward.
- Under certain real, common CSS combinations (a collapsed table border model, for one), a
  `box-shadow` on a table cell silently fails to paint at all, with no error and no warning —
  verify actual rendered pixels for any effect applied to a table cell, don't trust that a
  property "should" work there.
- A test/check that reads a declared CSS property (`getComputedStyle`, an attribute) is testing
  *intent*, not *rendering* — the property can be correctly declared and still not visibly paint,
  for reasons the declaration itself doesn't reveal. This is the same "declared vs. rendered" gap
  as the box-shadow case above, generalized.
- A decorative pseudo-element/overlay anchored to a scrolling element scrolls away with that
  element's content — anchor it to a non-scrolling ancestor instead, when it needs to stay fixed
  relative to the viewport/container rather than the content.
- A decorative overlay positioned on top of interactive content (a table's actions column, say)
  needs `pointer-events: none` explicitly, verified by actually hit-testing that the interactive
  content underneath remains reachable.
- Prefer a media query (evaluated before first paint) over JavaScript measuring a container after
  render, whenever the condition genuinely maps to a viewport size — a JS-measured "paint as a
  table, then measure, then repaint as cards" sequence produces the exact large layout shift the
  media-query version entirely avoids by construction, for the same visual outcome.
- Only lean on a spec/standard's stated exemption (WCAG 1.4.10's data-table reflow exemption, here)
  as the actual right answer when you've genuinely evaluated the alternative — an exemption is
  permission to do the simpler thing, not a recommendation that it's the best experience; know the
  difference between "compliant" and "actually good" and choose deliberately.
- When an element's `display` value changes such that the browser stops exposing its native
  semantics (a table `display: none`-ing its own `<thead>` to restack as cards, say), those
  semantics must be restored explicitly via ARIA roles, applied unconditionally rather than
  attempting to apply them only in the affected state — there's often no way to apply a role
  conditionally, and the safe default is redundant-but-correct rather than conditionally-correct
  and fragile.
- Long, unbounded free text in a tabular layout gets truncated to a fixed height/line count with
  the full value reachable another way (a detail view, an expansion on interaction) — never let
  one field's arbitrary-length content set every row's height, which breaks the "rows are
  comparable at a glance" property a table exists to provide. This is a near-universal convergence
  across major design systems, not an invented constraint.
- Truncating text is only safe to do visually (CSS clipping) when the full text remains in the DOM
  (so assistive tech still gets all of it) and is reachable through a genuine affordance (a detail
  link, a reveal-on-interaction) — clipping that also removes content from the accessibility tree,
  or that clips content with no way to ever read the rest, is data loss, not a space optimization.
- Never visually truncate a collection of distinct interactive elements (a list of links) the way
  you'd truncate a single text value — truncation hides focusable, individually-meaningful
  controls rather than shortening one string, which is a fundamentally different (and much worse)
  failure mode.

The rest of this section is the Local, heavily-measured detail behind each of those, plus this
app's own table-stacking breakpoints and truncation implementation — read on for the case study;
read the list above for what travels.

A card whose body opens and closes — the FAQ lists, and the partner profile accordion.

```erb
<%= render "shared/essentials/disclosure", panel_id: "question-1", title: q.title do %>
  <%= q.answer %>
<% end %>
```

Locals: `panel_id` and `title` are required; `icon`, `badge`, `actions`, `open`, `heading`.

The trigger is a real `<button>` carrying `aria-expanded` and `aria-controls`, never an anchor
with a fragment `href`: it toggles content in place rather than navigating. `disclosure_controller`
toggles `hidden` and rotates whatever carries `data-disclosure-chevron`.

**`actions` render beside the trigger, never inside it.** A link inside a button is invalid, and
a screen reader announces the whole thing as one control. The admin questions list had its Edit
and Delete buttons next to a trigger that was itself a button, in a shared padded row; the
component keeps that arrangement and makes it the only one available.

**Pass `heading:` when the disclosures form a set.** The partner profile accordion uses
`heading: "h2"`, which is what makes eleven collapsed sections navigable by heading rather than
by tabbing through eleven buttons. A one-off disclosure does not need one.

**Usage pattern: disable every trigger in a set while its surrounding form submits.** When several
disclosures sit inside one form (the partner-profile accordion, thirteen sections), a trigger stays
a real, focusable button during submit — nothing here makes it inert on its own — so a second click
mid-save can reopen a section while the request is in flight. The fix isn't a new component: find
every trigger in the set (`querySelectorAll('[data-action*="disclosure#toggle"]')` here) and set
`button.disabled = true` on each before the real submit, same as any other submit-time
double-click guard. This was evaluated as a candidate for a dedicated grouped-accordion component
and rejected — the behavior is this specific and this narrow, not a second disclosure component's
worth of API surface; see [ADR 14](../../docs/architecture/decisions/0014-add-an-installable-component-layer.md)'s
own account of that evidence pass.

Three copies of this markup existed before it, and they had drifted: only one wrapped its
trigger in a heading, and only one put its actions outside the button.

<a id="a-scrolling-table-says-so"></a>
**A scrolling table says so.** A wide table is allowed to scroll — [Reflow](#responsive) exempts
data tables — but it has to admit it. Measured on `/distributions` before this existed: **486px of
columns off screen**, the scrollbar an overlay one taking **0px** of height, and no fade, shadow or
hint of any kind. The only signifier was `aria-label="Table, scrollable"`.

That gap is instructive about the audits. The region was built for the keyboard and the screen
reader and serves both — a focusable `role="region"` with a name — and **that is exactly what the
audits check**. An overlay scrollbar is invisible to a computed-style test, so nothing flagged the
one group left out: people looking at it with a mouse.

Two things are needed, and they answer different questions. **The edge signal says there is more;
the rail is the part you can act on.** Neither substitutes for the other.

- **A shadow at whichever edge has content behind it.** `table_scroll_controller` puts `start`,
  `end`, both or neither in `data-overflow`; the CSS draws what it names. **Directional on purpose**:
  a signal on both edges always is decoration, one only where content is hidden is information — a
  table that fits gets none.
- **A rail**: a real horizontal scroll control, described below.

<a id="a-white-fade-is-not-a-signal"></a>
**Do not fade to white on a white table.** The edge signal was a white gradient to begin with, which
is the standard trick for text running out of a box and does nothing whatever here. Screenshotting
the 68px strip on `/distributions` with it on and off and diffing the painted pixels:

| Edge signal | Max change (of 255) | Area of table tinted | Text erased | |
| --- | --- | --- | --- | --- |
| White fade | ~1 | — | **26%** | imperceptible, and damaging |
| **Ant Design's 6% over 10px** | **10.0** | **6.6%** | 0% | **what is built** |
| Light, 12% | 18.9 | 10.6% | 0% | visible |
| Hairline rule | 43.4 | 1.3% | 0% | visible, but says "edge of card" |
| Inset shadow, 40% | 62.1 | **28.5%** | 0% | a vignette |

The white version was invisible, and its only measurable effect was **erasing a quarter of the text
it lay over**. Its replacement went too far the other way — 40% over 64px tinted **28.5% of the
visible table** and read as a vignette. It is **Ant Design's production value** now,
`inset -10px 0 8px -8px rgb(5 5 5 / 0.06)`, from the most-used table component on the web.

Two lessons, and the second cost more than the first:

- **A scrim only works against content darker than the scrim.** Fading to white is right for dark
  text running out of a container and wrong for a white table.
- **Do not judge a visual signal by its area mean.** The first pass ranked these by average
  luminance change over a 68px strip, which rewards a broad smear and punishes a crisp line — it
  scored the hairline 1.83 and called it *imperceptible*, when by sharpest local step it is **43.4**,
  among the most visible options there is. That bad metric is why the heaviest option won.

<a id="the-rail"></a>
**The rail.** An edge shadow cannot say *you can move*, and the platform will not say it either:
its scrollbar is an **overlay taking 0px** — painted only *while* a gesture is under way, so it can
only ever confirm scrolling after you have guessed at it — and even a visible one sits at the bottom
of the *table*, which on **five of the seven** overflowing tables is below the fold: 296px below on
`/distributions`. Ant Design ships this as `<Table sticky />`; Confluence and Jira both float one.

- **`position: fixed`, not `sticky`.** `section.card-surface` is `overflow: hidden`, which makes it
  the sticky container — a probe rail inside it did not track the viewport. Same reason `popover`
  grew a `fixed` value.
- **It rides the fold, then settles *below* the table.** Not over it: at `bottom - height` the rail
  overlaid the last row and, being a control, took the pointer with it — the hover on the bottom
  row's comment cell went to the rail and the tooltip never opened. Three passing specs caught that.
  The card reserves a strip (`[data-railed]`) exactly the rail's own 24px, so at rest it covers
  nothing; the footer drops its own rule where the rail has settled, and the settled bar sits on the
  bottom edge of its track — see [the strip](#rail-strip).
- **It has two states and they are styled differently.** `data-floating` while it rides the fold,
  where it lies on live rows and needs a backdrop to be read against them; bare while settled, where
  nothing is behind it. That is the majority state, not the exception — 73% of the scroll on
  `/distributions`. See [the rail's ground](#rail-backdrop).
- **`aria-hidden`, exactly as a native scrollbar is.** The region is already a focusable named
  `role="region"` that the arrow keys scroll, so a focusable rail would be a second tab stop per
  table duplicating a path that already works and is already announced. This is the pointer
  affordance that was missing, and nothing else.
- **The track is the target, 24px tall** for [2.5.8](#tap-targets); the bar you see is 6px of it.
- **Injected by the controller, not written into 66 views**, and removed again when a table fits or
  goes away.

A styled native scrollbar is a **bonus and not a signal**: `::-webkit-scrollbar` makes Chrome and
Safari draw one that takes real space, Firefox ignores it, and Chrome ignores the pseudo-element
entirely on any element that also sets `scrollbar-width`. **No** combination of
`--disable-features=OverlayScrollbar,FluentOverlayScrollbar,FluentScrollbar` makes headless Chromium
141 reserve a single pixel, so it cannot be verified here at all.

<a id="pin-only-what-scrolls"></a>
**Pin the identifying column only on a table that overflows.** `.pin-col` earns its place on the six
wide tables that scroll sideways; on a table that fits it freezes a column that was never going to
move. `/users` is Name and Email, and pinned, "Name" held **417px of a 740px** landscape phone. Two
columns never scroll, so there is nothing to keep in view.

<a id="never-fade-a-frozen-column"></a>
**Never fade a frozen column.** The first version of the fade drew it at the container's left edge,
which is where `.pin-col` sits. That is wrong twice over: it dims a column that is *not moving*, and
it obscures the one column pinning exists to keep readable. Sampling the painted pixels of the ID
cell on `/distributions` at 4×, the fade lifted the darkest ink from **69 to 144** — **9.59:1 down
to 3.19:1** against white, which fails [1.4.3](#contrast). A column-by-column profile put **19 of
the 26 inked columns** under it. **Six of the seven tables that overflow have a frozen column**;
only `/items` does not.

So the start of the scroll is marked two different ways, and the controller writes `data-pinned` on
the region to say which applies:

So the start-of-scroll shadow **begins where the frozen column ends** rather than on top of it. The
controller measures that column and sets `--pin-width` on the wrapper; it is `0` where nothing is
frozen, and the same rule serves both cases.

<a id="a-box-shadow-on-a-td-never-paints"></a>
**A `box-shadow` on a `td` is never painted here, so do not reach for one.** `.data-table` is
`border-collapse: collapse`, and under it Chrome does not draw a cell's box-shadow at all. Verified
with a solid red 40px shadow: **0%** of its pixels appeared on the cell, against **50.9%** on a
control `div`.

This is worth knowing because it is silent. The first fix for the fade-over-frozen-column defect put
a shadow on `.pin-col`, and **it drew nothing for as long as it shipped** — as did the
`1px 0 0` hairline that had been the column's divider since it was written. The spec covering it
passed throughout, because it read `getComputedStyle().boxShadow`, which reports the declared value
whether or not a single pixel changes. So:

- the frozen column's divider is a **`border-right`**, which paints under `border-collapse`;
- the boundary shadow lives on the **wrapper**, offset by `--pin-width` — which is Ant Design's
  arrangement, and the reason they use a pseudo-element for it too.

The controller still supplies `data-pinned` because CSS cannot work it out — **`:has()` may not be
nested**, so "a div whose `.table-scroll` child contains a `.pin-col`" is unwriteable.

**axe reported no violations across all 156 pages while this was live.** It computes contrast from
declared colors, so a gradient painted on top by a pseudo-element is invisible to it. Painted
pixels are the only way to check a contrast question involving an overlay.

Three things about how it is built:

- **The fade is on the *parent*, via `:has()`**, because a pseudo-element on the scroller scrolls
  away with the content — the usual way this gets built wrong. Every `.table-scroll` sits directly
  inside a card's body div, so the parent is a reliable anchor and none of the **66** regions needed
  a wrapper adding by hand.
- **`pointer-events: none`, always.** It is decoration over the rightmost column, which on these
  tables is the actions menu. Hit-tested: the trigger and the pinned cell's link are both reachable
  through it.
- **One controller on the shell, not 66 attributes in views.** `scroll` does not bubble but it does
  capture, so a single listener on the root hears every region, and a table arriving in a Turbo
  frame is picked up without the view knowing the controller exists.

A background-gradient version needs no JavaScript — the `background-attachment: local` trick — and
does not work here: the table's rows are opaque white and paint straight over it.

<a id="a-narrow-table-stops-being-a-table"></a>
**A narrow table stops being a table.** At **689px of viewport and below** a `.data-table` becomes a
list of labeled fields: one field column at 449 and below, two above it. It is a **media query**,
so it applies before the first paint.

The Reflow exemption above is *permission, not advice.* Measured before this existed: **all fifteen
tables scrolled sideways at 320px and at 375**, thirteen at 640. The worst hid **80% of its width** —
`/distributions` needs 1,638px and had 320; on `/purchases` you could see a fifth of the table. The
design system was also contradicting itself, since the [line item row](#line-item-rows) already
stacked below `sm` with a label per cell, for the recorded reason that "four columns at 320px leaves
the item picker 72px, which is not a control anyone can use".

| Viewport | Layout |
| --- | --- |
| 449px and below | Stacked, **one** field column |
| 450–689px | Stacked, **two** field columns |
| 690px and up | A table, scrolling sideways if it must |

<a id="stacking-is-a-media-query"></a>
**These numbers are the old card-width thresholds translated, and translated by measurement.** The
rule used to be about the *card*: stack below 640px of it, one column below 416 — decided by
`table_stack_controller`, which measured the container and wrote `data-stack`. That meant the browser
laid the page out as a table, **painted it**, and then rebuilt it as cards. Measured with Chrome's
own `layout-shift` entries at 390px: **CLS 0.658** on `/admin/base_items`, 0.616 on `/admin/partners`,
0.512 on `/admin/users` — **six screens past the 0.25 "poor" threshold**, and the blame every time
was `tbody`, `tr`, `td`.

A media query is applied before the first paint, so there is nothing to rebuild. It is viewport-based
where the old rule was container-based, and that is safe here because **the container is the viewport
less 34px at these sizes, on every page**: measured across four pages and twelve widths, with a 1px
scan putting the transitions at **450** and **690**. So the translation is exact.

<a id="why-not-container"></a>
**Why not `@container`, which is what the question really is about?** `container-type: inline-size`
computes to `contain: layout`, which would make the card a containing block for **fixed** descendants
— and the [row action menus](#row-actions) are fixed precisely to escape this card. `@media` has no
such effect. (That was already the recorded reason for not using a container query; what changed is
noticing that it never applied to a *media* query.) This is the specific, narrow exception the
general rule under [Components size against their container](#components-size-against-their-container)
names — not a reason to avoid container queries elsewhere, only here, and only because of the
fixed-positioned menu specifically.

Four things this needs, and the last two are the ones this pattern is usually built without:

- **The identifying column is the card's title.** `.pin-col` loses its label, its stickiness and its
  shadow, and goes up to 16px. It carries no `font-weight`: the views put `font-medium` on that cell,
  and a utility beats a rule in `@layer components` whatever its specificity, so a `font-weight`
  there would sit in the stylesheet doing nothing.
- **The row's actions sit on the title line.** The actions cell has no heading to borrow — it is an
  `sr-only` span — so the controller finds it and marks it `.cell-actions` rather than guessing by
  position.
- **The labels come from `<thead>`, by column index, into a real element.** Not `data-label` and
  `::before`: hand-written attributes would mean **299 headings across 71 views** kept in step
  forever, and generated content is not reliably announced. `.cell-label` is `display: none` until
  the table stacks.
- **A stacked field is a two column grid — label beside value — and every field is gridded whether
  or not its label has arrived yet.** That is not a style choice: the labels are inserted by
  JavaScript, so above the value they added a line per field *after* first paint and put back half
  the shift the media query had just removed. Beside it, the row is as tall as its value either way.
  Gridding only the cells that already have a label was worse than useless — it left the value full
  width until the label landed and then narrowed it, wrapping long values, which measured **0.163**.
  It is also how the app already shows [a record's details](#a-records-details-are-a-dl): `auto 1fr`.
  The label never wraps, for the same reason.
- **The table's semantics are restored explicitly.** A browser stops exposing rows and cells as a
  table the moment `display` is not `table`, and `thead` is `display: none` here, so a screen reader
  would be left with unlabeled text in no structure. `role="table"`, `rowgroup`, `row`,
  `columnheader` and `cell` are set on every table, always — redundant while it is a table and
  load-bearing while it is not, and there is no way to apply a role conditionally.

**`table_stack_controller` still runs**, for the two things CSS cannot do: restoring the roles, and
taking the scroll region's tab stop away when there is nothing to scroll. It reads the same
breakpoint through `matchMedia` rather than measuring anything.

**A selection column sits on the title line.** `.select-col` is excluded from the field grid and from
labeling — its heading is a checkbox, so it has no text, and "no text" is the test for an actions
column: without the exception the checkbox was stacked into the actions' corner, measured at
**CLS 0.312** on `/requests`.

**And it is a long page.** `/purchases` at 320px goes from 1,448px to **7,614px**. That is the
trade: down a page you can read, rather than sideways through one you cannot. If it becomes too much,
the alternative already measured is folding the trailing fields behind a per-row disclosure, which
was 37% shorter — see `docs/mockups/table-stacking.html`.

<a id="table-rows-are-one-line"></a>
**A table row is one line — while it is still a table.** `.data-table td` is `nowrap`. A wide table
can have short rows or fit the screen, not both. Carbon, Material, Stripe and Linear are each
observed picking the short row and scrolling sideways; "every system that ships data tables" was a
claim I had no way to make. A table is read *down* a
column, and a ragged row height breaks that; a sideways scroll is a deliberate act you take once.
**WCAG 1.4.10 Reflow exempts data tables** from the no-sideways-scroll rule for this reason, and a
table sits in a focusable `.table-scroll` region. Measured: `/distributions` went **1,339px tall with
three row heights to 943px with one**, `/purchases` 1,111 to 783.

None of that holds once the container is too narrow to hold columns at all — see
[a narrow table stops being a table](#a-narrow-table-stops-being-a-table). Below 640px of card the
`nowrap`, the width caps and the ellipsis are all switched off, because every one of them exists to
keep *columns* in order and there are no columns left.

`td` only — measured, adding `th` changes nothing, because these columns are sized by their content
rather than their headings, and leaving a heading free to wrap stops a long one widening a column
by itself.

Three classes go with it, and each exists because the rule alone is not enough:

- **`.wrap`** — the escape hatch, for a cell holding a *list* or a paragraph rather than a value.
  `/item_categories` renders a `<ul>` of item links in a cell, and a list on one line is unusable.
  Without the hatch the next person meets the rule as an obstacle and reaches for an inline style.
- **`.name`** — a **18rem** cap on a column holding a name. `nowrap` alone hands the layout to
  whoever typed the longest value: one 72-character partner name took that column from 263px to
  **493px** and dropped the columns visible without scrolling from **8 to 6**, the first to go being
  Total value. The cap is **measured, not chosen** — the longest values in the database are a
  32-character partner and a 36-character item, about 263px, so it is inert on everything that
  exists today and engages only on outliers. It is a *width*, not a character count: in
  proportional type "Illinois" and "Warehouse" are both nine characters and 12px apart.
- **`.pin-col`** — the column that says which row you are on, pinned with `position: sticky` so a
  sideways scroll does not cost you it. Without it the partner cell sits at **−542px** once
  `/distributions` is scrolled right. Excel, AG Grid and Carbon all pin the identifying column.
  `background-color: inherit`, so the cell keeps whatever the row is doing — hover, the highlight on
  a just-created record, zebra striping — instead of showing a white stripe through it.

Anything clipped by `.name` or `.notes` is revealed by `clipped_text_controller` on hover and
focus, so capping costs the reader nothing. **The ellipsis is the affordance — the cursor does not
change.** `cursor: help` was tried and removed: `help` means "there is an explanation of this", and
a name whose end is cut off is not a thing needing explanation but a thing needing reading. It put
a question mark under the pointer over a partner's name. Carbon, Ant Design and AG Grid all leave
the cursor alone on truncated text.

A clipped cell takes focus, so it gets the app's ring — keyed on `td[data-clipped]`, **not** on a
column class. While that selector said `.notes`, a capped `.name` cell was focusable with the
browser's default `1px` black outline instead of the brand ring, which is the same failure as
scoping the controller by class and is worth checking for together. That controller keys on **any** cell that overflows,
not on a list of column classes: `scrollWidth > clientWidth` *is* the property, since a wrapping
cell grows downwards and an uncapped `nowrap` cell grows sideways. It was scoped to `.notes` at
first, which meant capping a second kind of column silently produced text nobody could read.

<a id="long-text-in-a-table"></a>
**Free text in a column gets `.notes`.** A comment, a note, a reason, an address — anything a
person types with no length limit. The cell sets the row height to whatever was typed, and a
table's whole value is that rows are comparable at a glance: `/purchases` measured rows of
**145–245px** against a normal 45px, fourteen of them making a **2,711px** table. With `.notes`
that table is **1,111px** and the rows are one height.

Every design system says the same. Carbon: truncate, full value on the detail page. Material,
Salesforce (`slds-truncate`), Atlassian, Stripe, Linear and GitHub all clip to one line; Polaris
and Notion allow two. Nobody lets the cell grow. Two lines was the near miss here — it gives the
column two row heights, which is the original problem in miniature.

Three things about it:

- **The text is not lost, and that is what makes clipping safe.** CSS clipping leaves the whole
  string in the DOM, so a screen reader reads all of it, and every row carrying one has a **View**
  action to a page that shows it in full.
<a id="clipped-cell-bubble"></a>
- **A clipped cell reveals its text on hover and focus**, from `clipped_text_controller`. This is
  the second half of the pattern and the systems ship both: Carbon has a documented tooltip for
  truncated table text, Ant Design pairs `ellipsis` with a Tooltip, AG Grid has `tooltipField`.
  Four things about ours:
  - **Only where the text is actually clipped**, from `scrollWidth > clientWidth` per cell. A
    tooltip repeating text you can already read is noise, and only clipped cells take a
    `tabindex`, so a table of short comments adds no tab stops — `/adjustments` has 42 notes cells
    and 0 of either.
  - **And only text you can see.** `sr-only` content does not count, because a string that is
    visually hidden was never on screen to be truncated. The measurement used `textContent`, which
    includes it, so any cell whose only text was a screen-reader label qualified: on
    `/items/inventory` at 320px, **55 cells marked clipped and 50 of them holding nothing but
    "Show storage locations for …"** — fifty tab stops, each raising a bubble that repeated a
    deliberately hidden string, over a cell showing a chevron. Exactly the tab-stop-per-row the
    rule above exists to prevent, arrived at from the other side. Pinned by
    `item_system_spec.rb`, "does not turn the disclosure's own cell into a tab stop".
  - **The bubble is `aria-hidden` and the cell gets no `aria-describedby`.** The whole string is
    already in the DOM and has already been read; describing the cell with a copy of its own text
    would announce it twice, which is the main fault of `title` and no better for being ours.
  - **WCAG 1.4.13**: dismissible with Escape, hoverable — you can move onto the bubble to read or
    select it — and persistent. A `title` is none of those and shows nothing on keyboard focus,
    which is why this is a controller. Touch has no hover; the detail page is the answer there.

  **Not a general tooltip component.** It reveals text that is present and clipped. A control that
  needs a *name* gets a visible label or an `aria-label`, and where it is icon-only it also gets
  `data-tooltip` and [`tooltip_controller`](#tooltips) — a separate controller sharing this bubble,
  because "show me the text I cannot fit" and "tell me what this button does" are different jobs
  with the same appearance.
- **Not where the row leads nowhere.** `partners/requests/_history` and the partner dashboard have
  no detail page, so a clipped comment would be unreadable rather than one click away. Those use a
  `<details>` disclosure — bounded when collapsed, full text in place, keyboard reachable. That is
  the test: **is the full text one click away? clip. Is it not? disclose.**
- **Not for a cell of links.** `item_categories` lists its items as a `<ul>` of anchors; clipping
  would leave focusable links invisible. A long list of links needs a count or a "+N more", which
  is not built.

**`max-width` is load-bearing at 16rem.** `nowrap` makes the column *demand* its max-width rather
than shrink by wrapping, so this one number sets how wide every table carrying a `.notes` column
gets. At 22rem the purchases table grew from 1,061 to 1,298px, crossed its scroll region, and
started the whole document swiping sideways at 1440 — which it had not done before.

### Empty states

**Portable — never render bare empty collection chrome** (an empty table with headers and
nothing else). **Portable — distinguish the actual causes of emptiness and message each
deliberately**: nothing exists yet (offer to create), a filter matched nothing (offer to clear
it), versus genuinely nothing to do (offer reassurance, not an action) — one generic "no results"
message conflates three situations that call for three different next steps. **Local — this
default's three flavors:**

| `kind:` | Means | Offers |
| --- | --- | --- |
| `:cold_start` | Nothing exists yet | The create action |
| `:no_results` | A filter matched nothing | Clearing the filter |
| `:all_clear` | Genuinely nothing to do | Reassurance |

**Portable — an empty state's own call-to-action should be suppressed when an equivalent one
is already visible elsewhere on screen** (a card's own footer button, say) — two controls doing
the identical job is clutter, not redundant safety. Eighteen of them offer
none, and that is right in two situations: a nested list on a detail page where creating happens
elsewhere, and a card whose footer already carries the button — the line item card's state sits
60px above **Add another item**, and two buttons doing one job is what the tab-actions pass
removed.

**Portable — audit for a missing empty state based on whether the collection can actually be
empty, not by assuming every list needs one** — a nested list scoped to a record that's validated
to always have at least one item genuinely doesn't need empty-state handling, and building it
anyway is speculative code for a state that can't occur. A
sweep of `app/views` for a `<tbody>` driven by a `.each` with no empty state found sixteen; nine
were reachable-empty and were built, and the other seven show the line items of a *saved* record
whose model validates it has at least one. Those are listed in [todo.md](../../docs/todo.md) so the next
sweep does not rediscover them.

```erb
<%= render "shared/essentials/empty_state", kind: :no_results,
      title: "No donations found",
      body: "Nothing matched these filters.",
      action: capture { clear_filter_button } %>
```

`essentials_filtered?` decides between the first two. It reads `params` directly rather than
the controller's `filter_params`, because only about half the controllers define that — a
view calling it is one un-filtered controller away from a `NameError`, which is exactly how
the audits index started returning 500s.

### Tabs

**Portable — the ARIA tablist pattern's full keyboard contract: roving tabindex (only the
selected tab is a normal tab stop; arrow keys move selection within the set), Home/End jump to
the first/last tab, and selection state plus panel association are both wired programmatically**
— implementing only the visual look without this keyboard behavior produces something that
merely resembles a tablist rather than behaving like one. **Local:**

```erb
<%= render "shared/essentials/tabs", tabs: [{id: "open", label: "Open"}, {id: "closed", label: "Closed"}] %>
```

<a id="pagination"></a>
### Pagination

**Portable — an unbounded, growing collection gets pagination; a table whose row count grows
with use and has no pager is a page that gets longer forever.** This is the same bounded/unbounded
distinction already established under [reports don't paginate](#reports-do-not-paginate) — an
index/ledger is the unbounded case that needs it.

Go through the helper, never the partial directly:

```erb
<%= render "shared/essentials/card", padded: false,
      footer: essentials_pagination_footer(@paginated_donations) do %>
```

**Portable — a pagination/count strip renders for every non-empty collection, including one
that fits on a single page** — the count itself is valuable information independent of whether
paging controls are needed, and a component whose shape changes based on how much data happens to
be in it is a component with no fixed, predictable shape. The helper returns `nil` only when the
collection is empty, so an empty state is not followed by a strip reading "0 of 0".

Call sites used to do `capture { concat(render(...)) }` and let the card test the result for
blankness; that worked in production and failed in development, where
`annotate_rendered_view_with_filenames` puts an HTML comment in the buffer and a "blank"
capture is never blank. Nine pages carried an empty bordered strip under the table.

The pager draws no chrome of its own — the card footer supplies `border-t border-slate-200
px-5 py-3`. It used to draw both, which put the pager between two hairlines twelve pixels
apart on every page that used the footer slot. A table that is *not* the card's last child —
one tab panel of five, say — supplies that chrome itself:

```erb
<% if (pager = essentials_pagination_footer(items)) %>
  <div class="border-t border-slate-200 px-5 py-3"><%= pager %></div>
<% end %>
```

Kaminari's own partials in `app/views/kaminari/` supply the `<nav aria-label="Pagination">`
landmark and the `.pagination-link` styling; the current page is marked with
`aria-current="page"` and styled off that attribute, so the two cannot disagree. The
truncation gap is a `<span>`, not a link to `#`. Every page link carries
`data-turbo-frame="_self"`, so paging updates the results frame instead of doing a whole-page
visit and throwing away the scroll position.

#### The label states the range, not the page

**Portable — state the actual range and total ("showing 31–45 of 272"), never just a page
number ("page 3 of 19").** A page number is a proxy whose meaning changes with page size and
answers a different question than the one worth answering — how big the actual result set is,
which is exactly the question a filter above it raises.

The range and the total are `font-medium text-slate-900` inside `text-sm text-slate-600`, so
the numbers carry the emphasis and the words around them recede. The noun comes from Kaminari's
`entry_name`, lowercased word by word — a word with an internal capital keeps it, so a future
`/admin/ndbn_members` reads "NDBN members" and not "ndbn members".

#### The control set does not change width

**Portable — a control set a user interacts with repeatedly (paging forward/back) should keep a
stable width/layout across every state, including its disabled/inactive states** — omitting a
control entirely when it would lead nowhere (rather than rendering it disabled) changes the whole
row's width and layout, moving every other target out from under a hand that's about to click the
same spot again.

`« First` and `Last »` are the exception: on a table that fits on one page they do not name
anything, so they are not drawn. On a longer table they are, disabled at the ends. Keeping them
at all is deliberate — jumping to the oldest record is a real task on the audit and event
tables, and a page number that moves as the result set changes is a worse target than a button
that does not.

**Portable — an unavailable link-shaped control is marked `aria-disabled` on a
non-interactive element, never left as a disabled-looking-but-still-functional anchor** — a link
element has no real disabled state; leaving it as an `<a>` means it stays focusable and
functional regardless of how it's styled. Hang the visual styling off the same attribute that
marks the state, so markup and appearance can never disagree:

```css
.pagination-link[aria-disabled="true"] { opacity: 0.6; cursor: not-allowed; }
```

That measures **2.88:1** against white where a live link is 7.56:1 — plainly inactive, still
legible. WCAG 1.4.3 exempts an inactive control from the 4.5:1 minimum, but being invisible is
not the goal; `slate-300` was tried first and is 1.48:1.

Kaminari's `Paginator#render` evaluates its template only when there is more than one page, and
returns `nil` otherwise so the call site can supply fall-back HTML. That is the hook the
single-page control set uses — it is written out in `_pagination.html.erb` rather than coming
from `app/views/kaminari/`.

#### Page size: three bands

**Portable — page size (rows per page) should be chosen from the actual measured row height for
that specific content, not applied as one global default everywhere.** Rows of very different
heights (a dense short row vs. one that wraps to several lines) produce wildly different total
page lengths at the same row count. Measured at
1440×900 in this app, a row on `/users` is 45px and a row on `/purchases` is 205px — a 4.5×
spread. `Pagination` (`app/models/pagination.rb`) names three bands, and an index states
which one it is:

| Band | Rows | Row height | Full page | For |
| --- | --- | --- | --- | --- |
| `Pagination::TALL` | 15 | 121–205px | 1,815–3,068px | rows that wrap: line items, addresses, multi-line summaries |
| `Pagination::MEDIUM` | 25 | 65–85px | 1,625–2,125px | the ordinary case: short cells that may wrap to two lines |
| `Pagination::COMPACT` | 50 | 45–53px | 2,250–2,650px | dense rows: a few short cells, no wrapping |

```ruby
@paginated_purchases = @purchases.page(params[:page]).per(Pagination::TALL)
```

Every band lands a full page between **1.8 and 3.4 screens** — the range where scrolling still
feels like reading one page rather than paging by hand. Pick the band by measuring the row,
not by guessing: `/broadcast_announcements` looks dense and is 85px, because the message body
wraps, and 50 of those is 4.7 screens.

**Portable — state a configuration value explicitly even where it happens to match the
framework's own default.** An unstated value that happens to coincide with a default is
indistinguishable from an oversight, and silently breaks the moment the framework's default
changes out from under it — explicit is a real decision that survives that change; implicit is
an accident.

**Portable — pagination scope and export scope are different concerns and must be kept in
genuinely separate variables/queries, never sharing the same paginated collection** — otherwise an
"export" action silently and non-obviously means "export only the current page," which is a data
loss bug hiding behind a feature that appears to work correctly in every manual test that doesn't
specifically check row counts.

### Charts

**Portable — a chart is never the only representation of its data; the table it summarizes
belongs on the same page** — a chart is not readable by a screen reader, not printable in color
reliably, and not scannable for an exact value the way a table cell is. This is the same
[chart-answers-one-question](#a-chart-answers-one-question) principle from Row actions, restated
as the section-level rule it actually is. **Local:** Highcharts, through `shared/_highcharts`.

## App shell

Three layouts. All of them load `tailwind.css` and nothing else.

**Reading note.** The two shell-specific subsections below (Bank shell, Partner shell) are almost
entirely Local — they describe Human Essentials' own navigation, its own 36 destinations, its own
audience split. That's expected: an app shell is *supposed* to encode this app's specific
information architecture, and there's no generic substitute for "figure out your own app's
navigation." Sidebar rules, below, is more evenly split — it's genuinely two things at once: a set
of consistency disciplines that hold for any nav rail, and this app's specific numbers and classes
expressing them.

### Sidebar rules

Four rules, and the first three exist because breaking any one of them was reported as
"the nav looks busy".

1. **Portable — icons mark exactly one level of the hierarchy, consistently, never more than
   one.** Mixing icon and no-icon within the same level, or using icons at two different levels,
   gives the eye multiple columns of glyphs and stops any of them meaning anything. **Local — this
   default:** the top level (a standalone rail item, a group header, a pinned item) gets an icon;
   anything nested inside a group is indented instead. `NavItem` takes an optional `icon:` for
   this; sub-items omit it.
2. **Portable — a convention reserved for static labels (e.g. all-caps) shouldn't be applied to
   something that's actually interactive**, because it changes what the visual convention means
   elsewhere. **Local — this default:** group headers here are buttons the same size as the
   destinations beneath them, so they use sentence case rather than the uppercase-static-label
   convention — uppercase removes the word shape a rail is scanned by, and these headers aren't
   static labels.
3. **Portable — one glyph, one meaning, across the entire app**, not just within one screen. A
   symbol used for one thing in the nav can't be reused for something else in a toolbar. **Local —
   this default:** a circled question mark means "needs your attention" on a status, so it can't
   also mean "help"; the user guide and in-app help use two different glyphs for exactly this
   reason.
4. **Portable — a navigational group has a practical size limit before it stops being a group and
   becomes a menu inside a menu**, at which point it wants its own landing page instead. **Local —
   this default's number:** about seven items. A group here held fifteen and became its own hub
   page for exactly this reason — pick your own threshold, but have one.
5. **Portable — visual weight should track structural depth, not behavior.** Whether an item
   expands or navigates directly is a different axis from how deep it sits in the hierarchy, and
   conflating the two reads as a broken hierarchy. **Local — this default:** every top-level item
   gets one weight regardless of whether it expands; every nested item gets a lighter one. A
   chevron signals "this opens"; type weight signals depth — the two signals stay independent.

Groups collapse and the one containing the current page opens on load.

Rule 5 was added after three top-level destinations were found sitting at the same visual weight
as nested children, at the same indent as genuine parent items — a top-level destination read as
a child that had lost its parent. GitHub, Linear, Notion, Jira, Stripe and Vercel are each
observed marking disclosure by an affordance and hierarchy by type, corroborating the fix rather
than motivating it — the defect (destinations at one indent, some children and some not) is what
actually decided it.

**Portable — order a nav by frequency of use: the most-visited destination first, then working
groups by what they act on, then read-only/reporting views of that same work, then account-level
items last.** Stripe, Shopify, Xero and QuickBooks are each observed ordering a rail this way; the
underlying reason — you consult a report about your own work less often than you do the work
itself — holds independent of what any of them do. **Local — this default's order:** Dashboard
first, then the working groups, then Reports, then the account item pinned at the bottom.

**Portable — treat a section as a meaningful grouping with its own consistent internal spacing,
not as whichever leaves happen to sit next to each other.** Two unrelated single-item "sections"
sharing one list's inner spacing will visually cluster as if they were one group. **Local — this
default's values:**

| | Gap |
| --- | --- |
| Between top-level entries | 16px |
| Group header to its first item | 4px |
| Between items in a group | 2px |

**Local — the bottom strip.** The rail's pinned item and the page footer share a fixed height and
a full-bleed top border, so their rules meet and run into the rail's own border as one continuous
line — a shared baseline grid across two elements that carry different type sizes on purpose (a
destination vs. a colophon).

### Bank shell — `layouts/essentials_app.html.erb`

Fixed sidebar at `lg`, off-canvas drawer below it, sticky top bar, `<main id="main-content">`.
`data-controller="shell turbo dialog"` sits on the wrapper: the drawer, the account menu and
the collapsible nav groups are all `shell`, and `dialog` is there so any page can open a
`<dialog>` without scoping its own controller.

Navigation is built in `EssentialsNavHelper`, not written into the markup. Two flat
destinations — **Dashboard** and **My organization** — then four collapsible groups:

| Group | Contains |
| --- | --- |
| Operations | Donations, purchases, requests, distributions, pick ups & deliveries |
| Inventory | Items & inventory, kits, storage locations, transfers, inventory adjustments, inventory audit, barcode items |
| Network | Partner agencies, partner announcements, donation sites, product drives, product drive participants, manufacturers, vendors |
| Reporting | The fifteen reports, named `Subject — cut` so they sort together |

Groups collapse because there are 36 destinations in the sidebar — 34 inside the groups, plus
the two flat ones. A flat rail works up to a dozen or so; past that it becomes a wall of text
you scan rather than read. A group is open when the current page is inside it, so nobody has to
hunt for where they already are.

The information architecture is unchanged from the AdminLTE sidebar — this migration was not
the place to re-plan the app — with one exception: the "New X" items were dropped. Every one
of them duplicated the primary action already sitting at the top right of the index page it
pointed at.

### Partner shell — `layouts/essentials_partner.html.erb`

Same construction, a much shorter list: Dashboard, my profile, essentials requests,
distributions, and — when the partner is set up for them — families and children. Partners see
their own organization's name in the top bar, never the bank's internal navigation.

### Auth shell — `layouts/essentials_auth.html.erb`

Split: brand panel on the left at `lg`, form column on the right, single centered column below
that. Used by every Devise view and the account request flow, wired in `config/application.rb`.

**Portable — a skip link exists to skip something real.** No skip link here, deliberately: there
is no repeated navigation block ahead of the content to skip past, and a skip link that jumps two
elements forward is noise in the tab order rather than the accessibility aid it's meant to be.

## Key patterns

### Turbo is opt-in per action

**Portable — a partial-update/AJAX-interception mechanism should be opt-in per action, not
applied globally by default.** A blanket default makes every action's actual behavior implicit
and hard to predict; opting in explicitly where partial updates genuinely help keeps the default
(a normal full navigation) predictable everywhere else. **Local:**

### Stimulus first

**Portable — standardize on one JS approach for new code, and bring third-party widgets into
that approach (wrapping them, adding what they're missing) rather than mixing paradigms
call-site by call-site.** A codebase with two JS idioms in active use costs every future
contributor the tax of learning both and guessing which one a given piece of code follows.
**Local — this default's controllers:**

| Controller | Does |
| --- | --- |
| `shell` | Drawer, account menu, collapsible nav groups, Escape handling |
| `dialog` | Opens/closes any `<dialog>` by id; backdrop click; focus restore |
| `tabs` | Roving tabindex, arrow/Home/End |
| `disclosure`, `expandable`, `accordion` | Show/hide with `aria-expanded` |
| `confirmation` | Pre-check, then a confirmation `<dialog>` before submitting |
| `form_input` | Add/remove repeated fieldsets |
| `date_range` | Keeps the date filter's hidden `filters[date_range]` string in step |
| `auto_submit` | Applies a filter bar on change; announces the result, keeps the export link current |
| `filter_summary` | The chips and count beside a collapsed filter bar |
| `highchart`, `select2` | Wrappers around the two remaining third-party widgets |

Third-party widgets get accessible names added on top: FullCalendar's toolbar buttons ship
with none. Litepicker used to need the same treatment for its month buttons; it was replaced
by the date range picker above and its two CDN pins are gone.

### Multi-tenancy is visible

**Portable — in any multi-tenant application, the current tenant context is visibly displayed on
every screen, always, not just where it happens to be convenient.** This is not decoration: a
user who works across more than one tenant can act on a screen with no visible tenant context
believing they're in a different one than they actually are — a real, costly mistake class that
constant visible context prevents structurally rather than relying on the user to remember. **Local:**
the organization's name is in the top bar on every bank page, and the partner's name on every
partner page.

### Print

`distributions/print` and the picklists are print targets. They render on the app shell and
rely on the browser's print stylesheet; there is no separate print layout.

## Build

**Reading note.** Entirely Local — per `docs/portability/design-md-tagging.md`'s tagging pass,
0% Portable. This section is Human Essentials' specific Rails/Tailwind/Propshaft toolchain and its
gotchas, not a set of rules with a portable shape underneath. Kept here as reference for anyone
adopting or adapting this exact toolchain; a different stack needs its own equivalent build notes,
not a genericized version of these.

Tailwind v4.3.3 through the **`tailwindcss-rails`** gem — the standalone CLI, no Node, no
`package.json`. This app has no Node in its deploy path, and `docs/code_standards.md` is
explicit that new dependencies need strong justification, so the alternative (`cssbundling-rails`
plus npm) would have meant adding a runtime to production to produce identical CSS.

```
app/assets/tailwind/application.css   → entry point: @import, @theme, @layer
app/assets/builds/tailwind.css        → compiled output, served by the layouts
```

```bash
bin/rails tailwindcss:build     # compile once
bin/rails tailwindcss:watch     # compile on change
bin/start                       # server + job worker + CSS watcher (Procfile.dev)
```

Notes that will bite you otherwise:

- **`@source` globs are required.** Rails puts markup outside the CSS tree, so Tailwind's
  automatic source detection cannot find `app/views`, `app/helpers` or `app/javascript`.
  A class only used in a file outside those globs will not be generated.
- **The pipeline is Propshaft** (ADR 0012). It compiles nothing: no directives, no ERB assets,
  no Sass, no minification. It digests filenames and rewrites `url()` in CSS, and there is no
  precompile list — everything on the load path is served.
- **`app/assets/tailwind` is excluded from the load path** via `config.assets.excluded_paths`,
  so the uncompiled entry point can never resolve as `application.css`.
- **Do not precompile in development or test.** Propshaft serves from the load path in both, so
  `assets:precompile` *freezes* assets behind `public/assets/.manifest.json` until that file is
  deleted. This is the opposite of the Sprockets trap it replaced.
- **`assets:clobber` deletes the Tailwind build**, because `tailwindcss-rails` enhances the task.
  Always follow it with `tailwindcss:build`, or every page 500s on a missing `tailwind.css`.
- Initializers do not hot-reload. Changing `config/initializers/simple_form_essentials.rb`
  needs a real server restart, not a page refresh.

<a id="citing-another-system"></a>
## Citing another system

**Portable, entirely — 100% per this document's own tagging pass, and it reads that way already.**
This whole section is citation methodology with no Human Essentials content in it; the specific
failure example (Carbon/Material/GitHub/Gmail) is illustration, not the point. Applies directly to
this repo's own field notes in `docs/portability/` and to anyone else writing a spec that argues
from industry precedent.

Half the decisions in this document are argued partly from what other design systems do. That
argument is worth making and it is easy to make badly, so here is the standard it has to meet.

**The failure it exists to stop.** This document once justified a choice with *"three of the four
keep it in the toolbar"*, naming Carbon, Material, GitHub and Gmail — and only Carbon did the thing
in question. The other three were counted as agreeing by describing them all as *"keeping it in the
toolbar"*, which is true of the **category** and false of the **specific behavior**. It took one
question from a reader to fall over. `python3 bin/design/citation-audit.py` then found **32 more
claims in the same form**.

Four rules, in the order they bite:

1. **Name the artifact, or say you are describing an interface.** A design system that publishes a
   component gives you something falsifiable — Carbon's `OverflowMenu`, Salesforce's `slds-truncate`,
   Ant Design's `<Table sticky />`, GOV.UK's *"Conditionally revealing a question"*. A product that
   ships no component gives you an observation, and it should say **observed**. Slack does not
   publish a rule about avatar menus; describing seven interfaces is not the same as citing seven
   systems, and the writing must not blur them.

2. **Check each system against the specific behavior, not the category.** "They all keep it in the
   toolbar" and "they all take the filters away" are different claims about the same four products,
   and the first was true while the second was not. When a list is doing work in a sentence, the
   question to ask of every name on it is *what does this one do with exactly this?*

3. **A number belongs to whoever measured it.** Every figure in this document about *this app* was
   measured in the session it was written. Figures attributed to someone else's product are
   **recalled** unless you say otherwise, and they should be marked as such — one entry credited
   Apple and Material with the same touch target when Apple specifies 44pt and Material 48dp.
   Never present a number of ours as theirs: the 28px row action came from our own kebab trigger.

4. **Avoid the absolute unless you have checked every case.** "All", "none", "nobody", "not one",
   "identically" invite exactly one counter-example. *"I have found no system that does X"* says the
   same useful thing and is true.

**And the citation is rarely what decides anything.** Nearly every decision here also has a
measurement of this app behind it — 54px of jump, 818px of scrolling, 0.658 of layout shift. That is
the argument; the citation is corroboration. Where the two were separated during the audit, the
measurement always survived and the citation was the part that needed softening.

`python3 bin/design/citation-audit.py --check` fails if the number of claims in the riskiest form
goes up. It cannot tell whether a claim is *true* — nothing here can open another product — but it
can stop the count growing while nobody is looking.

## Building or changing a page

**This checklist is almost entirely Portable in shape** — reuse existing definitions rather than
duplicating them, correct heading structure, one consistent case convention, table captions,
deliberate empty states, named controls, color paired with a word, state-changing controls as
real buttons, and testing with something that actually loads JavaScript rather than only a
request-level test — regardless of which specific component/helper/script a given project uses to
enforce each one. **Local:** the specific partials, scripts and commands named below.

1. Start from existing shared components (page header, card, table, empty state, pagination) —
   reach for the existing definition before writing markup that duplicates one.
2. One `h1` per page; consistent, non-skipping heading levels below it.
3. One consistent case convention, applied to every string.
4. Every table gets a caption; give columns that need it a semantic treatment for their content
   type (numeric, date, etc.).
5. Pick an empty state deliberately, distinguishing why the collection is empty.
6. Name every control — a control with no visible label needs a real accessible name.
7. Color is never the only signal — pair it with a word.
8. A control that changes state is a real button, never a link.
9. **Run an automated audit against the actual rendered page** — heading skips, unnamed controls,
   duplicate landmarks and leftover legacy classes are exactly the class of defect a spec that
   only checks response codes or DOM presence passes straight over. **Local:**
   `pw bin/design/audit.js /your/path`.
10. **Run tests that actually load JavaScript for whatever you touched, not just request-level
    tests.** A request spec never loads a browser and will not notice a page that renders
    successfully but cannot actually be used — malformed markup a real browser reparses
    differently, a script toggling a class that no longer exists, a form whose fields ended up
    outside it. All three classes of defect were, in this project's own migration, visible only to
    browser-driven tests.

### When the system does not cover it

**Portable — when a decision isn't covered by the existing spec, research what's established
elsewhere, keep the result consistent with your own tokens, and write down what was decided and
why in a running decision log separate from the settled system itself** — the settled document and
the decision log answer different questions (what's true now, vs. why it became true), and a
decision that turns out to generalize gets promoted from the log into the settled document.
**Local:**

Record the change itself in [`docs/changelog.md`](../../docs/changelog.md) in the same commit — a third,
distinct question again (when it arrived, what to blame), also worth asking separately.

### A summary belongs on the page that holds the data

**Portable — don't build a separate page whose only job is summarizing another page's data.**
One page, one set of filters, driving both the summary figures and the detailed table beneath
them together — nobody should have to navigate away from data they're looking at just to see its
total.

Four "summary reports" were removed for this reason. Each had fewer filters than the index it
summarized, no full table, and the same totals — `/distributions` has seven filters and thirteen
columns against the report's one filter and a preview list — and then linked back to the index it
was a copy of. Their figures now sit at the top of the index, driven by the same filters as the
rows.

**Portable — a retired page redirects to its replacement rather than 404ing.** A link to it may
exist somewhere outside your control (a bookmark, an old email, an external reference) that you
have no way to update.

### Cards in a grid

**Portable — a uniform grid of cards needs cards built from a uniform *unit*, not just an
equalized container.** Stretching mismatched content to fill an equal-height container only
equalizes a single row against itself, not the whole grid — cards with wildly different content
volumes need a shared unit of content (one line per entry, say) rather than shared height alone. Six subject cards holding lists of one to four reports ran
143px to 378px, and stretching only ever equalises a row against itself. Fifteen tiles, one per
report, were uniform and pushed everything below the fold. What works is the middle: a card per
subject, `auto-rows-fr` so the grid equalises them, and inside it one line per report plus a
short qualifier.

**Portable — a navigation hub's entries get a short qualifier, not a full descriptive
sentence.** A hub functions as a menu; a full sentence per entry turns scanning a menu into
reading prose, which is a different, slower cognitive task than the hub is meant to support.

**One icon per card, not one per row.** The icon marks the subject. Repeating it down every row
gives the eye a second column of glyphs to skip and marks nothing out. This is not a rule about
grids — it is the general one under [Icon tiles and avatars](#icon-tiles-and-avatars), and it was
written here first, which is most of why the dashboard's announcement cards went on breaking it.

**Portable — a link between two genuinely different pages names its actual destination,
never a generic "see more."** This is the same [link says where it goes](#copy) rule from Copy,
applied specifically to the hub/drill-through case, where a generic label is especially tempting
because the two pages look related.

### Figures in a band

**Portable — the same underlying value can need different presentation depending on its
context: a table cell where a zero is noise (many rows, one is unremarkable) versus a stat band
where the value *is* the content and a blank reads as broken rather than as an actual zero.**
Don't assume one formatting helper is correct everywhere just because it's correct in its
original context. **Local:**

### Building a form page

**Local — this default's form-page skeleton:** every form page renders `page_header` with a
`back:` link, then one `shared/essentials/card`, then fields through `f.input` so the
`:essentials` wrapper owns the label, the spacing and the error message.

- **Portable — passing a raw class override to a form-framework field helper that doesn't
  actually support it silently does nothing** — the field renders styled entirely by whatever the
  wrapper does by default, with no error, which can look like a working customization until
  compared side by side. Use the real extension point the framework actually provides.
- **Portable — a radio or checkbox group is a real fieldset/legend, not a label visually
  followed by options with no structural grouping.** A label with no structural association to
  its group announces the question once and connects it to nothing.
- **Portable — verify structural correctness (every field genuinely inside its form, the submit
  button genuinely inside the form it submits) by actually loading the page and checking DOM
  containment, not by a class-name or markup-pattern audit**, which cannot see this class of
  defect at all:

  ```js
  form.contains(submitButton)                              // must be true
  fieldsOutsideForm(document.querySelector('main form'))   // must be 0
  ```

  Three pages in this app had a submit button *outside* the form holding its fields. They
  worked, because the HTML parser splits malformed markup into two forms and re-associates the
  button — which is exactly why nobody noticed.

**Portable — actually compile every template, don't just lint its tags for well-formedness.**
A linter checking that template tags are syntactically well-formed does not compile the code
inside them — a stray character inside an interpolation can pass linting, pass a type/style
checker that doesn't read templates at all, and pass the full test suite if the specific template
happens not to be exercised by any test's actual data (a partial rendered through a collection
that's empty in every fixture, say) — and still 500 the moment real data reaches it in production.
**Local:** `bin/rails runner bin/design/template-compile-audit.rb`, or the spec
that runs it. `erb_lint` checks that ERB *tags* are well formed and does not compile the Ruby inside
them; `rubocop` does not read templates at all. A stray character in a `<%= %>` therefore passes both
— and passes the suite too if the partial is rendered through `collection:` and the collection is
empty in every spec, because Rails never compiles a partial it does not render. That is exactly how
`icon: "bi-check-circle"None` sat in `distributions/_pickup_day_row` with a green build and a page
that returned 200 until a pick-up existed.

`ruby bin/design/page-audit.rb` checks the mechanical part and exits non-zero on a defect.
It cannot check the two assertions above.

## Backlog

**Reading note.** Entirely Local, and correctly so — this is Human Essentials' own remaining
debt, not a template. A generic design system adopting this document starts with its own empty
backlog, not this one's. Kept as the closing half of the evidence this document's methodology
works: not just a spec, but an honest, dated account of what in it is still unfinished.

Known gaps, in rough priority order:

- **The industry citations are unevenly evidenced, and 32 of them are in the riskiest form.**
  `python3 bin/design/citation-audit.py` classifies every claim in this document and the decision
  log that names two or more systems. Of **97**: 29 **name an artifact** (a component, class or
  documented page — `OverflowMenu`, `slds-truncate`, `<Table sticky />`, "Conditionally revealing a
  question"), which a reader can look up and disagree with; 24 **attribute numbers**; 34 **assert
  unanimity** ("all", "none", "not one", "identically"); 10 are plainly **observational**.

  **All 32 that asserted unanimity across four or more systems have been dealt with**, in the two
  ways available without the products in front of you:

  - **15 rewritten in this document**, which is normative and should say what is true now. Where a
    system publishes something, it is named — Carbon's `Button` with `hasIconOnly`, Primer's
    `IconButton`, Salesforce's `lightning-button-icon`, the ARIA APG's "Breadcrumb". Where it does
    not, the claim now says **observed** and the decision leans on the measurement of this app that
    was doing the real work anyway.
  - **17 annotated in the decision log**, not rewritten. That log records what was reasoned at the
    time; editing it to look better reasoned than it was is the same fault one level up. Each
    carries a dated correction line instead.

  Two entries still flag and both are the tool's limit rather than a fault: an absolute about *this
  app* sitting within 90 characters of a system's name. "Every tab's controller goes in `active_on`"
  is measured and belongs absolute.

  The standard going forward: **name the component, or say what you observed** — and when systems
  are cited as agreeing, check what each does with the specific thing, not with the category it
  belongs to.

<a id="the-flake-was-a-bug"></a>
- **~~A pre-existing order-dependent spec failure.~~ It was an application bug, now fixed.**
  `admin/organizations_requests_spec` failed at some seeds and passed at others, and I called it a
  flake twice. `rspec --bisect` at seed **29928** reduced 1,690 non-failing examples to **31** in
  32 minutes, all of them storage-location specs — and the cause was
  `Admin::OrganizationsController#show` asking for
  `StorageLocation.find_by(id: @organization.storage_locations)`: the whole **association** as the
  id, which builds `WHERE id IN (SELECT id FROM storage_locations WHERE organization_id = ?)` and
  returns whichever row the database hands back first. The admin organization page was showing an
  **arbitrary** storage location as its "Default intake storage location". The bank's own controller
  had always had it right.

  **A spec that fails at some seeds and passes at others is not automatically flaky.** It is what a
  non-deterministic *query* looks like from outside, and the difference is a bisect away. The two
  others named alongside it — `distribution_system_spec:115` and `request_system_spec:119` — do not
  reproduce, and at least one of the runs they failed in was a test database being truncated by a
  second suite I had started concurrently.

- **Review the Brakeman warning on every release.** It currently reports one: Rails 8.0.2.1
  reaches end of support on 2026-10-07 (`Gemfile.lock:539`, weak confidence, unmaintained
  dependency). It is not introduced by the design work — `main` reports the same one — but
  nothing in this repo's routine says who looks at Brakeman or when. Run
  `bundle exec brakeman` as part of the release check, and either clear the warning or record
  why it stands.
- **`Reporting` holds 15 of the sidebar's 34 destinations.** Operations has 5, Inventory 7,
  Network 7. A group with 15 children is a menu inside a menu. The likely fix is a reports
  landing page with one rail entry, which is what most applications of this size do; see the
  note under "App shell" before changing it.

- **`app/views/static/`** (marketing home page, privacy policy) is still on its own
  stylesheet. It is public-facing and standalone, so it was excluded from the migration
  deliberately, but it is now the only part of the app that does not look like the app.
- **Charts are not accessible.** Highcharts output has no text alternative beyond the table
  beside it. A summary sentence per chart would be cheap.
- **No dark mode.** The tokens would support it; nothing has been built.

  **Annotated 2026-09, comparison against a sibling project.** "Nothing has been built" is true
  and was read as "nothing to worry about" — that reading is false under Tailwind v4 specifically.
  A `dark:` utility compiles to a real `@media (prefers-color-scheme: dark)` query unconditionally,
  independent of whether an in-app dark mode exists; a single stray one, added once and forgotten,
  is live for any OS-dark-mode visitor regardless of what this bullet says. See
  [`tokens/README.md`](../../tokens/README.md)'s Color section for the rule and the retheming
  checklist for the check.
- **`shared/_custom_file_input`** duplicates what `:essentials_file` now does through
  `::file-selector-button`. It can probably go.
- **The partner profile forms** are the largest remaining views and still carry a lot of
  bespoke layout that predates the system.
