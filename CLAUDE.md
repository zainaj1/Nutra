# Nutra app

Expo Router app (iOS, Android, web) for nutrition targets, recipe selection and groceries. TypeScript, NativeWind,
Clerk sign-in. The backend is a separate repository; do not edit it from here.

## Before writing code

Read the matching skill: `nutra-clean-code` always, plus `nutra-feature-structure` (where files go),
`nutra-screens-and-hooks` (`.tsx` and hooks) or `nutra-data-layer` (API and storage).
Copy `src/features/pantry/` for a simple feature and `src/features/plan/` for a workflow with user actions.

## Checks

- `npm run check`: types, lint, tests. No warnings are allowed. Lint also enforces feature boundaries.
- `npm test -- __tests__/<file>`: one test file while working.
- `npm run screenshots -- <name>`: compares every screen with `screenshots/baseline/`. Run it after changing UI or
  moving files under `src/app`. Fake data; no Clerk or backend.
- `make ios-check`: opens the main screens in the native app on an iPhone 17 simulator, with the same fake data.

## Where things are

| Feature | Screens in `src/app/(app)/` | Logic |
|---|---|---|
| auth: welcome, sign in, sign up, password reset, account | `(auth)/`; `settings/account.tsx`, `settings/password.tsx` | `src/features/auth/` |
| setup: body metrics, goals, targets | `(tabs)/(setup)/user-*.tsx`, `setup-meals.tsx` | `src/features/setup/` |
| preferences: allergies, diets, exclusions, likes | `(tabs)/(setup)/food-preferences.tsx` | `src/features/preferences/` |
| plan: create a plan, accept or skip recipes, skips left | `(tabs)/(setup)/select-meals.tsx` | `src/features/plan/` |
| review: check, lock and unlock a plan | `(tabs)/(setup)/plan-review.tsx` | `src/features/review/` |
| recipes: Today, Recipes, recipe details, the user's own recipes | `(tabs)/home.tsx`, `(tabs)/recipes.tsx`, `recipes/[planId]/[recipeId].tsx`, `recipes/new.tsx`, `recipes/personal/[recipeId].tsx` | `src/features/recipes/` |
| progress: logged meals, daily totals, the week | `progress.tsx`; also on Today and recipe details | `src/features/progress/` |
| pantry: groceries, food at home | `(tabs)/plan.tsx`; `pantry.tsx` redirects to it | `src/features/pantry/` |
| settings: sync, end or restart a plan, sign out, delete the account, app preferences | `settings.tsx`, `settings/app.tsx`; the other `settings/*.tsx` open forms of setup, preferences and auth | `src/features/settings/` |
| privacy: permission to make recipes with AI | asked in `(tabs)/(setup)/select-meals.tsx`; `settings/privacy.tsx` | `src/features/privacy/` |
| feedback: a rating and a comment for the team | `settings/feedback.tsx` | `src/features/feedback/` |
| reminders: notifications on cooking days | set in `settings/app.tsx`, refreshed by `(tabs)/home.tsx` | `src/features/reminders/` |

Each feature exports its public parts from `index.ts`: read that first. Shared UI is in `components/`, shared services
in `src/lib/`.

## Good to know

- Recipe details, progress and Settings open above the tabs, so going back finds the previous page as the user left it.
- `navigation.reset` needs the complete state (`...navigation.getState()`); Expo Router ignores a partial one.
- Days are text such as `2026-01-12` in the user's own calendar (`src/lib/calendar-day.ts`). Never parse one with
  `new Date(day)` or make one with `toISOString`: both use UTC. Tests stop the clock with `test-support/fix-date.ts`.
- Body weight, height and pace are kept in pounds and inches. Only `src/features/setup/domain/body-units.ts` converts them; `useUnits`
  in `src/lib/units.ts` has the user's choice.
- API fields `recipies` and `ingridents` are misspelled in the backend contract. Keep them.
- Refs, `active` flags and shared promises around requests prevent duplicate plans. Do not simplify them away.
- `docs/known-issues.md` lists known bugs. Do not fix one as part of another task.
- `learnings/` is personal study notes. Do not load it.
