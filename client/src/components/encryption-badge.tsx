import { Lock, ShieldCheck } from "lucide-react";

export function EncryptionBadge({ className = "" }: { className?: string }) {
  return (
    <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--memphis-mint)]/10 border border-[var(--memphis-mint)]/30 text-xs font-medium ${className}`} data-testid="badge-encrypted">
      <Lock className="w-3 h-3 text-[var(--memphis-mint)]" />
      <span className="text-[var(--memphis-mint)]">End-to-End Encrypted</span>
    </div>
  );
}

export function EncryptionIndicator({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-1 text-xs text-[var(--memphis-mint)] ${className}`} data-testid="indicator-encrypted">
      <Lock className="w-3 h-3" />
      <span>Encrypted</span>
    </div>
  );
}

export function SecurityBanner() {
  return (
    <div className="relative overflow-hidden rounded-2xl border-[3px] border-black dark:border-white/30 bg-gradient-to-r from-[var(--memphis-mint)]/10 via-[var(--memphis-purple)]/10 to-[var(--memphis-mint)]/10 p-6 sm:p-8" data-testid="banner-security">
      <div className="absolute top-0 right-0 w-32 h-32 bg-[var(--memphis-mint)]/5 rounded-full -translate-y-1/2 translate-x-1/2" />
      <div className="relative flex flex-col sm:flex-row items-start sm:items-center gap-4">
        <div className="w-14 h-14 rounded-xl bg-[var(--memphis-mint)] text-black border-[3px] border-black dark:border-white/30 flex items-center justify-center shrink-0">
          <ShieldCheck className="w-7 h-7" />
        </div>
        <div className="flex-1">
          <h3 className="text-lg font-bold mb-1">Your Data is Encrypted</h3>
          <p className="text-sm text-muted-foreground leading-relaxed">
            All sensitive data — wallet addresses, destination addresses, and webhook URLs — is encrypted
            with AES-256-GCM before being stored. Combined with our zero-knowledge architecture and
            automatic 72-hour data purge, your privacy is our top priority.
          </p>
          <div className="flex items-center gap-4 mt-3 flex-wrap">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--memphis-mint)]">
              <Lock className="w-3 h-3" />
              AES-256-GCM Encryption
            </div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--memphis-mint)]">
              <ShieldCheck className="w-3 h-3" />
              Zero-Knowledge Architecture
            </div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--memphis-mint)]">
              <Lock className="w-3 h-3" />
              72-Hour Auto-Purge
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
