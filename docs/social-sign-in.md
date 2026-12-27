# Plan: sign in with Google and Apple

Status: planned, not started. The Google button was removed before the first release because it could not work: the package
and the client IDs it needs were never added. The old button is in git at `b9bbf51`.

## Decisions

1. **Build both together.** Apple's guideline 4.8 asks an app that offers a login such as Google's to also offer one that
   lets people keep their email address private. Sign in with Apple does. Releasing Google alone risks a rejection.
2. **Use Clerk's native hooks**, `useSignInWithApple` and `useSignInWithGoogle`, so that iPhone users see the system's own
   sheet. The backend does not change for signing in: it only checks Clerk's session token.
3. **iPhone first.** Apple's hook runs only on iOS. Android can get Google later. The web keeps email and password.

## Phase 1: accounts and keys (by hand)

Do each step for Clerk's development instance and again for production.

- [ ] Apple Developer: turn on "Sign In with Apple" for the App ID `com.zain-aj1.nutra`.
- [ ] Apple Developer, for production: make a Services ID and a key, and register the email source for Apple's private relay.
      Without the email source, Clerk's codes may not reach people who hide their address.
- [ ] Google Cloud: make an OAuth client for iOS with the bundle ID, and one for the web, which Clerk uses to check tokens.
- [ ] Clerk, Native applications: add the iOS app with its App ID Prefix and bundle ID.
- [ ] Clerk, SSO connections: turn on Apple and Google. Google needs the web client's ID and secret; Apple needs its own
      credentials in production.
- [ ] Clerk: check that signing up does not require a username. Google and Apple do not give one, and our sign-up form asks
      for it.

The Google web client's secret and Apple's private key belong only in Clerk's dashboard, never in the app or in git.

## Phase 2: Apple

- [ ] Install `expo-apple-authentication` with `npx expo install`, and add it to `plugins` in `app.json`. `expo-crypto` is
      installed already. Remove `appleSignIn: false` from Clerk's plugin there, so that it adds the entitlement.
- [ ] Add `use-social-sign-in.ts` in `src/features/auth/hooks/`: one press at a time, no message when the user closes the
      sheet, plain errors through `auth-errors.ts`, and session tasks handled as in `use-finish-auth-navigation.ts`.
- [ ] Show Apple's own button on sign-in and sign-up, on iOS only. Apple has rules for how it looks.

## Phase 3: Google

- [ ] Install `@clerk/expo-google-signin` and add it to `plugins`.
- [ ] Set `EXPO_PUBLIC_CLERK_GOOGLE_WEB_CLIENT_ID`, `EXPO_PUBLIC_CLERK_GOOGLE_IOS_CLIENT_ID` and
      `EXPO_PUBLIC_CLERK_GOOGLE_IOS_URL_SCHEME`, and copy them into `extra`, which release builds need.
- [ ] Add the Google button through the same hook. Hide a button whose settings are missing, so that it can never be
      shown broken again.

## Phase 4: what else changes

- [ ] **Deleting an account** must also revoke the user's Apple token, which Apple asks for. Nothing in Clerk's documentation
      says that Clerk does it. Find out first; otherwise `DELETE /api/me` has to do it before it deletes the Clerk account.
- [ ] **Password pages:** someone without a password sees "Set a password" already. Tell them which button to use when they
      ask for a password reset.
- [ ] **Same email address:** find out what Clerk does when someone with a password signs in with Google or Apple. They must
      reach their existing account and plans.
- [ ] Update the App Store privacy answers and the privacy policy.

## Checks before release

Unit tests cover success, closing the sheet, a refusal, a lost connection, a double press and an unfinished session task.
By hand, on a real iPhone with a release build and a throwaway account:

- [ ] Sign up and sign in again with each provider.
- [ ] Hide the email address with Apple, and receive an email sent to it.
- [ ] Use the same email address with a password, Google and Apple.
- [ ] Delete the account, then sign up again with the same provider.

## Sources

- [Clerk: Sign in with Apple for Expo](https://clerk.com/docs/expo/guides/configure/auth-strategies/sign-in-with-apple)
- [Clerk: Sign in with Google for Expo](https://clerk.com/docs/expo/guides/configure/auth-strategies/sign-in-with-google)
- [Apple: App Review guidelines, 4.8](https://developer.apple.com/app-store/review/guidelines/#login-services)
- [Apple: Offering account deletion](https://developer.apple.com/support/offering-account-deletion-in-your-app/)
