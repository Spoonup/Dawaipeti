
# Dawaipeti

Never do the work yourself. Always hand it to a sub-agent

A family scans its medicines, sees what is at home, and gets told before anything expires.

## Requirements (read before building)

- `Dawaipeti MVP plan and user flows.pdf`: locked scope (10 features), flows, stack, safety rules
- `Dawaipeti brand guidelines.pdf`: voice, logo, type
- `Dawaipeti app UI teal and coral.pdf`: screens. Use these teal and coral colours, not the brand guide's indigo.

## How to work

- Build in phases, one at a time. Stop after each so it can be checked.
- Do not run the iOS simulator. The app is tested in Expo Go on an Android phone.
- Read and write only inside this folder.

## Code

The app is in `app/` (Expo SDK 58, TypeScript, Expo Router). Follow `app/AGENTS.md`.

Feature-first layout under `app/src/`:

- `app/`: routes only, each file points at a feature screen
- `features/<name>/`: one folder per feature
- `shared/`: UI used by more than one feature
- `core/`: theme tokens and Firebase setup

Run from `app/`: `npx expo start`, `npm test`, `npx @expo/agent-cli typecheck`, `npx expo lint`.

## Product rules

- AI only reads labels and prescriptions. It never suggests a medicine for a symptom.
- Never guess an unclear field; ask the user. Confirm before changing stock.
- Expired medicines are left out of Find. Symptom search stays behind a switch.
- Adults only (18+). Never log medicine names or photos.
- Text is plain and friendly, sentence case, nothing below 15px.

## Phases

1. Base: setup, login, theme, navigation (built; runs on the phone; lint passes)
2. Scan and save (built; not yet checked on the phone or with a real AI key)
   - Labels are read by `app/src/app/api/scan+api.ts` through OpenRouter (keys in `app/.env.local`), not Cloud Run in Mumbai.
   - Medicines and photos are stored on the phone only, through `features/medicines/store.ts`.
   - Not done: the 200-photo accuracy test.
3. Alerts, Expired tab, must-have medicines (built; not yet checked on the phone)
   - Alerts are local only, set from the medicine list in `features/alerts/` (rules in `plan.ts`). No server push.
4. Find and "I took one" (built; not yet checked on the phone)
   - No AI: typed updates are read by `features/find/match.ts`, not a model. Symptom search is on in Expo Go only (`SYMPTOM_SEARCH`).
5. Prescription check (built; not yet checked on the phone or with a real AI key)
6. Gaps before the full check (built; not yet checked on the phone)
   - Alert fixes and a dev test alert, scan sign-in check and limits (counted in server memory), blurred-photo warning (threshold not measured), "Prescribed for one person?" label, privacy tick at sign-up.
   - Google sign-in (built; needs credentials and a development build, not yet tried; see README.md).
   - Not done: App Check, a server database, pharmacist sign-off, the trial.
