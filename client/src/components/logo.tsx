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
      <path
        d="M12 18C10 10 16 4 22 6C24 7 24 10 22 14L18 22"
        fill="currentColor"
        opacity="0.7"
      />
      <path
        d="M52 18C54 10 48 4 42 6C40 7 40 10 42 14L46 22"
        fill="currentColor"
        opacity="0.7"
      />

      <ellipse cx="32" cy="34" rx="20" ry="18" fill="currentColor" opacity="0.85" />

      <path
        d="M14 17C13 12 17 7 21 8C22 8.5 22 10 21 13L18 20"
        fill="currentColor"
        opacity="0.3"
      />
      <path
        d="M50 17C51 12 47 7 43 8C42 8.5 42 10 43 13L46 20"
        fill="currentColor"
        opacity="0.3"
      />

      <ellipse cx="32" cy="42" rx="12" ry="9" fill="currentColor" opacity="0.5" />

      <ellipse cx="24" cy="32" rx="4" ry="4.5" fill="currentColor" />
      <ellipse cx="24" cy="31.5" rx="2.2" ry="2.8" fill="currentColor" opacity="0.15" />
      <circle cx="24" cy="31" r="1.8" fill="currentColor" opacity="0.6" />

      <ellipse cx="40" cy="32" rx="4" ry="4.5" fill="currentColor" />
      <ellipse cx="40" cy="31.5" rx="2.2" ry="2.8" fill="currentColor" opacity="0.15" />
      <circle cx="40" cy="31" r="1.8" fill="currentColor" opacity="0.6" />

      <circle
        cx="40"
        cy="32"
        r="7"
        stroke="currentColor"
        strokeWidth="2"
        fill="none"
      />
      <path
        d="M46.5 35C48 38 49 42 48 48C47.5 51 46 54 44 56"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        fill="none"
        opacity="0.6"
      />

      <ellipse cx="32" cy="40" rx="4" ry="2.8" fill="currentColor" />

      <ellipse cx="30" cy="40.5" rx="1.2" ry="0.8" fill="currentColor" opacity="0.3" />
      <ellipse cx="34" cy="40.5" rx="1.2" ry="0.8" fill="currentColor" opacity="0.3" />

      <path
        d="M32 43C30 45 28 46 26 45.5"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        fill="none"
        opacity="0.4"
      />
      <path
        d="M32 43C34 45 36 46 38 45.5"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        fill="none"
        opacity="0.4"
      />

      <path
        d="M26 25C29 23 35 23 38 25"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        fill="none"
        opacity="0.25"
      />
      <path
        d="M27 27C29.5 25.5 34.5 25.5 37 27"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        fill="none"
        opacity="0.2"
      />
    </svg>
  );
}
