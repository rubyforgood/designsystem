# Copy and content

The words in an interface are part of the design system. Rule IDs are `COPY-nnn`; see
[how a rule is written](README.md).

Some of these rules are mechanical and an audit checks them on every rendered screen. The rest are
judgment, and no audit can do them: whether a subtitle says anything, whether a sentence describes the
whole control under it. Those have a written procedure in [manual-checks.md](manual-checks.md), and the
chapter says so rather than inventing a check that only looks rigorous.

House style is a decision, and the rules that carry one are slots: the principle is required, the
choice is yours. The case convention (sentence case or another) is in
[Foundations](foundations.md#fnd-004--one-case-convention-enforced-on-what-the-reader-sees), because it
is checked against the rendered type.

## Mechanical rules

### COPY-001 · A link says where it goes, on its own

**Rule.** A link's text names its destination or purpose without relying on the sentence around it.
"Click here", "here", "this link", "read more", "more", "details" and "continue" are not link text.
**Why.** A screen reader can list every link on a page, and out of context those say nothing. Link text
that is read in a list has to carry its own meaning. The rule is about links: a heading that is
correctly titled "Details" is not a vague link.
**Verify.**
- audit: `copy-audit.js#vague-link`
**Decide.** Nothing: holds as written. The list of vague phrases is the audit's and can be extended.
**Default.** n/a.
**Refs.** WCAG 2.4.4.
**Status.** Stable.

### COPY-002 · A longer accessible name extends the visible words, never replaces them

**Rule.** Where a link or button's visible label has to stay short, an `aria-label` may extend it, and
it starts from the visible words: `More info` with `aria-label="More info about the August
announcement"`. It never replaces them.
**Why.** Speech-input users activate a control by saying what they see on it. A name that drops the
visible words cannot be spoken, which fails Label in Name. This is the way to satisfy link purpose in a
compact layout without failing it.
**Verify.**
- manual: [compare each aria-label with the visible text](manual-checks.md#copy-002)
**Decide.** Nothing: holds as written.
**Default.** n/a.
**Refs.** WCAG 2.5.3, 2.4.4. See [A11Y-008](accessibility.md#a11y-008--the-accessible-name-contains-the-visible-label).
**Status.** Stable.

### COPY-003 · No instruction depends on seeing the layout

**Rule.** An instruction does not rely on shape, size, position or color to identify what it means: "the
list above", "the button on the right", "the green button". It names the thing.
**Why.** Those fail for anyone who cannot perceive the layout, and they go stale when the layout
reflows at another width. A comparison ("items below their recommended quantity") is not a position
and is fine.
**Verify.**
- audit: `copy-audit.js#sensory-instruction`
**Decide.** Nothing: holds as written.
**Default.** n/a.
**Refs.** WCAG 1.3.3.
**Status.** Stable.

### COPY-004 · No gendered wording where a neutral word exists

**Rule.** Copy uses neutral wording for people ("they", "chair", "workforce") and does not use a
gendered pair or job title as a default ("he/she", "chairman", "manpower").
**Why.** A check stays clean as new copy is added by people who never read this document, which a
convention in prose does not.
**Verify.**
- audit: `copy-audit.js#gendered-wording`
**Decide.** Nothing: holds as written.
**Default.** n/a.
**Refs.** n/a.
**Status.** Stable.

### COPY-005 · No ableist wording

**Rule.** Copy does not use disability terms as insults or intensifiers ("crazy", "insane", "lame",
"sanity check", "falls on deaf ears").
**Why.** The words carry a meaning for the readers they name, and a plain word is always available.
Checking mechanically is what keeps it true as copy is added.
**Verify.**
- audit: `copy-audit.js#ableist-wording`
**Decide.** Nothing: holds as written. A literal use (a product named for a word) is a reviewed
exception.
**Default.** n/a.
**Refs.** n/a.
**Status.** Stable.

### COPY-006 · A house style on "please" is chosen and enforced

**Rule.** The product decides whether interface copy says "please", and the choice is checked. Without
a deliberate choice, copy drifts between the two.
**Why.** Practice, not the particular choice, is what transfers. Many style guides drop "please" from
instructions because it adds length to every one of them; others keep it. A mixed product reads as
written by different people.
**Verify.**
- audit: `copy-audit.js#politeness-filler`
**Decide.** Whether the house style keeps "please".
**Default.** Omit it, and the audit flags it. An adapter whose style keeps it exports
`COPY = { allowPlease: true }`, and the check then does nothing.
**Refs.** n/a.
**Status.** Beta.

### COPY-007 · Emphasis is styled, never typed in capitals

**Rule.** An all-capital word is not used for emphasis. Emphasis is a style, and an acronym is the
exception, kept on an explicit list.
**Why.** Some screen readers spell an all-capital word out letter by letter, and capitals read as
shouting. A real styling mechanism does the same job without either.
**Verify.**
- audit: `copy-audit.js#shouting`
**Decide.** The acronyms your product actually uses.
**Default.** A short generic list (CSV, PDF, URL, ID, FAQ and similar). An adapter adds its own with
`COPY = { acronyms: ["..."] }`.
**Refs.** Related: [FND-004](foundations.md#fnd-004--one-case-convention-enforced-on-what-the-reader-sees).
**Status.** Stable.

## Judgment rules

### COPY-008 · A button label is the verb that will happen

**Rule.** A button's label names what pressing it does: a verb and its object, usually two or three
words ("Invite user", "Import locations"). A create action follows one pattern across the product
(`New <thing>`). A generic acknowledgement ("OK", "Submit") names nothing and is not a label. A form's
own commit and abandon may use the short standard verbs your product has chosen.
**Why.** The label is what a user reads, and what a speech-input user says. A label that names the
wrong action ("Calculate totals" when nothing is calculated on press) is a defect even if it reads well.
**Verify.**
- audit: `copy-audit.js#generic-button-label`
- manual: [read every button against what it does](manual-checks.md#copy-008)
**Decide.** The create-action pattern, and the standard verbs for a form's commit and abandon.
**Default.** `New <thing>` for creating; "Save" and "Cancel" for a form. The audit flags a button
whose whole label is "OK" or "Submit" (a match on the whole label, so "Submit report" passes), and an
adapter adds more with `COPY = { genericButtons: ["..."] }`. Whether a label names the action that
actually happens stays a manual check.
**Refs.** WCAG 2.4.6. See [FND-020](foundations.md#fnd-020--a-generic-form-verb-carries-no-glyph).
**Status.** Beta.

### COPY-009 · A label does not repeat what is already on screen

**Rule.** A label does not restate context a heading or a card title already supplies. Where a longer
form genuinely helps, it belongs in what the button opens, where naming the thing tells the reader
something.
**Why.** The heading and the card are the context a link or button is read in, and repeating them is
redundancy, not extra safety. A five-word label in a card titled "Users" under a page about one
organization spends three of its words saying what the page already said twice.
**Verify.**
- manual: [compare each label with the heading above it](manual-checks.md#copy-009)
**Decide.** Nothing: holds as written.
**Default.** n/a.
**Refs.** WCAG 2.4.4.
**Status.** Beta.

### COPY-010 · One voice, chosen on purpose

**Rule.** The product chooses a voice (who "speaks" and to whom) and uses it everywhere. Mixing "my"
and "your" in one product is the failure. Where a possessive adds nothing, drop it ("Edit profile").
Where it distinguishes one party's figures from another's, keep "your". Where it stands for the
product or its maintainers, name the party or drop it.
**Why.** A reader moves between screens written by different people and should not feel a change of
speaker. The rule that transfers is to decide and apply it; "always second person" is one answer, not
the only one.
**Verify.**
- audit: `copy-audit.js#first-person`
- manual: [count the voices in use](manual-checks.md#copy-010)
**Decide.** The voice, and which kinds of text are allowed another (see COPY-011).
**Default.** Second person, with no first person except where COPY-011 allows it. The audit flags
"my", "we", "our" and a lowercase "us" (so the country code US is not one). A product that chose a
first-person voice exports `COPY = { firstPerson: "allow" }`. Whether a remaining "your" earns its
place is manual.
**Refs.** n/a.
**Status.** Beta.

### COPY-011 · "We" needs a real sender

**Rule.** First-person "we" is used only where the communication has a genuine sender a reader would
expect one from: a letter, correspondence, a legal document stating a commitment, brand copy on a
public page. A notification has no sender and states its news.
**Why.** In an interface, "we" is usually filler in front of the news: "We are contacting you to say
your password has changed" is "Your password has changed" with extra words. The test generalizes, the
list does not: does a reader expect a sender?
**Verify.**
- audit: `copy-audit.js#first-person`
- manual: [classify each use of "we"](manual-checks.md#copy-011)
**Decide.** Which messages are letters rather than notifications.
**Default.** Notifications and interface text have no "we". A welcome message, a legal page and a
marketing page may, and an adapter lists those screens with `COPY = { firstPersonPaths: ["^/welcome"] }`
(regular expressions on the path), so the audit skips them. Rendered screens only: an email is not
visited, so its copy is reviewed by hand.
**Refs.** n/a.
**Status.** Beta.

### COPY-012 · A page title is a phrase, not a question

**Rule.** A page title is a noun or verb phrase naming the page. A question belongs in a prompt that
asks something, not in a title that names a destination. The same feature has one name everywhere.
**Why.** Two shapes for equivalent things produce two names for one thing: a page titled "Need help?"
beside a nav link called "Help". A question is right in a prompt, such as a "Still need help?" card.
**Verify.**
- audit: `copy-audit.js#question-title`
- manual: [list the page titles](manual-checks.md#copy-012)
**Decide.** Nothing: holds as written.
**Default.** The audit flags an `h1` that ends in a question mark. Whether the same feature has one name
in the page and in the navigation is manual.
**Refs.** WCAG 2.4.2, 2.4.6.
**Status.** Beta.

### COPY-013 · Instructional copy describes the whole control under it

**Rule.** A sentence above a control describes all of it, not the part that was on the writer's mind.
It is written after reading the markup it sits over.
**Why.** A description that covers one of several fields in a compound control misleads about the
rest. "Say how many of each item you need", above a row that is both an item chooser and a quantity,
reads as though the items were already chosen.
**Verify.**
- manual: [read each instruction against its form](manual-checks.md#copy-013)
**Decide.** Nothing: holds as written.
**Default.** n/a.
**Refs.** WCAG 3.3.2.
**Status.** Beta.

### COPY-014 · Supporting text says something the title does not

**Rule.** A subtitle or description earns its place by adding what the label does not convey. Read the
title, then the subtitle: if the subtitle told the reader nothing, it is filler. Text does not repeat
what a count or a filter summary on the same page already states.
**Why.** A subtitle that defines its own heading adds a line to read and nothing to know. Two nearby
places saying overlapping things is worse than either alone.
**Verify.**
- manual: [apply the title-then-subtitle test](manual-checks.md#copy-014)
**Decide.** What each kind of page's supporting text is for.
**Default.** An index says what to do here, in a verb-led sentence. A detail page says which record it
is. A new or edit page says what submitting will do.
**Refs.** n/a.
**Status.** Beta.

### COPY-015 · Domain vocabulary is explained where it is used

**Rule.** Where the interface uses a term a new user does not arrive knowing, its in-place explanation
carries both the definition and the action: "Items bundled to go out as one. Allocate a kit to change
how many you have." Cutting it to save a line is not an economy.
**Why.** There is always a next reader who does not know the term, and the explanation is only useful
where they meet it.
**Verify.**
- manual: [list the terms a new user would not know](manual-checks.md#copy-015)
**Decide.** Which terms are domain vocabulary for your readers.
**Default.** n/a.
**Refs.** n/a. The related WCAG criterion for unusual words is Level AAA, a goal rather than a requirement here.
**Status.** Experimental.

### COPY-016 · Every claim about behavior is true of the implementation

**Rule.** A sentence that says what a control does or what a page contains is checked against the code
or the rendered page that does it, at the moment it is written.
**Why.** A plausible claim reads exactly like a true one. "What each of them is allowed to do", on a
page whose table is only a name and an email, reads well and is false. An empty search is not evidence
of absence: a mistyped file path and a missing feature print the same nothing.
**Verify.**
- manual: [open what the sentence describes](manual-checks.md#copy-016)
**Decide.** Nothing: holds as written.
**Default.** n/a.
**Refs.** n/a.
**Status.** Stable.

## Review

### COPY-017 · Copy is reviewed mechanical-first, and a clean run is proven to have looked

**Rule.** Copy review runs the audit first and then the judgment rules above. A clean audit result is
trusted only after a planted violation has been shown to be caught in the same files. Each product and
audience is reviewed on its own, because a second product has a second reader and is easy to leave
unswept.
**Why.** "0 findings" is exactly what an audit that never read the file prints. The audit also tests
itself at start-up with a table of probes (a string, a check, the expected answer), so a regex that has
silently stopped matching fails the run before it reports anything.
**Verify.**
- manual: [plant a violation and run the audit](manual-checks.md#copy-017)
**Decide.** Which products and audiences are separate for review.
**Default.** n/a.
**Refs.** See the `audit-suite` skill.
**Status.** Stable.
