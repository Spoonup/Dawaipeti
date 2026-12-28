# Dawaipeti app

Requirements: the PDFs one folder up.

    npm install
    cp .env.example .env.local   # fill in your Firebase web app values
    npm run ios                  # or: npm run android
    npm test

## Layout

    src/app/        routes only (Expo Router)
    src/features/   one folder per feature: account, onboarding, medicines, scan, find, update, alerts
    src/shared/     UI used by more than one feature
    src/core/       theme tokens and Firebase setup

## Find and updates

No AI is used. `features/find/match.ts` holds the matching rules, the complaint words and the
emergency words (drafts until a pharmacist signs them off). Symptom search is switched by
`SYMPTOM_SEARCH` in `features/find/FindScreen.tsx`: on in Expo Go, off in a store build.

## Scanning and prescriptions

Both use `app/api/scan+api.ts` (prescriptions add `?kind=prescription`) through OpenRouter. The
default model is `google/gemini-3.5-flash-lite`, which is paid; `OPENROUTER_MODEL` in `.env.local`
overrides it. The AI only reads. `features/prescription/compare.ts` compares the confirmed names
with the saved medicines: same name and strength, expired and undated stock not counted. Nothing
from a prescription is saved.

Both routes need a signed-in user (the Firebase ID token, checked by `features/account/verifyUser.ts`;
with no Firebase set up, only the dev server lets preview mode through) and count photos in
`features/scan/limits.ts`: 60 a day and 300 a month per user, 500 a day for the whole app
(`SCAN_DAILY_PHOTOS`, `SCAN_MONTHLY_PHOTOS`, `SCAN_APP_DAILY_PHOTOS` change them). The counts are in
memory and restart with the server. The camera warns about blurred photos (`features/scan/blur.ts`);
its threshold is not yet measured on real strips.

## Alerts

Local notifications only (`features/alerts/`). They are set for 9 in the morning; a medicine saved
when already expiring or expired is told about a minute later. Without the exact-alarm permission
Android may deliver some minutes late. In development, Settings has "Send a test alert".
