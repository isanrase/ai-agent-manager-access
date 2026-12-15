# AI Governance Professional access

A small Next.js app that opens the CertiProf **AI Governance Professional** (AIGPC™) certification checkout after it confirms the visitor follows [**@xIsmaelRamirez**](https://x.com/xIsmaelRamirez) on X.

The app does not show a price. After a successful follow check, the server returns a CertiProf checkout link with free access already applied. Those links are not in the page HTML or the client bundle before the check succeeds.

Intended production domain: `agent.ismaelramirez.com`.

## Flow

1. The visitor enters an X username, with or without `@`, or pastes a profile URL.
2. The server checks that the account exists and that it follows @xIsmaelRamirez (user id `29213581`).
3. If they do not follow, the page links to [the X follow intent](https://x.com/intent/follow?screen_name=xIsmaelRamirez) and offers **I followed, check again**.
4. If they do follow, they pick an exam language and continue to CertiProf. The three checkout links are read on the server from `CHECKOUT_URL_EN`, `CHECKOUT_URL_ES`, and `CHECKOUT_URL_PT`.

The UI is English by default, with ES and PT for the interface. The exam language is chosen separately after unlock.

Typing a username checks the public follow graph. It does not prove the visitor controls that X account. The page says one redemption per person; it never posts or sends a DM.

## Run it

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

With no token configured, the app stays in **mock** mode so a preview works end to end. `@maria_ai` follows. `notfound` does not exist. Any other valid username does not follow.

## Follow check mode

`FOLLOW_CHECK_MODE` is `x_api`, `allowlist`, or `mock`.

| Situation | What runs |
| --- | --- |
| Mode unset, no `X_BEARER_TOKEN` | `mock` |
| Mode unset, token present | `x_api` |
| `x_api` without a token | `mock`, and the server logs why |
| `mock` or `allowlist` | that mode |

Production should set both:

```bash
FOLLOW_CHECK_MODE=x_api
X_BEARER_TOKEN=...   # Vercel environment variable, server only
CHECKOUT_URL_EN=...  # server only, no NEXT_PUBLIC_ prefix
CHECKOUT_URL_ES=...
CHECKOUT_URL_PT=...
```

Do not commit the token and do not prefix it with `NEXT_PUBLIC_`.

### `x_api`

Uses the X API v2 bearer token.

1. `GET /2/users/by/username/:username` confirms the account. The result is cached for the same TTL, so repeat checks of that username are not billed again.
2. `GET /2/users/29213581/followers?max_results=1000&user.fields=username` is followed until `meta.next_token` is gone. The **full** list is cached. A later visitor is checked against that cache and does not start another paid read.
3. Cache TTL is `FOLLOW_CACHE_TTL_SECONDS` (default **600**, ten minutes).
4. **Check again** sends `force: true`. That refreshes the list only when the cached copy is older than `FOLLOW_FORCE_REFRESH_SECONDS` (default **60**). A newer cache is reused, and the page says the list was just checked.

On Vercel, the list is stored with Next.js `use cache: remote`, so serverless instances share it. A forced refresh uses one shared cache slot per 60-second window, so the window is billed at most once. For a strict sliding window and a cache you can inspect, set Upstash Redis (`UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`, or the `KV_REST_API_*` names). When those are set, Redis is the source of truth instead of the Next.js cache.

`X_FOLLOWERS_MAX_PAGES` (default 10) stops a runaway read. The current account fits in one page of 1,000. If the cap is hit, the app refuses to treat the partial list as “not following”.

User lookups and follower reads send `redirect: manual` and only talk to `https://api.x.com` (override with `X_API_BASE_URL` if X changes host). Failures become a short “X is temporarily unavailable” message. A missing username is reported as not found.

### `allowlist`

Reads followers from `FOLLOWERS_ALLOWLIST_URL` and/or a push:

```bash
curl -X POST https://agent.ismaelramirez.com/api/allowlist \
  -H "Authorization: Bearer $ALLOWLIST_SYNC_SECRET" \
  -H "Content-Type: application/json" \
  -d '{"usernames":["maria_ai"],"ids":["29213581"]}'
```

The body may also be a JSON array of usernames. This mode does not call X, so a typo looks like “not following”. The endpoint does nothing useful until `ALLOWLIST_SYNC_SECRET` is set. On Vercel, point Redis at the same store so the pushed list survives across instances; without Redis the list lives in the current server process.

### `mock`

`MOCK_FOLLOWERS`, `MOCK_MISSING`, and `MOCK_UNAVAILABLE` are comma-separated usernames. Defaults: `maria_ai` follows; `notfound`, `ghost`, and `missing` do not exist; `unavailable` and `xdown` simulate an outage.

## Other environment variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `CHECKOUT_URL_EN` / `_ES` / `_PT` | none | Server-only checkout links, returned after a follow |
| `NEXT_PUBLIC_SITE_URL` | `https://agent.ismaelramirez.com` | Canonical and social URL |
| `RATE_LIMIT_PER_MINUTE` | `12` | Checks per IP per minute |

See `.env.example`.

## Checks

```bash
pnpm test          # unit tests, including pagination, cache TTL, and the 60s refresh
pnpm test:api      # boots the app in mock mode and calls the HTTP route
pnpm build
pnpm test:leak     # fails if a checkout link is in the client bundle or page output
pnpm lint
pnpm test:walk     # production server pass of every state; writes docs/screenshots (run pnpm build first)
```

## Deploy on Vercel

1. Import this GitHub repository.
2. Set `FOLLOW_CHECK_MODE=x_api`, `X_BEARER_TOKEN`, and `CHECKOUT_URL_EN`, `CHECKOUT_URL_ES`, and `CHECKOUT_URL_PT` for Production (and Preview, if previews should use the live API). Leave the token unset on a demo preview to stay in mock mode. The checkout variables stay server-only.
3. Optionally add an Upstash Redis integration and the `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` variables.
4. Set `NEXT_PUBLIC_SITE_URL` to the public origin.
5. Deploy. Add `agent.ismaelramirez.com` as a domain and point DNS at Vercel.

No token is required for a mock-mode preview. Do not paste the bearer token or the checkout links into source, and do not prefix them with `NEXT_PUBLIC_`.

## How this was built

Built by Ismael Ramírez ([@xIsmaelRamirez](https://x.com/xIsmaelRamirez)) using an AI agent, Mark, IT Manager, running on Grok Bot, together with Cursor cloud agents, from mockups to a deployed Next.js app on Vercel.

## License

MIT. See [LICENSE](LICENSE).
