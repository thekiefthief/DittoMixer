import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Shield } from "lucide-react";

const CONSENT_KEY = "cookie_consent";

const EU_TIMEZONES = [
  "Europe/Vienna", "Europe/Brussels", "Europe/Sofia", "Europe/Zagreb",
  "Asia/Famagusta", "Asia/Nicosia", "Europe/Prague", "Europe/Copenhagen",
  "Europe/Tallinn", "Europe/Helsinki", "Europe/Paris", "Europe/Berlin",
  "Europe/Athens", "Europe/Budapest", "Europe/Dublin", "Europe/Rome",
  "Europe/Riga", "Europe/Vilnius", "Europe/Luxembourg", "Europe/Malta",
  "Europe/Amsterdam", "Europe/Warsaw", "Europe/Lisbon", "Europe/Bucharest",
  "Europe/Bratislava", "Europe/Ljubljana", "Europe/Madrid", "Europe/Stockholm",
  "Atlantic/Canary", "Europe/Oslo", "Europe/Zurich", "Europe/London",
  "Atlantic/Reykjavik", "Europe/Monaco", "Europe/Andorra", "Europe/Vaduz",
  "Europe/San_Marino", "Europe/Vatican",
];

function isEuUser(): boolean {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return EU_TIMEZONES.includes(tz);
  } catch {
    return false;
  }
}

function loadGtag() {
  if (document.getElementById("gtag-script")) return;
  const script = document.createElement("script");
  script.id = "gtag-script";
  script.async = true;
  script.src = "https://www.googletagmanager.com/gtag/js?id=G-BLLJ24S0SE";
  document.head.appendChild(script);

  window.dataLayer = window.dataLayer || [];
  function gtag(...args: unknown[]) {
    window.dataLayer.push(args);
  }
  gtag("js", new Date());
  gtag("config", "G-BLLJ24S0SE");
}

function revokeGtag() {
  window.dataLayer = [];
  const script = document.getElementById("gtag-script");
  if (script) script.remove();
  document.cookie.split(";").forEach((c) => {
    const name = c.split("=")[0].trim();
    if (name.startsWith("_ga") || name.startsWith("_gid")) {
      document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/;domain=.${window.location.hostname}`;
      document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/`;
    }
  });
}

declare global {
  interface Window {
    dataLayer: unknown[];
  }
}

export function ConsentBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(CONSENT_KEY);
    if (stored === "accepted") {
      loadGtag();
      return;
    }
    if (stored === "declined") {
      revokeGtag();
      return;
    }

    if (isEuUser()) {
      setVisible(true);
    } else {
      loadGtag();
    }
  }, []);

  const accept = () => {
    localStorage.setItem(CONSENT_KEY, "accepted");
    loadGtag();
    setVisible(false);
  };

  const decline = () => {
    localStorage.setItem(CONSENT_KEY, "declined");
    revokeGtag();
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      data-testid="consent-banner"
      className="fixed bottom-0 left-0 right-0 z-[9999] border-t border-border bg-card/95 backdrop-blur-md px-4 py-4 shadow-lg sm:px-6"
    >
      <div className="mx-auto flex max-w-5xl flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-4">
        <Shield className="hidden sm:block h-5 w-5 shrink-0 text-primary" />
        <p className="flex-1 text-sm text-muted-foreground">
          We use cookies for analytics to improve your experience. No personal data is stored or shared.
          Read our{" "}
          <a href="/privacy" className="underline text-foreground hover:text-primary">
            Privacy Policy
          </a>.
        </p>
        <div className="flex gap-2 shrink-0">
          <Button
            data-testid="button-decline-cookies"
            variant="ghost"
            size="sm"
            onClick={decline}
          >
            Decline
          </Button>
          <Button
            data-testid="button-accept-cookies"
            size="sm"
            onClick={accept}
          >
            Accept
          </Button>
        </div>
      </div>
    </div>
  );
}
