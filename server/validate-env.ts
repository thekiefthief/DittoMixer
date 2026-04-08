import { validateMnemonic } from "@scure/bip39";
import { wordlist } from "@scure/bip39/wordlists/english.js";

const DEV_MNEMONIC = "abandon ".repeat(11) + "about";

type Issue = { key: string; message: string; severity: "error" | "warn" };

export function validateProductionEnv(): void {
  const isProduction = process.env.NODE_ENV === "production";
  const issues: Issue[] = [];

  const encKey = process.env.ENCRYPTION_KEY;
  if (!encKey) {
    issues.push({ key: "ENCRYPTION_KEY", message: "not set — required for AES-256-GCM encryption", severity: "error" });
  } else if (!/^[0-9a-fA-F]{64}$/.test(encKey)) {
    issues.push({ key: "ENCRYPTION_KEY", message: "must be exactly 64 hex characters (32 bytes)", severity: "error" });
  }

  const seedConfigs = [
    { key: "WALLET_SEED_BTC_LTC", label: "BTC/LTC" },
    { key: "WALLET_SEED_ETH", label: "ETH/USDT" },
    { key: "WALLET_SEED_SOL", label: "SOL" },
  ];

  for (const { key, label } of seedConfigs) {
    const val = process.env[key];
    if (!val) {
      issues.push({ key, message: `not set — ${label} wallets will use insecure dev seed`, severity: isProduction ? "error" : "warn" });
    } else if (!validateMnemonic(val.trim(), wordlist)) {
      issues.push({ key, message: "invalid BIP39 mnemonic", severity: "error" });
    } else if (val.trim() === DEV_MNEMONIC.trim()) {
      issues.push({ key, message: `contains the publicly-known dev mnemonic — ${label} funds at risk`, severity: isProduction ? "error" : "warn" });
    }
  }

  const ownerWallets = [
    "OWNER_WALLET_BTC",
    "OWNER_WALLET_ETH",
    "OWNER_WALLET_LTC",
    "OWNER_WALLET_XMR",
    "OWNER_WALLET_SOL",
    "OWNER_WALLET_USDT",
  ];

  for (const key of ownerWallets) {
    if (!process.env[key]) {
      issues.push({ key, message: "not set — fees will go to hardcoded default address", severity: isProduction ? "error" : "warn" });
    }
  }

  const adminKeys = [
    { key: "ADMIN_KEY", label: "admin" },
    { key: "SUPERADMIN_KEY", label: "superadmin" },
  ];

  for (const { key, label } of adminKeys) {
    const val = process.env[key];
    if (!val) {
      issues.push({ key, message: `not set — ${label} endpoints will reject all requests`, severity: isProduction ? "error" : "warn" });
    } else if (val.length < 16) {
      issues.push({ key, message: `too short (${val.length} chars) — minimum 16 characters recommended`, severity: isProduction ? "error" : "warn" });
    }
  }

  if (!process.env.DATABASE_URL) {
    issues.push({ key: "DATABASE_URL", message: "not set — database connection required", severity: "error" });
  }

  const errors = issues.filter(i => i.severity === "error");
  const warnings = issues.filter(i => i.severity === "warn");

  for (const w of warnings) {
    console.warn(`⚠ ${w.key}: ${w.message}`);
  }

  if (errors.length > 0) {
    if (isProduction) {
      console.error("\n╔══════════════════════════════════════════════════╗");
      console.error("║  FATAL: Missing or invalid environment variables ║");
      console.error("╚══════════════════════════════════════════════════╝\n");
    } else {
      console.warn("\n╔══════════════════════════════════════════════════════╗");
      console.warn("║  WARNING: Environment variables need attention       ║");
      console.warn("╚══════════════════════════════════════════════════════╝\n");
    }
    for (const e of errors) {
      const icon = isProduction ? "✗" : "⚠";
      (isProduction ? console.error : console.warn)(`  ${icon} ${e.key}: ${e.message}`);
    }
    (isProduction ? console.error : console.warn)(`\nSet these in Replit Secrets or your .env file.\n`);

    if (isProduction) {
      console.error("Server cannot start in production with missing critical secrets.");
      process.exit(1);
    }
  }
}
