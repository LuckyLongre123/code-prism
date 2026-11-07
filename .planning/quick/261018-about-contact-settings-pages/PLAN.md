# Quick Task 31: About, Contact, and Settings Pages with Dynamic UI Personalization

## Goal

Build full dedicated Next.js App Router pages for About (`/about`), Contact (`/contact`), and Settings (`/settings`), featuring psychological copywriting, dynamic UI customization for the Global Click Effect, safe data clearing, and updated navbar/mobile navigation.

## Key Implementations

1. **Settings Store (`src/lib/store/settings-store.ts`)**:
   - Zustand store persisting `clickEffectEnabled` (boolean, default true), `clickEffectColor` (string, default `#00B8A3`), and `clickEffectSize` (number, default 28).
   - Syncs with `safeLocalStorage` keys.

2. **Dynamic Click Effect (`src/components/ui/ClickEffect.tsx`)**:
   - Consumes `useSettingsStore()`.
   - Spawns dynamic ripples with customized size, border, radial-gradient, and box-shadow based on active settings.
   - Respects `clickEffectEnabled`.

3. **About Page (`src/app/about/page.tsx`)**:
   - Psychological copywriting framework (AIDA: Attention, Interest, Desire, Action).
   - Contrasts "Cognitive Overload" (blind debugging, mental pointer tracing) vs. "Visual Clarity" (real-time interactive pointers, full snapshots).
   - Core value proposition, interactive architecture breakdown, and CTA.

4. **Contact Page (`src/app/contact/page.tsx`)**:
   - Welcoming, community-driven microcopy ("Help us build the ultimate visualizer").
   - Responsive form with validation, topic selection (Feedback, Bug Report, Feature Request, Inquiry), simulated submission, and success state.
   - Alternative channels (GitHub, Discord, Direct Email).

5. **Settings Page (`src/app/settings/page.tsx`)**:
   - Visual Preferences: Color swatch picker + custom hex, size slider (16px to 48px) with real-time numeric display and interactive click test area.
   - Danger Zone: "Clear All Local Data" with a strict confirmation modal that wipes `safeLocalStorage` and reloads.

6. **Navigation & Mobile Drawer (`src/components/navbar/MainNavbar.tsx`)**:
   - Desktop nav links to `/about`, `/contact`, `/settings`.
   - Mobile drawer with icon-paired links (`Home`, `About`, `Contact`, `Settings`) and theme toggle.

## Verification

- `bun test` passes.
- `bun x tsc --noEmit` passes with 0 errors.
