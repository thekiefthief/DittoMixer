import { useState } from "react";
import { Lock, ShieldCheck, Trash2, ChevronDown } from "lucide-react";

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

export function SecurityBar() {
  const [open, setOpen] = useState(false);

  const tiles = [
    { Icon: Lock, label: "AES-256 Encrypted", color: "text-[var(--memphis-mint)]", bg: "bg-[var(--memphis-mint)]/10" },
    { Icon: ShieldCheck, label: "Zero-Knowledge", color: "text-[var(--memphis-purple)]", bg: "bg-[var(--memphis-purple)]/10" },
    { Icon: Trash2, label: "72hr Auto-Purge", color: "text-[var(--memphis-pink)]", bg: "bg-[var(--memphis-pink)]/10" },
  ];

  return (
    <div className="fixed top-16 left-0 right-0 z-40" data-testid="security-bar">
      <button
        onClick={() => setOpen(!open)}
        className="w-full bg-background/95 backdrop-blur-md border-b border-border hover:bg-muted/50 transition-colors cursor-pointer"
        data-testid="button-toggle-security-bar"
        aria-expanded={open}
        aria-controls="security-bar-content"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-1.5 flex items-center justify-center gap-2">
          <Lock className="w-3 h-3 text-[var(--memphis-mint)]" />
          <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Security</span>
          <ChevronDown className={`w-3 h-3 text-muted-foreground transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
        </div>
      </button>

      <div
        id="security-bar-content"
        className={`bg-background/95 backdrop-blur-md border-b border-border overflow-hidden transition-all duration-200 ease-in-out ${open ? "max-h-24" : "max-h-0 border-b-0"}`}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2.5">
          <div className="flex items-center justify-center gap-3 sm:gap-6">
            {tiles.map((tile) => (
              <div
                key={tile.label}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg ${tile.bg}`}
                data-testid={`security-tile-${tile.label.toLowerCase().replace(/\s/g, '-')}`}
              >
                <tile.Icon className={`w-3.5 h-3.5 ${tile.color}`} />
                <span className={`text-xs font-bold ${tile.color} hidden sm:inline`}>{tile.label}</span>
                <span className={`text-xs font-bold ${tile.color} sm:hidden`}>{tile.label.split(' ').pop()}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
