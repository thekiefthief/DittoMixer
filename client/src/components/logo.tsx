interface LogoProps {
  className?: string;
}

export function CoinShakerLogo({ className = "w-6 h-6" }: LogoProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <circle cx="24" cy="24" r="22" fill="hsl(250 80% 58%)" />
      <circle cx="24" cy="24" r="22" fill="url(#logo-grad)" />

      <path
        d="M14 20 L18 10 L22 18 Z"
        fill="white"
        opacity="0.95"
      />
      <path
        d="M34 20 L30 10 L26 18 Z"
        fill="white"
        opacity="0.95"
      />

      <ellipse cx="24" cy="30" rx="12" ry="11" fill="white" opacity="0.95" />

      <circle cx="19" cy="27" r="2.5" fill="hsl(250 80% 58%)" />
      <circle cx="29" cy="27" r="2.5" fill="hsl(250 80% 58%)" />
      <circle cx="18.2" cy="26.2" r="0.8" fill="white" />
      <circle cx="28.2" cy="26.2" r="0.8" fill="white" />

      <ellipse cx="24" cy="32" rx="3" ry="2" fill="hsl(330 80% 70%)" opacity="0.8" />
      <circle cx="23" cy="31.5" r="0.8" fill="hsl(250 80% 58%)" opacity="0.5" />
      <circle cx="25" cy="31.5" r="0.8" fill="hsl(250 80% 58%)" opacity="0.5" />

      <path
        d="M20 35 Q24 37 28 35"
        stroke="hsl(250 80% 58%)"
        strokeWidth="1.2"
        strokeLinecap="round"
        fill="none"
        opacity="0.6"
      />

      <defs>
        <linearGradient id="logo-grad" x1="0" y1="0" x2="48" y2="48">
          <stop offset="0%" stopColor="hsl(250 80% 58%)" />
          <stop offset="100%" stopColor="hsl(330 80% 60%)" />
        </linearGradient>
      </defs>
    </svg>
  );
}
