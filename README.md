# Scholarship Seeker

Keep track of scholarships: how much, when they are due, and where you are with each one. Built by Violet with her dad.

- Screens: `src/App.tsx`
- Colors and look: `src/index.css` (change `--accent` to change the main color)
- Scholarship rules (sorting, days left, totals): `src/lib/store.ts`, tested in `src/lib/lib.test.ts`

```sh
npm run dev      # try it in a browser
npm test         # run the tests
npm run build && npx cap sync ios   # refresh the iOS app in ios/
```

Everything is saved on the device. No account, no server, no tracking. Search comes later.
