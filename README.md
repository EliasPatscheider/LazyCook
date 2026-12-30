# LazyCook

Android-first recipe collection built with Tauri 2, Rust, Svelte 5 and TypeScript.
The first screen shows an empty collection. Storage and random selection are pending.

## Development

Open the repository root in VS Code. Install Node.js 24, stable Rust and the
[Tauri prerequisites](https://v2.tauri.app/start/prerequisites/) for your platform.

- Run `npm ci` after cloning.
- Run `npm run dev` for a browser preview or `npm run tauri dev` for the desktop app.
- After Android SDK and NDK setup, run `npm run tauri android init` once per checkout, then `npm run tauri android dev` with a connected device.

## Checks

    npm run check
    npm run build
    cargo check --manifest-path src-tauri/Cargo.toml

See the [project notes](docs/Home.md) for design decisions and open questions.
