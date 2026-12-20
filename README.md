# LUMENARK · لومينارك

Zero-server, zero-PII, offline-first **Living Park & Zero-Tantrum Quest Engine** for amusement parks, FECs/arcades, bowling/karting/trampoline arenas and hotel kids clubs.

Vite · React 19 · TypeScript · Tailwind v4 · React Router · `@noble/ed25519` · `qrcode` · Vitest.

## Routes
`/` landing · `/play` quest, Queue-to-Quest, Parent Whisper, exit ritual, signed Hero Certificate · `/lobby` cinema TV board · `/studio` venue setup + printable QR posters · `/verify` Ed25519 seal verifier · `/pricing`.

## Principles
No backend, accounts, child PII, POS or payments. State lives in IndexedDB (localStorage fallback). Certificates are signed with Ed25519 keys generated on-device. A service worker caches the app shell after first load; `public/_redirects` handles SPA routing on Cloudflare Pages.

## Develop
```
npm install
npm run dev
npm test
npm run build
```
Contact: ahmed@getneuraops.com
