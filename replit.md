# Ditto Coin - Privacy-First Crypto Anonymizer

## Overview
Ditto Coin is a multi-currency cryptocurrency anonymizer application with a privacy-first architecture. Users can anonymize cryptocurrency transactions through time-delayed, multi-hop transfers via a community-funded liquidity pool. Supports BTC, ETH, LTC, XMR, SOL, and USDT. Liquidity providers deposit any supported currency to fund the anonymizer and earn a share of transaction fees.

## Design System — Memphis Pop-Art Theme
- **Color Palette**: Ditto pink (#E88BC3), gold (#D4A025), deep purple (#7B2FBE/#2D0A4E), teal/mint (#00D4AA), coral (#FF6B35), blue (#4A90D9) — defined as `--memphis-*` and `--ditto-*` CSS vars in `index.css`
- **Typography**: Space Grotesk (headings/body), Space Mono (monospace/code); bold uppercase tracking-wider for labels
- **Buttons**: `memphis-btn` (pink), `memphis-btn-mint` (teal), `memphis-btn-yellow` (yellow) — 3px black borders, 4px box-shadow offset, hover lifts, focus-visible ring
- **Cards**: `memphis-card` class — 3px black border, 5px offset shadow, hover lift animation
- **Decorative Elements**: `MemphisShape` SVG components (triangles, circles, squares, zigzags), `memphis-zigzag` dividers, `grid-bg` dot patterns, `memphis-dots`/`memphis-triangles`/`memphis-stripe` pattern backgrounds
- **Dark Mode**: All Memphis elements adapt — borders switch to `rgba(255,255,255,0.2/0.3)`, shadows to `rgba(255,255,255,0.1/0.15)`, accent colors slightly lighter variants
- **Logo**: Ditto character with "D" coin medallion. Primary logo: `image_1775449328803.png` (3D Ditto on purple bg, used in nav/footer). Hero mascot: `3a28ce40-...png` (flexing Ditto). Sticker: `image_1775449020181.png`. Variations: `image_1775449490019.png`. Old bulldog logo preserved at `ChatGPT_Image_Mar_29,_2026,_08_59_05_AM_1774799964759.png`. Components: `CoinShakerLogo` (main), `DittoMascot` (hero), `DittoSticker`

## Architecture
- **Frontend**: React + TypeScript with Vite, Tailwind CSS, shadcn/ui components
- **Backend**: Express.js REST API
- **Database**: PostgreSQL with Drizzle ORM
- **Routing**: wouter (frontend), Express (backend API)
- **Shared**: Centralized currency registry (`shared/currencies.ts`), derived constants (`shared/constants.ts`), and schema types (`shared/schema.ts`) used by both frontend and backend

## Flow — Anonymizing
1. User selects input currency from all supported currencies and optionally enables cross-currency output
2. User enters amount and sets time delay for anonymity
3. User provides 1-5 destination addresses
4. System generates a unique deposit address and session code
5. User sends crypto to deposit address
6. After delay, clean funds from the liquidity pool are distributed to destinations
7. 2% service fee deducted: 50% to liquidity providers (proportional to pool share), 50% to owner wallet

## Flow — Earn (Liquidity Provision)
1. User selects currency from all supported currencies and enters amount to deposit
2. System generates a session code and deposit address
3. User sends crypto to deposit address
4. Rewards accumulate from the 50% fee share of every transaction using that currency's pool
5. User can withdraw staked amount + accumulated rewards at any time using session code

## AI-Powered Features (OpenAI Integration)
- **AI Privacy Advisor** — Floating chat widget (all pages) powered by GPT-4o-mini. Answers questions about anonymizing, privacy, platform usage. No conversation history stored.
- **Smart Delay Optimizer** — On the anonymize page (step 2), users can request AI-recommended delay based on their parameters (amount, destinations, cross-currency). Shows reasoning and privacy score.
- **Destination Address Risk Scoring** — On the mix page (step 3), users can scan addresses for risk patterns. Per-address risk badges (low/medium/high) with explanations.
- **Pool Analytics & Staking Insights** — On the stake page, AI generates plain-language pool health summary and staking recommendations using live pool data.
- **Anonymizing Strategy Generator** — On the anonymize page (step 1), users describe a goal in plain language and get a fully configured recommendation that pre-fills the form.

### AI API Endpoints
- `POST /api/ai/chat` — Chat with AI Privacy Advisor
- `POST /api/ai/optimize-delay` — Get AI-recommended delay for mix parameters
- `POST /api/ai/risk-check` — Analyze destination addresses for risk patterns
- `GET /api/ai/pool-insights` — Get AI pool health analysis and staking recommendations
- `POST /api/ai/mix-strategy` — Generate anonymizing configuration from a plain-language goal

## Wallet Connection (Web3Modal / WalletConnect)
- **Provider**: Web3Modal (`@web3modal/ethers`) with ethers.js — supports MetaMask, WalletConnect QR, Coinbase Wallet, and other EIP-6963 injected wallets
- **Config**: `client/src/lib/web3modal.ts` - Web3Modal initialization with chain configs (Ethereum, Sepolia, Polygon, Arbitrum), project metadata, theme settings
- **Context**: `client/src/hooks/use-wallet.tsx` - WalletProvider wrapping the app using Web3Modal React hooks (useWeb3ModalAccount, useWeb3Modal, useDisconnect)
- **UI**: `client/src/components/wallet-button.tsx` - Header button showing "Connect Wallet" (opens Web3Modal picker) or truncated address with dropdown menu (copy address, network info, disconnect)
- **Mix Page Integration**: When wallet is connected and output currency uses EVM addresses (ETH, USDT), the connected address auto-populates the first destination field on step 3. A "Use Wallet" button also allows manual re-fill. Manual entry always remains as fallback.
- **Stake Page Integration**: When wallet is connected and currency uses EVM addresses (ETH, USDT), shows the connected wallet address as the staker identity
- **Env Var**: `VITE_WALLETCONNECT_PROJECT_ID` - WalletConnect project ID (get free from cloud.walletconnect.com)

## Encryption at Rest (AES-256-GCM)
- **Module**: `server/encryption.ts` — AES-256-GCM encrypt/decrypt, JSON array helpers, address masking utilities
- **Key**: `ENCRYPTION_KEY` env var (64 hex chars / 32 bytes); validated at server startup
- **Encrypted fields**: `depositAddress`, `destinationAddresses`, `webhookUrl`, `stakerAddress`, `ownerWallet`
- **Transparent**: Storage layer encrypts on write, decrypts on read — API consumers see plaintext
- **Backward compat**: `safeDecrypt` fallback returns raw value for legacy plaintext rows
- **Frontend indicators**: `EncryptionBadge`, `EncryptionIndicator`, `SecurityBanner` components in `client/src/components/encryption-badge.tsx`; lock icons on sensitive fields across mix, status, stake, and home pages

## Admin Dashboard
- **Route**: `/admin` — protected by admin key (validated server-side via `x-admin-key` header only)
- **Default key**: `cryptoshaker-admin-2024` (configure via `ADMIN_KEY` env var)
- **Features**: Live stats (total orders, active orders, active stakes, volume, owner fees, WS connections), pool overview, volume by currency, order status updates, referral code management (create/toggle/view usage)
- **Data masking**: Admin sees masked/redacted addresses (e.g., `bc1q...w6ck`) for all sensitive fields
- **Backend**: `server/admin-routes.ts` with all admin endpoints

## Superadmin Dashboard
- **Route**: `/superadmin` — protected by superadmin key (validated server-side via `x-superadmin-key` header only)
- **Default key**: `cryptoshaker-superadmin-2024` (configure via `SUPERADMIN_KEY` env var)
- **Features**: Full decrypted view of all orders, stakes, and owner fees with sensitive fields fully visible
- **Endpoints**: `/api/superadmin/orders`, `/api/superadmin/stakes`, `/api/superadmin/fees`, `/api/superadmin/stats`

## Deposit Monitoring Service
- **Module**: `server/deposit-monitor.ts` — background service polling blockchain for incoming deposits
- **Behavior**: Polls every 30s, checks all pending orders/stakes for on-chain balance, tracks confirmations
- **Confirmation requirements**: BTC: 3, ETH: 12, LTC: 6, SOL: 1, XMR: 10, USDT: 12
- **Status transitions**: Orders go "pending" → "received" on confirmed deposit; Stakes go "pending" → "active" (pool updated atomically)
- **Partial deposits**: Tracked and reported via WebSocket; status stays pending until full amount received
- **Over-payments**: Logged; order proceeds with requested amount
- **Schema**: `deposit_transactions` table tracks detected deposits, confirmations, amounts
- **Admin stats**: `depositMonitor` field in `/api/admin/stats` shows isRunning, poll counts, pending counts, errors
- **WebSocket events**: `deposit_detected`, `confirmation_update`, `partial_deposit`, `orderUpdate`, `stakeUpdate`

## WebSocket Real-Time Updates
- **Server**: `server/websocket.ts` — modular, gated by `WS_ENABLED` env var (defaults to true)
- **Client**: `client/src/hooks/use-websocket.ts` — auto-reconnecting hook with payload validation
- **Status page**: Shows live/polling indicator, auto-falls back to 10s polling when WS unavailable

## Referral System
- Referral codes with configurable discount percentages, created via admin dashboard
- Users apply referral codes on mix page (step 3, Advanced Options) for fee discounts
- Backend validates and tracks usage counts and total discount given

## Webhook Notifications
- Users can provide a webhook URL on mix page (step 3, Advanced Options)
- Backend delivers POST notifications on status changes with 3-attempt retry (`server/webhook-service.ts`)
- Schema: `webhook_deliveries` table tracks delivery attempts and responses

## Receipt Download
- Status page has a "Receipt" button that downloads a text receipt via `/api/mix/:sessionCode/receipt`

## APY Calculator
- Backend: `GET /api/pool/apy` returns estimated APY per currency based on recent fee volume
- Stake page: Each pool card shows estimated APY with defensive number parsing

## Backend Hardening
- **Security headers**: `helmet` with full CSP (default-src 'self', script/style/font/img/connect directives), HSTS, X-Frame-Options, referrer-policy
- **Response compression**: `compression` middleware for gzip/deflate on all responses
- **Trust proxy**: `app.set("trust proxy", 1)` for correct client IP behind Replit's proxy
- **Body size limits**: `express.json({ limit: "1mb" })` and `express.urlencoded({ limit: "1mb" })` to prevent payload abuse
- **Graceful shutdown**: SIGTERM/SIGINT handlers close HTTP server, clear purge interval, drain DB pool with 10s forced timeout
- **DB pool tuning**: `max: 20`, `idleTimeoutMillis: 30_000`, `connectionTimeoutMillis: 5_000` on pg Pool
- **Decimal math**: `decimal.js` (precision 20, ROUND_HALF_UP) for all financial calculations
- **DB transactions**: Mix creation and withdrawal use database transactions
- **Rate limiting**: `express-rate-limit` with tiered limits (AI: 30/15min, mix: 20/hr, stake: 20/hr, general API: 100/15min) with proxy header validation enabled
- **DB indexes**: Applied on frequently-queried columns (sessionCode, currency, status, createdAt, ownerFees.mixOrderId, ownerFees.currency, webhookDeliveries.mixOrderId/status)
- **Production config hardening**: Admin/superadmin keys required in production (no hardcoded fallbacks, server throws at startup if missing), owner wallet env vars validated at startup (throws in production if missing), seed data disabled in production unless `SEED_DB=true` env var is explicitly set, startup banner logs environment mode, active features, and seed status
- **Seed guards**: Prevents re-seeding when data already exists; disabled in production unless explicitly overridden with `SEED_DB=true`
- **N+1 fix**: Pool stats use aggregated SQL query instead of per-currency queries
- **Client bundle optimization**: Vite manual chunk splitting (vendor, ui, query, motion) for optimal caching and parallel loading

## Blockchain Provider Infrastructure
- **Module**: `server/blockchain/` — unified `BlockchainService` with per-chain provider implementations
- **Interface**: Each provider implements `ChainProvider` (getBalance, getTransaction, broadcastTransaction, estimateFee, getBlockHeight, healthCheck)
- **Providers**:
  - BTC: Blockstream (free), fallback to Mempool.space
  - ETH/USDT: PublicNode (free) or Alchemy (via `RPC_ETH_API_KEY`), fallback to LlamaRPC
  - LTC: LitecoinSpace (free) or custom (via `RPC_LTC_URL`)
  - SOL: Solana Public RPC (free) or Helius (via `RPC_SOL_API_KEY`), fallback to Ankr
  - XMR: CakeWallet node (free) or custom (via `RPC_XMR_URL`)
- **Health checks**: Automatic at startup + periodic every 60s; cached results surfaced in admin stats endpoint and dedicated `/api/admin/blockchain-health` endpoint
- **Rate limiting**: Per-provider client-side rate limiter (sliding window) to stay within plan limits
- **Fallback logic**: ETH/BTC/SOL providers auto-switch to fallback endpoint on failure and recover when primary is back
- **Env vars**: `RPC_ETH_API_KEY`, `RPC_SOL_API_KEY` (optional paid providers); `RPC_LTC_URL`, `RPC_XMR_URL` (optional custom endpoints)

## HD Wallet Address Derivation
- **Module**: `server/wallet/` — WalletService with per-chain HD derivation from BIP39 master seeds
- **Derivation paths**:
  - BTC: BIP44 `m/44'/0'/0'/0/{index}` → P2WPKH bech32 (`bc1q...`)
  - LTC: BIP44 `m/44'/2'/0'/0/{index}` → P2WPKH bech32 (`ltc1q...`)
  - ETH/USDT: BIP44 `m/44'/60'/0'/0/{index}` → EIP-55 checksummed (`0x...`)
  - SOL: BIP44 `m/44'/501'/{index}'/0'` → ed25519 base58 pubkey
  - XMR: Deterministic placeholder (real subaddress generation requires monero-wallet-rpc with private keys)
- **Seed env vars** (BIP39 mnemonics, 12-24 words):
  - `WALLET_SEED_BTC_LTC` — shared seed for BTC and LTC derivation
  - `WALLET_SEED_ETH` — seed for ETH and USDT derivation
  - `WALLET_SEED_SOL` — seed for SOL derivation
- **Dev mode**: Falls back to deterministic dev seed ("abandon" ×11 + "about") when env vars not set
- **Production**: Throws at startup if seed env vars are missing
- **Database**: `derivation_indexes` table tracks currency, index, encrypted address, and linked order/stake ID
- **Crypto libs**: `@scure/bip32` (HD key derivation), `@scure/bip39` (mnemonic→seed), `@noble/hashes` (SHA-256, RIPEMD-160, Keccak-256), `@noble/curves` (secp256k1, ed25519), `@scure/base` (bech32), `bs58` (base58), `ed25519-hd-key` (Solana HD derivation)
- **Validation**: Generated addresses are validated against the currency registry regex patterns at derivation time

## Payout Execution Engine
- **Module**: `server/payout-service.ts` — background service that processes outgoing payouts for completed mix orders
- **Delay scheduling**: Orders become eligible for payout after their `delayMinutes` elapses past deposit confirmation (`received` status)
- **Status transitions**: received → mixing (delay elapsed, processing started) → sending (broadcasting txs) → completed (all txs confirmed) or failed (max retries exhausted)
- **Multi-destination split**: Net payout amount (received - serviceFee - networkFee) is split equally across all destination addresses, with rounding dust assigned to the last address
- **Retry logic**: Up to 3 attempts with exponential backoff (10s, 20s, 40s). Failed orders marked with `payoutError` for admin visibility
- **XMR manual flow**: Monero payouts require wallet-rpc and cannot be auto-signed; orders stay in `sending` status for manual completion
- **Transaction construction**: Real per-chain wire-format signing with BIP143 SegWit sighash (BTC/LTC), RLP-encoded EIP-1559 (ETH/USDT), and Solana compiled binary messages (SOL). Real blockchain state (UTXOs, nonces, blockhashes) is fetched from providers before signing.
- **Admin endpoints**: `POST /api/admin/payout/complete` for manual payout completion (XMR or failed orders)
- **Schema fields on `mix_orders`**: `payoutTxHashes` (jsonb array of {destination, txHash, amount}), `payoutAttempts`, `payoutError`, `payoutCompletedAt`, `payoutStartedAt`
- **Explorer links**: Each currency has `explorerTxUrl` and `explorerAddressUrl` in the currency registry; status page and admin dashboard show clickable explorer links for payout transactions
- **Frontend**: Status page shows "Payout Transactions" card with explorer links; Admin dashboard shows Payout column with tx links, attempt counts, and error messages
- **Stats**: `payoutService` field in `/api/admin/stats` shows totalProcessed, totalSucceeded, totalFailed, lastRunAt, running status

## Key Files
- `shared/schema.ts` - Data models (mixOrders, stakes, liquidityPool, referralCodes, webhookDeliveries tables), Zod validation schemas
- `shared/currencies.ts` - Centralized currency registry defining all supported currencies (symbol, name, fees, address regex, mock address config, owner wallets)
- `shared/constants.ts` - Derived shared constants (FEE_RATE, FEE_SPLIT, NETWORK_FEES, MIN_AMOUNTS, MIN_STAKE_AMOUNTS, OWNER_WALLET) from currency registry
- `client/src/components/currency-icon.tsx` - Dynamic currency icon component mapping currency keys to react-icons/si icons
- `shared/uniswap-tokens.ts` - Curated ERC-20 token registry (20 tokens) with addresses, logos, decimals, and helper functions (isEvmCurrency, findTokenByAddress)
- `server/uniswap-service.ts` - Real Uniswap V3 on-chain integration: quotes from QuoterV2 contract, swap calldata for SwapRouter02, ERC-20 approve helper, 30s quote cache
- `server/routes.ts` - API endpoints: POST/GET /api/mix, POST /api/stake, GET /api/stake/:sessionCode, POST /api/stake/:sessionCode/withdraw, GET /api/pool, GET /api/pool/apy, GET /api/referral/:code, GET /api/mix/:sessionCode/receipt, GET /api/swap/tokens, GET /api/swap/quote
- `server/encryption.ts` - AES-256-GCM encryption/decryption utilities, key validation, masking helpers
- `server/admin-routes.ts` - Admin dashboard API endpoints (stats, referrals, order status updates) + superadmin decrypted data endpoints
- `client/src/components/encryption-badge.tsx` - EncryptionBadge, EncryptionIndicator, SecurityBanner components
- `client/src/pages/superadmin.tsx` - Superadmin dashboard with full decrypted data access
- `server/websocket.ts` - WebSocket server for real-time order updates (modular, WS_ENABLED flag)
- `server/webhook-service.ts` - Webhook delivery service with retry logic
- `server/ai-routes.ts` - All five AI-powered API endpoints (chat, delay optimizer, risk check, pool insights, mix strategy)
- `server/openai.ts` - Shared OpenAI client module using Replit AI Integrations (AI_INTEGRATIONS_OPENAI_API_KEY/BASE_URL) with lazy initialization and helpers for chat/JSON completions
- `server/middleware/rate-limit.ts` - Rate limiting middleware configuration
- `shared/models/chat.ts` - Conversations and messages tables for the AI integration blueprint
- `server/replit_integrations/` - Replit AI integration blueprint files (chat, image, audio, batch)
- `server/blockchain/index.ts` - BlockchainService singleton: provider initialization, periodic health checks, cached health data, env var validation
- `server/blockchain/types.ts` - ChainProvider interface, ProviderStatus, TransactionInfo, FeeEstimate, BroadcastResult types
- `server/blockchain/rate-limiter.ts` - Sliding-window rate limiter for RPC calls
- `server/blockchain/providers/btc.ts` - BTC provider (Blockstream/Alchemy with Mempool fallback)
- `server/blockchain/providers/eth.ts` - ETH/USDT provider (PublicNode/Alchemy with LlamaRPC fallback)
- `server/blockchain/providers/ltc.ts` - LTC provider (LitecoinSpace mempool-style API)
- `server/blockchain/providers/sol.ts` - SOL provider (Solana Public/Helius with Ankr fallback)
- `server/blockchain/providers/xmr.ts` - XMR provider (CakeWallet/custom Monero daemon RPC)
- `server/wallet/index.ts` - WalletService: HD address derivation orchestrator, seed management, derivation index tracking
- `server/wallet/derive-btc.ts` - BTC BIP44 P2WPKH bech32 address derivation
- `server/wallet/derive-ltc.ts` - LTC BIP44 P2WPKH bech32 address derivation
- `server/wallet/derive-eth.ts` - ETH/USDT BIP44 secp256k1 → keccak256 → EIP-55 address derivation
- `server/wallet/derive-sol.ts` - SOL BIP44 ed25519 → base58 address derivation
- `server/wallet/derive-xmr.ts` - XMR deterministic placeholder (pending wallet RPC integration)
- `server/payout-service.ts` - Payout execution engine: delay scheduling, multi-destination split, retry with exponential backoff, explorer link data
- `server/storage.ts` - Database operations via Drizzle (IStorage interface + DatabaseStorage)
- `server/db.ts` - PostgreSQL connection pool
- `server/seed.ts` - Seed data for demo orders, stakes, and liquidity pool
- `server/index.ts` - Express server setup, includes 72-hour order purge interval, WebSocket init
- `client/src/lib/web3modal.ts` - Web3Modal initialization (chains, metadata, ethersConfig, project ID)
- `client/src/hooks/use-wallet.tsx` - Wallet connection context/provider using Web3Modal React hooks
- `client/src/hooks/use-websocket.ts` - WebSocket hook for real-time order status updates
- `client/src/components/wallet-button.tsx` - Connect Wallet button with dropdown for connected state
- `client/src/components/layout.tsx` - Shared Layout component (navbar with Earn link, wallet button, theme toggle)
- `client/src/components/chat-widget.tsx` - Floating AI Privacy Advisor chat widget
- `client/src/components/logo.tsx` - CryptoShaker logo SVG component (exports as CoinShakerLogo for backward compat)
- `client/src/lib/utils.ts` - Shared utilities (formatDelay, copyToClipboard, cn)
- `client/src/components/seo.tsx` - Shared SEO component (react-helmet-async) for per-page title, description, canonical URL, Open Graph, Twitter Card, keywords
- `client/src/pages/coins.tsx` - Supported Coins listing page with SEO (links to individual coin pages)
- `client/src/pages/coin.tsx` - Individual coin landing page (SEO-optimized) with mixing flow, use cases, privacy features, pool stats, and cross-links
- `client/src/components/infographic.tsx` - Visual infographic component showing macro-level anonymizing flow (wallet → pool → destinations), privacy layers, fee breakdown, and trust pillars
- `client/src/pages/how-it-works.tsx` - "Under the Hood" page: anonymizing flow, fee breakdown, liquidity pool mechanics, privacy guarantees, transparency commitments
- `client/src/pages/home.tsx` - Landing page with infographic, pool stats and staking CTA section
- `client/src/pages/mix.tsx` - 4-step anonymizing wizard with AI strategy generator, delay optimizer, risk scoring, wallet address auto-fill, referral code input, webhook URL input
- `client/src/pages/stake.tsx` - Earn page: deposit form, session-code lookup, pool stats with APY display, withdraw, AI pool insights, connected wallet display. BTC shows "Total Liquidity" / "Liquidity Provided" labels instead of "Total Staked" / "Staked Amount"
- `client/src/pages/status.tsx` - Order tracking by session code with WebSocket live updates and receipt download
- `client/src/pages/admin.tsx` - Admin dashboard with stats, pool overview, referral management, order status updates

## Theme & Design
- Light mode default (white background), dark mode available via toggle
- Primary color: vivid purple-blue (250 80% 58%)
- Accent colors: pop-pink, pop-mint, pop-yellow, pop-coral — inspired by 90's Memphis/pop art
- Font: Space Grotesk (headings/body), Space Mono (monospace)
- Clean, modern design with rounded corners, subtle borders, gradient accents
- Logo: Ditto character with gold coin medallion, purple/pink/gold color scheme

## Design Decisions
- No user accounts - session-code-based tracking for maximum privacy
- No logs of personal data stored
- All order data auto-purges after 72 hours (implemented via hourly cleanup in server/index.ts)
- Real HD wallet address derivation for BTC/ETH/LTC/SOL/USDT; XMR uses deterministic placeholders pending wallet RPC integration
- Destination address format validation per-currency via centralized regex patterns in currency registry
- Fee split: 50% to liquidity providers (proportional to stake), 50% to owner wallet
- Cross-currency anonymizing: opt-in via outputCurrency field; anonymize between any supported currency pair
- **Uniswap V3 DEX payout**: EVM-based inputs (ETH, USDT) can receive mixing payouts or staking withdrawals in any of 20 curated ERC-20 tokens (WETH, USDC, DAI, WBTC, UNI, LINK, AAVE, etc.) via real Uniswap V3 on-chain swap. Quotes from QuoterV2 contract (`0x61fFE014bA17989E743c5F6cB21bF9697530B21e`), swaps via SwapRouter02 (`0x68b3465833fb72A70ecDF485E0e4C7bD8665Fc45`). Auto ERC-20 approve before swaps. 30s quote cache. Shows real-time pricing with slippage, price impact, swap fee, gas, and route (single-pool or multi-hop via WETH). Non-EVM currencies (BTC, LTC, XMR, SOL) continue using pool-based cross-currency logic.
- Rewards paid in native currency (BTC fees → BTC rewards, ETH fees → ETH rewards)
- Liquidity providers can withdraw staked amount + rewards at any time
