# Gentle Habits Mobile App (Expo)

This is the React Native / Expo version of the Gentle Habits tracker.

## Setup

1.  **Install dependencies**:
    ```bash
    cd mobile
    npm install
    ```
    *(Note: We ran this for you, but run it again if anything is missing)*

2.  **Start the app**:
    ```bash
    npx expo start
    ```
    *   It might ask to install TypeScript dependencies on first run (`typescript`, `@types/react`). Press `y` to accept.
    *   Scan the QR code with **Expo Go** on your phone.

## Architecture

*   **`src/hooks`**: Contains the business logic (reused from web).
*   **`src/lib/storage.ts`**: Implements the generic storage interface using `AsyncStorage`.
*   **`src/components/ui.tsx`**: Reusable UI components built with React Native primitives.
*   **`src/components/screens`**: The application screens (`Habits`, `Calendar`, `Tracking`, `Insights`).
*   **`App.tsx`**: Sets up React Navigation (Bottom Tabs) and holds the global state from hooks.

## Roadmap to App Store

1.  **Assets**: Replace `icon.png` and `splash-icon.png` in `assets/`.
2.  **Build**: Run `eas build` (requires `eas-cli`) to generate `.aab` or `.ipa` files.
3.  **Notifications**: Implement real push notifications in `src/lib/notifications.ts` (currently a stub).
