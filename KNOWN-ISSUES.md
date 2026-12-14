# Known issues and limits

## 1. Google refuses the TTS request for this account (blocking the Google engine)
`POST /synthesize` reaches Google and gets `403 PERMISSION_DENIED`,
"Permission denied on the service", reason `ACCESS_DENIED` for
`generativelanguage.googleapis.com`. Reproduced on 2026-12-14 with the existing key and a
newly created key, from a server and from inside the AI Studio page, so it is not the
Worker, the client, or the key itself.

State of the account at that moment: Gemini API enabled in project
`gen-lang-client-0504147569`, free tier, no billing attached, no card.
`https://myaccount.google.com/age-verification` shows age verification **not completed**.

Google staff answer for this exact error
(https://discuss.ai.google.dev/t/gemini-api-returns-403-permission-denied-despite-enabled-api-and-valid-project/202144)
points to completing age verification, checking free-tier model availability, or attaching
billing. Billing is excluded by the project owner.

Next step: the owner completes Google age verification, then re-test. If Google still
refuses after that, do not add workarounds; report it.

**Planned move (2026-12-14):** the owner asked for the Google side of this project to run on
sayedkomy1@gmail.com instead of info.welivequran@gmail.com. That switch is not done: signing in
to sayedkomy1@gmail.com stops at the password step (the stored password is rejected by Google,
and the account offers only password or passkey, no SMS or phone prompt). Nothing on the
info.welivequran side has been changed or deleted.

## 2. A second API key exists in the project
`Gemini API Key 2` was created on 2026-12-14 while testing whether the 403 was key-specific.
It is bound to its own service account, which was granted `Service Usage Consumer`. It
costs nothing and is unused. Delete it if only one key should remain.

## 3. Not implemented yet in the app
- No on-screen indicator of the audio source (Google / cached Google / device voice).
- No request queue or deduplication: two fast presses can still produce two Worker calls.
- No diagnostics page, no in-app update banner, no audio library export.
- The family link token is stored per browser; a new device needs it entered once in the
  parent panel.

## 4. Family token is not authentication
`APP_TOKEN` gates the Worker for one family's use. CORS alone is not authentication and
the token is not a multi-user auth system.
