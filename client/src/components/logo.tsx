import logoSrc from "@assets/ChatGPT_Image_Mar_29,_2026,_08_59_05_AM_1774799964759.png";

interface LogoProps {
  className?: string;
}

export function CoinShakerLogo({ className = "w-6 h-6" }: LogoProps) {
  return (
    <img
      src={logoSrc}
      alt="CryptoShaker Logo"
      className={`${className} rounded-full object-cover`}
      draggable={false}
    />
  );
}
