# CoinShaker - Crypto Tumbler

## Overview
CoinShaker is a Bitcoin and Ethereum tumbler/mixer application with a privacy-first architecture. Users can anonymize cryptocurrency transactions through time-delayed, multi-hop transfers via a community-funded liquidity pool. Liquidity providers deposit BTC/ETH to fund the mixer and earn a share of transaction fees.

## Architecture
- **Frontend**: React + TypeScript with Vite, Tailwind CSS, shadcn/ui components
- **Backend**: Express.js REST API
- **Database**: PostgreSQL with Drizzle ORM
- **Routing**: wouter (frontend), Express (backend API)
- **Shared**: Common constants (`shared/constants.ts`) and schema types (`shared/schema.ts`) used by both frontend and backend

## Flow — Mixing
1. User selects input currency (BTC/ETH) and optionally enables cross-currency output
2. User enters amount and sets time delay for anonymity
3. User provides 1-5 destination addresses
4. System generates a unique deposit address and session code
5. User sends crypto to deposit address
6. After delay, clean funds from the liquidity pool are distributed to destinations
7. 1.5% service fee deducted: 50% to liquidity providers (proportional to pool share), 50% to owner wallet

## Flow — Staking (Liquidity Provision)
1. User selects currency (BTC/ETH) and enters amount to deposit
2. System generates a session code and deposit address
3. User sends crypto to deposit address
4. Rewards accumulate from the 50% fee share of every mix using that currency's pool
5. User can withdraw staked amount + accumulated rewards at any time using session code

## AI-Powered Features (OpenAI Integration)
- **AI Privacy Advisor** — Floating chat widget (all pages) powered by GPT-4o-mini. Answers questions about mixing, privacy, platform usage. No conversation history stored.
- **Smart Delay Optimizer** — On the mix page (step 2), users can request AI-recommended delay based on their mix parameters (amount, destinations, cross-currency). Shows reasoning and privacy score.
- **Destination Address Risk Scoring** — On the mix page (step 3), users can scan addresses for risk patterns. Per-address risk badges (low/medium/high) with explanations.
- **Pool Analytics & Staking Insights** — On the stake page, AI generates plain-language pool health summary and staking recommendations using live pool data.
- **Mix Strategy Generator** — On the mix page (step 1), users describe a goal in plain language and get a fully configured mix recommendation that pre-fills the form.

### AI API Endpoints
- `POST /api/ai/chat` — Chat with AI Privacy Advisor
- `POST /api/ai/optimize-delay` — Get AI-recommended delay for mix parameters
- `POST /api/ai/risk-check` — Analyze destination addresses for risk patterns
- `GET /api/ai/pool-insights` — Get AI pool health analysis and staking recommendations
- `POST /api/ai/mix-strategy` — Generate mix configuration from a plain-language goal

## Key Files
- `shared/schema.ts` - Data models (mixOrders, stakes, liquidityPool tables), Zod validation schemas
- `shared/constants.ts` - Shared constants (FEE_RATE, FEE_SPLIT, NETWORK_FEES, MIN_AMOUNTS, MIN_STAKE_AMOUNTS, OWNER_WALLET)
- `server/routes.ts` - API endpoints: POST/GET /api/mix, POST /api/stake, GET /api/stake/:sessionCode, POST /api/stake/:sessionCode/withdraw, GET /api/pool
- `server/ai-routes.ts` - All five AI-powered API endpoints (chat, delay optimizer, risk check, pool insights, mix strategy)
- `server/openai.ts` - Shared OpenAI client module with lazy initialization and helpers for chat/JSON completions
- `server/storage.ts` - Database operations via Drizzle (IStorage interface + DatabaseStorage)
- `server/db.ts` - PostgreSQL connection pool
- `server/seed.ts` - Seed data for demo orders, stakes, and liquidity pool
- `server/index.ts` - Express server setup, includes 72-hour order purge interval
- `client/src/components/layout.tsx` - Shared Layout component (navbar with Stake link, theme toggle)
- `client/src/components/chat-widget.tsx` - Floating AI Privacy Advisor chat widget
- `client/src/components/logo.tsx` - CoinShaker martini shaker SVG logo component
- `client/src/lib/utils.ts` - Shared utilities (formatDelay, copyToClipboard, cn)
- `client/src/pages/home.tsx` - Landing page with pool stats and staking CTA section
- `client/src/pages/mix.tsx` - 4-step mix creation wizard with AI strategy generator, delay optimizer, and risk scoring
- `client/src/pages/stake.tsx` - Staking page: deposit form, session-code lookup, pool stats, withdraw, AI pool insights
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
- Fee split: 50% to liquidity providers (proportional to stake), 50% to owner wallet
- Cross-currency mixing: opt-in via outputCurrency field; deposit BTC receive ETH or vice versa
- Rewards paid in native currency (BTC fees → BTC rewards, ETH fees → ETH rewards)
- Liquidity providers can withdraw staked amount + rewards at any time
