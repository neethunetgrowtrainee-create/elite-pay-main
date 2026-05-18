# Progressive Web App (Elite Pay FE)

## What’s included

- **`vite-plugin-pwa`** — Workbox **precaches** built assets (`js`, `css`, `html`, fonts, icons).
- **`registerType: 'autoUpdate'`** — new deploys prompt **Reload** via `RegisterPwa` + toast.
- **Install UX** — `PwaInstallPrompt`: Chromium `beforeinstallprompt`; iOS **Add to Home Screen** hint.
- **Manifest** — generated as `manifest.webmanifest` at build time (see `vite.config.ts`).

## Dev server

With `mode === 'development'`, the plugin enables a dev service worker (`devOptions.enabled`). If it causes reload loops, set `devOptions.enabled` to `false` in `vite.config.ts`.

## Icons (important)

`public/logo-192.png` and `public/logo-512.png` are **minimal placeholders**. Replace them with real **192×192** and **512×512** PNGs (and optional maskable-safe artwork) before production marketing.

## Testing

1. `npm run build && npm run preview`
2. Open the preview URL in Chrome → DevTools → **Application** → **Manifest** / **Service workers**
3. Use **Lighthouse** → PWA category

HTTPS (or `localhost`) is required for install prompts on most browsers.
