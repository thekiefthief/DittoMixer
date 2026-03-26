interface LogoProps {
  className?: string;
}

export function CoinShakerLogo({ className = "w-6 h-6" }: LogoProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <circle cx="32" cy="44" r="16" fill="currentColor" opacity="0.12" />

      <rect x="22" y="20" width="20" height="28" rx="3" fill="currentColor" opacity="0.85" />

      <rect x="20" y="18" width="24" height="6" rx="2" fill="currentColor" />

      <rect x="24" y="48" width="16" height="3" rx="1.5" fill="currentColor" opacity="0.7" />

      <path
        d="M30 18 L30 10 C30 8 32 6 32 6 C32 6 34 8 34 10 L34 18"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        fill="none"
      />

      <circle cx="32" cy="5" r="2" fill="currentColor" />

      <line x1="17" y1="14" x2="22" y2="16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.5" />
      <line x1="47" y1="14" x2="42" y2="16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.5" />
      <line x1="15" y1="20" x2="20" y2="20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.4" />
      <line x1="49" y1="20" x2="44" y2="20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.4" />

      <circle cx="28" cy="30" r="1.5" fill="white" opacity="0.4" />
      <circle cx="35" cy="35" r="1" fill="white" opacity="0.3" />
      <circle cx="30" cy="38" r="1.2" fill="white" opacity="0.35" />
    </svg>
  );
}
