# SolCast

**Launch copy for early-stage Solana builders, with a look at who else is building something similar.**

Live: [sol-cast.vercel.app](https://sol-cast.vercel.app)

Describe your project and SolCast gives you:

- an X thread, split so every post fits
- a launch post
- a one-liner
- a short pitch summary
- a list of similar projects, with links to the pages they came from

## How it works

1. The server checks the form and the usage limits.
2. It asks [Exa](https://exa.ai) for pages about similar projects and keeps up to five, one per site.
3. It lays your own words out as launch copy, without adding claims, numbers or partners.
4. The page shows the copy and the sources in tabs.

If the search is off or fails, you still get the copy, and the Similar Projects tab says why it's empty.

## Run it

You need Node 22.18 or newer. An [Exa key](https://dashboard.exa.ai/api-keys) turns on the research.

```bash
git clone https://github.com/Instators/SolCast-.git solcast
cd solcast
npm install
cp .env.example .env.local
npm run dev
```

| Variable | Needed | What it does |
|---|---|---|
| `EXA_API_KEY` | For research | Finds similar projects |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Recommended online | Upstash Redis, so usage limits hold across server instances |
| `VISITOR_HOURLY_LIMIT` | No | Launch kits per visitor per hour. Default 5 |
| `SITE_DAILY_LIMIT` | No | Launch kits per day for the whole site. Default 100 |

Keep keys on the server. Never commit `.env.local`.

## Checks

```bash
npm test
npm run typecheck
npm run build
```

## Limits

- Similar projects come from web search. The list can miss some, or include pages that aren't a close match.
- Without Redis, usage limits are counted separately on each server instance and reset when it restarts.
- Nothing is saved. Refreshing the page clears your launch kit.
- The copy is only as good as your description. Edit it before you post.
- What you type is sent to Exa, so don't enter anything secret.

Built with Next.js 15, React 18 and TypeScript.

## Licence

[MIT](LICENSE)
