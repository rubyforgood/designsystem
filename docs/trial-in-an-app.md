# Trying the system in a real app

Everything here is tested against this repository's own stories and a small reference app. Nobody outside it has
adopted the 0.2.0 draft, so nothing yet shows that a team that did not write it can. This page is how to find out
with one app and one afternoon. It asks for a log of where you got stuck, more than for a finished migration.

Use an app you know, with a page you can change and throw away: a branch, not main. Human Essentials or any other
Ruby For Good app will do, and so will an app that is not Rails.

## Before you start

- Note the date and the commit of this repository you are using (`git rev-parse --short HEAD`), and the app's.
- Open [`docs/unreleased.md`](unreleased.md). It lists what changed since 0.1.x. If your app is on an older
  version, read it first; anything that would change how your app looks is in the table.
- Keep a log open as you go, using the table at the bottom of this page. Write a row the moment you stop to think, not afterward.

## Steps

Stop at any step and write down why; stopping is a result.

1. **Install the tokens** as the "Using the tokens" section of the [README](../README.md) says. Write down whether the page looks
   different, and whether you expected it to.
2. **Pick one page** with a form on it, and one with a table or a list. Open both and write down five things on each
   you think are wrong by the spec's standard, before you read the spec.
3. **Import one component** that the page already has a hand-built version of (a button, a field, a callout).
   [`components/README.md`](../components/README.md) has the import line for Rails with no build step and for npm.
   Write down the time it took and anything the documentation did not say.
4. **Look up the rule** for what you changed in the spec chapter. Could you tell from its text what to do?
   Write down the rule ID if not.
5. **Write an adapter** for the app and run `node bin/design/adapter-check.js --static` ([ADP-006](../spec/adopting.md))
   to see whether it carries the contract. Then run one audit against a running copy of the app (`wcag-audit.js` is
   the usual first). Write down what it found, and whether each finding was a real defect.
6. **Look at the page in Safari**, if you have it. The components were checked in Chromium and, for the behavior
   checks, in Playwright's WebKit; nothing was looked at in Safari itself.

## What to write down

For every row: what you were trying to do, what you did, what happened, and what you wish it had said. Marks:

| Mark | Use it when |
|---|---|
| **docs** | A step in the documentation was missing, wrong or in the wrong order. |
| **component** | A component did not do what its documentation or story said, or looked wrong in your app. |
| **spec** | A rule was unclear, or you disagree with it for your app (that is allowed, and is what Decide is for). |
| **audit** | An audit failed to run, crashed, reported something that was not a defect, or missed something you can see. |
| **fit** | The system has no answer for something your app needs. |

## Log

Add rows at the bottom. Do not edit a row someone else wrote.

| Date | Who | App and commit | Step | Mark | What happened |
|---|---|---|---|---|---|
| | | | | | |
