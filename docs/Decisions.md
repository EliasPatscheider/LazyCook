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

## 013 · Bottom tabs and full-page recipe editing

Supersedes 011 and moves the theme picker from 012 to Einstellungen. Follow the [D&D Beyond Android navigation example](https://www.dndbeyond.com/posts/1087-d-d-beyond-app-update-adds-dice-rolling-for) with icons above labels and keep recipe filters separate. Hide the tabs during editing to give the keyboard and ingredient suggestions more space.

Build ingredient suggestions from the full recipe index and local pantry when opening the editor. Reuse pantry normalization and keep the existing line-based storage and first-use indices. New ingredients persist through the saved recipe. Removing their last recipe also removes them from suggestions unless they are in the pantry.

## 014 · Restore the side menu and simplify editing

Restore the navigation and theme control from 011 and 012. Keep the full-page editor from 013. Parse common quantities and German units in one field so the keyboard stays on the same input. Store each ingredient as a line. Move step labels and removal controls above the text to preserve the full editing width.

## 015 · Simplify recipe details and keep list controls visible

Supersedes 009. Assigning ingredients to one step adds work and cannot describe every preparation method. Remove the chart and ignore the legacy column without deleting existing assignments. Preserve the collection and pantry while a recipe page is open so returning keeps the previous position. Use the full collection for cuisine suggestions, independent of filters and pagination.

## 016 · Hold to confirm destructive actions

Replace confirmation prompts with a reusable hold button. Allow a small progress animation as an exception to the general preference for a still interface. A short tap has no destructive effect.

## 017 · Icon buttons for unambiguous actions

Use familiar icons with accessible names for back, save, edit, delete, add and remove. Keep text for choices and actions that need context. Show only a progress line while holding the trash icon. Suppress the synthetic tap on release so the newly exposed list does not receive a click.

## 018 · Labeled action buttons

Supersedes 017. Pair icons with visible labels, an outline and a light tint to make the purpose of each action clear. Keep hold-to-delete behavior and its progress animation.

## 019 · Limit action labels to editing an existing recipe

Supersedes 018. Restore the icon controls and Tomato palette. Keep labels alongside familiar action icons only while editing an existing recipe. Removing a draft row stays neutral. Deleting the entire saved recipe uses the error color and requires a hold.

## 020 · Clarify the scope of action labels

Supersedes 019. The [recipe detail page](Design.md#action-buttons) uses labeled icons with matching outlines and tinted backgrounds. Both editors use the same icon controls. Keep deletion on the detail page only.

## 021 · Use WebView history for Android Back

The Android runtime already navigates WebView history. Store the destination, view, recipe ID and scroll position there to keep system navigation and in-app controls consistent. Selecting a destination replaces the menu entry. Rerolling replaces the current pick. Leaving the editor discards the draft. Keep recipe content out of history.
