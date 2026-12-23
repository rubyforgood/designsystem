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

### COPY-001 · A link's purpose can be determined from its text and its context

**Rule.** A link's purpose is clear from its text, or from its text together with context that software
can determine: the same sentence, list item or table cell, or an `aria-describedby`. Self-describing
text is preferred. "Click here", "here", "this link", "read more", "more", "details" and "continue" say
nothing on their own, so each needs that context.
**Why.** A screen reader can list every link on a page, and out of context those say nothing. WCAG 2.4.4
accepts link text plus programmatic context, and says to provide self-describing text "whenever
possible"; only the stricter Level AAA criterion (2.4.9) requires the text alone. The rule is about
links: a heading correctly titled "Details" is not a vague link.
**Verify.**
- audit: `copy-audit.js#vague-link`
**Decide.** Which short link texts are acceptable in your product (for example "Learn more" inside a
labeled card).
**Default.** The audit is a heuristic, stricter than WCAG 2.4.4. It flags a link whose whole text is on
its list of vague phrases, unless the link has an `aria-describedby`, or an `aria-label` that is not
itself vague. It cannot see context from the surrounding sentence, so an adapter lists what it accepts
with `COPY = { allowLinks: ["learn more"] }`.
**Refs.** WCAG 2.4.4. The stricter Level AAA criterion is Link Purpose (Link Only).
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

**Rule.** Copy uses neutral wording for people ("they", "chair", "workforce"), and does not use a
gendered pair or job title as a default ("he/she", "his or her", "chairman", "manpower").
**Why.** A check stays clean as new copy is added by people who never read this document, which a
convention in prose does not. Microsoft's style guide gives the same substitutions (chair for
chairman, workforce or staff for manpower, sales representative for salesman) and says not to use
"he/she" or "s/he". It also allows gendered pronouns for a real person who uses them, so the audit
looks for the generic constructions only.
**Verify.**
- audit: `copy-audit.js#gendered-wording`
**Decide.** Nothing: holds as written.
**Default.** The audit's list is those terms plus a few more of the same kind (`man-hours`, `guys`),
which are this system's addition and not from that guide.
**Refs.** Microsoft Writing Style Guide, bias-free communication.
**Status.** Stable.

### COPY-005 · No ableist wording

**Rule.** Copy does not use disability terms as insults or intensifiers ("crazy", "insane", "lame",
"sanity check", "falls on deaf ears").
**Why.** The words carry a meaning for the readers they name, and a plain word is always available.
Published guides support the principle (Microsoft: "Focus on people, not disabilities", and do not use
words that imply pity), but none that I checked names this list, so the list is this system's own.
**Verify.**
- audit: `copy-audit.js#ableist-wording`
**Decide.** Nothing: holds as written. A literal use (a product named for a word) is a reviewed
exception.
**Default.** The word list in the audit, which an adopter can extend.
**Refs.** Microsoft Writing Style Guide, bias-free communication.
**Status.** Beta.
**Evidence.** The Microsoft guide's principle is published: "Focus on people, not disabilities", and avoid words that imply
pity such as "stricken with" or "suffering from". Its page does not list the idioms named here ("sanity check", "falls on
deaf ears" and the like), so the word list is this system's.

### COPY-006 · A house style on "please" is chosen and enforced

**Rule.** The product decides whether interface copy says "please", and the choice is checked. Without
a deliberate choice, copy drifts between the two.
**Why.** The published guides disagree, which is why this is a slot. GOV.UK: "There's usually no need
to say 'please'". Microsoft: avoid it "except in situations where the customer is asked to do something
inconvenient or the application or site is to blame", and its Windows guidelines add that "please" can
make a required action read as optional. Material and Apple are silent. A product that mixes the two
reads as written by different people.
**Verify.**
- audit: `copy-audit.js#politeness-filler`
**Decide.** Whether the house style keeps "please", and whether it keeps Microsoft's exception for an
inconvenient task or the product's own fault.
**Default.** Omit it, and the audit flags it. This is stricter than Microsoft's guide. An adapter whose
style keeps it exports `COPY = { allowPlease: true }`, and the check then does nothing.
**Refs.** GOV.UK style guide, Microsoft Writing Style Guide.
**Status.** Beta.
**Evidence.** Published guides disagree on "please". What would settle it: Nothing: it stays a slot. Revisit if the guides converge.

### COPY-007 · Emphasis is styled, never typed in capitals

**Rule.** An all-capital word is not used for emphasis. Emphasis is a style, and an acronym is the
exception, kept on an explicit list.
**Why.** Capitals read as shouting, and a style does the same job without changing the text. The
screen-reader effect is real but inconsistent. WebAIM: "Screen readers may also misinterpret fully
capitalized words, reading them letter by letter instead of as whole words." Ben Myers found it is
"usually" fine, but VoiceOver read a button labeled "ADD" as the acronym A.D.D., and only after
`text-transform: uppercase` was applied. It varies by screen reader, browser, word and user settings, so
test yours. That is also why CSS capitals count: [FND-004](foundations.md#fnd-004--one-case-convention-enforced-on-what-the-reader-sees)
checks computed `text-transform`, which this check cannot see.
**Verify.**
- audit: `copy-audit.js#shouting`
**Decide.** The acronyms your product actually uses.
**Default.** A short generic list (CSV, PDF, URL, ID, FAQ and similar). An adapter adds its own with
`COPY = { acronyms: ["..."] }`.
**Refs.** WebAIM newsletter, February 2025; Ben Myers, "CSS can influence screenreaders". Related: FND-004.
**Status.** Beta.
**Evidence.** The screen-reader effect is real but inconsistent (WebAIM, one reported case). What would settle it: Measure with the current VoiceOver, NVDA and JAWS.

## Judgment rules

### COPY-008 · A button label is the verb that will happen

**Rule.** A button's label names what pressing it does: a verb and its object, usually two or three
words ("Invite user", "Import locations"). The same action has the same verb everywhere ("Remove", not
"Remove" here and "Delete" there). A label that names no action ("Submit") is not a label. A form's own
commit and abandon may use the short standard verbs your product has chosen.
**Why.** The label is what a user reads, and what a speech-input user says. Apple's guidance is that
"it's almost always best to use a verb" for buttons and links, and Material says to "use verbs in a
consistent manner across the description of an action". A label that names the wrong action
("Calculate totals" when nothing is calculated on press) is a defect even if it reads well. The guides
differ on acknowledgement words: Material lists OK, Done and Got it as standard labels, so that list is
yours to set.
**Verify.**
- audit: `copy-audit.js#generic-button-label`
- manual: [read every button against what it does](manual-checks.md#copy-008)
**Decide.** The create-action pattern, the standard verbs for a form's commit and abandon, and which
acknowledgement labels you accept.
**Default.** The create pattern `New <thing>` is this system's house style, not an industry one. "Save"
and "Cancel" for a form. The audit flags a button whose whole label is "Submit" (so "Submit report"
passes), and an adapter adds more with `COPY = { genericButtons: ["ok"] }`. Whether a label names the
action that actually happens stays manual.
**Refs.** [Atlassian Design System, Button usage](https://atlassian.design/components/button/usage); WCAG 2.4.6. See [FND-020](foundations.md#fnd-020--a-generic-form-verb-carries-no-glyph) and
[FND-021](foundations.md#fnd-021--a-label-that-means-two-things-is-a-labeling-fault).
**Status.** Stable.
**Evidence.** Sources read 2026-12-16. Atlassian: "Use action verbs or phrases to tell the user what will happen next"; "Start with the verb and specify what is being acted on."; "vague and generic labels that make the user read the dialog before taking action" are what it says not to use; "Use consistent language for the button and other text" describing the same action Apple's and Material's guidance, quoted in the Why, was read in an earlier session; those pages are drawn by script, so I could not fetch them to re-check the wording today. The two-or-three-word guide is a rule of thumb, supported only by Atlassian's "Use concise, easy to scan button labels"; the list of generic labels the audit flags is this audit's, not a published one. What would settle it: check that list against more guides.
### COPY-009 · A label does not repeat what is already on screen

**Rule.** A label does not restate context that a heading or a card title already supplies. Where a longer form genuinely helps, it belongs in what the button opens, where naming the thing tells the reader something. A link keeps enough of its own words to be understood from the context WCAG 2.4.4 counts: text in the same paragraph, list item or table cell, not a heading elsewhere on the page.
**Why.** The heading and the card are the context a link or button is read in, and repeating them is
redundancy, not extra safety. A five-word label in a card titled "Users" under a page about one
organization spends three of its words saying what the page already said twice.
**Verify.**
- manual: [compare each label with the heading above it](manual-checks.md#copy-009)
**Decide.** Nothing: holds as written.
**Default.** n/a.
**Refs.** [REI Cedar, Button](https://cedar.rei.com/components/button); [Microsoft, User interface text](https://learn.microsoft.com/en-us/windows/win32/uxguide/text-ui); [WCAG 2.2, programmatically determined link context](https://www.w3.org/TR/WCAG22/#dfn-programmatically-determined-link-context); WCAG 2.4.4.
**Status.** Stable.
**Evidence.** Sources read 2026-12-16. REI Cedar, on button labels: "Never repeat the context of a label when the context is already clear". Microsoft: "eliminate duplicate words and statements, both within and across controls" and "don't be redundant and don't explain the obvious". WCAG 2.2: programmatically determined link context "includes text that is in the same paragraph, list item, or table cell as the link or in a table header cell that is associated with the table cell that contains the link"; a heading above a card counts only if the card is built so that it is in that cell, list item or paragraph, which is why the last sentence of the Rule is there. The sources are style guides, not a study; whether a shorter label reads better is their judgment, which this rule follows.
### COPY-010 · One voice, chosen on purpose

**Rule.** The product chooses a voice (who "speaks" and to whom) and uses it everywhere. Mixing "my"
and "your" on one screen is the failure. Where a possessive adds nothing, drop it ("Favorites", not
"Your Favorites"). Where it distinguishes one party's content from another's, keep it.
**Why.** Material: "Avoid mixing 'me'/'my' with 'you'/'your'", and Apple says to pick a perspective and
not switch. The guides do not agree on which voice. Microsoft and Material default to second person,
and both allow first-person singular where it shows the user's control or ownership: "Remember my
password" in a checkbox, "I agree to the terms", or "My Account" in navigation. Atlassian prefers
"Your projects" over "My projects". A reader moves between screens written by different people and
should not feel a change of speaker.
**Verify.**
- audit: `copy-audit.js#mixed-voice`
- manual: [count the voices in use](manual-checks.md#copy-010)
**Decide.** The voice, and whether first-person singular is allowed in controls.
**Default.** Second person. The audit flags a screen with both "my/me/I" and "you/your". An adapter that
follows Microsoft in allowing "my" inside button, label and legend text exports
`COPY = { myInControls: true }`, and one that chose a first-person voice exports
`COPY = { firstPerson: "allow" }`. Whether a remaining possessive earns its place is manual.
**Refs.** Material Design writing, Microsoft Writing Style Guide (Person), Apple HIG (Writing),
Atlassian language and grammar.
**Status.** Beta.
**Evidence.** Guides disagree on which voice; only "do not mix" is shared. What would settle it: Stays a slot.

### COPY-011 · "We" needs a real sender

**Rule.** First-person plural ("we", "our", "us") is used only where an identifiable party is speaking
or acting: a letter, correspondence, a legal or privacy statement, or a person acting for the reader
("We'll review your appeal"). It is not filler in front of the news.
**Why.** The guides agree on the core and differ on the exceptions. Microsoft: "we" can feel like "a
daunting corporate presence", and "That didn't work. Try again." beats "We weren't able to run the
Solution Checker." Apple says to avoid it altogether, because it may be unclear who "we" is. GOV.UK
allows it only if it is clear which organization is meant. Material allows it where a person acts on
the user's behalf, and Microsoft in privacy and security text. Atlassian goes the other way and
approves "We couldn't load your page", so a product may reasonably decide otherwise.
**Verify.**
- audit: `copy-audit.js#first-person-plural`
- manual: [classify each use of "we"](manual-checks.md#copy-011)
**Decide.** Which messages are letters rather than notifications, and which phrases name a party acting
for the reader.
**Default.** Interface text and notifications have no "we". An adapter lists letter screens with
`COPY = { firstPersonPaths: ["^/welcome"] }` (regular expressions on the path) and acting-party strings
with `COPY = { allowedFirstPerson: ["^We.ll review"] }`. Rendered screens only: an email is not
visited, so its copy is reviewed by hand.
**Refs.** Microsoft Writing Style Guide (Person), Material Design writing, Apple HIG (Writing), GOV.UK
style guide, Atlassian language and grammar.
**Status.** Beta.
**Evidence.** Guides agree on the core and differ on exceptions. What would settle it: Stays a slot.

### COPY-012 · A page title is a phrase, not a question

**Rule.** A page title is a noun or verb phrase naming the page. A question belongs in a prompt that
asks something, not in a title that names a destination. The same feature has one name everywhere.
The exception is a page that asks a single question, where the question is the input's label or
legend and is also the page heading, so a screen reader announces it once.
**Why.** GOV.UK: page titles should "not be questions". Atlassian: "Reconsider using question marks.
Preferably rephrase the heading so it's a statement." Two shapes for equivalent things produce two
names for one thing: a page titled "Need help?" beside a nav link called "Help". GOV.UK's
question-pages pattern allows "Page headings can be questions or statements" and puts the label or
legend in the `h1` of a single-question page for that reason.
**Verify.**
- audit: `copy-audit.js#question-title`
- manual: [list the page titles](manual-checks.md#copy-012)
**Decide.** Nothing: holds as written.
**Default.** The audit flags an `h1` that ends in a question mark, and skips one that is or contains a
`label` or `legend`. Whether the same feature has one name in the page and in the navigation is manual.
**Refs.** GOV.UK style guide and question-pages pattern, Atlassian language and grammar, WCAG 2.4.2,
2.4.6.
**Status.** Stable.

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
**Refs.** [Understanding SC 3.3.2](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions.html); [GOV.UK Design System, Date input](https://design-system.service.gov.uk/components/date-input/); [GOV.SCOT Design System, Question](https://designsystem.gov.scot/components/question); WCAG 3.3.2.
**Status.** Beta.
**Evidence.** Sources read 2026-12-16, and they support the rule only indirectly. Understanding 3.3.2, of a group of controls whose own labels do not say what the group is for: "authors do need to provide an overarching label, legend or instructions", which puts the instruction at the level of the group. The GOV.UK date input example attaches its hint to the `fieldset`, not to one of the three fields, with `aria-describedby`; that is a code example on the page, not a sentence that states this rule. Read again 2026-12-20: GOV.SCOT Design System, Question, on a question with several fields: "If the hint applies to the whole question, put it after the legend element", and "You can use hint text for either the whole question or each individual field." That says a hint has a scope (the whole question or one field) and where the whole-question one goes; it does not say that an instruction above a compound control must describe all of it. No published guide I found says that, so the rule stays Beta. What would settle it: a source that states it, or a reading test on the example in the Why.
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
**Refs.** [Microsoft, User interface text](https://learn.microsoft.com/en-us/windows/win32/uxguide/text-ui).
**Status.** Stable.
**Evidence.** Sources read 2026-12-16. Microsoft: "Supplemental instructions elaborate on the main instruction without simply re-wording it." and "Don't repeat the main instruction with slightly different wording. Instead, omit the supplemental instruction if there is nothing more to add." The same page lists "Eliminate redundant text" among its five things to do, which covers the last sentence of the Rule (a subtitle that repeats a count or summary the page already states). The Rule's one-line test (read the title, then the subtitle) and the Default (what each kind of page's supporting text is for) are this system's, not the source's.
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
**Refs.** [Microsoft, User interface text](https://learn.microsoft.com/en-us/windows/win32/uxguide/text-ui) (supplemental instructions "define terminology"); [Nielsen Norman Group, Technical jargon](https://www.nngroup.com/articles/technical-jargon/); [Adobe Spectrum, Writing for onboarding](https://spectrum.adobe.com/page/writing-for-onboarding); the WCAG criterion on unusual words is Level AAA, a goal rather than a requirement here.
**Status.** Beta.
**Evidence.** Sources read 2026-12-16. Microsoft, of the supplemental instruction: "You can provide more detailed information, provide context, and define terminology." That supports defining a term in the interface, where the reader is. It does not say a definition must carry the action too, or that cutting it is a false economy; those parts of the Rule are this system's own, from one product's review, and WCAG 3.1.3 (Unusual Words) asks only for a mechanism to find a definition and is Level AAA. Read again 2026-12-20: NN/g, Technical jargon: "If the answer is “somewhat or very,” use the term with an in-context explanation.", and "When explaining a jargon term, it isn’t enough to simply provide a textbook definition." and "You must make the term meaningful to their specific situation and context." That supports an in-place explanation, and one tied to the reader's situation (the action half of the Rule is the nearest thing to it). Adobe Spectrum, Writing for onboarding, says to "define upon first reference, then give the name" (read 2026-12-20; the full sentence was not quotable, so this is its short form). Neither says that cutting the explanation to save a line is a false economy, and NN/g also says a term that is not important to readers can be replaced by a plain word, which this Rule does not mention. So the rule stays Beta. What would settle it: a reading test with a new user on the example in the Rule.
### COPY-016 · Every claim about behavior is true of the implementation

**Rule.** A sentence that says what a control does or what a page contains is checked against the code
or the rendered page that does it, at the moment it is written.
**Why.** A plausible claim reads exactly like a true one. "What each of them is allowed to do", on a
page whose table is only a name and an email, reads well and is false. An empty search is not evidence
of absence: a mistyped file path and a missing feature print the same nothing.
**Verify.**
- manual: [open what the sentence describes](manual-checks.md#copy-016)
**Decide.** Whether this rule stays as written. (Decided by the owner on 2026-12-14: keep it in the Copy chapter. Options are in [`docs/owner-decisions.md`](../docs/owner-decisions.md).)
**Default.** n/a.
**Refs.** n/a.
**Evidence.** No published guide states this; it is a review practice, not a style rule.
**Status.** Beta.

### COPY-018 · An error message says what to do, in the words of the field

**Rule.** An error message says what happened and how to fix it. For an empty field it is an instruction in the
words of the field's own label ("Enter a project name"), not a fault stated about the attribute ("Name can't be
blank", "Title must exist"). It does not say "valid" or "invalid", and it does not apologize or blame ("Oops",
"Sorry", "You forgot"). The message beside the field and the one in the summary are the same words.
**Why.** GOV.UK's error message guidance: "Describe what has happened and tell them how to fix it", "use an
instruction for empty fields like ‘Enter your name’", and echo the wording of the question or fieldset label.
Of "valid" and "invalid" it says they "do not add anything to the message", and it lists "sorry", "oops", "you
forgot", "illegal", "forbidden" and "prohibited" among the words to avoid. A framework's default is written
about the attribute, not the person, and stacks: a blank email can get "can't be blank" and "is invalid".
**Verify.**
- audit: `form-flow-audit.js#error-wording`
- audit: `copy-audit.js#error-wording`
- manual: [read every message against its label](manual-checks.md#copy-018)
**Decide.** The verbs ("Enter" for a field you type in, "Select" or "Choose" for one you pick from, used the same
way everywhere), and whether your house style keeps "please" ([COPY-006](#copy-006--a-house-style-on-please-is-chosen-and-enforced)).
**Default.** Messages are written per field in the form's own words, not taken from the framework. The audit
flags the framework phrasings it knows ("can't be blank", "must exist", "is invalid", "is required", "is not a
number", "is too short") and the words above; it does not judge whether a message is helpful.
**Refs.** [GOV.UK Design System, Error message](https://design-system.service.gov.uk/components/error-message/); WCAG 3.3.1, 3.3.3.
**Status.** Beta.
**Evidence.** One published source states the wording rules. The list of framework phrasings is this system's,
read off the defaults of the frameworks it has met. The audit finds a known bad phrasing; a message that avoids
all of them and still says nothing useful ("Select an option", which GOV.UK also lists as vague) passes it.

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
