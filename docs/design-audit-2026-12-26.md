# Nutra v3 design audit and implementation plan

Audit date: 26 December 2026. The audit changed no application code, and its findings describe the app before T1.

Progress: T1 to T22 are implemented. Before release: the dietitian's review (D3) of T1, T3 and T4, including the lean portions the no-targets
benchmark produced and the food lists in the backend's `food_terms.py`. The same review must cover the substitutes in `app/recipes/substitutes.py`.

## Summary

The app has a solid core: sign-in, target calculation, one-at-a-time recipe selection that survives retries and
double taps, recipe details and a combined grocery list. Everything after "I have a plan" is mostly absent: dates,
logging, progress, purchases, swaps, stock, preferences and personal recipes.

Of the 51 references, by the Behaviour column: 1 Working, 22 Partial, 28 Missing.

Highest-impact gaps, in order:

1. **Unsafe or wrong calorie targets can be saved.** Equal current and goal weights add a surplus (2,407 instead of
   1,907 kcal). Ages 14–17, goal BMI below 18.5 and intakes of 1,200 kcal or less all receive targets.
2. **Allergies and exclusions do not exist** in the app, the API or the recipe request, although Home promises meals that
   "match your taste and dietary needs".
3. **The "active" plan can be the wrong one.** The backend returns the first stored plan, so an abandoned plan can hide a completed one.
4. **There is no path without targets.** The backend refuses to create a plan for a user with no macros.
5. **A plan has no dates.** The app sends only the number of cooking days. Today, logging, progress and meal swaps all depend on dates.
6. **There is no password recovery.**

Next task: any task whose dependencies are done.

## Scope and method

| Item | Detail |
| --- | --- |
| App | `Nutra/`, branch `main`, commit `8d0ebd0`, clean before the audit. Expo Router, NativeWind, Clerk. |
| Backend | `nutra-backend/`, branch `main`, commit `df7d959`, clean. FastAPI, MongoDB, OpenAI, Clerk. |
| Handoff | Found at `Nutra-desgin-guide/`, not `design/Nutra/`. Outside both repositories. Not used as evidence of features. |
| Unmerged work | App `SCRUM-148` (3 commits) and backend `prefetch-handling` (15 commits) use old folder layouts. Neither they nor the stashes count as implemented. |

What ran:

| Check | Result |
| --- | --- |
| App `npm run check` | Types and lint clean; 475 tests in 28 suites passed. Jest warned that a worker did not exit cleanly. |
| Backend `scripts/check.sh` | Lint and types clean; 527 tests passed. Repository tests used the Mongo mock, not a real server. |
| `Calculator/check.mjs` | Passed. Reference arithmetic only. |
| App estimator against the reference, 99,072 input combinations | All 31,945 ordinary gain/loss cases match. All 13,040 maintenance cases are wrong. No blocked case is withheld. |
| Active plan selection, in memory with fake recipes | With an abandoned plan and a newer completed plan, the service returned the abandoned one. |
| Plan creation without targets, in memory | Refused with `MissingPlanGeneratorPrerequisitesError`. |
| App `npm run screenshots` (web, stub data) | 20 screens captured; all match the existing baseline. |

Not run: iOS or Android, a real Clerk instance, real MongoDB, live OpenAI generation, the deployed backend. No real account data
was used and no credential values were displayed.

## Worksheet

**Working**, **Partial**, **Missing** and **Unverified** have the worksheet's meanings. The Tests column describes coverage of what exists today.
Paths are relative to the app repository; `B:` marks the backend repository. `features/` means `src/features/`, and
`tabs/` means `src/app/(app)/(tabs)/`.

| ID and reference | UI | Behaviour | Data | Tests | Evidence and gaps | Task |
| --- | --- | --- | --- | --- | --- | --- |
| 01 · Today | Partial | Partial | Missing | Partial | `tabs/home.tsx` lists every plan recipe and opens details. No day strip, next meal, logged totals or targets. Plans have no dates (`B:app/plans/models.py` `PlanGeneratorState`). | T2, T6, T7, T8 |
| 02 · Recipe details | Partial | Partial | Partial | Partial | `features/recipes/components/recipe-details.tsx` shows servings, time, macros, ingredients and steps. No log or undo. Photos are always blank: `B:app/recipes/recipe_prompt.py` asks for an empty `image`. | T8, T12 |
| 03 · Groceries | Partial | Partial | Partial | Working | `B:app/pantry/pantry_service.py` `get_items` sums by name and unit; `features/pantry/domain/grocery-quantity.ts` rounds for shopping. No aisles, filters, purchase state or stock deduction. | T2, T6, T11, T14 |
| 04 · Set a schedule | Partial | Partial | Partial | Working | `tabs/(setup)/setup-meals.tsx` requires a day and a meal. `buildMealParams` sends only the day count. No unique recipe count, saved defaults or stored draft. | T7, T9 |
| 05 · Choose recipes | Partial | Partial | Partial | Working | `features/plan/hooks/use-recipe-selection.ts` accepts and skips safely. No undo, ingredient view, reuse hint or dietary filter. | T4, T9 |
| 06 · Review before locking | Missing | Missing | Missing | Missing | `B:plan_service.py` `_complete_plan` completes the plan on the last accept. "Confirm plan" in `select-meals.tsx` is only a link, so nothing can be replaced first. | T7, T9 |
| 07 · Recipe library | Partial | Partial | Partial | Partial | Home lists the plan's recipes. No library tab, personal recipes or lock state. | T6, T15 |
| 08 · Ingredients | Partial | Partial | Partial | Partial | `IngredientRow` in `recipe-details.tsx` shows batch quantities. No shared-ingredient label, swap, serving edit or linked recipes. | T12, T13 |
| 09 · Cooking checklist | Partial | Missing | Missing | Partial | Steps are shown in order as plain text. They cannot be checked and nothing is saved. | T12 |
| 10 · Choose a substitute | Missing | Missing | Missing | Missing | No substitute code in either repository. | T4, T13 |
| 11 · Linked recipes | Missing | Missing | Missing | Missing | No proposal or multi-recipe update. The plan `revision` check in `B:app/plans/repository.py` `update_existing` can be reused. | T13 |
| 12 · Batch size | Missing | Missing | Missing | Missing | Servings are derived by `B:app/plans/meal_schedule.py` `batch_servings` and cannot be edited. | T13 |
| 13 · Shared ingredient | Missing | Missing | Partial | Missing | `GroceryRow` is not pressable. `Pantry` keeps each ingredient entry but not the recipe it came from. | T11 |
| 14 · Purchased items | Missing | Missing | Missing | Missing | No checkbox or purchase field. The app README says there are no persisted checkbox controls. | T11 |
| 15 · Use soon | Missing | Missing | Missing | Missing | `Inventory.fresh_days` exists but is never set. `Inventory.remaining` is never reduced, so it is not stock at home. | T14 |
| 16 · Dashboard details | Partial | Partial | Missing | Partial | Home links to recipes and groceries. No logged state, remaining count, use-soon or new prep once a plan exists. Community is correctly absent. | T6, T7, T8, T11, T14 |
| 17 · Weekly progress | Missing | Missing | Missing | Missing | No meal log in either repository. Home advertises "Progress tracking" (`no-plan-intro.tsx`). | T7, T8 |
| 18 · Swap a meal | Missing | Missing | Missing | Missing | No dated meal occurrence or replacement operation. | T7, T13 |
| 19 · First visit | Missing | Partial | Working | Partial | A valid session bypasses sign-in (`src/app/(app)/_layout.tsx` guards, `tabs/index.tsx`). Signed-out users go straight to sign-in; there is no welcome screen. | T5 |
| 20 · Registration | Partial | Partial | Working | Partial | `use-sign-up-form.ts` sends one code after a valid sign-up. Email errors also appear under Username. A failed code send and errors without a field are not shown. | T16 |
| 21 · Verification | Partial | Partial | Partial | Working | Sign-in and sign-up codes verify, reject and resend. Sign-up resend has no limit and the email cannot be corrected. No recovery flow. | T16 |
| 22 · Sign in | Partial | Partial | Partial | Working | Password, emailed code and native Google sign-in exist. No recovery link or pending state. Clerk session tasks stop without a screen (`use-finish-auth-navigation.ts`). | T5, T16 |
| 23 · Recover account | Missing | Missing | Missing | Missing | No recovery code in the app. The installed Clerk SDK provides `signIn.resetPasswordEmailCode`. | T16 |
| 24 · Set a password | Partial | Partial | Partial | Partial | Sign-up includes a single password field using Clerk's rules. No confirmation field and no reset. | T16 |
| 25 · Optional details | Partial | Partial | Partial | Working | Defaults are correct (160 lb, 5 ft 11 in, 25). No Skip and no explanation that "Prefer not to say" uses the male formula. `user-plan.json` is shared by every account on the device. | T3, T17 |
| 26 · Nutrition targets | Partial | Partial | Partial | Partial | Defaults give 1,407 kcal, 105/158/39 g and 10 weeks. Results are on a separate screen, not live. Unsaved text in `EditBox` bypasses the 90–350 lb limits because only Save clamps it. | T1, T17 |
| 27 · Preferences | Missing | Missing | Missing | Missing | No fields, storage or API. The prompt says to respect "supplied dietary restrictions", but `RecipeModelInput` has no such field. | T3, T4 |
| 28 · Settings | Partial | Partial | Partial | Working | `tabs/settings.tsx` has sync, restart and sign out. No nested pages or sign-out confirmation. It is a tab, so it does not return to the caller. | T6, T18 |
| 29 · Nutrition and diet | Missing | Missing | Partial | Partial | `GET /api/user_macros` exists but the app never calls it. | T3, T4, T17, T18 |
| 30 · Confirm new preferences | Missing | Missing | Missing | Missing | Needs stored preferences first. | T18 |
| 31 · Planning defaults | Missing | Missing | Missing | Missing | `useMealPreferences` always starts empty. | T18 |
| 32 · App preferences | Missing | Missing | Missing | Missing | No units, city, reminders or consent. `expo-notifications` is not installed. | T18 |
| 33 · Account | Partial | Missing | Partial | Partial | Settings shows name and email, read-only. Home greets with `username`, Settings with `firstName`. | T16, T18 |
| 34 · Empty week | Partial | Partial | Partial | Working | Home separates a 404 from a failure. The failure has no Retry, only "reload the app". There is no selected week. | T2, T5 |
| 35 · Recipe loading | Working | Working | Working | Working | Busy state, single request, and Back are present. `loadOrCreatePlan` shares pending work and the `key` in `select-meals.tsx` discards late results. Draft inputs do not survive relaunch (see 04). | — |
| 36 · Retry with selections | Partial | Partial | Partial | Working | A failed recipe can be retried and accepted recipes are kept. If creating or loading the plan fails (`failed`), there is no button. No preference edit when nothing is eligible. | T2, T4, T9 |
| 37 · Locked prep | Partial | Partial | Partial | Partial | A completed plan reloads with its recipes and refuses further decisions. No explicit lock, unlock, week identity or shopping progress. | T2, T7, T9 |
| 38 · New recipe | Missing | Missing | Missing | Missing | Recipes exist only inside plans. | T15 |
| 39 · Feedback | Missing | Missing | Missing | Missing | No form or delivery destination. | T19 |
| 40 · First login | Partial | Partial | Missing | Partial | `no-plan-intro.tsx` shows the benefits and a create button to anyone without a plan. Greeting is always "Good Morning". No onboarding state. | T5 |
| 41 · Swipe left to pass | Missing | Missing | Partial | Missing | Skip works by button only. The shared decision handler is ready to reuse. Gesture and animation packages are installed but unused. | T10 |
| 42 · Swipe right to add | Missing | Missing | Partial | Missing | As 41, for Accept. | T10 |
| 43 · Four pace bands | Partial | Partial | Partial | Missing | `pace-advice.ts` has three bands and puts 1.0 and 1.5 in the upper band. No comparison sheet. | T17 |
| 44 · Weight gain | Partial | Partial | Working | Working | A 170 lb goal gives 2,407 kcal and 10 weeks. Gain advice uses the wrong bands (see 43). | T17 |
| 45 · Maintenance | Missing | Missing | Missing | Missing | **Defect.** `getGoalDirection` treats equal weights as gain: 2,407 kcal, 500 above maintenance. The pace control stays visible. No test covers equal weights. | T1 |
| 46 · Calculation details | Missing | Missing | Partial | Partial | `calculateUserPlan` returns resting and maintenance energy, but no screen shows them. | T17 |
| 47 · Confirm updates | Missing | Missing | Partial | Missing | Saving overwrites targets without comparison. Existing plans are safe because they keep `macros_snapshot`. | T17 |
| 48 · Health ranges | Partial | Missing | Missing | Missing | `health-notice.tsx` is one general sentence. No ranges, sources or alternative path. | T17 |
| 49 · Ages 14 to 17 | Missing | Missing | Missing | Missing | **Defect.** `AGE_LIMITS` starts at 14 and those users receive and save adult targets. | T1, T3 |
| 50 · Low goal weight | Missing | Missing | Missing | Missing | **Defect.** No BMI check. At the default profile, a 110 lb goal still gives 1,407 kcal. | T1, T3 |
| 51 · Low energy intake | Missing | Missing | Missing | Missing | **Defect.** Default profile at 2.0 lb/week shows and saves 907 kcal; at 1.6, 1,107 kcal. | T1, T3 |

### Findings not tied to one screen

- **Setup tab dead end.** `startNewPlanIntent` runs only from Home's no-plan view and Restart. A user who already has a saved request and
  enters through the Setup tab with different answers gets "These requirements differ from your saved request", with no button.
  The only way out is Restart, which deletes every plan.
- **Visual system.** `constants/studio-colors.json` uses `#3d7b50`; the design uses `#104D39` with different surfaces, radii and type.
  Tabs are Home, Groceries, Setup, Settings; the design has Today, Recipes, Prep, Groceries and a gear. Some components hard-code colours.
- **Accessibility.** Auth buttons have no button role, and auth and weight inputs have no programmatic label. The rest of the app mostly has both.
- **People limit.** The app allows 1–5 and the backend 1–10.
- **Dark mode.** `app.json` is set to `automatic`, but the interface is light only.

## Implementation plan

Order of work:

```text
T1 safe targets ──► T3 plan without targets
      └───────────► T17 nutrition screens
T2 plan identity ─► T5 first-run routing
      ├───────────► T7 dated week ─► T8 logs and progress
      │                    └───────► T9 draft, review, lock ─► T10 swipes
      └───────────► T11 purchases ─► T14 stock
T4 food preferences ─► T18 settings pages
T4 + T7 + T9 + T11 ──► T13 swaps and batch size
T6 design shell ──► T12 cooking, T15 library, and the UI of later tasks
T16 account recovery: independent
```

Every task ends with `npm run check` in the app and `scripts/check.sh` in the backend. UI tasks also run `npm run screenshots -- <name>` and add
their screens to `SHOTS` in `scripts/screenshots/take.mjs`. New app features must be added to `ALLOWED_FEATURE_IMPORTS` in
`eslint.config.js`. API changes update `B:tests/contract/openapi.json`. New stored fields need defaults so old plans still load.

### T1 · Safe targets (P0)

- **Screens:** 26, 45, 49, 50, 51.
- **Evidence:** `features/setup/domain/calculate-user-plan.ts` `getGoalDirection`; no eligibility check before `useFinalizePlan`; `EditBox` clamps only on Save.
- **Change:** Add a third direction for equal weights. Add one pure function beside `createUserPlan` that returns ready, invalid, minor, low BMI, below
  1,000, or needs review (1,000–1,200 inclusive), using unrounded values. Use it in `user-goals.tsx`, `user-plan.tsx` and as a guard inside
  `useFinalizePlan`. Hide pace and the countdown for maintenance. Reject out-of-range text instead of accepting it.
- **Dependencies:** None. Until T3, blocked users can revise their answers but cannot plan without targets; the screen must say so.
- **API or storage:** None. Nothing is written locally or remotely for a blocked result.
- **Acceptance:** 160→160 lb gives 1,907 kcal and no countdown. Age 17 is blocked and 18 is evaluated. A 110 lb goal and any intake at or below 1,200
  cannot be saved, including through a direct `/user-plan` link. The default stays 1,407 kcal, 105/158/39 g, 10 weeks.
- **Tests:** Extend `calculate-user-plan.test.ts` and `setup-flow.test.tsx`: equal weights, ages 17/18, BMI 18.5, 999/1,000/1,200/1,201 kcal, empty and out-of-range weights.

### T2 · Reliable plan identity (P0)

- **Screens:** 01, 03, 34, 36, 37.
- **Evidence:** `B:plan_service.py` `get_user_plans` returns `plans[0]`; listed in the backend's known issues and reproduced in this audit. Setup tab dead end and missing retry buttons, above.
- **Change:** Backend: store `created_at` on new plans, define "active" explicitly, and index `value.user_id`. App: add a "Start a new plan" action to
  the conflict state, Retry to `failed` plan loading, and Retry on Home's `ErrorNotice`.
- **Dependencies:** Product decision D1. Preserve the idempotency key and shared-promise safeguards.
- **API or storage:** Additive nullable field; plans without it sort oldest. Same endpoint.
- **Acceptance:** With an abandoned plan and a newer completed plan, relaunch shows the completed one. Starting a new plan never deletes an old one. One tap on Retry sends one request.
- **Tests:** Repository and service tests with several plans and legacy documents; `home-recipes.test.tsx` and `select-meals-initialization.test.tsx` for retry and conflict.

### T3 · Plan without targets (P0)

- **Screens:** 25, 27, 29, 49, 50, 51.
- **Evidence:** `B:plan_service.py` `_macros_for` raises without macros. `macros_snapshot`, budgets and recipe limits are all required.
- **Change:** Represent "targets off" explicitly rather than as zero or missing. Skip budget checks and overage warnings for those plans. Add Skip and
  "Plan meals without targets" to setup, and show a dash where a target is absent. Ask how many meals the user eats in a day, and size
  planned meals from that rather than from the number of meals planned (D2). This also applies when targets are on.
- **Dependencies:** T1; decisions D2 and D3.
- **API or storage:** New targets mode on the user record and plan snapshot. The recipe request changes for this mode, so it needs a benchmark run
  before release. Existing plans default to targets on.
- **Acceptance:** A 16-year-old can create a plan, no adult target is shown or stored, and the choice survives relaunch.
- **Tests:** Backend plan creation, decisions and completion with targets off; stored-document contract test; app skip flow.

### T4 · Food preferences and hard exclusions (P0)

- **Screens:** 05, 10, 27, 29, 36.
- **Evidence:** `B:app/recipes/models.py` `RecipeModelInput` has no dietary field; `recipe_validator.py` has no ingredient exclusion check.
- **Change:** New backend `preferences` package (allergies, exclusions, diet, likes, cuisines). Copy the hard limits into `build_recipe_request`, enforce them in
  `validate_recipe` and again when queued recipes are prepared. Likes stay advisory. New app `preferences` feature, used as setup step 3.
- **Dependencies:** Decision D4.
- **API or storage:** `GET` and `PUT /api/preferences`, per user. Omit empty fields from the model input so today's benchmarked request is unchanged.
  The prompt text can stay as is; benchmark requests that do contain restrictions.
- **Acceptance:** An excluded ingredient is never offered, even if also liked. Changing preferences mid-selection drops queued recipes that conflict.
  If nothing is eligible, the app says why and offers Edit preferences.
- **Tests:** Validator tests for exact names, plurals and allergen families; queue invalidation; per-user isolation; a fake recipe service that returns a violation.
- **Limit:** Name matching cannot guarantee allergen safety. The copy must say to check ingredients and labels.

### T5 · First-run routing (P1)

- **Screens:** 19, 22, 34, 40.
- **Evidence:** `tabs/index.tsx` goes to sign-in or Home; `NoPlanIntro` serves both new and returning users.
- **Change:** Add a welcome route. Store onboarding completion per account. Split first login from an empty week. Fix the greeting's time and name in `home-header.tsx`.
- **Dependencies:** T2; T4 for "setup complete". Leave out "Explore a sample week" (decision D7).
- **API or storage:** Onboarding timestamp on the user record. Existing users with a plan or targets count as complete.
  Built without the timestamp: `GET /api/user_macros/status` reports whether the account has chosen targets or no targets, which every plan requires.
- **Acceptance:** A new account sees the introduction; a returning account sees Today or an empty week, on any device.
- **Tests:** Routing for signed out, new, returning with a plan, returning without a plan, and lookup failure.

### T6 · Design shell (P1)

- **Screens:** 01, 03, 07, 16, 28 directly; the base for every later screen.
- **Evidence:** Palette and tab differences above. Recipe details is a modal held in Home's state, so nothing can link or return to it.
- **Change:** Map `tokens.json` into `studio-colors.json` and `tailwind.config.js`, and replace hard-coded colours. Build Today, Recipes, Prep and Groceries
  tabs with a Settings stack above them. Give recipe details a route with stable plan and recipe IDs. Add shared sheet, segmented control and list components.
- **Dependencies:** None. Do it before building new screens to avoid restyling them.
- **API or storage:** None. Keep the `/plan`, `/pantry` and `/select-meals` links working.
- **Acceptance:** Settings opened from a recipe returns to that recipe and scroll position. Each tab keeps its own stack.
- **Tests:** Navigation tests, a new screenshot baseline, and existing screen tests unchanged in behaviour.
- **Built:** Recipe details already has the Ingredients and Steps views that T12 describes; T12 still saves checked steps. Today lists the plan's meals
  until T7 adds dates. Scroll position still needs a check on a device.

### T7 · Dated week (P1)

- **Screens:** 01, 04, 06, 16, 17, 18, 37.
- **Evidence:** `buildMealParams` discards which days were chosen; `PlanRequirements` holds only `cook_days`.
- **Change:** Send a week start and the chosen cooking dates. Expand accepted recipes into dated meal occurrences with stable IDs, building on
  `meal_schedule.py`. Add the day strip and next meal to Today.
- **Dependencies:** T2; decision D5.
- **API or storage:** Optional `week_start` and `cooking_dates` on creation, and a read endpoint for occurrences. Requirements are compared on idempotent
  retries, so saved intents without dates must keep working. Older plans stay undated.
- **Acceptance:** Choosing Monday and Thursday shows those dates. Switching days changes the meal shown. Dates follow the user's local day.
- **Tests:** Batch coverage across seven days, late cooking days, month and daylight-saving boundaries, legacy intents and plans.
- **As built:** Each batch lasts until the next cooking date, so its servings follow the chosen days. Today shows the plan's seven days, which start on
  a Monday only if the user cooks then. The app has no meal times, so "Up next" assumes breakfast ends at 11:00, lunch at 15:00 and dinner at 21:00.
- **Later plans:** With next week's plan ready, this week's stays active until it ends. T9 added the link to the later one.

### T8 · Meal logs and progress (P1)

- **Screens:** 01, 02, 16, 17.
- **Evidence:** No log storage or endpoint exists.
- **Change:** New backend `meal_logs` package storing a nutrition snapshot per occurrence. New app `progress` feature; Log and Undo on recipe details; totals on Today; a weekly view.
- **Dependencies:** T7; T3 for the targets-off display.
- **API or storage:** Idempotent `PUT` and `DELETE` per occurrence, `GET` by date range. Logs are separate from plans, so Restart does not delete history.
- **Acceptance:** Two taps create one log. Undo restores the day and week and leaves the other six days alone. A day without entries reads "No logs", not zero.
- **Tests:** Idempotency, user isolation, rollback on failure, snapshot unchanged after a recipe edit.
- **As built:** One log is one serving. The app changes its totals only after the server confirms, so a failure leaves nothing to roll back. A meal can
  be logged from its day onwards, not before. Totals count every plan's logs for a day. Progress runs Monday to Sunday and also lists the chosen day's
  meals, so a log can be undone after its plan is gone.
- **Limits:** A plan without dates has no occurrences, so its meals cannot be logged. Progress opens only from Today's nutrition panel, so with no dated
  plan the user cannot reach their history. The panel compares past days with today's targets, because old targets are not kept.

### T9 · Draft, review and lock (P1)

- **Screens:** 04, 05, 06, 36, 37.
- **Evidence:** `_complete_plan` finalises on the last accept; rejecting clears the queue, so nothing can be undone.
- **Change:** Add a review state between the last accept and completion. Build the grocery list when the user locks. Support undo of the last decision and
  replacement of one recipe. Persist the prep draft. Add a review screen to `features/plan`.
- **Dependencies:** T2, T7. Unique recipe count needs decision D6.
- **API or storage:** New status plus `lock`, `unlock`, `undo` and `replace` operations using the existing `revision` check. This changes the public status
  values: ship app support for the new status before the backend uses it. Completed plans count as locked.
- **Acceptance:** Double-tapping Lock produces one locked plan and one list. A failed lock leaves the review editable. Undo restores the card and count.
- **Tests:** Extend `test_overlapping_plan_requests.py`, `test_candidate_decisions.py`, contract tests and `select-meals-initialization.test.tsx`.
- **As built:** The review is its own app feature, because it needs both `plan` and `recipes`. The app asks for a review when it accepts a recipe, so
  the backend can be released first and older apps still complete plans. A plan keeps its old recipe until the user accepts another. Locking is refused
  if the user has ruled out a food since. Undo covers the last choice only, and not after a replacement or a lock.
- **Differs from the design:** A review row opens the recipe, and "Change" is a separate button, because a replacement costs a paid request and takes
  time. The confirmation before unlocking is new.
- **Limits:** An unlocked plan disappears from Today until it is locked again. Unlocking hides the grocery list; since T11 it keeps the purchases.

### T10 · Swipe decisions (P3)

- **Screens:** 41, 42.
- **Evidence:** Buttons only in `candidate-actions.tsx`; `requestInFlight` in `use-recipe-selection.ts` already prevents double decisions.
- **Change:** Wrap `CandidatePreview` in a gesture that calls the same `accept` and `skip`. Use the token thresholds and respect Reduce Motion.
- **Dependencies:** T6, T9.
- **API or storage:** None.
- **Acceptance:** A short drag returns; a full swipe decides once; a swipe plus a tap sends one request; vertical scrolling never decides.
- **Tests:** Threshold function unit tests, combined swipe and tap test, device check.
- **As built:** `swipeable-card.tsx` uses the gesture and animation packages that were already installed, so the root layout now has a
  `GestureHandlerRootView`. With Reduce Motion on, the card stays still, the label still shows and the swipe decides at once.
- **Differs from the design:** The labels read "Accept" and "Skip", like the app's buttons. No next card lies underneath, because the app has one recipe
  at a time and makes the next after a decision.
- **Limits:** Checked with touch in Chrome only. The device check on iOS and Android is still to do.

### T11 · Purchases and grocery detail (P1)

- **Screens:** 03, 13, 14, 16.
- **Evidence:** `PantryItem` has only name, quantity and unit; `GroceryRow` is static.
- **Change:** Give each item a stable ID, aisle and contributing recipe IDs. Add purchase toggles with optimistic update and rollback, filters, counts and an item sheet.
- **Dependencies:** T2. Coordinate with T9, which moves when the list is created.
- **API or storage:** Additive response fields and an idempotent `PUT` for purchased state. Store item records on the pantry. Derive IDs for existing
  lists; recipe links for them can be rebuilt from the plan's accepted recipes. Return the plan ID in a new field, because `generation_id` is the pantry's.
- **Acceptance:** Two recipes using an ingredient produce one item listing both. A failed toggle restores the check and count and offers Retry. Purchases survive relaunch.
- **Tests:** Extend `test_pantry_service.py` and `pantry.test.tsx`: IDs, contributors, rollback, repeated taps, return with filter kept.
- **As built:** Item IDs come from the name and unit, and recipe links are worked out from the plan's accepted recipes on each read, so older lists have
  both without a migration. A purchase stores the quantity bought: an item stays bought after the plan is changed unless it now needs more. Aisles are
  guessed from the name by word lists in `B:app/pantry/aisles.py`. Today shows how many items are left.
- **Differs from the design:** No "Swap". Unknown foods go under "Other". A row opens its details, with an arrow
  where the design has "Swap". The page keeps its own subtitle instead of the week and batch count.
- **Limits:** The whole-item estimate stays on the row, but the exact recipe total is now in the item's details.

### T12 · Cooking view (P2)

- **Screens:** 02, 08, 09.
- **Evidence:** Static ingredients and steps in `recipe-details.tsx`.
- **Change:** Split the page into Ingredients and Steps. Save checked steps by user, plan and recipe through `src/lib/file-storage.ts`. Label shared ingredients.
- **Dependencies:** T6.
- **API or storage:** Device-only storage to start; validate on read. No API change.
- **Acceptance:** Checked steps survive relaunch and do not log a meal.
- **Tests:** Hook tests for resume, account separation, corrupt data and storage failure.
- **As built:** Each user, plan and recipe has its own small file with the positions of the checked steps. The Steps tab counts them, and the
  button beside "Log meal" opens the steps, or returns to the ingredients. It is also there when no meal can be logged, because users cook ahead. An
  ingredient says how many other recipes of the plan use it, matching names as the grocery list does.
- **Differs from the design:** "Keep cooking" replaces "Continue cooking", which does not fit on a phone. No "Swap" or "Edit servings" (T13), and no links to groceries and preferences below the steps. The nutrition of each
  ingredient stays on its row. A line of text says when all steps are done, instead of a passing message.
- **Limits:** Checked steps stay on one device. If they cannot be saved, the checklist works until the page closes, without a warning. Old files are
  not deleted.

### T13 · Previewed changes (P2)

- **Screens:** 08, 10, 11, 12, 18.
- **Evidence:** No substitute, scaling or replacement operation exists.
- **Change:** One backend proposal service: calculate effects, return a preview, then apply only if the plan revision is unchanged. Use it for ingredient
  substitutes, batch size and meal swaps. One shared app preview sheet.
- **Dependencies:** T4, T7, T9, T11; decision D8.
- **API or storage:** `POST` to preview and to confirm. Plans and pantries are separate documents, so all-or-nothing updates need either a Mongo
  transaction (requires a replica set) or the list stored with the plan. Choose this before starting. Show cost as unknown without price data.
- **Acceptance:** Cancel changes nothing. One onion becomes two shallots across both recipes together, or neither changes. Two to three servings scales
  ingredients by 1.5 with per-serving values fixed. Logged meals keep their nutrition.
- **Tests:** Stale proposal, injected failure between writes, exclusion conflicts, purchased originals, rounding.
- **Built so far:** The grocery list is worked out from the plan's recipes on each read, so a change saves one document and needs no transaction.
  Only purchases are stored apart. `POST .../changes/preview` and `POST .../changes` handle batch size; the second refuses a plan whose revision
  changed. "Edit servings" on a recipe shows the grocery changes, portions left over or short, and bought food that is no longer enough.
  "Swap" replaces an ingredient in every recipe that uses it, or in none. Options come from a table of about 55 foods, without the foods the
  user avoids, and the original can always be put back. No pair needs more cooking than the steps give.
  "Swap" on a meal of Today lets two meals change places, with each day's calories and protein before and after. The plan stores the slot of
  the recipe eaten at a traded meal, so portions and groceries stay the same.
- **Differs from the design:** A meal swap trades two meals instead of changing one, so no batch ends up short or left over.
- **Limits:** Only meals from one cooking day can change places, because a meal cannot be eaten before it is cooked. A plan with one meal a day,
  or without dates, therefore has no meal swaps. Logged and past meals stay in place. The substitute table awaits the dietitian's review. "Swap" appears only for ingredients in it. After a swap, the recipe's name
  and photo stay the same. A swapped-out food that the user then rules out is still in the steps, which stops the plan from being locked again.
  Steps are not rewritten, so they name the original food and which number of servings their amounts are for. Costs are not shown: a price source comes later
  (D8), and should also influence which recipes are recommended.

### T14 · Stock and use soon (P3)

- **Screens:** 03, 15, 16.
- **Evidence:** `fresh_days` is never set; `inventory` means recipe demand, not stock.
- **Change:** Add separate stock lots with quantity and optional expiry. Deduct usable stock once. Do not repurpose `inventory`.
- **Dependencies:** T11; decision D9.
- **API or storage:** New stock collection and endpoints.
- **Acceptance:** Stock is deducted once. An unpurchased item never shows an expiry date.
- **Tests:** Partial stock, incompatible units, expired lots, unknown expiry.
- **As built:** `/api/stock` stores what the user has at home. Which plan uses it is worked out on each read in `B:app/stock/allocation.py`, so no
  part is counted twice. The list asks only for the rest. After an item is ticked, "Add date" records the amount bought and, optionally, its
  date; anything extra shortens later lists. "Use soon" on Today shows food with three days or fewer left, with the recipes that use it in time.
- **Differs from the design:** "Use soon" can list several foods, and each can be removed there. Dates are chosen from the next two weeks.
- **Limits:** Food matches a grocery only by the same name and a unit that converts: "Onion" does not cover "Red onion", nor pieces grams. The app
  assumes that recipes are cooked on their cooking day. Food can be added only from a grocery on the list. Plans are generated without regard
  to food at home.

### T15 · Recipe library and personal recipes (P2)

- **Screens:** 07, 38.
- **Evidence:** Recipes exist only inside plan documents.
- **Change:** Backend storage and routes for private recipes, reusing `RecipeDetails`. Library tab and a validated create form in `features/recipes`.
- **Dependencies:** T6.
- **API or storage:** `GET` and `POST /api/recipes`, per user, with an idempotency key. Nutrition may be unknown, so do not require macros.
- **Acceptance:** Invalid fields keep their text. Double-tapping Save creates one recipe. The locked week is unchanged.
- **Tests:** Validation, isolation, idempotency, list refresh.
- **As built:** `GET /api/recipes`, `PUT` and `DELETE /api/recipes/{id}` in the backend's `personal_recipes` package. The app makes the ID and
  keeps it for a second try, as for food at home, so there is no `POST` with a key: text corrected after a lost reply still ends as one recipe.
  Recipes shows the week, the user's own recipes and whether the plan is locked. Own recipes have checkable steps and can be deleted.
- **Differs from the design:** Ingredients and steps are stored as the user's own lines, not as `RecipeDetails`, which would need made-up nutrition,
  time and difficulty. There is one Create recipe button instead of two, because the corner holds Settings.
- **Limits:** Own recipes cannot be edited, added to a plan or groceries, or logged. They are not checked against allergies. Leaving the form
  discards its text.

### T16 · Account recovery and sign-up polish (P1)

- **Screens:** 20, 21, 22, 23, 24, 33.
- **Evidence:** No reset flow; field error under the wrong input; errors only logged to the console; no pending guard on Sign In.
- **Change:** Add reset hooks using Clerk's `resetPasswordEmailCode`, a new-password form with confirmation, and a screen for the reset-password session task.
  Reuse `useCountdown` for sign-up resend. Show errors that have no field. Label inputs for assistive technology and system autofill.
- **Dependencies:** None. Name and email editing come with T18.
- **API or storage:** Clerk only. Confirm the instance's settings first (V2).
- **Acceptance:** Recovery updates the existing account and never creates one. A wrong code stays on the step. Mismatched passwords stay editable. One tap sends one email.
- **Tests:** Extend `email-code.test.tsx` for reset, expiry, resend, mismatch and send failure.
- **As built:** `/reset-password` goes email → code → new password on a Clerk sign-in, never a sign-up. Saving signs out other devices. An account with
  two-step verification then gets the usual sign-in code. While a session has a task, `(app)/_layout.tsx` shows `SessionTask` instead of every page:
  `reset-password` sets a password with the same calls as Clerk's own component; any other task says so and offers Sign out. Problems come from the error
  each Clerk call returns, not from Clerk's shared `errors`, which would carry a sign-in error over to the reset page. Changing a password while signed in is
  left for T18. Checked with a mocked Clerk only: V2 is still open.

### T17 · Nutrition screens (P2)

- **Screens:** 25, 26, 29, 43, 44, 46, 47, 48.
- **Evidence:** Results are on a separate page; three-band advice; no breakdown, comparison or guidance.
- **Change:** Show the live estimate on the goals screen. Replace `paceAdvice` with four bands. Add sheets for pace comparison, calculation and health
  ranges. Read saved targets and require confirmation when they already exist.
- **Dependencies:** T1, T6; T3 for the path without targets; decision D3 for health copy.
- **API or storage:** Uses the existing `GET` and `POST /api/user_macros`. If measurements must be restored, store them per account; do not read today's shared `user-plan.json`.
- **Acceptance:** 0.5, 1.0 and 1.5 fall in the lower band. The default breakdown shows 1,733, 1,907 and 1,407. Cancelling keeps saved targets; saving leaves logs and locked plans alone.
- **Tests:** Band boundaries for loss and gain, sheet close restores the draft, cancel and failed save.
- **As built:** The estimate is on the goals page and changes as the user types, so the separate `user-plan` page is gone and setup has five steps. “Use these
  targets” first reads the saved ones. If they differ, a sheet shows both and nothing is saved until the user confirms; if they cannot be read, nothing is
  saved. Measurements are still not restored. The estimate sits above the pace
  advice, not below it as in the design: the tab bar leaves less room, and on an iPhone 17 it was off screen while the slider moved. The current targets on the Nutrition and diet page (29) come with T18. The pace and health text needs the
  dietitian's review (D3).

### T18 · Settings pages (P2)

- **Screens:** 28, 29, 30, 31, 32, 33.
- **Evidence:** Settings has only sync, restart and sign out.
- **Change:** Pages for nutrition and diet, planning defaults, app preferences and account. Compare old and new preferences and list conflicting locked meals without changing them.
- **Dependencies:** T4, T6, T17 for nutrition, T9 for planning defaults.
- **API or storage:** Extend the user record with planning defaults and units. Reminders need `expo-notifications` and a native build. Name and email go through Clerk.
- **Acceptance:** New drafts use saved defaults; locked plans keep their quantities. Denied notifications stay off. A failed email change keeps the old address.
- **Tests:** Preference diff and conflicts, defaults applied to new drafts only, permission denied, failed saves.
- **As built, part 1 (28–31):** Settings sums up targets, diets and defaults, and signing out asks first. Nutrition and diet reuses the setup forms, so
  recalculating targets leaves unsaved food answers in place. Saving preferences first shows old and new values and names the recipes in this week's
  and the next plan that no longer fit (`POST /api/plan_generations/restriction_conflicts`); if that check fails, nothing is saved. Planning defaults
  (`/api/planning_defaults`) hold people, meals eaten per day and meals to plan. The design's planning window and leftovers are left out: days are
  picked each week (D5) and nothing in the app would use either. Its review step is left out for defaults, which change no plan.
- **As built, part 2 (32–33):** Account changes the first name, email and password through Clerk. A new address becomes the main one only after its code
  is accepted; the old address stays on the account and still signs in. The design's "Reset password" is a "Change password" page that asks for the
  current one, or "Set a password" for someone who joined with Google. App preferences holds units and prep reminders. City and usage data are left out
  (D12). Units are kept in the Clerk account, so the backend did not change; they apply to body weight, height and pace, not to recipes or groceries.
  Reminders are local notifications at 9 am on the cooking days of locked plans, this week's and the next. They are off by default, kept per phone,
  removed at sign-out and not offered on the web. They are set again whenever Today loads a plan, so a change made on another device reaches this
  phone only when the app is opened. Push notifications stay disabled in `app.json`.
- **Needs in Clerk:** "First and last name" switched on, and email addresses that users may change. Not tried with a live account.

### T19 · Feedback (P3)

- **Screens:** 39.
- **Evidence:** No destination exists.
- **Change:** Form, preview and submission.
- **Dependencies:** Decision D10. T6.
- **API or storage:** Depends on the destination.
- **Acceptance:** Closing the preview sends nothing. Success appears only after confirmed delivery.
- **Tests:** Close, failure, retry and success.
- **As built:** `PUT /api/feedback/{id}` saves the rating and comment in the `feedback` collection, with the user's ID and the time. The preview says
  so. There is no route to read it: until there is a review tool, read the collection in the database.
- **Differs from the design:** No rating is chosen at first, because "Easy" would be sent by people who never answered.

### T20 · Recipe photos (P2)

- **Screens:** 01, 02, 05, 07.
- **Evidence:** The app could show a recipe's `image`, but the backend always left it empty.
- **Change:** Generate a low-quality photo for each offered recipe in the background and serve it at an unguessable link. Show the placeholder until
  it loads or when it fails, and label it "AI illustration". Delete the photos of skipped recipes.
- **Dependencies:** Decision D11.
- **API or storage:** `image` holds a path on the backend; a public photo endpoint; a Docker volume. Older recipes keep an empty `image`.
- **Acceptance:** Nobody waits for a photo, and a failed one never affects its recipe. Fake recipes cost nothing.
- **Tests:** Late, failed and deleted photos; loading without signing in; retries in the app.

### T21 · Limits on AI spending (added for the first release)

- **Not in the design.** Each new recipe costs money, so users must not be able to ask for endless ones.
- **As built:** In any seven days a user may skip or replace 10 recipes, and starts no plan that would bring them above 60 new recipes. All users
  together may cost an estimated $5 in a UTC day. The server counts, so restarting a plan or signing in elsewhere gives nothing back.
- **Screens:** Recipe selection shows the skips left from three down. Without any, Skip is off and the page says when it returns; accepting still works.
- **Limits:** A plan already started can be finished after a weekly limit, but not after the daily one. Undoing a skip does not give it back. A skip
  can make several new recipes, because the rest of the batch is made again, so a user with a large plan can reach 60 recipes before 10 skips.

### T22 · Account deletion (added for the first release)

- **Not in the design.** Apple requires it in apps where people can create an account.
- **As built:** Settings, Account, "Delete account" asks once, then `DELETE /api/me` deletes everything saved for the user and last the Clerk account.
  A deletion that fails halfway can be repeated. The phone then deletes its own files about the user and signs out.
- **Kept:** What the user cost each day, without saying whose it was, because it counts towards the daily limit.
- **Limits:** The weekly limits belong to the account, so a new account starts with a full allowance; only the daily limit then holds. A recipe
  being made on another device during the deletion can leave a record of its count behind. Not tried with a live Clerk account.

## Verification tasks

| ID | Unknown | Smallest check |
| --- | --- | --- |
| V1 | Native layout, pickers, slider, keyboard and secure session storage | Run sign-in through groceries on an iOS simulator and an Android emulator. |
| V2 | Clerk settings: password reset, required username, session tasks, native Google sign-in | Inspect the Clerk dashboard and use a throwaway test account. |
| V3 | Whether the deployed backend matches this commit | Compare its `/openapi.json` with `B:tests/contract/openapi.json`. |
| V4 | Active plan order in real MongoDB | Repeat the two-plan case in the development database. |
| V5 | Live recipe quality and time under restrictions | Run the benchmark with allergy scenarios. Uses paid API credits. |
| V6 | VoiceOver, TalkBack, large text, Reduce Motion, contrast | Device pass over each finished flow. |

Cross-screen tests to add as their tasks land: sign-up to first plan; target-free setup and relaunch; lock and reopen; linked swap with a forced failure;
purchase sync failure; log and undo across Today and the week.

## Decisions needed

| ID | Question | Recommendation | Blocks |
| --- | --- | --- | --- |
| D1 | Which plan is "active" when several exist? | **Decided:** the plan for the current week, with all its meals selected. A new plan is suggested when the user ends it or its week finishes. Until T7 adds dates, a week is seven days from the last recipe chosen | T2 |
| D2 | How are portions sized when targets are off? | **Decided:** normal household servings. Also ask how many meals the user eats in a day, separately from how many Nutra should plan. Someone who plans one meal may want a normal share of the day (about a quarter to a third) or may eat all their calories in it | T3 |
| D3 | Who reviews eligibility rules and health copy? | **Decided:** a dietitian, before release. T1 can proceed with the stricter behaviour | T3, T17 |
| D4 | Free-text or fixed allergens? | **Decided:** a fixed list for common allergens plus free-text exclusions | T4 |
| D5 | When does a week start, and what covers days before the first cooking day? | Decided in T7: the user picks days in a Monday-to-Sunday week, and the plan covers seven days from the first one | T7 |
| D6 | Should unique recipe count be separate from days × meals? | **Decided:** not now. The count stays cooking days × meals, because changing it alters the batch and budget model | — |
| D7 | Sample week and Community | Leave out of the first release, as the handoff allows | — |
| D8 | Sources for substitute ratios and prices | **Decided:** a small substitute table that the dietitian reviews. No costs for now; an API with current sales may come later | T13 |
| D9 | How does stock at home get entered? | Built as recommended, not yet confirmed: offer to add items when marked bought; expiry stays optional | T14 |
| D10 | Where does feedback go? | Decided: the backend's MongoDB. A tool to review it comes later | T19 |
| D11 | Where do recipe photos come from? | Decided: generated for each offered recipe and labelled as illustrations; see T20 | Visual match for 01, 02, 05, 07 |
| D12 | Should App preferences ask for a city and for usage data? | **Decided (2026-12-27):** leave both out for now, because nothing uses them. Ask for a city once there is a grocery price source (D8): local prices are its only purpose. Ask about usage data only if the app starts to collect any | T18, D8 |

## Assumptions

- The app and backend can be released separately, so API changes are additive first and existing plans must keep loading.
- The misspelled API fields (`ingridents`, `protien`, `recipies`) stay.
- The four "Defect" rows are treated as gaps to fix now, because they save unsuitable targets regardless of the redesign.
