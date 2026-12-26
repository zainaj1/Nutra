# Nutra app

Expo Router app (iOS, Android, web) for nutrition targets, recipe selection and groceries. TypeScript, NativeWind,
Clerk sign-in. The backend is a separate repository; do not edit it from here.

## Before writing code

Read the matching skill: `nutra-clean-code` always, plus `nutra-feature-structure` (where files go),
`nutra-screens-and-hooks` (`.tsx` and hooks) or `nutra-data-layer` (API and storage).
A refactor is in progress: `docs/refactor-plan.md`. Read its "Rules" and only the phase you are doing.

## Checks

- `npm run check`: types, lint, tests. Lint warnings are known debt; do not add new ones.
- `npm test -- __tests__/<file>`: one test file while working.
- `npm run screenshots -- <name>`: compares every screen with `screenshots/baseline/`. Run it after changing UI or
  moving files under `src/app`. Fake data; no Clerk or backend.

## Where things are

| Feature | Screens in `src/app/(app)/` | Logic |
|---|---|---|
| auth: sign in and sign up | `(auth)/` | in the screens |
| setup: body metrics, goals, targets | `(tabs)/(setup)/user-*.tsx`, `setup-meals.tsx` | `(tabs)/(setup)/domain/` |
| plan: create a plan, accept or skip recipes | `(tabs)/(setup)/select-meals.tsx` | `src/features/plan/`; `src/lib/plan-creation-intent.ts`, `restart-plan.ts` |
| recipes: Home and recipe details | `(tabs)/home.tsx` | `src/lib/plan-recipes.ts`, `recipe-sync.ts` |
| pantry: groceries | `(tabs)/plan.tsx`; `pantry.tsx` redirects to it | `src/features/pantry/` |
| settings: sync, restart, sign out | `(tabs)/settings.tsx` | uses plan and recipes |

Update this table when a phase moves a feature.

## Good to know

- API fields `recipies` and `ingridents` are misspelled in the backend contract. Keep them.
- Refs, `active` flags and shared promises around requests prevent duplicate plans. Do not simplify them away.
- `learnings/` is personal study notes. Do not load it.
