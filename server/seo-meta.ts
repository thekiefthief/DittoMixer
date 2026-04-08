const BASE_URL = "https://dittotumbler.com";

interface RouteMeta {
  title: string;
  description: string;
  robots?: string;
}

const ROUTE_META: Record<string, RouteMeta> = {
  "/": {
    title: "DittoTumbler - Privacy-First Crypto Tumbler & Bitcoin Mixer | Ethereum & Altcoin Tumbler",
    description: "DittoTumbler is the non-custodial crypto tumbler and Bitcoin mixer for Ethereum, Litecoin, Monero, Solana & USDT. Zero-knowledge privacy, no logs, multi-hop routing, and time-delayed transfers.",
  },
  "/mix": {
    title: "Mix Cryptocurrency - Private Bitcoin Tumbler & Ethereum Mixer | DittoTumbler",
    description: "Start a private crypto mixing transaction with DittoTumbler. Choose your currency, set a time delay, and receive clean coins at your destination addresses. Non-custodial Bitcoin tumbler with zero-knowledge privacy.",
  },
  "/status": {
    title: "Track Order - Real-Time Tumbler Status | DittoTumbler",
    description: "Track your DittoTumbler tumbler order in real-time. Enter your session code to see the current status, progress, and details of your crypto mixing transaction.",
  },
  "/stake": {
    title: "Earn Rewards - Provide Tumbler Liquidity & Earn Crypto | DittoTumbler",
    description: "Deposit cryptocurrency into DittoTumbler's tumbler liquidity pool and earn a share of mixing fees. No lock-ups, no slashing — withdraw anytime with accumulated rewards.",
  },
  "/how-it-works": {
    title: "Under the Hood - How Our Crypto Tumbler Works | DittoTumbler",
    description: "Full transparency on how DittoTumbler's crypto tumbler and Bitcoin mixer works. See the mixing flow, fee breakdown, liquidity pool mechanics, privacy guarantees, and where every fee goes.",
  },
  "/coins": {
    title: "Supported Cryptocurrencies - Bitcoin, Ethereum, Litecoin, Monero, Solana & USDT Tumbler | DittoTumbler",
    description: "DittoTumbler supports tumbling and mixing for Bitcoin (BTC), Ethereum (ETH), Litecoin (LTC), Monero (XMR), Solana (SOL), and Tether (USDT). Non-custodial, zero-knowledge privacy for all major cryptocurrencies.",
  },
  "/coins/btc": {
    title: "Bitcoin (BTC) Tumbler & Mixer | DittoTumbler",
    description: "Mix and tumble Bitcoin with DittoTumbler's non-custodial BTC tumbler. Zero-knowledge privacy, no logs, multi-hop routing for anonymous Bitcoin transactions.",
  },
  "/coins/eth": {
    title: "Ethereum (ETH) Tumbler & Mixer | DittoTumbler",
    description: "Mix and tumble Ethereum with DittoTumbler's non-custodial ETH mixer. Zero-knowledge privacy, no logs, multi-hop routing for anonymous Ethereum transactions.",
  },
  "/coins/ltc": {
    title: "Litecoin (LTC) Tumbler & Mixer | DittoTumbler",
    description: "Mix and tumble Litecoin with DittoTumbler's non-custodial LTC tumbler. Zero-knowledge privacy, no logs, multi-hop routing for anonymous Litecoin transactions.",
  },
  "/coins/xmr": {
    title: "Monero (XMR) Tumbler & Mixer | DittoTumbler",
    description: "Mix and tumble Monero with DittoTumbler's non-custodial XMR mixer. Zero-knowledge privacy, no logs, multi-hop routing for anonymous Monero transactions.",
  },
  "/coins/sol": {
    title: "Solana (SOL) Tumbler & Mixer | DittoTumbler",
    description: "Mix and tumble Solana with DittoTumbler's non-custodial SOL tumbler. Zero-knowledge privacy, no logs, multi-hop routing for anonymous Solana transactions.",
  },
  "/coins/usdt": {
    title: "Tether (USDT) Tumbler & Mixer | DittoTumbler",
    description: "Mix and tumble Tether with DittoTumbler's non-custodial USDT mixer. Zero-knowledge privacy, no logs, multi-hop routing for anonymous USDT transactions.",
  },
  "/terms": {
    title: "Terms of Service | DittoTumbler",
    description: "DittoTumbler Terms of Service. Read the terms and conditions governing your use of the DittoTumbler crypto tumbler and mixer platform.",
  },
  "/privacy": {
    title: "Privacy Policy | DittoTumbler",
    description: "DittoTumbler Privacy Policy. Learn how we protect your privacy and handle data on our crypto tumbler and mixer platform.",
  },
  "/admin": {
    title: "Admin | DittoTumbler",
    description: "",
    robots: "noindex, nofollow",
  },
  "/superadmin": {
    title: "SuperAdmin | DittoTumbler",
    description: "",
    robots: "noindex, nofollow",
  },
};

export function injectRouteMeta(html: string, url: string): string {
  const pathname = url.split("?")[0].split("#")[0].replace(/\/+$/, "") || "/";
  const meta = ROUTE_META[pathname];

  if (!meta) return html;

  html = html.replace(
    /<title>[^<]*<\/title>/,
    `<title>${meta.title}</title>`
  );

  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
    `<meta name="description" content="${meta.description}" />`
  );

  if (meta.robots) {
    html = html.replace(
      /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/,
      `<meta name="robots" content="${meta.robots}" />`
    );
  }

  const canonicalUrl = `${BASE_URL}${pathname === "/" ? "/" : pathname}`;
  html = html.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/,
    `<link rel="canonical" href="${canonicalUrl}" />`
  );

  html = html.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/,
    `<meta property="og:title" content="${meta.title}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/,
    `<meta property="og:description" content="${meta.description}" />`
  );
  html = html.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/,
    `<meta property="og:url" content="${canonicalUrl}" />`
  );

  html = html.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/,
    `<meta name="twitter:title" content="${meta.title}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/,
    `<meta name="twitter:description" content="${meta.description}" />`
  );

  return html;
}
