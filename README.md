# Dawaipeti

A home medicine box app for Indian families. A family scans its medicines, sees what is at home,
and gets told before anything expires.

This document explains what the app does, how it is built, how to run it and what is left before
release.

## The problem

Most homes keep a box of half-used strips. People don't know what is in it, buy the same medicine
again, and find expired ones only when they need them. Dawaipeti keeps that list for them.

## What it does

| Feature | What the user gets |
|---|---|
| Accounts | Email sign-up and login, password reset, delete account. Adults (18+) only. Google sign-in is built but needs setup (see below). |
| Scan and save | Photograph a label; the AI reads the name, strength and expiry; the user checks and saves. Typing it in also works. |
| Medicine list | What is at home, with details, quantity and a "Used for" line from a fixed table. |
| Alerts | Phone notifications 30 days before expiry, on expiry and when stock is low. |
| Expired tab | What to throw away, with "I've thrown it away" and undo. |
| Always keep at home | Extra 60-day warning and low-stock alert for must-have medicines. |
| Find | Search your own medicines by name, ingredient or complaint. Emergency words show "Call 112". |
| Updates | "I took one", or type "I took 2 Dolo". Always confirmed before stock changes. |
| Prescription check | Photograph a prescription and see what to buy and what is already at home. |

## Safety rules

These are product rules, not preferences. Keep them when changing anything.

- AI only reads labels and prescriptions. It never suggests a medicine for a symptom.
- An unclear field is never guessed; the user is asked.
- Stock changes only after the user confirms.
- Expired medicines are left out of Find. Symptom search stays behind a switch.
- Medicine names and photos are never logged.
- Text is plain and friendly, sentence case, nothing below 15px.

## Current status

All planned build phases are written, and automated tests pass. **Most of it has not yet been
checked on a phone.** It is a prototype, not ready for real users.

| Phase | Contents |
|---|---|
| 1 | Setup, login, theme, navigation |
| 2 | Scan and save |
| 3 | Alerts, Expired tab, must-have medicines |
| 4 | Find and "I took one" |
| 5 | Prescription check |
| 6 | Alert fixes, scan sign-in check and limits, blurred-photo warning |

## Tech stack

| Part | Used |
|---|---|
| App | React Native 0.88, Expo SDK 58, TypeScript, React 19 with the React Compiler |
| Navigation | Expo Router (file-based) |
| Login | Firebase Authentication (email and password, optional Google) |
| Storage | On the phone only: AsyncStorage for the list, app files for photos |
| AI reading | Google Gemini 3.5 Flash Lite through OpenRouter, called from an Expo Router API route |
| Alerts | `expo-notifications`, local notifications only |
| Camera and images | `expo-camera`, `expo-image-manipulator`, `jpeg-js` (blur check) |
| Tests | Node's built-in test runner |

There is no database or hosted server yet. We plan to move from Firebase to Supabase.

## How it works

1. **Scan.** The camera takes a photo and the app warns if it looks blurred.
2. **Read.** The photo goes to our own server route (`/api/scan`). The route checks the user is
   signed in and within limits, then asks the AI. The AI key stays on the server.
3. **Check.** The user corrects anything wrong or unclear and saves.
4. **Store.** The medicine and its photo are saved on the phone.
5. **Remind.** The app schedules notifications on the phone from the saved list.

Find, updates and the prescription comparison use fixed rules in the app, not AI.

## Running it

You need [Node.js](https://nodejs.org) 22.18 or newer and the **Expo Go** app on an Android phone,
on the same Wi-Fi as your computer.

```bash
npm install
```

```bash
cp .env.example .env.local
```

Fill in `.env.local` (see below), then:

```bash
npx expo start
```

Scan the QR code with Expo Go. Without Firebase values, use "Preview without an account (dev)".

### Settings in `.env.local`

| Name | Needed for |
|---|---|
| `EXPO_PUBLIC_FIREBASE_API_KEY`, `_AUTH_DOMAIN`, `_PROJECT_ID`, `_APP_ID` | Login. Firebase console > Project settings > Your apps > Web app, with Email/Password turned on. |
| `OPENROUTER_API_KEY` | Scanning. From https://openrouter.ai/keys; the account needs credit. |
| `OPENROUTER_MODEL` | Optional. Leave empty for the default model. |
| `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`, `_IOS_CLIENT_ID` | Google sign-in only. |

Never commit `.env.local`. Never add `EXPO_PUBLIC_` to the OpenRouter key, or it ships inside the app.
Restart `npx expo start` after changing this file.

### Checks

```bash
npm test
```

```bash
npx @expo/agent-cli typecheck
```

```bash
npx expo lint
```

## Project layout

```
src/
  app/          routes only; each file points at a feature screen (api/ is the server route)
  features/     one folder per feature
    account/      login, sign-up, consent, Google, settings
    onboarding/   first-run screens
    medicines/    home, list, details, storage, "Used for" table
    scan/         camera, check screen, AI call, limits, blur check
    alerts/       reminder rules, scheduling, Expired tab
    find/         search and matching rules
    update/       "I took one" and typed updates
    prescription/ prescription check
  shared/       UI used by more than one feature
  core/         theme tokens and Firebase setup
assets/         icons and illustrations
```

Files worth knowing:

- `features/medicines/store.ts`: all storage. This is the file to change for Supabase.
- `features/account/verifyUser.ts`: server-side sign-in check, also to change for Supabase.
- `features/find/match.ts`: search and typed-update rules, complaint and emergency words.
- `features/medicines/uses.ts`: the "Used for" table.
- `features/scan/server.ts`: the AI prompt and call.

The product requirements are the three PDFs in this folder: the MVP plan and user flows, the brand
guidelines and the app UI. The app uses the UI's teal and coral colours, not the brand guide's indigo.

## Data and privacy

- The medicine list and photos stay on the phone. They are per phone, not per account, and are lost
  if the app is uninstalled.
- Label and prescription photos are sent to OpenRouter and the AI provider to be read. Providers
  that keep or train on photos are refused for paid models. Don't use free models with other
  people's data.
- Nothing from a prescription is saved.
- Alerts show the medicine name, so it is visible on the lock screen.

## Known limits

- Scan limits are 60 photos a day and 300 a month per user, and 500 a day overall
  (`SCAN_DAILY_PHOTOS`, `SCAN_MONTHLY_PHOTOS`, `SCAN_APP_DAILY_PHOTOS`). They are counted in memory
  and reset when the server restarts.
- The blurred-photo threshold has not been measured on real strips.
- Prescription matching needs the same name and strength; it does not suggest substitutes.
- Alerts are set for 9 am. A medicine saved when already expiring is alerted about a minute later.
  Android may deliver some minutes late. In development, Settings has "Send a test alert".

## Before release

- [ ] Test every feature on real phones
- [ ] Scan accuracy test on 200 photos
- [ ] Pharmacist sign-off on the "Used for" table and the complaint and emergency words (drafts now)
- [ ] Regulatory and privacy review, including the sign-up consent wording
- [ ] Deploy the server and set its address (below), or scanning will not work
- [ ] Move to a real database, with scan limits stored there
- [ ] Set up Google sign-in and use Google's official "G" logo (`assets/art/google-g.svg` is hand-drawn)
- [ ] App Check, crash reporting
- [ ] User trial

Symptom search is on in Expo Go and off in a release build (`SYMPTOM_SEARCH` in
`features/find/FindScreen.tsx`). Turn it on only after the sign-off.

## Setup guides

### Server address for a release build

The app calls its own API route with a relative address (`/api/scan`). In Expo Go that goes to the
computer running `npx expo start`. A release build has no such computer: deploy the server, give
Expo Router its address in `app.json` by replacing the plain `"expo-router"` entry, and build again.

```json
["expo-router", { "origin": "https://your-server.example.com" }]
```

The server needs the values from `.env.example` in its own environment.
Docs: https://docs.expo.dev/router/web/api-routes.md#native-deployment

### Google sign-in

It works only in a development build (not Expo Go, where the button just says so). For Android:

1. Add a package name to `app.json` under `expo.android`, for example
   `"package": "com.dawaipeti.app"`. It cannot be changed once the app is on Google Play.
2. Firebase console > Authentication > Sign-in method: turn on Google and set a support email.
3. On the same page, open "Web SDK configuration" and copy the Web client ID into
   `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`.
4. Run `npx expo prebuild -p android` (needs Android Studio; `android/` is ignored by git).
5. Read the debug SHA-1:
   `keytool -list -v -keystore android/app/debug.keystore -alias androiddebugkey -storepass android -keypass android`
6. Firebase console > Project settings > Your apps > Add app > Android: enter the package name and
   that SHA-1. No `google-services.json` is needed.
7. With the phone plugged in and USB debugging on, run `npx expo run:android`.

A release or Google Play build is signed with other keys, so add their SHA-1s too (Play Console >
App integrity). If the account list closes and nothing happens, the SHA-1 or package name is wrong.

iPhone also needs `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`, and this in `app.json` `plugins`, using that
ID reversed: `["react-native-nitro-google-signin", { "iosUrlScheme": "com.googleusercontent.apps.YOUR-ID" }]`.
Do not add the plugin without it, or Expo fails to start.
