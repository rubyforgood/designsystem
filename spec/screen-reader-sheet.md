# Screen-reader test sheet

Seven rules turn on what a screen reader says, and no audit here can hear one. This sheet is the script for finding out, and
the place the answers are written down. It is empty on purpose: a result goes in only after a person with a screen reader
has run the test, and a rule's Evidence line may say "heard" only for what is recorded here.

## How to run a test

1. Pick a pairing and say which: an operating system, a browser and a screen reader, each with its version. Run each test in
   at least two pairings, one on macOS and one on Windows (VoiceOver with Safari; NVDA with Firefox or Chrome are the common
   free choices). That is this repo's choice of coverage, not a standard.
2. Open the page named in the test. The product pages come from this repo:
   - the reference app: `PORT=4100 node examples/reference-app/server.js`, then <http://127.0.0.1:4100/sign-in> with
     `member@example.org` and `letmein`;
   - Storybook: `npm run storybook`, then the story named;
   - the [test page](screen-reader/harness.html), which isolates the cases the product pages cannot show (open it from the
     file system).
3. Do the steps with the screen reader's own speech, not its captions or an inspector. Say what you heard in your own words
   if it was long, and quote it if it was short. Write down what you did not hear as well.
4. Add a row to the test's results table: date, who, pairing, what was heard, and a verdict of **pass**, **fail** or
   **unclear**. Do not edit an earlier row; add a new one, so a change between versions shows.
5. Then follow "What the answer changes". A result that contradicts a rule changes the rule or its Default in the same
   change that records it.

A result is about one pairing on one day. A rule that passes in one pairing and fails in another is not settled.

## T1 · PAT-004 · One announcement per failure

**Question.** When a form fails validation, is the failure heard once?

**Page.** The reference app, `/projects/new`: submit it empty.

**Steps.** With the screen reader on, press Submit with no fields filled in.

**Write down.** How many times the failure was announced; the words; where focus was afterwards; whether anything else
spoke at the same moment.

**Pass.** One announcement of the summary. (The rule's second case, a failure that is not about a field and goes to a message
bar, cannot be reached on the reference app. Run it on an app that has one, and record it here with the app named.)

**What the answer changes.** Heard twice: the page raises two alerts, and the page is fixed, not the rule. Heard once: record
it in PAT-004's Evidence. PAT-004 stays Experimental whatever the result, because no published source states the rule; a pass
is evidence for it, not a source.

| Date | Who | Pairing | What was heard | Verdict |
| --- | --- | --- | --- | --- |
| none recorded | | | | |

## T2 · PAT-016 · A save result is announced as a status, and is a region on the page first

**Questions.** (a) Is "All changes saved" heard, once, with focus unmoved? (b) Does it matter that the region was on the page
before there was anything to say?

**Pages.** (a) Storybook, Patterns/Autosave. (b) The test page, section A1 and A2.

**Steps.** (a) Edit the field and tab away. (b) Press the A1 button, then the A2 button, then A2 again.

**Write down.** For each: whether it was spoken, how many times, and whether the second press of A2 spoke.

**Pass.** (a) Heard once, focus stays where it was.

**What the answer changes.** (b): if A2 is heard as reliably as A1 in every pairing tried, the reason "a region inserted with its
text already in it may not be announced" is not supported, and PAT-016's Why and Rule are reworded so the region present
from load is advice, not a requirement. If A2 is not heard in some pairing, the sentence is confirmed and PAT-016's Evidence
says for which.

| Date | Who | Pairing | A: Autosave story | B: A1 heard? | B: A2 heard? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| none recorded | | | | | | |

## T3 · PAT-017 · The status stays quiet while nothing is settling

**Questions.** (a) Is typing silent, and is a fast save heard once with no "Saving…"? (b) Is a region that is rewritten with the
same text, or with a changing time, heard again each time?

**Pages.** (a) Storybook, Patterns/Autosave; the story's server is simulated, so the browser's network throttling does nothing
to it. To make a save slow, set `data-latency="3000"` on the story's outermost `div` (class `pattern-autosave`) in the
developer tools. (b) The test page, section A3.

**Steps.** (a) Type a sentence, then tab away; then set the latency and do it again. (b) Press "Repaint the same text", listen for
ten seconds, press Stop; do the same with "Repaint with the time".

**Write down.** Each thing spoken while typing; whether "Saving…" was heard on the fast save; how many times A3 spoke in ten
seconds, for each button.

**Pass.** (a) Nothing while typing; the fast save says only the result, once; the slow one says "Saving…" then the result.

**What the answer changes.** (b): if the changing-time region speaks every time, PAT-017's reasoning is confirmed and its
Evidence says so. If rewriting the same text is silent but the time is not, the Rule's "never a message that changes with every
save" stays and its Why says the same-text case is quiet in that pairing. If neither speaks, PAT-017's Why is reworded.

| Date | Who | Pairing | A: typing / fast / slow | B: same text (count in 10 s) | B: time (count in 10 s) | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| none recorded | | | | | | |

## T4 · PAT-018 · A failed save says so

**Question.** When a save fails and the alert does not take focus, is it heard? Would it be missed?

**Page.** Storybook, Patterns/Autosave. The story's server fails when the project name is `Broken`; going offline in the
developer tools does nothing to it.

**Steps.** Type `Broken` as the project name and tab away. Do not touch anything else for ten seconds.

**Write down.** Whether the alert was spoken and its words; whether "saved" was ever spoken; whether Try again could be reached
and what it said; whether, hearing only this, you would have known the text was not saved.

**Pass.** The alert is heard without moving focus, says what to do, and "saved" is never heard.

**What the answer changes.** This is the open question in PAT-018's Evidence: whether a failed save should take focus. If the
alert is missed in a pairing, record it and bring the decision to the owner (the options are a rule that the alert takes
focus, or one that a failed save is announced by something stronger than a status); PAT-018 stays Experimental until
decided. If it is heard every time, say so in the Evidence.

| Date | Who | Pairing | Alert heard? | "Saved" heard? | Missed? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| none recorded | | | | | | |

## T5 · PAT-031 · A row action's name says which row it is for

**Question.** When focus lands on a control whose name is the same in every row ("Edit"), does the screen reader say the row
header as well?

**Pages.** The test page, section B. And the reference app's dashboard, where the names include the row ("Edit First item").

**Steps.** Tab through section B, down the Actions column, link and button in each row. Then do the dashboard.

**Write down.** For the first control in each row, the exact words spoken. Whether Item A is said anywhere.

**Pass.** Each control's speech tells the rows apart, by its own name or by the row header.

**What the answer changes.** If a row header is not spoken when focus lands on a control by Tab, in any pairing, then a table of
"Edit" links with row headers does not tell its rows apart to those people, and the rule's allowance for a row header (and the
audit's acceptance of one) is wrong for controls: PAT-031 and `row-actions-audit.js` are changed to require the name. If it
is spoken in every pairing, say which, and the allowance stands for those.

| Date | Who | Pairing | Link: words spoken | Button: words spoken | Row header said? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| none recorded | | | | | | |

## T6 · PAT-043 · Selection says what is chosen

**Questions.** (a) How is a native header checkbox with `indeterminate` set announced when some rows are chosen? (b) Is the
count heard after each choice, without focus moving?

**Pages.** (a) The test page, section C1, with C2 for comparison. (b) The reference app, `/dashboard?select=1`.

**Steps.** (a) Tab to the header box in C1; choose Item A; return to the header box; then choose all; then clear. Then do the
same with C2 (Space cycles it). (b) On the reference app, tab to a row's box, choose it, choose another, then the header box.

**Write down.** (a) The words for the header box at none, some and all, in C1 and in C2. (b) What was spoken after each choice,
and each box's announced name.

**Pass.** (a) The header box is announced as partly checked, or "mixed", in C1; (b) each box is announced with its row's name
and the count is spoken after each choice.

**Measured already, by a tool and not by ear.** Chromium's accessibility tree, read over the DevTools protocol, has the native
header box with `checked: mixed` when some rows are chosen. That is what the browser tells a screen reader; what the screen
reader then says is what this test is for.

**What the answer changes.** If C1 is not announced as partly checked in some pairing where C2 is, PAT-043's Default changes to
the header box that the Authoring Practices pattern uses. If both are announced alike, the Evidence says the native box
is enough in the pairings tried.

| Date | Who | Pairing | C1: none / some / all | C2: none / some / all | B: count heard? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| none recorded | | | | | | |

## T7 · PAT-049 · A list that filters in place says how many results it holds

**Questions.** (a) When a select is changed and the list updates in place, is the new count heard, once, with focus unmoved?
(b) When a word is typed in the text filter, is the count heard once, after a pause, and not once per letter?

**Page.** The reference app, `/dashboard?live=1` (sign in as above).

**Steps.** (a) Tab to the Status select and choose Active, then Archived. (b) Tab to Search and type "second" at a normal
speed, then stop.

**Write down.** For each: the words spoken, how many times, how long after the last keystroke, and where focus was.

**Pass.** (a) The count ("2 items") is heard once and focus stays on the select. (b) One announcement after the pause.

**What the answer changes.** If a change is silent in a pairing, the status region is not enough there and PAT-049's Default
is reconsidered (a polite region is what MDN, GOV.UK and VA.gov each say; nothing here has contradicted them). If the count
is heard more than once, or on every letter, the debounce in PAT-051 is too short or the status is written more than once.

| Date | Who | Pairing | (a) select: words, times | (b) typing: words, times | Focus stayed? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| none recorded | | | | | | |
