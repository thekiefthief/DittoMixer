import express, { type Request, Response, NextFunction } from "express";
import helmet from "helmet";
import compression from "compression";
import { registerRoutes } from "./routes";
import { serveStatic } from "./static";
import { createServer } from "http";
import { storage } from "./storage";
import { pool } from "./db";
import { apiLimiter, aiLimiter, mixLimiter, stakeLimiter } from "./middleware/rate-limit";
import { randomBytes } from "crypto";

const app = express();
const httpServer = createServer(app);

declare module "http" {
  interface IncomingMessage {
    rawBody: unknown;
  }
}

declare module "express-serve-static-core" {
  interface Response {
    locals: {
      cspNonce?: string;
      [key: string]: unknown;
    };
  }
}

app.set("trust proxy", 1);

const isProduction = process.env.NODE_ENV === "production";

app.use((_req, res, next) => {
  res.locals.cspNonce = randomBytes(16).toString("base64");
  next();
});

app.use((req, res, next) => {
  const nonce = res.locals.cspNonce!;
  const scriptSrc = [
    "'self'",
    `'nonce-${nonce}'`,
    "https://cdn.jsdelivr.net",
    "https://www.googletagmanager.com",
    "https://www.google-analytics.com",
  ];
  if (!isProduction) {
    scriptSrc.push("'unsafe-inline'");
  }

  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc,
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
        imgSrc: ["'self'", "data:", "blob:", "https:", "https://www.googletagmanager.com", "https://www.google-analytics.com"],
        connectSrc: ["'self'", "wss:", "https:", "https://www.google-analytics.com", "https://analytics.google.com"],
        frameSrc: ["'self'", "https:"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
      },
    },
    crossOriginEmbedderPolicy: false,
    crossOriginOpenerPolicy: false,
  })(req, res, next);
});

app.use(compression());

app.use(
  express.json({
    limit: "1mb",
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  }),
);

app.use(express.urlencoded({ extended: false, limit: "1mb" }));

app.get("/api/health", async (_req, res) => {
  try {
    const { sql } = await import("drizzle-orm");
    const { db } = await import("./db");
    const dbOk = await db.execute(sql`SELECT 1`).then(() => true).catch(() => false);
    const { blockchainService } = await import("./blockchain");
    const providers = blockchainService.getCachedHealth();
    const healthyProviders = providers.filter((p) => p.health === "connected").length;
    const mem = process.memoryUsage();

    const status = dbOk && healthyProviders > 0 ? "ok" : "degraded";
    res.status(status === "ok" ? 200 : 503).json({
      status,
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      db: dbOk ? "connected" : "disconnected",
      blockchain: { total: providers.length, healthy: healthyProviders },
      memory: {
        rss: Math.round(mem.rss / 1024 / 1024),
        heapUsed: Math.round(mem.heapUsed / 1024 / 1024),
        heapTotal: Math.round(mem.heapTotal / 1024 / 1024),
        unit: "MB",
      },
    });
  } catch {
    res.status(503).json({
      status: "error",
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    });
  }
});

app.use("/api/ai", aiLimiter);
app.use("/api/mix", mixLimiter);
app.use("/api/stake", stakeLimiter);
app.use("/api", apiLimiter);

export function log(message: string, source = "express") {
  const formattedTime = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  console.log(`${formattedTime} [${source}] ${message}`);
}

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      const logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      log(logLine);
    }
  });

  next();
});

let purgeInterval: ReturnType<typeof setInterval> | undefined;

(async () => {
  const isProduction = process.env.NODE_ENV === "production";
  const env = isProduction ? "PRODUCTION" : "DEVELOPMENT";
  const wsEnabled = process.env.WS_ENABLED !== "false";
  const aiAvailable = !!(process.env.AI_INTEGRATIONS_OPENAI_API_KEY || process.env.OPENAI_API_KEY);

  log(`Starting DittoTumbler in ${env} mode`);
  log(`  WebSocket: ${wsEnabled ? "enabled" : "disabled"}`);
  log(`  AI features: ${aiAvailable ? "available" : "unavailable (no API key)"}`);
  const seedExplicit = process.env.SEED_DB === "true";
  const seedActive = !isProduction || seedExplicit;
  log(`  Seed data: ${seedActive ? (seedExplicit ? "enabled (SEED_DB=true override)" : "enabled (development)") : "disabled (production)"}`);

  const { validateProductionEnv } = await import("./validate-env");
  validateProductionEnv();

  const { validateEncryptionKey } = await import("./encryption");
  validateEncryptionKey();

  const { validateOwnerWallets } = await import("./owner-wallet");
  validateOwnerWallets();

  const { blockchainService } = await import("./blockchain/index");
  blockchainService.validateEnvVars();
  blockchainService.initialize();
  blockchainService.startPeriodicHealthChecks();

  const { walletService } = await import("./wallet");
  walletService.initialize();
  const xmrAvailable = await walletService.checkXmrAvailability();
  if (xmrAvailable) {
    log("XMR wallet-rpc connected — real subaddress derivation enabled", "wallet");
  } else if (process.env.RPC_XMR_WALLET_URL) {
    log("⚠ XMR wallet-rpc configured but not reachable — XMR mixing/staking disabled", "wallet");
  } else {
    log("⚠ RPC_XMR_WALLET_URL not set — XMR mixing/staking disabled", "wallet");
  }

  const { depositMonitor } = await import("./deposit-monitor");
  depositMonitor.start();

  const { payoutService } = await import("./payout-service");
  payoutService.start();

  const { seedDatabase } = await import("./seed");
  await seedDatabase().catch((err) => console.error("Seed error:", err));

  const { setupWebSocket } = await import("./websocket");
  setupWebSocket(httpServer);

  await registerRoutes(httpServer, app);

  app.use((err: any, _req: Request, res: Response, next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    console.error("Internal Server Error:", err);

    if (res.headersSent) {
      return next(err);
    }

    return res.status(status).json({ message });
  });

  if (process.env.NODE_ENV === "production") {
    serveStatic(app);
  } else {
    const { setupVite } = await import("./vite");
    await setupVite(httpServer, app);
  }

  const port = parseInt(process.env.PORT || "5000", 10);
  httpServer.listen(
    {
      port,
      host: "0.0.0.0",
      reusePort: true,
    },
    () => {
      log(`serving on port ${port}`);
    },
  );

  const PURGE_INTERVAL_MS = 60 * 60 * 1000;
  purgeInterval = setInterval(async () => {
    try {
      const deletedCount = await storage.deleteExpiredOrders();
      if (deletedCount > 0) {
        log(`Purged ${deletedCount} expired orders (older than 72 hours)`);
      }
    } catch (err) {
      console.error("Error purging expired orders:", err);
    }
  }, PURGE_INTERVAL_MS);
})();

function shutdown(signal: string) {
  log(`${signal} received — shutting down gracefully`);
  if (purgeInterval) clearInterval(purgeInterval);
  import("./deposit-monitor").then(({ depositMonitor }) => depositMonitor.stop()).catch(() => {});
  import("./payout-service").then(({ payoutService }) => payoutService.stop()).catch(() => {});
  import("./blockchain/index").then(({ blockchainService }) => blockchainService.stopPeriodicHealthChecks()).catch(() => {});

  httpServer.close(async () => {
    log("HTTP server closed");
    try {
      await pool.end();
      log("Database pool closed");
    } catch (err) {
      console.error("Error closing database pool:", err);
    }
    process.exit(0);
  });

  setTimeout(() => {
    console.error("Graceful shutdown timed out — forcing exit");
    process.exit(1);
  }, 10_000);
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
