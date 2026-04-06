import dittoCoinLogo from "@assets/image_1775449328803.png";
import dittoMascot from "@assets/3a28ce40-d7ee-42a0-8795-515554626580_1775449366822.png";
import dittoSticker from "@assets/image_1775449020181.png";

interface LogoProps {
  className?: string;
}

export function CoinShakerLogo({ className = "w-6 h-6" }: LogoProps) {
  return (
    <img
      src={dittoCoinLogo}
      alt="Ditto Coin Logo"
      className={`${className} object-contain`}
      draggable={false}
    />
  );
}

export function DittoMascot({ className = "w-10 h-10" }: LogoProps) {
  return (
    <div className={`${className} relative`}>
      <img
        src={dittoMascot}
        alt="Ditto Coin Mascot"
        className="w-full h-full object-contain mix-blend-multiply dark:hidden"
        draggable={false}
      />
      <img
        src={dittoMascot}
        alt="Ditto Coin Mascot"
        className="w-full h-full object-contain hidden dark:block"
        draggable={false}
        style={{ filter: "brightness(1.1) contrast(1.1) drop-shadow(0 4px 12px rgba(155, 79, 217, 0.4))", mixBlendMode: "screen" }}
      />
    </div>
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
