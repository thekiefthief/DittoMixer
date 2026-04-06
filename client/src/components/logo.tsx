import dittoLogo from "@assets/ditto_header_logo.png";
import dittoHero from "@assets/ditto_hero_logo.png";
import dittoSticker from "@assets/image_1775449020181.png";

interface LogoProps {
  className?: string;
}

export const CoinShakerLogo = DittoLogo;

export function DittoLogo({ className = "w-6 h-6" }: LogoProps) {
  return (
    <img
      src={dittoLogo}
      alt="DittoTumbler Logo"
      className={`${className} object-contain`}
      draggable={false}
    />
  );
}

export function DittoMascot({ className = "w-10 h-10" }: LogoProps) {
  return (
    <img
      src={dittoLogo}
      alt="DittoTumbler Mascot"
      className={`${className} object-contain`}
      draggable={false}
    />
  );
}

export function DittoHero({ className = "w-10 h-10" }: LogoProps) {
  return (
    <img
      src={dittoHero}
      alt="DittoTumbler Hero"
      className={`${className} object-contain`}
      draggable={false}
    />
  );
}

export function DittoSticker({ className = "w-10 h-10" }: LogoProps) {
  return (
    <img
      src={dittoSticker}
      alt="Ditto Sticker"
      className={`${className} object-contain`}
      draggable={false}
    />
  );
}
