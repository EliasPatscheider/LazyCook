# LazyCook design

[Home](Home.md) · [Decisions](Decisions.md)

## Tomato

The Design control in the side menu offers System, Hell and Dunkel. System follows device changes live. Manual choices apply immediately and persist across launches. Keep the layout stable when the theme changes. The screenshots below show the production frontend in Edge at 365 × 778 pixels.

| Light mode | Dark mode |
| --- | --- |
| ![Light recipe list](assets/TomatoLight.png) | ![Dark recipe list](assets/TomatoDark.png) |
| ![Light pantry](assets/PantryLight.png) | ![Dark pantry](assets/PantryDark.png) |
| ![Light side menu](assets/MenuLight.png) | ![Dark side menu](assets/MenuDark.png) |

## Mobile navigation

The top-left button stays visible while scrolling. It opens a modal side menu with a scrollable list of destinations. Each row has an icon and label. A tinted background and aria-current identify the active screen. Close with the X, Escape or a tap outside. Returning to Rezepte restores the list position and filters.

Android Back and the in-app back button use the WebView history. Back closes an open menu, exits the editor without saving or returns to the previous page. Selecting a destination replaces the menu entry, so going back skips the closed menu. Rerolling replaces the current recipe. Saving or deleting returns to the originating list. At the first entry Android handles Back normally.

Touch feedback uses reduced opacity. The browser tap highlight is transparent to prevent a blue flash. Keyboard focus retains a visible accent outline.

Vorrat accepts individual items, comma-separated input and pasted lines. Tap a suggested ingredient to add it or a selected ingredient to remove it. Results show preparation time, coverage and missing names. The previews above use sample responses.

## Recipe editor

Create and edit recipes on a full page. The arrow returns to the previous page. The check mark in the sticky header saves the recipe. The cuisine field offers saved and common cuisines on focus. Typing filters the choices and custom text is allowed. Type a quantity, optional unit and name in one field. Suggestions preserve the quantity and unit. Tap an ingredient to edit it. Each preparation step has a full-width field that grows with the text. Adding a step focuses the new field.

| Light mode | Dark mode |
| --- | --- |
| ![Ingredient suggestions](assets/EditorLight.png) | ![Ingredient suggestions](assets/EditorDark.png) |
| ![Preparation steps](assets/StepsLight.png) | ![Preparation steps](assets/StepsDark.png) |

### Editing an existing recipe

| Light mode | Dark mode |
| --- | --- |
| ![Edit recipe](assets/EditLight.png) | ![Edit recipe](assets/EditDark.png) |
| ![Edit steps](assets/EditStepsLight.png) | ![Edit steps](assets/EditStepsDark.png) |

## Validation

Saving highlights incomplete fields and focuses the first one. Each hint includes an icon and a short correction linked to the input for screen readers. Hints disappear as the user corrects the draft. Save failures appear in the sticky header so the user can retry.

| Light mode | Dark mode |
| --- | --- |
| ![Validation hints](assets/ValidationLight.png) | ![Validation hints](assets/ValidationDark.png) |

## Recipe details

The home screen keeps its header, search, random button and filters above a scrolling list. Selecting a row, picking a random recipe or opening a pantry result shows the full recipe on its own page. The back button restores the previous view.

| Light mode | Dark mode |
| --- | --- |
| ![Recipe page](assets/DetailLight.png) | ![Recipe page](assets/DetailDark.png) |

## Destructive actions

Hold the Löschen button for 1.5 seconds to delete the recipe. A thin line fills along the bottom edge. Releasing early, moving off the button, scrolling or leaving the page cancels the hold. Keyboard users can hold Space or Enter. The app returns to the originating list after deletion.

| Light mode | Dark mode |
| --- | --- |
| ![Hold progress](assets/HoldLight.png) | ![Hold progress](assets/HoldDark.png) |

## Action buttons

Use icon-only controls for familiar actions. The recipe detail page pairs icons with labels for Zurück, Bearbeiten and Löschen. Each detail action has a visible border and tinted background matching its text and icon. Zurück uses the neutral color. Bearbeiten and Nochmal würfeln use the primary color. Both editors use icon-only actions. Deletion is available only on the detail page and uses the error color.

## Colors

| Role | Light | Dark |
| --- | --- | --- |
| Page | `#FFF7F5` | `#1B1315` |
| Search and input fields | `#F8E6E3` | `#302124` |
| Dialog | `#FFFAF9` | `#251A1D` |
| Main text | `#331B1E` | `#FFF4F0` |
| Primary actions, brand, active tab and favorites | `#B42E2D` | `#FF8073` |
| Dividers | `#E7CFCA` | `#483438` |
| Secondary text | `#795255` | `#D1B4B6` |
| Errors and deletion | `#981735` | `#FFABBA` |

## Maintaining the artwork

The [stylesheet](../src/app.css) defines the theme colors. Keep browser theme colors in [index.html](../index.html) aligned with the page backgrounds. The header uses the [pot mask](../artwork/foreground.svg). The [icon manifest](../artwork/icon.json) defines the standard launcher assets. Run `npm run icons` after artwork changes and `npm test` to check the generated resources and theme switching.

## Selected pantry items

Suggestions use a thin outline and compact label inside a 44-pixel touch target. For selected ingredients use 13-pixel text at default scaling, a subtle surface fill and a small remove icon. The entire 48-pixel-high button removes the item, including the space around its compact label.
