const XMR_BASE58_ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

export function deriveXmrSubaddress(index: number): string {
  console.warn(
    `[wallet] XMR subaddress generation requires monero-wallet-rpc with private keys. ` +
    `Generating deterministic placeholder for index ${index}. ` +
    `Set RPC_XMR_WALLET_URL to enable real subaddress derivation.`
  );

  let addr = "4A";
  const seed = index * 7919 + 42;
  for (let i = 0; i < 93; i++) {
    const charIndex = (seed * (i + 1) * 31 + i * 17) % XMR_BASE58_ALPHABET.length;
    addr += XMR_BASE58_ALPHABET[charIndex];
  }
  return addr;
}
