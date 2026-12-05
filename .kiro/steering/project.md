# Project Steering: To-Do Life Dashboard

## Stack rules

- Vanilla HTML, CSS, and JavaScript only. No frameworks (React, Vue, jQuery, etc.), no build tools, no bundler, no backend server.
- Exactly one CSS file: `css/style.css`. No additional stylesheets, no inline style attributes for component styling.
- Exactly one JavaScript file: `js/script.js`. No additional scripts, no ES modules split across files.
- All data is stored client-side only, via the browser Local Storage API, under keys prefixed `today.`. No network requests for data, no external APIs.
- Must work in current versions of Chrome, Firefox, Edge, and Safari. No features that require experimental browser flags.
- No external dependencies: no CDNs, no webfonts, no icon libraries. The page must load fully offline.

## Structure

- `index.html` — single page, semantic sections: masthead (greeting, clock, name, theme), timer panel, to-dos panel, quick links panel.
- `css/style.css` — theming via CSS custom properties on `:root` and `[data-theme="dark"]`.
- `js/script.js` — one IIFE, organized as numbered sections: storage helper, theme, greeting/clock/name, focus timer, to-dos, quick links.

## Design direction

- Mood: warm, calm, editorial. This is a daily-life tool, not a developer gadget.
- Typography: serif (Georgia stack) for the greeting, panel titles, and the timer display; system sans for UI controls and body. This serif-over-sans contrast is the identity motif. No webfonts are loaded, to keep the page instant.
- Palette: warm off-white background and deep charcoal dark theme, with a single terracotta accent used only for the name in the greeting, the running timer, and primary buttons. Maximum one accent color plus neutrals.
- Surfaces are flat: no gradients, no glow, no glassmorphism, no background patterns. Borders are thin warm greys.
- Border radius: 10px for panels, 8px for buttons and inputs. Nothing pill-shaped.
- Motion is minimal: color transitions on theme change and hover states on controls only. No scroll animations, no entrance animations.
- Every state is designed: empty lists, form validation errors, duplicate task/link rejection, paused and finished timer, and a banner if local storage is blocked.

## Accessibility requirements

- All interactive elements reachable and operable by keyboard, with a visible focus ring (2px accent outline).
- Text contrast meets WCAG AA (4.5:1) in both light and dark themes.
- Tap targets are at least 44px high.
- Forms have labels, errors use `role="alert"`, the timer display updates an `aria-live` region.
