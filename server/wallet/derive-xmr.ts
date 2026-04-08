import { createLogger } from "../logger";

const walletLogger = createLogger("wallet");

const RPC_TIMEOUT_MS = 10_000;

let xmrWalletRpcAvailable: boolean | null = null;

async function callWalletRpc(url: string, method: string, params: Record<string, unknown> = {}): Promise<unknown> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), RPC_TIMEOUT_MS);

  try {
    const response = await fetch(`${url}/json_rpc`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: "0", method, params }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Wallet RPC HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json() as { result?: unknown; error?: { message: string } };
    if (data.error) {
      throw new Error(`Wallet RPC error: ${data.error.message}`);
    }

    return data.result;
  } finally {
    clearTimeout(timeout);
  }
}

export async function checkXmrWalletRpc(): Promise<boolean> {
  const url = process.env.RPC_XMR_WALLET_URL;
  if (!url) {
    xmrWalletRpcAvailable = false;
    return false;
  }

  try {
    await callWalletRpc(url, "get_address", { account_index: 0 });
    xmrWalletRpcAvailable = true;
    return true;
  } catch (err) {
    const redactedUrl = url.replace(/\/\/[^@]*@/, "//***@");
    console.warn(`[wallet] XMR wallet-rpc at ${redactedUrl} is not reachable: ${err instanceof Error ? err.message : String(err)}`);
    xmrWalletRpcAvailable = false;
    return false;
  }
}

export function isXmrWalletRpcAvailable(): boolean {
  return xmrWalletRpcAvailable === true;
}

const XMR_HEALTH_INTERVAL_MS = 60_000;
let xmrHealthTimer: ReturnType<typeof setInterval> | null = null;

export function startXmrPeriodicHealthCheck(): void {
  if (xmrHealthTimer) return;
  if (!process.env.RPC_XMR_WALLET_URL) return;

  xmrHealthTimer = setInterval(async () => {
    const wasPreviouslyAvailable = xmrWalletRpcAvailable;
    await checkXmrWalletRpc();
    if (!wasPreviouslyAvailable && xmrWalletRpcAvailable) {
      walletLogger.info("XMR wallet-rpc recovered via periodic health check");
    }
  }, XMR_HEALTH_INTERVAL_MS);

  if (xmrHealthTimer.unref) xmrHealthTimer.unref();
}

export async function deriveXmrSubaddress(index: number): Promise<string> {
  const url = process.env.RPC_XMR_WALLET_URL;

  if (url) {
    try {
      const result = await callWalletRpc(url, "create_address", {
        account_index: 0,
        label: `deposit-${index}`,
      }) as { address: string; address_index: number };

      if (result && result.address) {
        if (!xmrWalletRpcAvailable) {
          xmrWalletRpcAvailable = true;
          walletLogger.info("XMR wallet-rpc recovered — re-enabling XMR");
        }
        return result.address;
      }
      throw new Error("create_address returned no address");
    } catch (err) {
      xmrWalletRpcAvailable = false;
      throw new Error(
        `XMR wallet-rpc create_address failed for index ${index}: ${err instanceof Error ? err.message : String(err)}. ` +
        `Cannot generate real XMR deposit address.`
      );
    }
  }

  throw new Error(
    "XMR subaddress generation requires monero-wallet-rpc. " +
    "Set RPC_XMR_WALLET_URL to enable real subaddress derivation."
  );
}
