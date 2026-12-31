# LazyCook

Android-first recipe collection built with Tauri 2, Rust, Svelte 5 and TypeScript.
Start with five examples, add or edit a recipe, search by name, cuisine or ingredient and pick a random match. Favorites also narrow the selection.

Open the side menu and choose System, Hell or Dunkel under Design. System follows the device by default. Manual choices persist locally.

Use the side menu to switch between Rezepte and Vorrat. Enter pantry items separated by commas, paste a list or tap suggestions from your recipes. Complete matches appear first. Partial matches list the missing ingredients. The comparison ignores quantities and uses a limited set of German ingredient variants. Confirmed pantry items persist in localStorage for the current app or browser origin, including in browser previews.

## Working with recipes

Search, filters and the random button stay above the scrolling list. Tap a recipe, a random pick or a pantry match to open its [detail page](docs/Design.md#recipe-details).

- **Create or edit.** Tap + in the collection or **Bearbeiten** on a recipe. Choose a duration or enter whole minutes. The optional cuisine field accepts saved cuisines, common suggestions and custom text.
- **Add ingredients.** Enter a quantity, optional unit and ingredient together. Typing `250g meh` can suggest `250 g Mehl`. Suggestions come from all saved recipes and the pantry. Tap a suggestion, add a new name or tap an existing ingredient to edit it.
- **Prepare and save.** Add numbered steps with +. The text fields expand as you type. Tap the check mark in the header to save. [Inline hints](docs/Design.md#validation) identify incomplete fields and focus the first one.
- **Go back.** Android Back and the app's back control follow the same history. Leaving the editor discards unsaved changes. Returning to the collection restores the filters and list position.
- **Delete.** On the detail page, hold **Löschen** for 1.5 seconds. Release early or slide away to cancel. Completing the hold deletes the recipe immediately.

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

### Android connection problems

If the deployment helper stops before building, check the reported device status.

| ADB status | Next step |
| --- | --- |
| No device | Enable debugging and connect over USB or Wi-Fi. For wireless debugging, check that the paired phone is connected. |
| Unauthorized | Unlock the phone and approve the debugging request. |
| Offline | Reconnect the cable or restart the wireless debugging connection. |
| Multiple connections | Disconnect extra devices and emulators. Use only one connection for the same phone. |

## Storage and upgrading

Update the installed app in place using `npm run android:update`. Open LazyCook once after installation. Keep the previous app installed and its data intact until the upgrade completes.

Rust handles recipe operations, validation, search, filters, random selection and SQLite storage. Svelte calls the Tauri command through `src/recipes.ts`. The standalone app stores `recipes.sqlite3` in the private app data directory. Schema creation and import run in one transaction on first launch. The app imports the previous WebView collection, including an intentionally empty list. With no previous collection it adds five samples. Invalid data blocks initialization. The legacy key remains unchanged and does not receive subsequent edits.

The [schema 2 migration](src-tauri/migrations/002_first_use.sql) remains compatible with existing installations. The app leaves the legacy `first_use` column untouched. The recipe chart has been removed, so ingredients no longer need step assignments.

Live Tauri development uses `development.sqlite3`. Browser previews run the same Rust module in a helper on the PC with per-session in-memory SQLite. Preview recipes disappear when the server stops. Use test data there.

Pantry items and manual theme choices live in localStorage under `lazycook.pantry.v1` and `lazycook.theme.v1`. They survive preview restarts at the same browser origin. Switching to System removes the theme override. Clearing site storage removes both preferences and pantry items. No cloud backup or sync is provided.

## App icon

Run `npm run icons` after changing the SVG artwork in [the icon manifest](artwork/icon.json). Keep the generated desktop, Android and favicon assets in version control. The Android commands copy the launcher resources into the generated Gradle project after initialization.

## Checks

From the repository root, run `npm ci` after cloning or when the lockfile changes. With dependencies installed, start the full pipeline with

```powershell
npm test
```

The [test script](package.json) stops at the first failure. It runs Svelte and TypeScript checks, Node tests, the frontend build, Playwright tests against the production preview, Rust formatting checks and Cargo tests. Some tests write to temporary SQLite databases. Android deployment tests use test doubles. Building an APK and installing it on a phone are separate steps.

Keep port 4197 free for Playwright. Windows uses Edge. On other platforms install Chromium with `npx playwright install chromium`. If rustfmt is missing, run `rustup component add rustfmt`.

To check the editor, detail pages, navigation, pantry and themes with simulated recipe data, run

```powershell
npm run build
npx playwright test tests/editor.spec.js tests/detail.spec.js tests/pantry.spec.js tests/theme.spec.js
```

The [LazyCook workflow](.github/workflows/check.yml) runs `npm ci` and `npm test` on Windows with Node.js 24 for pushes and pull requests. [View workflow runs](https://github.com/EliasPatscheider/LazyCook/actions/workflows/check.yml). The workflow has no manual trigger.

See the [project notes](docs/Home.md) for design decisions and open questions.
