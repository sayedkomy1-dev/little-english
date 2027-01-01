# Security and privacy

Little English is a static app. There is no server of ours, no account, no analytics and no tracking.

## What leaves the device
- **Only the lesson text** you ask the app to speak, and only when cloud voice is on: the text, the
  locale, the model and the voice go to the Cloudflare Worker `little-english-voice`, which forwards
  them to Cloudflare Workers AI (or Google, if you selected the Google provider).
- Nothing else: no child name, no recording, no progress, no identifiers, no usage statistics.
- With cloud voice off, nothing leaves the device at all; the device voice is used.
- The app's own files are loaded from GitHub Pages, so GitHub sees a normal page request like any site.

## What never leaves the device
- Microphone recordings (they are temporary, kept in memory, and revoked when you leave the screen).
- The child's name, progress, stars, mistakes, exam results.
- The family token is stored in this browser's localStorage and sent only to your own Worker.

## Secrets
- The Google API key and the family token live **only** as Cloudflare Worker secrets.
- The repository, the app and the printed pages never contain a key or a token.
- The diagnostics report you can export contains no token and no personal data.

## Worker protection
- `Authorization: Bearer <family token>` is required; a wrong token gets 401.
- Only the app's own origins are allowed (CORS + an `Origin` check): `https://sayedkomy1-dev.github.io`
  and the family's Pages preview `https://little-english-preview.pages.dev` with its
  `*.little-english-preview.pages.dev` branch aliases. Any other origin gets 403. The token is still
  required, so an allowed origin alone opens nothing.
- The family token is not multi-user authentication. It gates one family's Worker.
- A per-IP limit of 25 requests a minute is best effort, not a durable quota.

## Data on the device
- Stored in IndexedDB (localStorage fallback). Not encrypted; the PIN is a guard against a child
  poking the parent panel, not real authentication.
- The JSON backup includes the PIN if one is set. Keep it private.
- A printed page or an exported pack can be shared; they contain lesson content only.

## Reporting a problem
Anything suspicious: stop using the affected screen, export a JSON backup, and report it with the
diagnostics report (which is safe to share).
