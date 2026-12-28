# Nutra app

The Nutra meal planning app for iOS, Android and web, built with [Expo](https://docs.expo.dev/) and Expo Router.
It calculates nutrition targets, helps pick recipes that fit them, and turns the plan into a grocery list.
It needs the Nutra backend, which lives in a separate repository.

## Get started

1. Install dependencies with `npm install`.

2. Create `.env`:

   ```dotenv
   EXPO_PUBLIC_ADDRESS=api.example.com
   EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
   ```

   `EXPO_PUBLIC_ADDRESS` is the backend's host without a protocol. The app always calls
   `https://<host>/api/...`, so the host must serve HTTPS, for example through a tunnel, and be
   reachable from the phone. Fully reload the app after changing either value. Expo puts
   `EXPO_PUBLIC_` variables in the app bundle, so never store a secret in one.

3. Start the app with `npm start`, then open it on a simulator, a device or the web.

### With a backend on your machine

In the backend repository run `make run`. Then, here, run one of:

| Command | Opens the app in |
|---|---|
| `make web` | A browser |
| `make ios` | An iPhone 17 simulator. For another: `make ios IOS_SIMULATOR="iPhone Air"` |
| `make ios-open` | The same, without building again: for most days, and when `make ios` built the app but could not open it |
| `make android` | The Android emulator |
| `make phone` | A phone on the same Wi-Fi. Start the backend with `make run HOST=0.0.0.0` |
| `make phone-app` | An iPhone connected by cable, as the release version. It uses the backend in `.env`; for one on the same Wi-Fi add `ADDRESS=http://<this machine's address>:8000` |

`make ios` builds the native app, because Clerk's native parts do not run in Expo Go. It needs Xcode and Homebrew's Ruby
(`brew install ruby`), installs its own CocoaPods in `vendor/`, and wants about 5 GB of free disk. The first build is slow.

All except `make phone-app` ignore `EXPO_PUBLIC_ADDRESS` in `.env` and use `http://` on your machine. Saved plans are kept per backend address.

## Checks

| Command | What it does |
|---|---|
| `npm run check` | Type check, lint and tests |
| `npm test -- __tests__/pantry` | One test file |
| `npm run screenshots -- <name>` | Saves every screen to `screenshots/<name>/` and lists those that differ from `screenshots/baseline/` |
| `make ios-check` | Opens the main screens in the native app on the simulator, fails on an error, and saves `screenshots/ios/`. Run `make ios` once first, and again after changing a native package |

Screenshots use the web build with fake data, need Google Chrome, and never contact Clerk or the backend.
Take `baseline` before a change that should not alter the appearance. The images are not committed.
`make ios-check` uses the same fake data. It does not tap or type, so gestures, the keyboard and autofill still need a look by hand.

GitHub runs `npm run check` on every pull request. Lint also enforces which features may import each other; the list is
in `eslint.config.js`. Bugs we know about are in [known issues](docs/known-issues.md).

## Plan creation requests

Creation sends an `Idempotency-Key` header; the JSON requirements body is unchanged.
The app writes the key and requirements to a user/backend-specific file before
sending a POST, then reuses that intent after retries, remounts, and app restarts.
A storage failure stops the request. “Create My Plan” on Today starts a new intent.
Changing requirements within an existing intent requires starting a new plan;
HTTP 409 conflicts do not silently generate a replacement key.

Keys are local to each device. Multiple devices must receive the same intent key
through a separate sharing/sync mechanism to refer to the same creation. Locally
generated keys on different devices represent different intents.

## Today and Recipes

Today asks the backend for the signed-in user's plan: `GET /api/plan_generations/active_plan_generation?today=<date>`, then
`/recipies` and `/occurrences` under `GET /api/plan_generations/{generation_id}`. A `generationId` URL parameter skips the
first request and loads that plan, unless its week is over. Today does not read `user-plan.json`; setup writes that file for a later feature.

Today shows the "Create My Plan" screen when there is no active plan, the plan no longer exists, or it has no
recipes. Any other failure shows an error message.

A plan with cooking dates shows its seven days, and the meals of the chosen day. A plan made before the app asked for dates
lists all its recipes. Today follows the day on the device and loads afresh when that changes.

A recipe's photo is made after the recipe is offered, so `components/recipe-photo.tsx` shows a placeholder and tries again
for about a minute.

Recipes load once per page mount and day. Re-renders, opening recipe details and switching tabs do not fetch again, and
there is no polling or automatic retry. Today updates without remounting when the user presses **Sync recipes** or
**Restart plan** in Settings, or leaves a page that changes the plan. Opening Today with a different `generationId` loads afresh.

Checked cooking steps are saved on the device for each user, plan and recipe, in `src/features/recipes/api/checked-steps.ts`.
They never log a meal, and they do not follow the user to another device.

**Edit servings** and **Swap** on a recipe ask the server what the change would do, and save it only when the user confirms. A swap changes
every recipe that uses the ingredient. **Swap** on a meal of Today works the same way: two meals from one cooking day change places, so
portions and groceries stay the same. The confirmation names the plan's revision, so a plan that changed after the preview is not overwritten. It is never sent again automatically.

## Food at home

A grocery's details and the "Add date" offer after ticking it record food at home, with an optional use-by date. The server subtracts it from
the grocery lists; the app never does this sum itself. Today shows **Use soon** when a date is three days away or less. The app never guesses a
date, and shows none for food that is not at home.

## Choosing recipes

A recipe can be accepted or skipped with the buttons, or by swiping its card right or left. Both use the same handler, which sends one
request at a time. The swipe distance and angle are in `src/features/plan/domain/swipe-decision.ts`. Jest has no native code, so
`test-support/setup-motion.js` replaces the animation packages in tests.

## Review and lock

Choosing the last recipe opens `/plan-review?generationId=<plan-id>`. The plan then has the status `IN_REVIEW`, and each recipe can
still be changed. **Lock plan** completes it and makes the grocery list. **Unlock** returns it to review and hides the list. Today
shows a plan only while it is locked, and links to the plan for a later week.

The app opts in by sending `review: true` when it accepts a recipe. A server without this feature ignores it and completes the plan,
which then opens as locked. Undo takes back only the last choice; the plan names its recipe in `undoable_recipe_id`, and requests send
that ID so that a double tap cannot undo two choices.

The answers on the "Make room for good food" page are saved on the device for each user until the plan is locked.

## Meal logs and progress

A dated meal is logged on its recipe page, with `PUT` or `DELETE` on
`/api/plan_generations/{generation_id}/occurrences/{occurrence_id}/log`. Today and `/progress?day=<date>` add up
`GET /api/meal_logs?start=<date>&end=<date>` and compare it with the targets from `GET /api/user_macros`.

`src/features/progress/api/meal-log-store.ts` keeps one copy of the logs in memory for each user, so every page agrees. It
changes only after the server confirms, and nothing is retried automatically. Logs reload each time a page is opened. A day
without logs reads "No logs", because the app does not know what was eaten; it is never shown as zero.

## Pantry

Groceries live in the bottom navigation's **Groceries** tab. Opening the tab directly
loads the current saved plan; no saved plan shows a link to Today to get started.
The list exists once the plan is locked. The locked plan and Today both offer **View groceries**, which opens Groceries.
The protected route `/plan?generationId=<plan-id>` uses the existing query-parameter convention and
exports as a static page, allowing direct navigation and refresh for arbitrary
plan IDs without generating individual pages at build time. Older `/pantry` links
redirect into the Groceries tab, preserving the plan ID. **Back to plan**
resumes `/select-meals?generationId=<plan-id>` through an authenticated GET;
a missing linked plan never triggers creation of a replacement.

Pantry fetches `/api/pantry_items?generation_id={plan-id}` using the Clerk
authenticated client. It ignores the response's `generation_id` (a pantry UUID),
preserves every item row and original quantity. Familiar raw produce and eggs show
approximate whole shopping items, with original recipe totals underneath; known
count units get natural names such as "12 eggs". Unsupported foods and measures
keep their supplied quantities without fixed decimal rounding. See
[grocery quantity rules and sources](docs/grocery-quantities.md) for coverage and
limitations. Very small unconverted quantities may use scientific notation. The list cannot be edited.

Items are grouped by the aisle the server gives them; an aisle the app does not know shows under **Other**. Ticking an item shows at once
and sends `PUT /api/plan_generations/{plan-id}/grocery_list/{item-id}/purchase`. If that fails, the tick and the count go back and
**Try again** sends every failed change once more. The server keeps ticks when a plan is unlocked and locked again, unless the plan
then needs more of the item. Pressing an item's name shows the recipes that use it. Today shows how many items are left.

State is scoped to the signed-in user and route plan. Each focus and explicit retry
fetches fresh data, including after completion of recipe selection. A list already on screen stays there meanwhile, so the filter and
scroll position survive opening a recipe, and it stays with a notice if it cannot be refreshed. A missing
pantry triggers a plan-status GET so only `IN_PROGRESS` plans show completion
instructions. Completed or cancelled plans offer retry. Missing plans, session
expiry, malformed responses, and service failures have distinct error handling;
only a successful empty `items` array shows the empty state. Session expiry offers
Clerk sign-out followed by the existing sign-in routing flow.

## Design theme

Setup, authentication, Plan, and Settings follow the supplied Figma Make design:
forest green, warm off-white backgrounds, sage selections, rounded cards, and
segmented setup progress. `constants/studio-colors.json` is the only colour palette; use it
through the `studio-*` Tailwind classes, or import it where a prop needs a raw colour.

`components/design/glass-surface.tsx` provides small glass surfaces for setup
navigation, the Continue area, recipe labels, and account controls. It uses
[Expo GlassEffect](https://docs.expo.dev/versions/latest/sdk/glass-effect/) when
the native API is available, blur on supported fallback platforms, and a solid
surface on Android or when Reduce Transparency is enabled. Glass is decorative;
the controls and their accessibility labels remain ordinary React Native views.
