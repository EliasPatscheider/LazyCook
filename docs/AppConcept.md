# App concept

[Home](Home.md) · [Technology decisions](Decisions.md)

## Confirmed priorities

Elias wants a personal recipe collection on his Android phone. When he cannot decide what to cook, he wants the app to pick a saved recipe at random. Others should be able to use the app too. The remaining features and first release scope are open.

Responsiveness is the highest priority. Start with a clean interface, no animations, no decorative extras and no visual clutter.

## Ideas to explore

The first sketch put search, an add button and a prominent random recipe action above a compact list. Rows showed the recipe name, cooking time, cuisine and a favorite toggle. All, Favorites and Recent were possible views. A black background, one accent color, clear typography and simple separators were suggested. These details remain open.

Photos, recipe imports, sharing, serving adjustments, timers, notifications, widgets, biometrics and synchronization are examples of possible integrations or design considerations. None are committed features.

## Proposed architecture

- Use Svelte 5 with TypeScript, plain CSS and Vite inside Tauri 2. Start lean and add frameworks, UI libraries or other dependencies only when justified.
- Run Rust on the device. Keep recipe logic and random selection independent of the UI. Search, filters, import and export could also live here if needed.
- Store recipes locally in SQLite and images in local files. Aim for offline use without a mandatory account, server or network request at launch. Consider optional background sync later.
- Load appropriately sized images, avoid redundant rendering and IPC calls, and keep fonts local. Check text selection, keyboard focus, scrolling, back gestures, accessibility and app switching on real hardware.

## Preliminary performance targets

These are suggested targets for discussion. No measurements exist yet. The phone model and test data still need to be defined.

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

## Next conversation

1. Let Elias describe the remaining ideas freely.
2. Clarify how recipes enter the collection and what should qualify for a random pick.
3. Agree on the first release, then refine the screens and revisit technical choices against those requirements.
