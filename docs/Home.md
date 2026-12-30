# LazyCook

## Getting started

Elias wants to save recipes on his Android phone and pick one at random when he cannot decide what to cook. Responsiveness comes first. The app uses Tauri 2, Rust, Svelte 5, TypeScript and Vite.

The German prototype stores recipes in SQLite and uses Rust for editing, search, favorites and random picks. The [Tomato palette and sleeping pot](Design.md) follow the system theme in the app. See the [README](../README.md) for setup and the [project log](ProjectLog.md) for verification results.

Use `npm test` for all 19 automated tests. With the Pixel 9 connected over wireless ADB, Elias runs `npm run android:update` for the standalone app or `npm run android:dev` for live development. These builds use separate databases.

**Next session** Check the [SQLite upgrade](../README.md#storage-and-upgrading), launcher icon and both themes on the Pixel 9. Measure responsiveness on the device.

- [App concept](AppConcept.md) separates confirmed priorities from proposals and performance targets.
- [Collaboration](Collaboration.md) covers permissions, documentation and performance comparisons.
- [Decisions](Decisions.md) explains why we chose each approach.
- [Project log](ProjectLog.md) tracks completed work and open questions.

These notes work in Obsidian and in the repository. Give a topic its own page when it outgrows this overview.
