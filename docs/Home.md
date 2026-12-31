# LazyCook

## Getting started

Elias wants to save recipes on his Android phone and pick one at random when he cannot decide what to cook. Responsiveness comes first. The app uses Tauri 2, Rust, Svelte 5, TypeScript and Vite.

The German prototype stores recipes in SQLite and uses Rust for editing, search, favorites and random picks. The [Tomato palette and sleeping pot](Design.md) follow the system theme by default. The side menu also supports fixed light and dark modes. See the [README](../README.md) for setup and the [project log](ProjectLog.md) for verification results.

The [side menu](Design.md#mobile-navigation) switches between Rezepte and Vorrat. The pantry stores ingredient names locally and ranks saved recipes by ingredient coverage. Each [recipe](Design.md#recipe-details) opens on a separate page.

See [Working with recipes](../README.md#working-with-recipes) for ingredient and cuisine suggestions, numbered steps, saving and Android Back. The [design guide](Design.md#action-buttons) shows the controls in both themes. Only the detail page offers [hold to delete](Design.md#destructive-actions).

See [Checks](../README.md#checks) for setup, focused editor tests and GitHub Actions. Use `npm test` for the full automated suite, including tests that write to temporary databases. With the Pixel 9 connected over wireless ADB, Elias runs `npm run android:update` for the standalone app or `npm run android:dev` for live development. These builds use separate databases.

## Pending Pixel 9 checks

- Test Android Back with a gesture and the navigation button. Open the menu, switch to Vorrat, open a recipe and edit it. Dismiss the keyboard and go back through the recipe and pantry to the collection. Verify that the menu stays closed and the search and list position survive.
- On a disposable recipe, check that tapping Löschen and sliding away during a hold leave it intact. Hold for 1.5 seconds and verify that the list opens without triggering another tap.
- Submit an incomplete recipe and verify that the keyboard leaves the first invalid field and its hint visible. Correct the draft and save.
- Verify the [schema 2 upgrade](../README.md#storage-and-upgrading) with an unchanged sample and a custom recipe. Scroll the list, open a recipe and return to the same row. Confirm the search field and filters remain visible while scrolling.
- Type `250g meh` and select `250 g Mehl`. Check that the keyboard leaves suggestions visible. Add a long preparation step, add a second step and check focus and scrolling.
- Add pantry items, open a suggested recipe and restart the app. Check that the items remain available and can be removed easily.
- Choose Hell or Dunkel against the device preference and check the first screen after relaunch. Switch back to System and change the device theme.
- Tap outside the menu over the add button. The menu should close without opening the editor. Check for blue flashes, inspect the launcher icon and measure [responsiveness](AppConcept.md#preliminary-performance-targets).

## Project notes

- [App concept](AppConcept.md) separates confirmed priorities from proposals and performance targets.
- [Collaboration](Collaboration.md) covers permissions, documentation and performance comparisons.
- [Decisions](Decisions.md) explains why we chose each approach.
- [Project log](ProjectLog.md) tracks completed work and open questions.

These notes work in Obsidian and in the repository. Give a topic its own page when it outgrows this overview.
