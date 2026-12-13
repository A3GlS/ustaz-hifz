# Contributing to ustaz-hifz

Thank you for helping students of the Qur'an memorise with better tools.

## Ground rules

- **No Qur'an text or audio in this repository.** Metadata (surah names, ayah counts) only. Audio always comes from the user.
- **No text-to-speech recitation, ever.** Human recitation only.
- **No music** in any demo, asset or example.
- Keep it dependency-free: plain HTML/CSS/JS, no build step, works offline.
- Arabic (RTL) and English must both stay complete when you touch UI strings.

## Development

```sh
python3 -m http.server 8000   # open http://localhost:8000
npm test                      # schedule-logic tests (Node, no deps)
```

Schedule logic lives in `src/schedule.js` as pure functions — add a test in
`tests/schedule.test.js` for any behaviour change there.

## Pull requests

1. Fork, branch, make a focused change.
2. Run `npm test`.
3. Describe what changed and how you verified it in the PR.
