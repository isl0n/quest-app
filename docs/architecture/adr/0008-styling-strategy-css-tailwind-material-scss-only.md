# ADR-0008: Styling strategy — CSS/Tailwind for app, SCSS only for Angular Material theme

**Date:** 2026-03-04  
**Status:** Accepted  
**Updated:** 2026-03-18

## Context
Frontend stack uses:
- Angular (standalone + lazy routes)
- Tailwind CSS v4 for utility-first styling
- Angular Material for UI components

Tailwind is **CSS-first** and works best with a single global CSS entrypoint.
Angular Material theming, however, is still primarily provided via a **Sass API** (tokens/themes via `mat.theme(...)`), which is the most supported and stable way to customize Material beyond prebuilt themes.

We want:
- minimal Sass in the project;
- consistent generated code (components/pages) using plain CSS by default;
- keep full control of Material theme without relying on fragile manual CSS variable overrides;
- keep light/dark theme behavior predictable across all routed pages and shared UI blocks.

A recent frontend pass exposed the practical gap between the original decision and everyday implementation:
- some screens still encoded light-theme colors directly in templates;
- some components used ad hoc raw colors in local CSS instead of semantic theme tokens;
- state blocks looked visually inconsistent because large colored fills were used where the rest of the app relies on neutral surfaces plus small accents.

The project needs an explicit styling rule-set that translates the original strategy into day-to-day implementation guidance.

## Decision
1) **Application styles:** use **CSS + Tailwind** as the default styling approach.
2) **Angular Material theme:** keep **one SCSS file** for Material theming/tokens only (e.g. `apps/web/src/material-theme.scss`).
3) **Nx generators defaults:** set Angular generators to produce **CSS** styles by default:
   - `@nx/angular:application` → `style: "css"`
   - `@nx/angular:component` → `style: "css"`
4) **Component/page styling rules:**
   - theme colors must **not** be encoded directly in Angular templates;
   - templates may use Tailwind for layout/spacing/sizing, but color semantics belong in component `.css` files;
   - routed pages and reusable UI blocks should prefer **semantic local classes** (for example `qa-quest-play__question_active`) over utility-class color composition in HTML;
   - component CSS should prefer **Material system tokens** (`--mat-sys-*`) and controlled `color-mix(...)` over raw palette literals;
   - the default visual baseline for cards/panels is a **neutral surface** (`surface`, `surface-container`, `surface-container-low/high`) with emphasis expressed through border, badge, outline, or a restrained container accent, not through large saturated fills.
5) **Allowed exceptions:**
   - Tailwind color utilities in templates are acceptable only for content that is intentionally theme-agnostic (for example brand/demo-only assets) or for temporary prototypes that will be normalized before merge;
   - raw colors in CSS are acceptable only when a Material token cannot express the need directly and the choice is justified in review.

Allowed SCSS exception remains unchanged:
- SCSS may be used only when strictly needed (currently: Material theme file), and should be justified in review/ADR if it expands beyond theming.

## Consequences
### Positive
- Generated code stays simple and consistent (`.css` everywhere by default).
- Tailwind v4 integration remains straightforward (one CSS entrypoint, predictable scanning).
- Material theming remains supported and upgrade-friendly using the official Sass API.
- Light/dark theme support becomes more predictable because color decisions are centralized in CSS and expressed through semantic tokens.
- Shared UI patterns become easier to reuse because state styling no longer depends on page-local template utility combinations.

### Negative
- Build still needs Sass support because Material theme is in SCSS.
- Two styling syntaxes exist (CSS for app, SCSS for the theme), though SCSS footprint is intentionally minimal.
- Some existing screens require incremental cleanup when they still carry hardcoded color utilities or raw CSS colors.

## Implementation rules (mandatory)
1. **No theme color utilities in page/component templates.**
   - Avoid classes like `text-slate-*`, `bg-sky-*`, `bg-amber-*`, `border-emerald-*` in routed pages and shared UI components.
2. **Use semantic classes for visual states.**
   - Keep HTML responsible for structure/state flags.
   - Keep CSS responsible for palette and state appearance.
3. **Prefer Material tokens first.**
   - Use `--mat-sys-surface*`, `--mat-sys-on-surface*`, `--mat-sys-outline*`, `--mat-sys-primary*`, `--mat-sys-tertiary*`, `--mat-sys-error*` before considering custom literals.
4. **Use neutral surfaces as the default baseline.**
   - Cards, callouts, and list items should visually align with the rest of the project.
   - Large filled blocks in primary/secondary colors should be avoided unless the whole feature intentionally establishes such a pattern.
5. **Express emphasis with restrained accents.**
   - Prefer border, badge, subtle background mix, outline, or icon emphasis over full saturated fills.
6. **Keep templates and styles external.**
   - No inline template/style declarations in Angular components.
7. **Treat approved `quest-play` styling as the current reference pattern.**
   - Neutral `qa-card`-aligned surfaces.
   - Semantic state classes in HTML.
   - Theme-aware state styling in CSS.

## Alternatives considered
1) **All SCSS (including Tailwind):** unnecessary complexity; Tailwind is CSS-first.
2) **All CSS (no Sass at all):**
   - Use Material prebuilt themes → limited customization.
   - Generate `theme.css` and manage system variables manually → more fragile during Material upgrades.
3) **Continue allowing color utilities directly in templates:**
   - Fast for local tweaks.
   - Rejected because it makes light/dark theme drift and inconsistent state presentation much more likely.
4) **No Material theming (default look):** not acceptable for consistent branding and dark mode strategy.
