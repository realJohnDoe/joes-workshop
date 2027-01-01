---
name: page-baseline
description: The shared baseline for every page in a workshop repo (home link, link preview, icons, notches, focus, light and dark, reduced motion). Use when adding a page or changing its head, footer or theme, or when asked to bring a page up to the baseline.
---

# Page baseline

What every page of mine has, so they feel like one family. Colours, fonts and layout are not covered: they belong to each site. Check each item against the page, and add only what is missing.

1. **Home link.** `by Johannes Döllinger` linking to https://realjohndoe.github.io/, then ` · Source` linking to the repo. In German: `von Johannes Döllinger · Quellcode`. Quiet, in the page's own muted text style, in the footer or else the least busy corner. A page that already links its source adds only the missing half.
2. **Link preview.** In `<head>`: `description`, `og:type`, `og:title`, `og:description`, `og:image`, `og:url` and `twitter:card`. The image and URL must be absolute: a relative `og:image` fails silently. Precedent: `index.html` in realJohnDoe/meridian.
3. **Icon.** A favicon and an `apple-touch-icon`.
4. **Notches.** `viewport-fit=cover` together with `env(safe-area-inset-*)` padding. Never the first without the second: content then slides under the notch.
5. **Focus.** A 2px `:focus-visible` outline with an offset, in a colour that stands out from the page.
6. **Light and dark.** `color-scheme: light dark` with `light-dark()` tokens, following the system, and `theme-color` for both (two `<meta>` tags with `media="(prefers-color-scheme: …)"`). A toggle is optional. Precedent: `apps/web/src/index.css` in realJohnDoe/tracemap. A page that is dark only on purpose (the board, git-grow, Structra) skips this and sets `color-scheme: dark`.
7. **Reduced motion.** Movement stops under `prefers-reduced-motion: reduce`.

## CSS to copy

Rename the tokens and pick the colours to suit the page; keep the shape.

```css
:root {
  color-scheme: light dark;
  --bg: light-dark(#fff, #111);
  --fg: light-dark(#1a1a1a, #eee);
  --muted: light-dark(#666, #999);
  --focus: light-dark(#0b5fff, #7fb2ff);
}
body {
  background: var(--bg);
  color: var(--fg);
  padding:
    max(16px, env(safe-area-inset-top)) max(16px, env(safe-area-inset-right))
    max(16px, env(safe-area-inset-bottom)) max(16px, env(safe-area-inset-left));
}
:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
.home { color: var(--muted); font-size: .85em; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition: none !important; scroll-behavior: auto !important; }
}
```
