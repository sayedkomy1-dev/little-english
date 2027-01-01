# Deployment

## The app
GitHub Pages serves `main` from the repository root. There is no build step.

1. Commit on `main` and push.
2. GitHub Actions runs `npm test`; Pages rebuilds in about a minute.
3. Bump `little-english-shell-vX.Y.Z` in `sw.js` in the same commit so clients pick the new shell up.
4. Open the live URL and check the change. GitHub Pages sends a ten-minute HTTP cache, so a browser
   that loaded the app just before a deploy can keep the old files for up to ten minutes even though
   the service worker is network-first.
5. Rollback is `git revert <sha>` and push; the Worker has its own history.

## The voice Worker
`cloudflare-worker/index.js` runs as `little-english-voice` on Cloudflare Workers (Free plan).
It needs an `ai` binding named `AI` for Workers AI and two secrets: `APP_TOKEN` (the 64-hex family
token the app holds) and `GEMINI_API_KEY` (only for the optional Google path).

Deploy with the API:
```
PUT /accounts/<account>/workers/scripts/little-english-voice
  metadata={"main_module":"worker.js","compatibility_date":"2026-12-05",
            "bindings":[{"type":"ai","name":"AI"}]}
  worker.js=@index.js;type=application/javascript+module;filename=worker.js
```
The multipart part name must match `main_module`. Existing secrets survive a deploy. A brand-new
script also needs `POST .../subdomain {"enabled":true}` before workers.dev answers.

After deploying, check `GET /health` with the family token: it should report
`providers: {"workers-ai": true, ...}`, `default: "workers-ai"` and `translate: "@cf/meta/m2m100-1.2b"`.
Then synthesize one word, and translate one:

```
POST /translate  {"texts":["cat","I have a little cat."]}
-> {"ok":true,"model":"@cf/meta/m2m100-1.2b","translations":[{"text":"cat","translation":"قطة"}, …]}
```

V1.1.0's book importer needs this endpoint; the app's other features do not. If the Worker is not
redeployed the app still works and the review screen says the translation needs the cloud voice set up.

## Free limits that matter
- Workers AI Free: 10,000 Neurons a day for the whole account. The app budgets about 3,600 characters
  a day on Aura 2 and about 7,300 on Aura, and falls back to the device voice when the budget is spent.
- Cloudflare Workers Free: 100,000 requests a day.
- GitHub Pages: free for public repositories, 1 GB site size.
