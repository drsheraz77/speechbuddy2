# Privacy-First Parent-Configured Practice Changelog

## Purpose

SpeechBuddy now provides a parent-configured, practice-support flow for target sounds. It is not a diagnostic, assessment, or treatment feature and does not automatically decide whether a child passed or failed an attempt.

## New parent controls

Parents can create multiple child profiles on one device using a first name or nickname and an age band. Each profile can select one or more target sounds, a word position, a practice level, and a five-, ten-, or fifteen-minute session length.

## Local-only recordings and parent marks

Practice recordings are retained in the browser only. They are available for local playback, automatically removed after seven days, and can be deleted immediately from Parent Practice Setup. The practice route does not upload recordings, call speech recognition, call an AI scorer, or assign a child-facing accuracy score. Parents mark each attempt as **Correct**, **Close**, **Try again**, or **Skipped**.

## Progress and support views

The local parent progress view includes a weekly snapshot, target-specific attempted versus parent-marked-produced bars, a 14-day practice-minutes chart, and a simple parent-marked accuracy trend. A gentle support card links to the professional-help guidance only after repeated parent-marked “Try again” outcomes for a target.

## Editable word bank

The reviewed JSON bank is at:

```text
client/src/data/target-sound-word-bank.json
```

It includes `/p, b, t, d, k, g, f, v, s, z, sh, ch, j, l, r, th, w, y, m, n, ng/` and initial, medial, and final word positions. Combinations with fewer than twenty appropriate familiar English words retain a plain-language `unavailable` notice rather than padded off-target entries.

## Privacy and offline availability

The local practice screens and static assets are cached by the in-app service worker after use. Local profile data and parent marks stay on-device and are not synced. The public privacy policy now describes local recording retention, manual deletion, seven-day cleanup, and no automated speech recognition for the parent-configured practice flow.

## Quality checks

TypeScript passed and the full test suite passed with 70 tests, including coverage for the local phoneme bank, parent-marked calculations, the blocked legacy server upload route, and the updated privacy policy.
