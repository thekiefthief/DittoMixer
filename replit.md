# MixVault - Crypto Tumbler

## Overview
MixVault is a Bitcoin and Ethereum tumbler/mixer application with a privacy-first architecture. Users can anonymize cryptocurrency transactions through time-delayed, multi-hop transfers via a liquidity pool.

## Architecture
- **Frontend**: React + TypeScript with Vite, Tailwind CSS, shadcn/ui components
- **Backend**: Express.js REST API
- **Database**: PostgreSQL with Drizzle ORM
- **Routing**: wouter (frontend), Express (backend API)

## Flow
1. User selects currency (BTC/ETH) and enters amount
2. User provides 1-5 destination addresses and sets time delay
3. System generates a unique deposit address and session code
4. User sends crypto to deposit address
5. After delay, clean funds are distributed from liquidity pool to destinations
6. 1.5% service fee + network gas fee deducted

## Key Files
- `shared/schema.ts` - Data models (mixOrders table)
- `server/routes.ts` - API endpoints (POST /api/mix, GET /api/mix/:sessionCode)
- `server/storage.ts` - Database operations via Drizzle
- `server/db.ts` - PostgreSQL connection pool
- `server/seed.ts` - Seed data for demo orders
- `client/src/pages/home.tsx` - Landing page
- `client/src/pages/mix.tsx` - 3-step mix creation wizard
- `client/src/pages/status.tsx` - Order tracking by session code

## Theme
- Dark mode by default with emerald/teal green primary color
- Font: Space Grotesk (sans), JetBrains Mono (mono)
- Cyberpunk/crypto aesthetic with grid background, subtle glows

## Design Decisions
- No user accounts - session-code-based tracking for maximum privacy
- No logs of personal data stored
- All order data auto-purges after 72 hours (stated in UI)
- Simulated blockchain addresses (demo mode)
