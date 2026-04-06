import dittoLogo from "@assets/image_1775450043712.png";
import dittoSticker from "@assets/image_1775449020181.png";

interface LogoProps {
  className?: string;
}

export function CoinShakerLogo({ className = "w-6 h-6" }: LogoProps) {
  return (
    <div className={`${className} rounded-full bg-[#1a0a2e] overflow-hidden flex items-center justify-center p-0.5`}>
      <img
        src={dittoLogo}
        alt="Ditto Coin Logo"
        className="w-full h-full object-contain"
        draggable={false}
        style={{ mixBlendMode: "screen" }}
      />
    </div>
  );
}

export function DittoMascot({ className = "w-10 h-10" }: LogoProps) {
  return (
    <div className={`${className} rounded-2xl bg-[#1a0a2e] overflow-hidden flex items-center justify-center p-2`}>
      <img
        src={dittoLogo}
        alt="Ditto Coin Mascot"
        className="w-full h-full object-contain"
        draggable={false}
        style={{ mixBlendMode: "screen" }}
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
