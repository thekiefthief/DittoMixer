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
        d="M10 4C12 2 16 1 19 5L24 16C24 16 22 18 20 18L10 4Z"
        fill="currentColor"
        opacity="0.95"
      />
      <path
        d="M54 4C52 2 48 1 45 5L40 16C40 16 42 18 44 18L54 4Z"
        fill="currentColor"
        opacity="0.95"
      />

      <path
        d="M13 4C14.5 3 17 2.5 19 5.5L23 14"
        stroke="currentColor"
        strokeWidth="0.8"
        fill="none"
        opacity="0.3"
      />
      <path
        d="M51 4C49.5 3 47 2.5 45 5.5L41 14"
        stroke="currentColor"
        strokeWidth="0.8"
        fill="none"
        opacity="0.3"
      />

      <path
        d="M14 20C14 16 20 14 32 14C44 14 50 16 50 20C52 26 52 34 50 40C48 46 42 52 32 54C22 52 16 46 14 40C12 34 12 26 14 20Z"
        fill="currentColor"
        opacity="0.85"
      />

      <path
        d="M18 22C18 19 24 16 32 16C40 16 46 19 46 22"
        stroke="currentColor"
        strokeWidth="0.8"
        fill="none"
        opacity="0.15"
      />

      <ellipse cx="23" cy="28" rx="5" ry="5.5" fill="currentColor" opacity="0.2" />
      <ellipse cx="23" cy="28" rx="3.2" ry="3.5" fill="currentColor" opacity="0.35" />
      <circle cx="23" cy="27.5" r="2" fill="currentColor" opacity="0.6" />
      <circle cx="22.3" cy="27" r="0.7" fill="currentColor" opacity="0.15" />

      <ellipse cx="41" cy="28" rx="5" ry="5.5" fill="currentColor" opacity="0.2" />
      <ellipse cx="41" cy="28" rx="3.2" ry="3.5" fill="currentColor" opacity="0.35" />
      <circle cx="41" cy="27.5" r="2" fill="currentColor" opacity="0.6" />
      <circle cx="40.3" cy="27" r="0.7" fill="currentColor" opacity="0.15" />

      <path
        d="M26 34C26 32 29 30 32 30C35 30 38 32 38 34C38 37 36 39 32 39C28 39 26 37 26 34Z"
        fill="currentColor"
        opacity="0.55"
      />
      <ellipse cx="30" cy="35" rx="1.5" ry="1.8" fill="currentColor" opacity="0.2" />
      <ellipse cx="34" cy="35" rx="1.5" ry="1.8" fill="currentColor" opacity="0.2" />
      <path
        d="M30.5 33.5L31.5 35"
        stroke="currentColor"
        strokeWidth="0.6"
        strokeLinecap="round"
        opacity="0.3"
      />
      <path
        d="M33.5 33.5L32.5 35"
        stroke="currentColor"
        strokeWidth="0.6"
        strokeLinecap="round"
        opacity="0.3"
      />

      <path
        d="M32 39C32 39 28 40 26 42"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        fill="none"
        opacity="0.3"
      />
      <path
        d="M32 39C32 39 36 40 38 42"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        fill="none"
        opacity="0.3"
      />

      <path
        d="M24 43C26 45 29 46 32 46C35 46 38 45 40 43"
        stroke="currentColor"
        strokeWidth="1"
        strokeLinecap="round"
        fill="none"
        opacity="0.25"
      />

      <path
        d="M24 22C26 20.5 28 20 30 21"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        fill="none"
        opacity="0.4"
      />
      <path
        d="M40 22C38 20.5 36 20 34 21"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        fill="none"
        opacity="0.4"
      />

      <path
        d="M25 24C27 22.5 29 22.5 31 24"
        stroke="currentColor"
        strokeWidth="0.8"
        strokeLinecap="round"
        fill="none"
        opacity="0.15"
      />
      <path
        d="M39 24C37 22.5 35 22.5 33 24"
        stroke="currentColor"
        strokeWidth="0.8"
        strokeLinecap="round"
        fill="none"
        opacity="0.15"
      />

      <path
        d="M20 32C18 34 17 38 18 42"
        stroke="currentColor"
        strokeWidth="0.8"
        strokeLinecap="round"
        fill="none"
        opacity="0.15"
      />
      <path
        d="M44 32C46 34 47 38 46 42"
        stroke="currentColor"
        strokeWidth="0.8"
        strokeLinecap="round"
        fill="none"
        opacity="0.15"
      />

      <path
        d="M28 48C30 50 34 50 36 48"
        fill="currentColor"
        opacity="0.5"
      />
    </svg>
  );
}
