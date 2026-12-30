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
