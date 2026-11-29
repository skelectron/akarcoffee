import type { Roast } from "@/lib/catalog";

const ROAST_DOTS: Record<Roast, number> = { light: 1, medium: 2, "medium-dark": 3, dark: 4 };

/** Split a name into at most two lines for the bag label. */
function lines(name: string): string[] {
  const words = name.split(" ");
  if (name.length <= 12 || words.length === 1) return [name];
  let best = 1;
  let diff = Infinity;
  for (let i = 1; i < words.length; i++) {
    const d = Math.abs(words.slice(0, i).join(" ").length - words.slice(i).join(" ").length);
    if (d < diff) [best, diff] = [i, d];
  }
  return [words.slice(0, best).join(" "), words.slice(best).join(" ")];
}

/**
 * Illustrated stand-up coffee pouch, used until real product photos are added.
 * Kraft bag for partner roasters, dark bag for Akar Coffee's own roasts.
 */
export function BagArt({
  name,
  brand,
  color,
  roast,
  origin,
  own = false,
  className = "",
}: {
  name: string;
  brand: string;
  color: string;
  roast: Roast;
  origin: string;
  own?: boolean;
  className?: string;
}) {
  const bag = own ? "#2a1a12" : "#c9a77c";
  const bagShade = own ? "#1c110b" : "#b38f63";
  const seal = own ? "#3b2a20" : "#d8bb93";
  const l = lines(name);
  return (
    <svg viewBox="0 0 200 250" className={className} role="img" aria-label={`${brand} — ${name}`}>
      <ellipse cx="100" cy="238" rx="70" ry="7" fill="#000" opacity="0.08" />
      {/* body */}
      <path d="M38 34h124l8 196a6 6 0 0 1-6 6H36a6 6 0 0 1-6-6Z" fill={bag} />
      <path d="M38 34h18l-6 202H36a6 6 0 0 1-6-6Z" fill={bagShade} opacity="0.55" />
      <path d="M144 34h18l8 196a6 6 0 0 1-6 6h-14Z" fill={bagShade} opacity="0.35" />
      {/* top seal + valve */}
      <rect x="36" y="18" width="128" height="18" rx="3" fill={seal} />
      <path d="M40 27h120" stroke={bagShade} strokeWidth="1" strokeDasharray="2 3" />
      <circle cx="100" cy="58" r="6" fill="none" stroke={own ? "#5a4234" : "#a07c52"} strokeWidth="1.5" />
      <circle cx="100" cy="58" r="2" fill={own ? "#5a4234" : "#a07c52"} />
      {/* label */}
      <rect x="54" y="80" width="92" height="118" rx="6" fill={own ? "#f6f1e9" : color} />
      <text
        x="100"
        y="99"
        textAnchor="middle"
        fontSize="7.5"
        letterSpacing={brand.length > 12 ? 1 : 2.2}
        {...(brand.length > 14 ? { textLength: 80, lengthAdjust: "spacingAndGlyphs" } : {})} fill={own ? "#b5762a" : "#f6f1e9"} style={{ fontFamily: "var(--font-sans)", textTransform: "uppercase" }}>
        {brand.toUpperCase()}
      </text>
      <path d="M68 106h64" stroke={own ? "#dccdb8" : "#ffffff"} strokeOpacity={own ? 1 : 0.35} />
      {l.map((s, i) => (
        <text
          key={s}
          x="100"
          y={(l.length === 1 ? 135 : 126) + i * 20}
          textAnchor="middle"
          fontSize={s.length > 10 ? 13.5 : 17}
          {...(s.length > 13 ? { textLength: 82, lengthAdjust: "spacingAndGlyphs" } : {})}
          fill={own ? "#3b2418" : "#f6f1e9"}
          style={{ fontFamily: "var(--font-display)", fontStyle: "italic", fontWeight: 600 }}
        >
          {s}
        </text>
      ))}
      <text x="100" y="172" textAnchor="middle" fontSize="7" letterSpacing="1.5" fill={own ? "#6e5f52" : "#f6f1e9"} opacity="0.9" style={{ fontFamily: "var(--font-sans)" }}>
        {origin.toUpperCase()}
      </text>
      {[0, 1, 2, 3].map((i) => (
        <circle key={i} cx={85 + i * 10} cy="185" r="3" fill={i < ROAST_DOTS[roast] ? (own ? "#b5762a" : "#f6f1e9") : "none"} stroke={own ? "#b5762a" : "#f6f1e9"} strokeWidth="1" />
      ))}
    </svg>
  );
}
