# Hanson Bridgett — Slack Implementation Scope Review

An interactive, executive-ready scope review tool prepared by **HIKE2** for **Hanson Bridgett LLP**. Two views:

- **Scope** — the full line-by-line Slack implementation scope (SOW 2.0), grouped by delivery phase. Every line can be edited, flagged, annotated, deleted, or added to.
- **Who's Involved** — HIKE2's recommended firm-side team across four layers, with the ability to assign real firm contacts to each role.

All edits save automatically to the browser (`localStorage`), so a reviewer's changes persist between visits **on that browser**. There is no shared backend — each person works against their own local copy.

---

## Run locally

Requires Node.js 18.17+ (Node 20 LTS recommended).

```bash
npm install
npm run dev
```

Open http://localhost:3000

---

## Deploy to Vercel

**Option 1 — Vercel dashboard (no CLI)**

1. Push this folder to a new GitHub repo.
2. Go to [vercel.com/new](https://vercel.com/new), import the repo.
3. Vercel auto-detects Next.js. Leave all build settings as default and click **Deploy**.
4. You'll get a URL like `hb-slack-scope-review.vercel.app` to share with your colleague.

**Option 2 — Vercel CLI**

```bash
npm i -g vercel
vercel        # follow the prompts; accept the detected Next.js defaults
vercel --prod # promote to a production URL
```

No environment variables are required.

---

## Notes

- **Storage is per-browser.** If you want two people editing the same shared copy, that needs a backend (e.g. a database or Google Sheet) — not included here by design.
- **Reset.** The "Reset to original SOW" button in the Scope view reverts all local edits back to the baseline.
- **Logo.** The HIKE2 mark lives at `public/hike2-mark.png`. The Hanson Bridgett wordmark is rendered as brand-orange type; swap in the official logotype if you have the asset.

## Structure

```
app/
  layout.jsx        Root layout + metadata
  page.jsx          Renders the review tool
components/
  ScopeReview.jsx   The full application (scope data, team data, UI)
public/
  hike2-mark.png    HIKE2 logo asset
```
