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
