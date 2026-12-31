# App concept

[Home](Home.md) · [Technology decisions](Decisions.md)

## Confirmed priorities

Elias wants a personal recipe collection on his Android phone. When he cannot decide what to cook, he wants the app to pick a saved recipe at random. Others should be able to use the app too. The remaining features and first release scope are open.

Responsiveness is the highest priority. Keep the interface simple and still. A short progress animation shows when a [destructive action](Design.md#destructive-actions) will take effect.

## Ideas to explore

The prototype has a compact list with search, an add button, random selection and All and Favorites views. The [current design](Design.md) supports light and dark mode. The side menu includes a manual theme selector. A Recent view remains an open idea.

Photos, recipe imports, sharing, serving adjustments, timers, notifications, widgets, biometrics and synchronization are examples of possible integrations or design considerations. None are committed features.

## Architecture

- Use Svelte 5 with TypeScript, plain CSS and Vite inside Tauri 2. Start lean and add frameworks, UI libraries or other dependencies only when justified.
- Rust handles storage, validation, search, filters, random selection and the recipe index. Svelte requests ingredient and cuisine choices through Tauri IPC when the editor opens. It filters suggestions and validates drafts locally.
- Store recipes locally in SQLite. The standalone app works offline. See [storage and upgrading](../README.md#storage-and-upgrading).
- Load appropriately sized images, avoid redundant rendering and IPC calls, and keep fonts local. Check text selection, keyboard focus, scrolling, back gestures, accessibility and app switching on real hardware.

## Preliminary performance targets

These are suggested targets for discussion. Device measurements on Elias's Pixel 9 are pending.

| Interaction | Initial target |
| --- | ---: |
| Cold launch to usable screen | < 500 ms |
| Warm launch | < 100 ms |
| Open a recipe | < 50 ms |
| Search | < 30 ms |
| Random selection | < 20 ms |
| Apply filters | < 30 ms |
| Save a recipe | < 100 ms |
| Scrolling | Stable 60–120 FPS where supported |

Test with a representative personal collection and a larger collection of 10,000 recipes. Measure tap to visible result separately from Rust execution time. Track memory use and follow the [comparison procedure](Collaboration.md).

## First prototype

The side menu separates the recipe collection from the pantry. Vorrat compares available ingredients with the full collection independently of search and favorites. It shows recipes with at least one match, ranked by coverage, then by fewer missing ingredients. Users can open any result in the recipe page. Amounts, substitutions and dietary restrictions are outside this comparison.

Recipes display ingredients and numbered steps on one page. The home screen keeps search, filters and the random button above the scrolling collection.

Elias chose to start with examples and add recipes manually. The collection starts with five recipes. Users can edit and delete them, mark favorites and search titles, cuisines and ingredients. The [full-page editor](Design.md#recipe-editor) recognizes quantities and common German units in one input. Suggestions use the saved collection and local pantry. Each ingredient and numbered step is stored on its own line.

Elias chose to draw from the current search and favorites filter. All matches qualify even when only the first 40 are rendered. No results disables the action. A single match opens directly. Rerolling excludes the current result.

Try the [phone instructions](../README.md) and check the preliminary performance targets on real hardware.
