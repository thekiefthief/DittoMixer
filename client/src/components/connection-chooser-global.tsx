import { useWallet } from "@/hooks/use-wallet";
import { ConnectionChooser } from "@/components/wallet-button";

export function ConnectionChooserGlobal() {
  const { showChooser } = useWallet();
  if (!showChooser) return null;
  return <ConnectionChooser />;
}
