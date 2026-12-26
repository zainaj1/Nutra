# Known issues

Found during the December 2026 refactor and left as they were. Remove an entry when it is fixed.

- Home always says "Good Morning".
- Home's tip descriptions run past the edge of their cards on a 390-point-wide screen (seen on web).
- Sign-up shows the **email** error under the username field, which also opens the email keyboard.
- Sign-in with `needs_second_factor` opens the code screen without sending a code.
- Clerk session tasks, such as a forced password reset, have no screen, so sign-in stops there.
- "Prefer not to say" uses the male calorie formula.
- "Sedentary" is preselected, so targets can rest on an activity level nobody chose.
- `user-plan.json` holds weight, height, age and goals under one name shared by every account on the device. It is
  written for a later feature and nothing reads it yet. Before anything does, store it per user and validate it on read.
