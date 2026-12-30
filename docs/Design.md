# LazyCook design

[Home](Home.md) · [Decisions](Decisions.md)

## Tomato

The system preference controls both modes through CSS. The app has no manual override. Keep the layout stable when the theme changes. The screenshots below show the production frontend in Edge at 365 × 778 pixels.

| Light mode | Dark mode |
| --- | --- |
| ![Light recipe list](assets/TomatoLight.png) | ![Dark recipe list](assets/TomatoDark.png) |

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
