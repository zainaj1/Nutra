# TestFlight checklist

How to get Nutra to testers. Written on 28 December 2026 from the pages linked below; nobody has followed it yet, so trust the
screen over this text. Email and password only: Google and Apple sign-in come later (`social-sign-in.md`).

Ready in the repository: bundle ID `nz.nutra`, Apple team `3A5LXQH6T2`, iPhone only, version 1.1.0, build numbers that count up by
themselves, and the answer to Apple's encryption question. Clerk's live domain already recognises the app.

## 1. Test the live setup on your own phone

- [ ] In `.env`, set `EXPO_PUBLIC_ADDRESS=api.nutra.nz`, without `https://`. A build keeps its address for good, so use the domain and
      not Render's own address. `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` must start with `pk_live_`.
- [ ] In Render, check that `CLERK_SECRET_KEY` starts with `sk_live_`. If it does not, sign-in works but nothing loads.
- [ ] In Clerk's production instance, check that email and password sign-up is on, and Google and Apple are off.
- [ ] Run `make phone-app`. The new bundle ID installs a second Nutra; delete the older one.
      If it stops at `does not support the Associated Domains capability`, run `open ios/nutra.xcworkspace`, select the **nutra**
      target, then **Signing & Capabilities**, and wait until Xcode has made a profile for `nz.nutra`. Then run it again. Expo does
      not ask Apple for a new profile itself.
- [ ] With a new throwaway account: sign up, allow AI, make a four-meal plan and wait for its photos, log a meal, reset the password,
      and delete the account. Time the plan.

If a long plan fails after about two minutes, check the `api` record in Cloudflare. It should be **DNS only**, because Cloudflare's
proxy ends slow requests.

## 2. Make the app in App Store Connect

- [ ] In [App Store Connect](https://appstoreconnect.apple.com), accept any waiting agreement under **Business**.
- [ ] **Apps**, **+**, **New App** ([Apple's guide](https://developer.apple.com/help/app-store-connect/create-an-app-record/add-a-new-app/)):
      platform iOS, your name for the app, your language, bundle ID `nz.nutra`, SKU `nutra-ios`, full access.
      The name must be free across the whole App Store, so have a second choice.

If `nz.nutra` is not in the list, register it under [Identifiers](https://developer.apple.com/account/resources/identifiers/list) first.

## 3. Give Expo the live settings

Expo builds on its own servers and never sees `.env`. From this folder, once and after each change to `.env`:

```bash
npx eas-cli env:push production --path .env
npx eas-cli env:list production
```

- [ ] The list shows the address `api.nutra.nz` and a key that starts with `pk_live_`, and nothing else. Both are public values.
      Never push the backend's `.env`: it holds secrets.

## 4. Build and upload

- [ ] Run `npm run check`, and commit, so that you know what testers have.
- [ ] Build and send it to Apple:

```bash
npx eas-cli build --platform ios --profile production --auto-submit
```

- [ ] Sign in with your Apple Developer account when asked, and let Expo make the certificate, the profile and the App Store Connect key.
- [ ] Wait for Apple's processing after the upload, usually 5 to 15 minutes.

**If you already turned on Sign In with Apple for `nz.nutra`:** Expo matches Apple's settings to the app, so this build turns it off again
([source](https://docs.expo.dev/build-reference/ios-capabilities/)). To keep it, tick **Associated Domains** for `nz.nutra` in Apple's
Identifiers yourself, and put `EXPO_NO_CAPABILITY_SYNC=1` in front of the build command.

Expo's free plan includes [15 iOS builds](https://expo.dev/pricing), so test with `make phone-app` first.

## 5. Internal testers: no review by Apple

For up to 100 people in your App Store Connect team
([Apple's guide](https://developer.apple.com/help/app-store-connect/test-a-beta-version/add-internal-testers/)).

- [ ] Under **Users and Access**, invite each person. **Marketing** or **Developer** is enough.
- [ ] In the app, **TestFlight**, **+** beside **Internal Testing**: name the group, add yourself and the others.
- [ ] Everyone installs Apple's TestFlight app and opens the invitation.
- [ ] Repeat the test from part 1 with the TestFlight version before telling the others to start.

## 6. External testers: Apple reviews the first build

For up to 10,000 people by email or link
([Apple's guide](https://developer.apple.com/help/app-store-connect/test-a-beta-version/invite-external-testers/)).

Before inviting anyone outside the team:

- [ ] Finish `privacy-policy.md` and publish it at `https://nutra.nz/privacy`. The app links to it, and nothing is there yet.
      `npm run website -- --release` makes the page in `website/dist/`, and stops while a blank is left.
- [ ] Write the Terms of Service, or remove them from the sign-up page, which says that people agree to them.
- [ ] Finish the dietitian's review: strangers will act on the calorie targets and allergy filters.

Then:

- [ ] **TestFlight**, **Test Information**: a description, a feedback email address, and a demo account that Apple can sign in to.
- [ ] **+** beside **External Testing**: make a group, add the build, say what to test, and submit it for review.
- [ ] After approval, invite people by email or with a public link.

## Next versions

- Repeat part 4. The build number goes up by itself; change `version` in `app.json` only for a new release.
- A build stops working 90 days after its upload.
- Changes to the backend reach testers as soon as Render deploys them, so keep it working with the builds they have.
