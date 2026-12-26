# Frontend refactor plan

Goal: a codebase a person can maintain and an agent can change while reading few files.
Behaviour and appearance stay the same unless a phase says otherwise. Decisions already made are listed near the end.

**How to use this:** read "Rules" and the one phase you are doing. Rules for the code itself live in the
`nutra-*` skills and are not repeated here. Tick a phase in "Progress" when its "Done when" list passes.

## Progress

- [x] 0. Safety net and orientation
- [x] 1. Delete dead code
- [x] 2. Shared foundation
- [x] 3. `pantry`
- [x] 4. `recipes`
- [x] 5. `plan`
- [x] 6. `setup`
- [x] 7. `auth`
- [x] 8. `settings`
- [ ] 9. Styling and enforcement

Phases 0–2 come first, in order. `pantry` is the small feature that proves the pattern. Phase 5 needs 4's
`Recipe` types settled; 6 and 7 are independent of each other; 8 needs 4 and 5; 9 is last.

## Where we start (measured 26 December 2026)

| Problem | Evidence |
|---|---|
| Screens do everything | `select-meals.tsx` 412 lines; `sign-up` 295, `sign-in` 276, `home` 229, `user-plan` 222, `settings` 208. Seven functions are over 150 lines |
| Non-screens are routes | 17 component and domain files under `src/app` are published as web pages, such as `/components/edit-box` |
| Copied knowledge | API host built in 10 places; session-expired text in 4; plan ID check in 2; full-screen spinner in 4 |
| Unsafe types | `any` for plans and recipes throughout `select-meals.tsx` |
| Colours outside tokens | About 80 hex values in components and screens, 35 in `recipe-card.tsx`; two palettes |
| Dead code | 5 unused starter components, plus 8 files only they use; `antd` is never imported |
| Misleading names | `calculateBmi` calculates BMR; `get_json`; PascalCase functions |
| Stale docs | README says Home reads `planSetup` from `user-plan.json`; it asks the backend |

## Target layout

```
src/app/                    routes and layouts only
src/features/
  plan/      api/ domain/ hooks/ components/ types.ts index.ts
  recipes/   api/ hooks/ components/ types.ts index.ts
  pantry/    api/ domain/ hooks/ components/ index.ts
  setup/     api/ domain/ hooks/ components/ index.ts
  auth/      hooks/ components/ index.ts
  settings/  api/ hooks/ components/ index.ts
src/lib/                    api client, storage, route params
components/                 shared UI only
constants/                  design tokens
__tests__/                  same feature folders as src/features
```

Allowed imports between features are in the `nutra-feature-structure` skill. Routes may import any feature.

## Rules for every phase

1. Start from a clean working tree with checks passing. Do one phase per branch or pull request.
2. Commit in this order: **move** files (imports and test paths only), **split** them, then **clean up** names and
   constants. Never mix a behaviour change into these commits.
3. Tests define behaviour. Update import and mock paths freely; change an assertion only if this plan says so.
   Before splitting untested logic, add a test for what it does now.
4. Move async safeguards with their code and their comments: in-flight refs, `active` flags, `AbortController`,
   `key` remounts and shared promises. They prevent duplicate plans and stale results.
5. Keep every URL, route parameter, storage filename and API field unchanged.
6. No compatibility re-exports left behind at the end of a phase.
7. Found a bug? Add it to "Found along the way". Do not fix it inside a move or split.

**Checks**, run from the app root:

```bash
npm run check
npm run screenshots -- after   # also proves the web build works; expect "All screens match the baseline"
```

Then open the affected screens once on a simulator or device; the screenshots cover the web layout only. When a phase
changes the appearance on purpose, check the images and then retake the baseline.

---

## Phase 0. Safety net and orientation

- Add `CLAUDE.md` at the app root, 50 lines at most: what the app is, the check commands, the feature table with one
  line each, "read the matching `nutra-*` skill", and "`learnings/` is personal study notes, do not load it".
- Add `"typecheck": "tsc --noEmit"` and `"check"` (typecheck, lint, test) scripts to `package.json`.
- Add ESLint rules as **warnings**: `max-lines` (200, skipping blanks and comments), `no-nested-ternary`, `no-console`
  and `@typescript-eslint/no-explicit-any`. Turn `no-explicit-any` off for `__tests__`. Warnings on 26 December 2026: **47**. This number should only go down.
- Add `npm run screenshots`, which saves 20 screens and states of the web build, using fake data in place of Clerk and
  the backend, and lists those that differ from `screenshots/baseline/`. The images are not committed. To rebuild a lost
  baseline, run it on the commit before your change.
- README: replace the Expo starter text and the stale "Home recipes" section, and simplify the test command, which no
  longer needs `--preset`.

**Done when:** `npm run check` passes with warnings only, and README statements match the code.

## Phase 1. Delete dead code

- Delete `components/{external-link,haptic-tab,hello-wave,parallax-scroll-view}.tsx` and `components/ui/collapsible.tsx`.
- Then delete what only they used: `components/{themed-text,themed-view}.tsx`, `components/ui/icon-symbol*.tsx`,
  `hooks/` and `constants/theme.ts`. Search for each name before deleting it.
- Delete the unused `styles` in `(tabs)/index.tsx`, and `scripts/reset-project.js` with its `package.json` script.
- Uninstall `antd`. Then check `expo-haptics` and `expo-symbols`, which only the deleted files imported.
- **Keep** packages that look unused but are needed by others: `react-native-reanimated`, `react-native-worklets`,
  `react-native-screens`, `react-native-gesture-handler`, `react-dom`, `react-native-web`, `expo-auth-session`,
  `expo-constants`, `expo-linking`, `expo-web-browser`.

**Done when:** checks pass, lint has no unused-variable warning, and the app starts on iOS and web.

## Phase 2. Shared foundation

Add only what later phases use. Each piece gets a direct test.

| New file | Contents | Replaces |
|---|---|---|
| `src/lib/api-client.ts` | `apiUrl(path)`, `readApiError(response, texts)` returning `{ code, message }` (`GetToken` is exported from `authenticated-fetch.ts`) | 10 host strings; `readError` in `select-meals.tsx` |
| `src/lib/route-params.ts` | `firstParam(value)` | two copies of `getParamValue`, inline copy in `plan.tsx` |
| `src/lib/type-guards.ts` | `isObject`, `isNonnegativeNumber` | private copies in `plan-recipes.ts`, inline checks in `pantry.ts` |
| `components/loading-screen.tsx` | full-screen spinner | copies in `(app)/_layout`, `user-metrics`, `user-goals`, `user-plan` |
| `components/error-notice.tsx` | red alert with an optional action button | copy in `select-meals`; Home's looks different, see phase 4 |

- **Merge the palettes, in its own commit.** In `home.tsx`, change `bg-setup-cream` to `bg-studio-cream` and take the wave
  icon's yellow from `studio-colors.json`. Then delete `src/app/(app)/domain/` and every `tailwind.config.js` colour built
  from `setupColors`, after searching for any class that uses them. Remove the `setup-theme` mock from
  `select-meals-initialization.test.tsx`, and the README sentence about Home's older palette.
  Visible change on Home: background `#FCFBF9` to `#fafaf7`, wave icon `#F4C84A` to `#f59e0b`.
- `LoadingScreen` gives the app's first loading screen the green spinner and cream background; its spinner was blue.
- Keep `authenticatedFetch` as it is. `SessionExpiredError` becomes the only source of the session-expired text.
- `readApiError` keeps today's rules: never display a code, ignore `reason` on 5xx. Error text specific to one feature
  stays in that feature and is passed in.
- `plan-creation-intent.ts` derives its storage filename from the base URL. `apiUrl('/plan_generations')` must return
  exactly today's string, or saved plans are lost. Add a test that pins it.

**Done when:** `EXPO_PUBLIC_ADDRESS` appears once in `src/`, no file defines its own `getParamValue`, and `setupColors`
from `setup-theme` is gone.

## Phase 3. `pantry`

| From | To |
|---|---|
| `src/lib/pantry.ts` | `features/pantry/api/pantry-api.ts` |
| `src/lib/grocery-quantity.ts` | `features/pantry/domain/grocery-quantity.ts` |
| `components/grocery-row.tsx` | `features/pantry/components/grocery-row.tsx` |
| loading logic in `(tabs)/plan.tsx` | `features/pantry/hooks/use-groceries.ts` |
| nested JSX ternary in `(tabs)/plan.tsx` | one component per state: `grocery-list`, `no-plan-card`, `groceries-unavailable` |

- Create `features/plan/api/active-plan.ts` with `loadActivePlanId(getToken, signal?)`. It replaces the active-plan
  request and the `'null' / 'undefined' / 'none'` check in both `plan.tsx` and `plan-recipes.ts`. The two callers show
  different error messages today; keep both.
- `useGroceries(planId)` returns the existing `State` union, `activePlanId` and `retry`. Sign-out and navigation stay
  in the route.

**Done when:** `plan.tsx` is under 80 lines and contains no request, and `pantry.test.tsx` passes with only path changes.
One assertion in `home-recipes.test.tsx` changes: the shared active-plan request always passes an options argument.

## Phase 4. `recipes`

| From | To |
|---|---|
| `src/lib/plan-recipes.ts` | types and guards to `features/recipes/types.ts`; request to `api/recipes-api.ts` |
| `src/lib/recipe-sync.ts` | `features/recipes/api/recipe-sync.ts` |
| `components/recipe-card.tsx` | `recipe-card`, `recipe-details`, `recipe-image`, `nutrition-row` in `features/recipes/components/` |
| `src/app/components/info-tips.tsx` | `features/recipes/components/info-tip.tsx` |
| `HomeContent` in `home.tsx` | `hooks/use-home-recipes.ts`, `hooks/use-start-plan.ts`, `components/{home-header,recipe-list,no-plan-intro}.tsx` |

- Put `Macros` and its guard in `features/plan/types.ts`, since `recipes` may import `plan` but not the reverse.
- Use `ErrorNotice` for Home's error box, in its own commit. **Visible change, agreed:** it gains the alert icon and
  slightly tighter spacing.
- Name the snapshot type (`HomeRecipes`) instead of repeating `Awaited<ReturnType<typeof loadHomeRecipes>>`.
- The sync ordering in `HomeContent`'s effect is subtle. Move it whole; `home-recipes.test.tsx` covers it.

**Done when:** `home.tsx` is under 60 lines, and no recipe component is over 150.

## Phase 5. `plan`

The riskiest phase: this code creates plans and spends AI credits. Split it over several commits and keep all of
`select-meals-initialization.test.tsx` passing after each one.

| From `select-meals.tsx` | To `features/plan/` |
|---|---|
| `isCompletedPlan` | `domain/is-plan-complete.ts` |
| `ERROR_MESSAGES` | `domain/plan-error-messages.ts` |
| requests to create, load, accept, reject and request a candidate | `api/plan-api.ts` |
| `loadPlanOnce` and `pendingPlanCreations` | `api/load-or-create-plan.ts` |
| state and actions | `hooks/use-recipe-selection.ts` |
| accept and skip buttons, status card | `components/{candidate-actions,selection-status}.tsx` |
| `components/design/candidate-preview.tsx` | `components/candidate-preview.tsx` |
| `src/lib/plan-creation-intent.ts` | `api/plan-creation-intent.ts` |

1. **Types.** Add `Plan` and `Candidate` to `types.ts` from `nutra-backend/app/models` (`PlanGeneratorResponse`,
   `CandidateResponse`), with guards at the API boundary. Current test fixtures omit fields, such as `status` and
   `requirements`, so guard only what the app reads and complete the fixtures where needed.
2. **API.** Move the requests. Functions return typed data, or throw an error that carries `code` and `status`.
3. **State.** Replace the six state values and two refs with one union (each request step returns the next state, so no reducer is needed):
   `loading | choosing | updating | needs-recipe | needs-refresh | complete | failed`. Keep a ref as the synchronous
   double-press guard, because state updates arrive too late for that.
4. **UI.** One component per state, with no nested ternaries.

Behaviour that must survive, all covered by tests: one plan per intent across re-renders, StrictMode and remounts;
the key saved before the request; no automatic retry; an accepted or skipped recipe never offered again; a failed
accept keeps the recipe; accept and skip name the `recipe_id` on screen; a lost reply recovers by reloading the plan.

**Done when:** `select-meals.tsx` is under 60 lines, the hook is under 200, and the feature has no `any`.

## Phase 6. `setup`

- Move `(setup)/components/*` to `features/setup/components/` and `(setup)/domain/*` to `features/setup/domain/`,
  renaming files without JSX to `.ts`. This removes 14 of the 17 stray pages. Move `setup-continue-button` to
  `components/`, because `plan` uses it too.
- Rename: `CalculateUserPlan` to `calculateUserPlan`, `CalculateUserMacros` to `calculateUserMacros`, `bmi` to `bmr`,
  `activtyLevel` to `activityLevel`, `GenericButton` to `OptionTile`. The tests assert `plan.bmi`; update them.
- Replace the `UserPlan` class with a plain type, `createUserPlan()` and `toUserMacrosRequest()`. The request keeps
  the wire names `protien`, `fats` and `carbs`.
- Name the constants: calorie shares (0.3, 0.25, 0.45), calories per gram (4, 9, 4), weight limits (90, 350), age
  limits (14, 120), household size (1, 5), pace range and every form default.
- `setup-meals.tsx`: hold cooking days and meals as arrays instead of joined strings, and derive the count. Put label,
  icon and description in one `MEAL_OPTIONS` list instead of three parallel arrays. Pass the same route parameters.
- Hooks: `use-user-metrics-form`, `use-goals-form`, `use-meal-preferences`, `use-finalize-plan`. The last one saves
  through `api/user-macros-api.ts` and still writes
  `user-plan.json` first (decision 2), using `authenticatedFetch` instead of bare `fetch`. **Small behaviour change:** a
  fresh token per request. Update the test's `getToken` mock if needed.
- Add `domain/setup-params.ts` to build and parse the parameters passed between setup screens in one place.

**Done when:** setup routes are under 120 lines each, and no unnamed business number remains in `features/setup`.

## Phase 7. `auth`

- Move `GoogleSignInButton.tsx` to `features/auth/components/google-sign-in-button.tsx`.
- Add tests first for email-code verification and for navigation after success; neither is covered today.
- Extract `finish-auth-navigation.ts` for the `finalize` callback, which exists three times, and hooks `use-sign-in-form`
  and `use-sign-up-form`.
- Extract `auth-header` and `auth-text-field`, shared by both screens. The two verification screens look different, so each
  keeps its own view.
- Remove `isLoading`, which is always `false`, and the branches that depend on it.
- Remove the debug logs here and in `(app)/_layout.tsx`. Some print whole Clerk sign-in objects.

**Done when:** both auth routes are under 60 lines, and `src/` has no `console.log`.

## Phase 8. `settings`

- Move `src/lib/restart-plan.ts` to `features/settings/api/restart-plan.ts`. It coordinates `plan` and `recipes`, so it
  belongs above both.
- Extract `use-recipe-sync-action`, `use-restart-plan`, `settings-row` and `restart-plan-dialog`.
- Sync and restart wait for any running action. Sign-out waits for a restart but not for a sync. Keep both rules together
  in `use-settings-actions`.

**Done when:** `settings.tsx` is under 100 lines, `src/lib` holds only shared services, and `src/app` holds only routes
and layouts. The web export lists no `/components/` or `/domain/` page.

## Phase 9. Styling and enforcement

- Replace hex values with `studio` tokens, one feature at a time. Add tokens for colours that are really used and missing,
  such as the gradient pair, error red and muted icon grey. Do not round a colour to a "close enough" token.
- Rename the `setupColors` imports of `studio-colors.json` to `colors`, so one palette has one name.
- Prefer NativeWind for new and changed components. Do not convert a working `StyleSheet` for its own sake.
- Turn the Phase 0 lint warnings into errors. Add `no-restricted-imports` so features are imported through `index.ts`, and
  enforce the allowed feature directions.
- Add a pull request template with the `nutra-frontend-review` checklist, and a CI job that runs `npm run check`.
- Update `CLAUDE.md` and the skills: remove the "legacy" notes and this plan's link. Delete this file.

**Done when:** `npm run check` passes with no warnings, and screenshots of each screen match phase 0,
apart from Home's two colour changes.

---

## How we will know it worked

| Measure | Now | Target |
|---|---|---|
| Largest app file | 412 lines | about 200 |
| Largest route file | 412 lines | 120 |
| Files under `src/app` that are not routes or layouts | 17 | 0 |
| Places that build the API host | 10 | 1 |
| `any` in app code | 8 lines | 0 |
| Context to change recipe selection | about 5,500 tokens for the screen alone | about 2,000: one hook or one component |

Token figures assume four characters per token.

## Decisions (26 December 2026)

1. **One colour palette.** Everything uses `studio`. Home moves to it in phase 2, a small intended visual change.
2. **`user-plan.json` is still written.** A later feature will use it, so do not remove it as dead code. The file holds
   weight, height, age and goals under a name shared by every account on the device. Before anything reads it, store it
   per user and validate it on read.
3. **Libraries are allowed when necessary and safe.** Necessary: it replaces substantial code we would otherwise write
   and maintain. Safe: see the check in the `nutra-clean-code` skill. No phase needs one today. If the guards in phase 5
   become long or repetitive, Zod is the first candidate; add it in its own commit.

## Found along the way

Not part of the refactor. Fix separately, with the owner's agreement.

- Home always says "Good Morning".
- Home's tip descriptions run past the edge of their cards on a 390-point-wide screen (seen on web).
- Sign-up shows the **email** error under the username field, which also opens the email keyboard.
- Sign-in with `needs_second_factor` opens the code screen without sending a code.
- "Prefer not to say" uses the male calorie formula.
- "Sedentary" is preselected, so targets can rest on an activity level nobody chose.
