const EXPECTED_PROD_DOMAIN = import.meta.env.VITE_PROD_DOMAIN || "dittotumbler.com";

export function checkDomainWhitelist(service: string, dashboardUrl: string): void {
  if (!import.meta.env.PROD || typeof window === "undefined") return;

  const currentHost = window.location.hostname;
  if (currentHost !== EXPECTED_PROD_DOMAIN && !currentHost.endsWith(`.${EXPECTED_PROD_DOMAIN}`)) {
    console.warn(
      `[DittoTumbler] Running on "${currentHost}" which differs from expected domain "${EXPECTED_PROD_DOMAIN}". ` +
      `Ensure this domain is whitelisted in the ${service} dashboard (${dashboardUrl}) ` +
      `for ${service === "WalletConnect Cloud" ? "wallet connections" : "social login"} to work.`
    );
  }
}
