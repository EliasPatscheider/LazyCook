# Decisions

[Home](Home.md)

## 001 · Keep project documentation in docs/

Open the docs/ directory as an Obsidian vault. This keeps notes close to the source code and limits vault searches to documentation. Relative Markdown links also work in the repository. Personal Obsidian settings stay local.

For future decisions, record the question, options, chosen approach, rationale and consequences.

## 002 · Design for Android phones first

Elias uses Android and is the first user. Keep the app usable by others. Desktop access may be useful later, with mobile remaining the priority. iOS compatibility was explored. Neither additional platform is scheduled. Optimize for immediate interaction and a clear interface without animations or visual clutter.

## 003 · Prefer Tauri 2, Svelte 5 and Rust

Elias prefers Rust and chose Tauri with Svelte after comparing UI options. Svelte offers familiar web tools for text editing, forms and layout. Tauri gives us access to mobile plugins and a path to desktop. On Android it uses the [system WebView](https://v2.tauri.app/reference/webview-versions/). Measure startup, memory and rendering on a phone. Keep calls between the UI and Rust efficient. No performance winner has been established.

### Alternatives discussed

- **Slint and Rust**. Slint uses declarative components, reactive properties and callbacks to Rust. We explored these with illustrative recipe rows, a randomizer button and serving quantities. Its [standard styles](https://docs.slint.dev/latest/docs/slint/reference/std-widgets/style/) include Material on Android. [Custom designs](https://slint.dev/demos) are possible. Avoiding a WebView could help startup and memory use. [Android integration](https://docs.slint.dev/latest/docs/slint/guide/platforms/mobile/android/) may require extra Kotlin or Java and JNI for features such as photo selection, sharing, widgets and background work. [iOS builds](https://docs.slint.dev/latest/docs/slint/guide/platforms/mobile/ios/) require macOS and Xcode. Slint was an early favorite before Elias expressed his preference for Svelte.
- **Kotlin with Jetpack Compose**, optionally backed by Rust, offers direct Android integration. A separate native UI would add work on other platforms. SwiftUI, Flutter and Tauri with vanilla JavaScript were also mentioned briefly.
- **[Blood](https://github.com/anomalyco/blood)** was considered as an alternative to Rust. Native compilation and compile-time checks looked promising. At review time the project described itself as pre-alpha with ownership checker gaps and no compatibility guarantee before 1.0. We found no established mobile or Tauri workflow or measured advantage for this app. Keep Rust.

If a frontend comparison becomes useful, use equivalent screens and data on the same phone and follow the [benchmark process](Collaboration.md). No prototype was requested.

## 004 · Use Svelte 5 directly with Vite

The Tauri starter included SvelteKit and its static adapter. The initial screen needs neither routing nor server rendering. npm audit also reported three findings in that dependency tree. Removing SvelteKit left a single client entry point in src/main.ts and a static build for Tauri. Revisit routing when the screen flow is known.

## 005 · Name the app LazyCook

Elias chose LazyCook for the idea of letting the app decide what to cook. The name does not restrict the collection to quick recipes.

| Where | Name |
| --- | --- |
| App, window and page title | LazyCook |
| GitHub repository | [EliasPatscheider/LazyCook](https://github.com/EliasPatscheider/LazyCook) |
| npm and Cargo packages | lazycook |
| Rust library | lazycook_lib |
| Tauri application identifier | com.eliaspatscheider.lazycook |

The identifier is set in src-tauri/tauri.conf.json ahead of Android initialization. The name has not been checked for trademark or store availability.

## 006 · Keep the prototype usable in the browser and on Android

Share the TypeScript recipe logic between Vite and Tauri. Use versioned localStorage so a phone can try the same workflow over Wi-Fi before native setup. Preserve an intentionally empty list and block writes when stored data cannot be parsed. Each save serializes the collection synchronously. Storage quotas and large writes limit this approach. Revisit Rust and SQLite before relying on the collection for long-term storage.

Use Node tests for recipe behavior and deployment commands, then Playwright for touch interactions against the built app. Keep Playwright out of runtime dependencies. Run the same checks locally and in GitHub Actions.

## 007 · Move recipe logic and persistence to Rust

Supersedes decision 006. Elias requested the original Rust architecture after trying the Android prototype. Keep Svelte and TypeScript for UI state, forms and transport. Use a Tauri command with typed Rust requests. Run SQLite work on a blocking worker with a shared connection guarded by a mutex. Bundle SQLite with rusqlite for consistent Android and Windows behavior.

Use a versioned transaction to import the original localStorage value once. Keep it intact even after success. Preserve order, IDs and favorites. Each edit updates a single row. Rust holds list metadata and normalized search text in memory, so memory grows with the collection. Return compact rows for the requested list range and fetch instructions on demand. Rerolls exclude the current ID when other matches exist.

Keep development and installed data separate. Browser previews use isolated temporary databases through a Vite-only helper. This lets Playwright exercise the same Rust logic without access to app files. The installed app works offline.

## 008 · Use the sleeping pot and Tomato palette

Elias selected the sleeping pot over a chef hat with dice dots and a frying pan with an egg. The tilted lid and closed eyes convey the LazyCook name at small sizes. After comparing Apricot, Sage, Tomato, Saffron and Basil in both modes, Elias preferred Tomato. It replaces the original lime accent. Use a deeper red on light surfaces and lighter coral on dark surfaces for readable contrast.

The app follows the system theme by default. The standard launcher icon stays red and cream. Android can tint the monochrome layer. See [Design](Design.md) for the exact colors and previews.

## 009 · Keep the chart optional

Retain the familiar list as the default while evaluating the chart. Schema 2 adds a nullable JSON column for first-use assignments. A single sequence covers incremental preparation but cannot express parallel branches.

## 010 · Match pantry items locally

Keep confirmed pantry names under lazycook.pantry.v1 in localStorage for the current origin. Clearing site data removes them. This avoids a recipe schema change for a small independent list.

Rust compares normalized names against the ingredient portion of the in-memory index. Ignore common units and normalize selected German variants. Require whole names to avoid substring matches such as Ei in Eis. A fixed vocabulary cannot interpret every free-text description. The UI reports coverage and missing names and warns that amounts are unchecked. Return up to six frequently missing names as shortcuts and page results in groups of twenty.

## 011 · Use a scrollable side menu

Replace the bottom navigation from session 8 to accommodate more destinations without shrinking touch targets. Switching screens now takes two taps. Keep the menu button in the sticky header and define destinations in App.svelte. Recipe filters and detail views remain local controls.

## 012 · Remember the display preference

Store light or dark in localStorage under lazycook.theme.v1. Choosing System removes the override. Resolve the theme in the document head before the first paint so native controls, page background and browser theme color agree. Keep the control in the side menu for immediate preview.
