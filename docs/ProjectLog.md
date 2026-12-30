# Project log

[Home](Home.md)

## Project setup

Created the vault and documented database permissions and SQL script preparation. Adopted English for all notes and agreed on a [benchmark process](Collaboration.md) for comparing implementations.

## Session 1 · Product vision and technology

Established Android as the primary platform and identified recipe storage and random selection as the first use cases. Reviewed Blood, Slint, native UI options and Tauri. Recorded the [preferred stack and tradeoffs](Decisions.md) and the [initial interface ideas, architecture and proposed performance targets](AppConcept.md). Updated [Home](Home.md) with the next discussion topic.

Only documentation changed. No app code, prototypes or benchmarks were created. Next, gather the rest of Elias’s ideas before setting MVP scope.

## Session 2 · LazyCook setup and first publication

### Project and tooling

- Initialized Git on main and created the Tauri 2 project. Reinitialized the empty repository under the Windows user account to resolve a Git ownership warning.
- Replaced the starter demo with a German empty collection screen. Removed the opener plugin and its permission. Switched to Svelte 5, TypeScript and Vite with plain CSS for the [reasons recorded in Decisions](Decisions.md).
- Added VS Code extension recommendations for Svelte, Tauri and rust-analyzer. Linked the nested Cargo manifest, added ignore rules and committed both dependency lockfiles. Documented development and check commands in the [README](../README.md).
- Renamed the app, titles, packages, Rust library and application identifier to the [LazyCook names](Decisions.md#005--name-the-app-lazycook). Windows held the local cooking-app folder open, so its directory name stayed unchanged. This does not affect the app or GitHub repository.

### GitHub

Configured a repository-local author name and email for Elias. Git Credential Manager stores both GitHub accounts. The HTTPS origin includes the EliasPatscheider username to select the personal account for this repository. The global author settings and the other account were left intact. Commit attribution and push authentication are configured separately.

Published [dd20a3a · init commit](https://github.com/EliasPatscheider/LazyCook/commit/dd20a3a32a4166239d92e9c01953c516966bd57c) on main. Verified that the local commit matched the remote main branch directly and that the working tree was clean before this documentation update.

### Verification and next session

- npm audit findings dropped from three to zero after removing SvelteKit.
- npm run check reported zero errors and warnings. npm run build and cargo check passed after the rename. Rust formatting also passed during setup.
- No desktop launch, Android build or device benchmark was verified. Android initialization, recipe storage and random selection are pending.

Next session, build the [first interactive prototype](AppConcept.md#first-prototype).

## Session 3 · Interactive prototype

Elias chose sample recipes plus manual entry and random selection from the filtered collection. Implemented local persistence, editing, deletion with confirmation, favorites, search and rerolls. Added a [single verification command and Android instructions](../README.md), a Windows GitHub Actions workflow, and tests for the recipe logic, deployment sequence and touch UI.

### Preliminary measurements

Historical TypeScript prototype results from `node scripts/measure.mjs` on Node 24.21.0. The script was retired with the TypeScript implementation. Inputs repeated the five samples with distinct IDs. After five warmup batches the script recorded 30 batches per case. Each batch measured ten indexed queries with and without favorites, 10,000 individual picks or one JSON serialization. The table shows the median milliseconds per operation with the observed range on the development PC during native builds.

| Recipes | Search | Pick | Serialize | JSON bytes |
| --- | --- | --- | --- | --- |
| 100 | 0.00485 (0.00416–0.03539) | 0.000015 (0.000014–0.000158) | 0.0634 (0.0508–0.282) | 43,631 |
| 10,000 | 1.292 (0.752–2.496) | 0.000041 (0.000024–0.000374) | 18.75 (16.19–26.24) | 4,382,891 |

These measurements exclude indexing, rendering and storage writes. JSON bytes describe the payload only. Device memory and tap-to-display latency remain unmeasured. The synthetic 10,000-item UI test uses short entries to fit browser storage limits. Large collections may exceed localStorage capacity.

### Verification

On Windows, `npm test` passed with six Node tests and four Edge touch tests. Svelte diagnostics, production build, Rust formatting and Cargo passed. Rust has no application tests yet. The Windows linker reported library creation as a warning. Inspected a 390 × 844 screenshot.

Gradle installed Android Platform 37 and Build-Tools 36. The generated Android project reports deprecation warnings for future Gradle versions. Verified `npm run apk`, APK v2 signing, package name, ARM64 architecture and the embedded library against the current frontend build. The debug APK is 132,937,244 bytes. USB installation, app updates on hardware and the hosted GitHub workflow remain unverified.

### Pixel 9 wireless development

Verified the paired Pixel 9 over wireless ADB. Added `npm run android:dev` and updated `npm run android:update` for Wi-Fi and USB. Both prefer SDK platform tools within the child process to avoid the legacy system adb. The full check passed with eight Node tests and four browser tests. Deployment was simulated in tests. Elias chose to install and launch the app himself.

## Session 4 · Rust and SQLite

Elias confirmed the first wireless installation worked and deferred design changes. Moved recipe behavior and storage into Rust per [decision 007](Decisions.md#007--move-recipe-logic-and-persistence-to-rust). Added the [initial migration](../src-tauri/migrations/001_recipes.sql), native IPC, a temporary browser preview backend and a separate development database.

With permission for temporary databases, `npm test` passed five Rust, six browser and five deployment tests, including rollback, reopening a SQLite file, an empty collection, 10,000 entries and a simulated Tauri bridge importing legacy WebView data. Clippy passed with warnings denied. The Windows linker still reports library creation as a warning during builds.

Built the ARM64 debug APK and verified the signature, package ID, embedded native library and frontend assets. The APK was not installed on the phone. Upgrade behavior and performance on the Pixel 9 remain to be verified. No real collection was accessed.

## Session 5 · App icon

Elias selected the [sleeping pot](../artwork/sleepy-pot-round.svg) over the [dice chef](../artwork/dice-chef-round.svg) and [egg pan](../artwork/egg-pan-round.svg). Its tilted lid and closed eyes reference the name LazyCook. The first version used lime and charcoal. Added a masked foreground for adaptive and themed launchers, regenerated desktop and browser assets and included icon synchronization in the Android commands.

All 18 automated tests passed. Verified APK signing and inspected the packaged launcher resources across all five densities. Pixel launcher appearance remains unverified on hardware.

## Session 6 · Tomato palette

Elias preferred Tomato among five light and dark pairs. Applied deep tomato red (#B42E2D) on warm white and coral (#FF8073) on dark brown. CSS follows the system preference. The sleeping pot in the header follows the same colors. The standard launcher icon uses the red background with a light pot and retains the Android monochrome layer.

Built the ARM64 APK and checked [both modes](Design.md) in Edge. All 19 tests passed locally, including seven Node tests, seven Playwright tests and five Rust tests. Switching themes preserved the open form and its input. Elias started the update. The latest build's appearance, SQLite upgrade and performance on the Pixel 9 remain unverified.

## Session 7 · Recipe chart

Added an optional chart alongside the list and a first-use selector for each ingredient. Schema 2 stores one-based step numbers as JSON, with zero for unassigned lines. The upgrade matches sample IDs and both text fields before assigning steps. Edited lines lose their links so users can review them. Tested the UI in mobile Edge emulation with mocked responses. Database migration and Android verification remain pending.

## Session 8 · Pantry and mobile navigation

Added the bottom menu, local pantry, ingredient shortcuts and ranked suggestions. Kept the chart optional. Updated both theme previews and documented storage and matching limits. Svelte checks, production build, Rust checks, three isolated matching tests and two mobile Edge tests with mocked responses passed. The mobile tests cover navigation, persistence, input, opening a result and layout at 320 pixels. Database-backed tests and physical Android checks remain pending.

## Session 9 · Compact pantry selection

Reduced selected ingredient labels to about 28 CSS pixels high while retaining 48-pixel touch targets. Updated both previews. Build, Svelte checks and the mocked mobile pantry test passed.

Updated the [overview](Home.md) with the pantry, chart and pending device checks. Removed the outdated test count.

## Session 10 · Side menu and touch feedback

Replaced bottom navigation with a scrollable modal side menu. Reproduced Chromium's blue tap highlight on the Alle filter in mobile Edge and verified the transparent override with a second capture. Closing on click prevents a backdrop tap from activating the underlying add button. Updated light and dark previews. Svelte checks, production build, mocked pantry and chart tests and the preview run passed. Pixel 9 verification remains pending.

## Session 11 · Manual theme selection

Added System, Hell and Dunkel to the side menu and refreshed both menu previews. Verified manual overrides across reloads and live system changes at 320 pixels in mobile Edge with simulated recipe responses. The pantry and chart tests, Svelte checks and production build passed. Native Android startup remains unverified.

Clarified schema 2 and preview storage lifetimes in the [README](../README.md#storage-and-upgrading). Collected the remaining [Pixel 9 checks](Home.md#pending-pixel-9-checks) in the project overview.
