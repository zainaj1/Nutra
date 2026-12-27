# Known issues

Found during the December 2026 refactor and left as they were. Remove an entry when it is fixed.

- "Prefer not to say" uses the male calorie formula. The app now says so; the formula itself waits for the dietitian.
- "Sedentary" is preselected, so targets can rest on an activity level nobody chose.
- `user-plan.json` holds weight, height, age and goals under one name shared by every account on the device. It is
  written for a later feature and nothing reads it yet. Before anything does, store it per user and validate it on read.
