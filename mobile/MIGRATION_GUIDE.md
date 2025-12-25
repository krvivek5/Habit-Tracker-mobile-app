# Migration Guide: Web to Expo (React Native)

Your application has been successfully migrated to a new Expo project located in the `mobile/` directory.

## 📁 Project Structure

The new `mobile/` directory contains:

*   **`App.tsx`**: The main entry point, setting up the Tab Navigation and providing global state.
*   **`src/hooks/`**: Your business logic (`useHabits`, `useHabitTracking`), ported 1:1 from the web version but using `AsyncStorage`.
*   **`src/components/screens/`**: The four main screens (`Habits`, `Calendar`, `Track`, `Insights`) rewritten with React Native primitives (`View`, `Text`, `TouchableOpacity`).
*   **`src/components/ui.tsx`**: A simple UI library mimicking your web design system.
*   **`src/lib/`**: `storage.ts` (using AsyncStorage) and `notifications.ts` (stubbed for future).

## 🚀 How to Run

1.  **Navigate to the mobile directory**:
    ```bash
    cd mobile
    ```

2.  **Start the Development Server**:
    ```bash
    npx expo start
    ```
    *   **Note**: On the very first run, it might detect `tsconfig.json` and ask:
        > "It looks like you're trying to use TypeScript but don't have the required packages installed."
    *   Type **`y`** to install `typescript` and `@types/react`.

3.  **Run on Device**:
    *   **Android**: Scan the QR code with the **Expo Go** app.
    *   **iOS**: Scan the QR code with the Camera app (requires Expo Go).
    *   **Simulator**: Press `a` (Android) or `i` (iOS) in the terminal.

## 🛠️ Next Implementation Steps

1.  **Notifications**: Implement local notifications in `src/lib/notifications.ts` using `expo-notifications`.
2.  **Icons**: Update `assets/icon.png` and `assets/splash-icon.png` with your branding.
3.  **Build**: When ready for the store, run `eas build`.

## ⚠️ Troubleshooting

*   If you see `Unable to resolve module`, try deleting `node_modules` and running `npm install`.
*   If navigation icons are missing, try stopping the server and running `npx expo start -c` (clear cache).
