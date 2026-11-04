# Tujiunge Supplier Mobile

Expo/React Native companion app for suppliers. It connects to the existing Tujiunge Rails API and provides supplier-focused products, requisitions, pricing, and directory views.

## Setup

1. Copy `.env.example` to `.env` and set `EXPO_PUBLIC_API_BASE_URL` to an address reachable from the phone or emulator.
2. Install dependencies with `npm install`.
3. Start with `npm start`, then open the development build or an emulator.

For Android Emulator, the default API host is `http://10.0.2.2:3001`. iOS Simulator defaults to `http://127.0.0.1:3001`. A physical phone must use the development machine’s LAN IP.

## Included

- Secure supplier sign-in and session restoration
- Supplier dashboard and summary cards
- Searchable products with variant/pricing details
- Searchable requisitions with detail views
- Supplier directory
- Pull-to-refresh, loading, error, and empty states
- Account area and sign out

The project uses Expo SDK 57 and Expo Router.

## Google Play (Android)

The Android application ID is `com.tujiunge.supplier`; keep it unchanged after creating the app in Google Play Console. Production builds use the EAS `production` environment and create an Android App Bundle (`.aab`). Set `EXPO_PUBLIC_API_BASE_URL` in the EAS production environment to the HTTPS URL for the Rails API before building. Do not use the localhost development fallback or the Droplet's plain HTTP IP for a store release.

1. Point an API domain at the Droplet and configure HTTPS in Nginx.
2. Create/sign in to an Expo account and a Google Play Console developer account.
3. From this directory, run `npm install --global eas-cli`, `eas login`, and `eas init`.
4. Set the production API endpoint: `eas env:set --name EXPO_PUBLIC_API_BASE_URL --value https://api.example.com --environment production --visibility plaintext`.
5. Build the store bundle with `eas build --platform android --profile production`.
6. Create the app in Play Console and upload the `.aab` to Internal testing first. Complete the store listing, privacy policy, Data safety form, app access instructions, and testing before requesting production release.

For new personal Play Console accounts created after 13 November 2023, Google requires a closed test with at least 12 testers opted in continuously for 14 days before applying for production access. See Google's [testing requirements](https://support.google.com/googleplay/android-developer/answer/14151465) and Expo's [Android submission guide](https://docs.expo.dev/submit/android/).
