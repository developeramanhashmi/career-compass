# JobScope focused frontend refinement

## Scope
- Keep all routes, search, filters, cards, saved jobs, company pages, profile, modal behavior, and the desktop filter scroller unchanged.
- Refine only the landing-page composition, statistics motion, shared branding, footer, top background continuity, and safe performance bottlenecks.

## Changes
1. **Shared brand system**
   - Create one reusable `JobScopeLogo` with `full` and `compact` variants based on the selected premium scope/forward-path direction.
   - Use it in the navbar, mobile menu, footer, profile card, and 404 page.
   - Add a matching SVG favicon and a subtle hover-only mark movement.

2. **Hero and navbar surface**
   - Extend the landing hero surface behind the unchanged floating navbar without negative-margin hacks.
   - Keep the navbar’s dimensions, position, links, controls, and mobile behavior unchanged while refining only its translucent surface.
   - Anchor floating hero details to a centered, bounded search composition using responsive percentages and `clamp()`; simplify them on small screens without overlap.

3. **Statistics motion**
   - Add an efficient, once-only viewport counter for 1,600+, 10K+, and 100+.
   - Keep “Daily” textual, prevent width/layout shifts, and respect reduced-motion preferences.

4. **Footer refinement**
   - Preserve the existing information architecture and add “Connect With Us” with accessible email and social icon links.
   - Centralize placeholder contact/social URLs in one constants module and clearly mark them as pre-launch placeholders in code.
   - Add restrained hover and arrow movement with mobile-safe touch targets.

5. **Performance**
   - Remove the artificial mock-service delay that currently adds 350ms to every data interaction.
   - Lazy-load the non-critical job-details modal where safe.
   - Preserve the current API-ready service boundary and avoid broad routing refactors or new dependencies.

6. **Verification**
   - Check all requested widths from 375px through 2560px for overflow, hero balance, top-surface continuity, counter stability, footer layout, logo sizing, and mobile navigation.
   - Recheck search, filters, modal, saved jobs, routes, console, and the desktop filter sidebar constraint.
