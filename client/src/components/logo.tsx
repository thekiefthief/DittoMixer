import logoSrc from "@assets/ChatGPT_Image_Mar_29,_2026,_08_59_05_AM_1774799964759.png";
import dittoSrc from "@assets/image_1775449020181.png";

interface LogoProps {
  className?: string;
}

export function CoinShakerLogo({ className = "w-6 h-6" }: LogoProps) {
  return (
    <img
      src={logoSrc}
      alt="Ditto Coin Logo"
      className={`${className} rounded-full object-cover`}
      draggable={false}
    />
  );
}

export function DittoMascot({ className = "w-10 h-10" }: LogoProps) {
  return (
    <img
      src={dittoSrc}
      alt="Ditto Mascot"
      className={`${className} object-contain`}
      draggable={false}
    />
  );
}
