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
        d="M8 2L13 6L20 18L16 20L8 2Z"
        fill="currentColor"
      />
      <path
        d="M56 2L51 6L44 18L48 20L56 2Z"
        fill="currentColor"
      />

      <path
        d="M10 3L14 7L19 16"
        stroke="currentColor"
        strokeWidth="0.6"
        fill="none"
        opacity="0.25"
      />
      <path
        d="M54 3L50 7L45 16"
        stroke="currentColor"
        strokeWidth="0.6"
        fill="none"
        opacity="0.25"
      />

      <ellipse cx="32" cy="36" rx="20" ry="22" fill="currentColor" opacity="0.9" />

      <path
        d="M16 24C16 20 22 16 32 16C42 16 48 20 48 24"
        stroke="currentColor"
        strokeWidth="0.7"
        fill="none"
        opacity="0.12"
      />

      <ellipse cx="22" cy="30" rx="5.5" ry="6" fill="currentColor" opacity="0.18" />
      <ellipse cx="22" cy="30" rx="3.5" ry="4" fill="currentColor" opacity="0.4" />
      <circle cx="22" cy="29" r="2.2" fill="currentColor" opacity="0.7" />

      <ellipse cx="42" cy="30" rx="5.5" ry="6" fill="currentColor" opacity="0.18" />
      <ellipse cx="42" cy="30" rx="3.5" ry="4" fill="currentColor" opacity="0.4" />
      <circle cx="42" cy="30" r="2.2" fill="currentColor" opacity="0.7" />

      <path
        d="M28 40C28 37.5 29.5 36 32 36C34.5 36 36 37.5 36 40C36 43 34 44.5 32 44.5C30 44.5 28 43 28 40Z"
        fill="currentColor"
        opacity="0.6"
      />
      <ellipse cx="30.5" cy="40.5" rx="1.3" ry="1.6" fill="currentColor" opacity="0.2" />
      <ellipse cx="33.5" cy="40.5" rx="1.3" ry="1.6" fill="currentColor" opacity="0.2" />

      <path
        d="M32 44.5C30 46 27 47 25 46"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        fill="none"
        opacity="0.3"
      />
      <path
        d="M32 44.5C34 46 37 47 39 46"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        fill="none"
        opacity="0.3"
      />

      <path
        d="M25 49C28 51 36 51 39 49"
        stroke="currentColor"
        strokeWidth="1"
        strokeLinecap="round"
        fill="none"
        opacity="0.2"
      />

      <path
        d="M18 25C20 23 23 22 26 23.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        fill="none"
        opacity="0.45"
      />
      <path
        d="M46 25C44 23 41 22 38 23.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        fill="none"
        opacity="0.45"
      />

      <path
        d="M24 27C26 25 28 25 30 27"
        stroke="currentColor"
        strokeWidth="0.7"
        strokeLinecap="round"
        fill="none"
        opacity="0.12"
      />
      <path
        d="M40 27C38 25 36 25 34 27"
        stroke="currentColor"
        strokeWidth="0.7"
        strokeLinecap="round"
        fill="none"
        opacity="0.12"
      />
    </svg>
  );
}
