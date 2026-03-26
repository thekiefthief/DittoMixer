# CoinShaker - Crypto Tumbler

## Overview
CoinShaker is a Bitcoin and Ethereum tumbler/mixer application with a privacy-first architecture. Users can anonymize cryptocurrency transactions through time-delayed, multi-hop transfers via a liquidity pool.

## Architecture
- **Frontend**: React + TypeScript with Vite, Tailwind CSS, shadcn/ui components
- **Backend**: Express.js REST API
- **Database**: PostgreSQL with Drizzle ORM
- **Routing**: wouter (frontend), Express (backend API)
- **Shared**: Common constants (`shared/constants.ts`) and schema types (`shared/schema.ts`) used by both frontend and backend

## Flow
1. User selects currency (BTC/ETH) and enters amount
2. User provides 1-5 destination addresses and sets time delay
3. System generates a unique deposit address and session code
4. User sends crypto to deposit address
5. After delay, clean funds are distributed from liquidity pool to destinations
6. 1.5% service fee + network gas fee deducted

## Key Files
- `shared/schema.ts` - Data models (mixOrders table), Zod validation schemas
- `shared/constants.ts` - Shared constants (FEE_RATE, NETWORK_FEES, MIN_AMOUNTS)
- `server/routes.ts` - API endpoints (POST /api/mix, GET /api/mix/:sessionCode) with address format validation
- `server/storage.ts` - Database operations via Drizzle (IStorage interface + DatabaseStorage)
- `server/db.ts` - PostgreSQL connection pool
- `server/seed.ts` - Seed data for demo orders
- `server/index.ts` - Express server setup, includes 72-hour order purge interval
- `client/src/components/layout.tsx` - Shared Layout component (navbar, theme toggle)
- `client/src/components/logo.tsx` - CoinShaker martini shaker SVG logo component
- `client/src/lib/utils.ts` - Shared utilities (formatDelay, copyToClipboard, cn)
- `client/src/pages/home.tsx` - Landing page
- `client/src/pages/mix.tsx` - 4-step mix creation wizard (CurrencyStep, AmountStep, DestinationsStep, ConfirmationStep)
- `client/src/pages/status.tsx` - Order tracking by session code

## Theme
- Dark mode by default with emerald/teal green primary color
- Font: Space Grotesk (sans), JetBrains Mono (mono)
- Cyberpunk/crypto aesthetic with grid background, subtle glows
- Custom martini shaker SVG logo (modern flat business infographic style)

## Design Decisions
- No user accounts - session-code-based tracking for maximum privacy
- No logs of personal data stored
- All order data auto-purges after 72 hours (implemented via hourly cleanup in server/index.ts)
- Simulated blockchain addresses (demo mode)
- Destination address format validation (BTC: bc1/1/3 prefix; ETH: 0x + 40 hex chars)
- totalReceived computed server-side and stored in database
- Shared constants between frontend and backend to prevent drift
