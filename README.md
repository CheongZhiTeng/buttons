# Endfield Industry Project Buttons

> **Archived** — Development has ended. This repository preserves the local soundboard prototype and its tests. The project was archived before public release.

An English soundboard built with Vite, TypeScript, CSS and browser media APIs. The development build uses locally generated test signals. The production build keeps external audio disabled.

## Local development

Use Node 24 and npm from the repository root.

```sh
npm ci
npm run dev
```

Open the address printed by Vite. Use Discover to find test sounds, star a switch to save it, and open Favourites to search saved references. Press / to focus search. Click a switch or press Enter or Space to play or restart it. The fourth simultaneous sound replaces the oldest. Escape and Stop all cancel playback. Volume starts at 30%.

Run `npm run build` followed by `npm run preview` to inspect the static site in `dist/`. The production site uses root-relative URLs and hash routes. No runtime secrets or developer accounts are required. The default `VITE_PROVIDER_MODE=disabled` is the only accepted setting for this revision. Vite development mode loads tests/fixtures/signals.ts independently. Frontend variables are public.

## Verification

```sh
npx playwright install --with-deps chromium firefox webkit
npm run check
ALL_BROWSERS=1 npm run check
```

The first check runs ESLint, Vitest, TypeScript, a production build, asset checks and Chromium tests. The second runs the full browser matrix used by CI. For local Chromium-only testing the runner can use /usr/bin/chromium when the Playwright binary is absent. Leave loopback ports 4173 and 4174 free. The installed Playwright browsers are required for the full matrix.

Use `npm run test:unit`, `npm run lint` and `npm run typecheck` for focused checks. After building, use `npm run test:integration`, `npm run test:e2e` or `npm run test:a11y`. Browser failures retain traces in test-results. Use `npx playwright show-trace PATH` to inspect one. Live tests are separate and require a released, approved provider.

## Data and troubleshooting

- Favourites contain versioned provider and ID pairs only. Volume and mute are saved separately. Test keys use the prefix `endfield.buttons.test.`. Release keys use `endfield.buttons.`. The two stores are isolated.
- Favourites belong to the current browser profile and origin. Clearing site data removes them. The development address, preview address and production domain have separate storage.
- If storage is unavailable, corrupted, full or from an unknown version, changes to the affected key stay in memory for the session. Restore storage access or back up the affected key before clearing it.
- If playback fails, check mute and device volume and press the switch to retry. On mobile, system controls can govern actual volume.
- If downloads fail, check the environment's network access to npm and the official Playwright distribution hosts. The app itself uses local fonts and assets.

See [interaction design](docs/design-system.md), [release and rollback](docs/deployment.md) and [third-party notices](THIRD_PARTY_NOTICES.md).
