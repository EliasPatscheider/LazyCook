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

Touch feedback uses reduced opacity. The browser tap highlight is transparent to prevent a blue flash. Keyboard focus retains a visible accent outline.

Vorrat accepts individual items, comma-separated input and pasted lines. Tap a suggested ingredient to add it or a selected ingredient to remove it. Results show preparation time, coverage and missing names. The previews above use sample responses.

## Recipe details

The optional [recipe chart](assets/RecipeChart.png) keeps long steps readable with horizontal scrolling. The default list remains available beside it.

## Colors

| Role | Light | Dark |
| --- | --- | --- |
| Page and primary button text | `#FFF7F5` | `#1B1315` |
| Search and input fields | `#F8E6E3` | `#302124` |
| Dialog | `#FFFAF9` | `#251A1D` |
| Main text | `#331B1E` | `#FFF4F0` |
| Primary buttons, active tab and favorites | `#B42E2D` | `#FF8073` |
| Dividers | `#E7CFCA` | `#483438` |
| Secondary text | `#795255` | `#D1B4B6` |
| Errors and destructive actions | `#981735` | `#FFABBA` |

## Maintaining the artwork

The [stylesheet](../src/app.css) defines the theme colors. Keep browser theme colors in [index.html](../index.html) aligned with the page backgrounds. The header uses the [pot mask](../artwork/foreground.svg). The [icon manifest](../artwork/icon.json) defines the standard launcher assets. Run `npm run icons` after artwork changes and `npm test` to check the generated resources and theme switching.

## Selected pantry items

Use 13-pixel text at default scaling, a subtle surface fill and a small remove icon. The entire 48-pixel-high button removes the item, including the space around its compact label.
