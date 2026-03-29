import { SiBitcoin, SiEthereum, SiLitecoin, SiMonero, SiSolana, SiTether } from "react-icons/si";
import { Coins } from "lucide-react";
import { CURRENCY_REGISTRY } from "@shared/currencies";

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  btc: SiBitcoin,
  eth: SiEthereum,
  ltc: SiLitecoin,
  xmr: SiMonero,
  sol: SiSolana,
  usdt: SiTether,
};

export function CurrencyIcon({ currency, className }: { currency: string; className?: string }) {
  const config = CURRENCY_REGISTRY[currency];
  const Icon = ICON_MAP[currency] || Coins;
  const colorClass = config?.iconColor || "text-muted-foreground";
  const combinedClass = `${colorClass} ${className || ""}`.trim();
  return <Icon className={combinedClass} />;
}
