# LazyCook

Android-first recipe collection built with Tauri 2, Rust, Svelte 5 and TypeScript.
Start with five examples, add or edit a recipe, search by name, cuisine or ingredient and pick a random match. Favorites also narrow the selection.

## Development

Open the repository root in VS Code. Install Node.js 24, stable Rust and the
[Tauri prerequisites](https://v2.tauri.app/start/prerequisites/) for your platform.

- Run `npm ci` after cloning.
- Run `npm run dev` for a browser preview or `npm run tauri dev` for the desktop app.

## Try it on Android

For live preview, connect both devices to the same trusted private network. Run `npm run phone` and open the Network address printed by Vite in Chrome on the phone. Use the PC's LAN address, port 1420. If prompted, allow access only on private networks. Saving frontend source files updates the open page automatically. Use Ctrl+C to stop the server. The development server exposes project sources to the network.

For a standalone ARM64 test build on Windows, install the Android SDK with platform tools, NDK, a compatible JDK and the Rust Android targets. The helper uses ANDROID_HOME or the default Windows SDK location and NDK_HOME or the newest installed NDK. Set JAVA_HOME if Java is unavailable on PATH. The first build initializes the generated Android project and downloads build dependencies.

- Run `npm run apk` to build an offline debug APK without installing it.
- Connect exactly one authorized ARM64 phone via wireless debugging on a trusted network or USB. The helper uses the SDK's platform tools even if an older adb is on PATH. Disconnect extra devices and emulators before running either command below.
- Run `npm run android:update` to build and install the standalone APK. The helper targets the selected device with `adb -s SERIAL install -r`. Open LazyCook after installation. Keep the same signing key for updates. Uninstalling deletes the collection.
- Run `npm run android:dev` for Tauri development with live frontend updates. Keep the terminal open and allow private network access. Stop with Ctrl+C and run `npm run android:update` to return to the standalone build.

## Storage and upgrading

Update the installed app in place using `npm run android:update`. Open LazyCook once after installation. Keep the previous app installed and its data intact until the upgrade completes.

Rust handles recipe operations, validation, search, filters, random selection and SQLite storage. Svelte calls the Tauri command through `src/recipes.ts`. The standalone app stores `recipes.sqlite3` in the private app data directory. Schema creation and import run in one transaction on first launch. The app imports the previous WebView collection, including an intentionally empty list. With no previous collection it adds five samples. Invalid data blocks initialization. The legacy key remains unchanged and does not receive subsequent edits.

Live Tauri development uses `development.sqlite3` so the dev server cannot initialize the standalone database from a different WebView origin. Browser previews run the same Rust module in a helper on the PC with per-session in-memory SQLite. Preview data is temporary and disappears when the server stops. The preview leaves any old browser data untouched. Use test data there. No cloud backup or sync is provided.

## App icon

Run `npm run icons` after changing the SVG artwork in [the icon manifest](artwork/icon.json). Keep the generated desktop, Android and favicon assets in version control. The Android commands copy the launcher resources into the generated Gradle project after initialization.

## Checks

Run `npm test` after `npm ci`. GitHub Actions runs the same command on Windows for pushes and pull requests. It checks Svelte and TypeScript, runs Node tests, builds the frontend, tests the production preview with Playwright, checks Rust formatting and runs Cargo tests. Windows uses Edge. On other systems install Chromium with `npx playwright install chromium`. Keep port 4197 available. Android deployment commands use test doubles. Device installation and native Android builds are separate from this check.

See the [project notes](docs/Home.md) for design decisions and open questions.
