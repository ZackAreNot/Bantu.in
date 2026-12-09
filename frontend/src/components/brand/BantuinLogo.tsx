import { Link } from "react-router-dom";

interface BantuinLogoProps {
  tone?: "default" | "inverse";
  className?: string;
}

/**
 * Logo editorial bantu.in — Obsidian Matte (#1E1F1B), Archival Ivory (#EFEAD8),
 * dan aksen pin Crimson (#E11D48) dengan tipografi industrial Archivo.
 */
export function BantuinLogo({ tone = "default", className = "" }: BantuinLogoProps) {
  const isInverse = tone === "inverse";
  const textColor = isInverse ? "#EFEAD8" : "#EFEAD8";
  const accentColor = "#E11D48";

  return (
    <Link
      to="/"
      aria-label="bantu.in, kembali ke beranda"
      className={`group/logo inline-flex min-h-11 items-center gap-2.5 outline-none ${className}`}
    >
      <img
        src="/visuals/bantuin-icon.png"
        alt=""
        aria-hidden="true"
        className="size-8 shrink-0 rounded-[7px] border border-[#eae4d3]/25 object-contain transition-transform duration-200 group-hover/logo:scale-105"
      />
      <span
        className="inline-flex items-baseline text-[1.28rem] font-black uppercase leading-none tracking-[0.04em]"
        style={{ fontFamily: '"Archivo", var(--font-sans)', color: textColor }}
      >
        <span>bantu</span>
        <span style={{ color: accentColor }}>.</span>
        <span className="relative inline-block" style={{ color: accentColor }}>
          <svg
            viewBox="0 0 16 20"
            fill="none"
            aria-hidden="true"
            className="pointer-events-none absolute -top-[0.34em] left-1/2 h-[0.52em] w-auto -translate-x-1/2"
          >
            <path
              d="M8 0.5C3.86 0.5 0.5 3.86 0.5 8C0.5 12.95 6.8 18.6 7.56 19.26C7.81 19.48 8.19 19.48 8.44 19.26C9.2 18.6 15.5 12.95 15.5 8C15.5 3.86 12.14 0.5 8 0.5Z"
              fill={accentColor}
            />
            <circle cx="8" cy="7.8" r="2.9" fill="#141512" />
          </svg>
          ı
        </span>
        <span style={{ color: accentColor }}>n</span>
      </span>
    </Link>
  );
}
