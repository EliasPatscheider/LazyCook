# LazyCook

## Getting started

Elias wants to save recipes on his Android phone and pick one at random when he cannot decide what to cook. Responsiveness comes first. The app uses Tauri 2, Rust, Svelte 5, TypeScript and Vite.

The German prototype stores recipes in SQLite and uses Rust for editing, search, favorites and random picks. The [Tomato palette and sleeping pot](Design.md) follow the system theme by default. The side menu also supports fixed light and dark modes. See the [README](../README.md) for setup and the [project log](ProjectLog.md) for verification results.

The [side menu](Design.md#mobile-navigation) switches between Rezepte and Vorrat. The pantry stores ingredient names locally and ranks saved recipes by ingredient coverage. Recipe details open in list view with an optional [chart](Design.md#recipe-details).

Use `npm test` for the full automated suite, including tests that write to temporary databases. With the Pixel 9 connected over wireless ADB, Elias runs `npm run android:update` for the standalone app or `npm run android:dev` for live development. These builds use separate databases.

## Pending Pixel 9 checks

- Verify the [schema 2 upgrade](../README.md#storage-and-upgrading) with an unchanged sample and a custom recipe. Save a chart assignment and reopen the recipe.
- Add pantry items, open a suggested recipe and restart the app. Check that the items remain available and can be removed easily.
- Choose Hell or Dunkel against the device preference and check the first screen after relaunch. Switch back to System and change the device theme.
- Tap outside the menu over the add button. The menu should close without opening the editor. Check for blue flashes, inspect the launcher icon and measure [responsiveness](AppConcept.md#preliminary-performance-targets).

## Project notes

- [App concept](AppConcept.md) separates confirmed priorities from proposals and performance targets.
- [Collaboration](Collaboration.md) covers permissions, documentation and performance comparisons.
- [Decisions](Decisions.md) explains why we chose each approach.
- [Project log](ProjectLog.md) tracks completed work and open questions.

These notes work in Obsidian and in the repository. Give a topic its own page when it outgrows this overview.
