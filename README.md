# SkillSwap — Teach an hour. Learn an hour.

A peer skill-exchange web app where students teach what they know and pay each other in time credits.

## Features Completed
- **Pure Business Rules (`src/lib/rules.js`)**: Single source of truth for booking validation, 3-active-booking cap, overlap detection, credit checks, 2-hour cancellation refund policy, mentor completion, 1-time session rating, and offer creation.
- **Ledger-Computed Wallet (`/wallet`)**: Balances are never stored; always computed as `10 + sum(ledger entries)`. Includes type filters, reconciliation check, and CSV export.
- **Marketplace (`/explore`)**: Search, category/level filters, cost/rating sorting synced to URL query params, demonstrable validation on taken/past/own slots, and booking confirmation modal.
- **My Sessions (`/sessions`)**: Upcoming, Completed, and Cancelled tabs, refund preview on cancel, and 1-5 star rating.
- **Mentor Desk (`/mentor`)**: Create-offer form with multi-slot validation, incoming bookings sorted by start time, and "Mark Completed" credit payout.
- **3 Themes**: Paper (light), Midnight (dark), and Meadow (sage) persisted in `localStorage`.

## How to Run
```bash
npm install
npm run dev
```

## Run Unit Tests
```bash
node --test src/lib/rules.test.js
```

## How to Deploy
- **Vercel**: Connect the repo or run `vercel --prod`. `vercel.json` is included.
- **Netlify**: Build command `npm run build`, publish directory `dist`. `public/_redirects` is included.
