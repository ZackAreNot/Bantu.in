import { Link } from "react-router-dom";

interface BantuinLogoProps {
  tone?: "default" | "inverse";
  className?: string;
}

/**
 * Logo resmi bantu.in dari desain Figma (ikon salaman 'B' + wordmark bantu.in).
 * - tone="default": hijau hutan asli untuk latar terang (navbar, sidebar, halaman auth).
 * - tone="inverse": putih & mint terang untuk latar gelap (footer Deep Pine #143d24).
 */
export function BantuinLogo({ tone = "default", className = "" }: BantuinLogoProps) {
  const isInverse = tone === "inverse";
  const markSrc = isInverse ? "/brand/bantuin-mark-inverse.svg" : "/brand/bantuin-mark.svg";
  const wordmarkSrc = isInverse
    ? "/brand/bantuin-wordmark-inverse.svg"
    : "/brand/bantuin-wordmark.svg";

  return (
    <Link
      to="/"
      aria-label="bantu.in, kembali ke beranda"
      className={`group/logo inline-flex min-h-11 items-center gap-2.5 outline-none ${className}`}
    >
      <img
        src={markSrc}
        alt=""
        aria-hidden="true"
        width={619}
        height={710}
        decoding="async"
        className="h-9 w-auto shrink-0 transition-transform duration-150 group-hover/logo:scale-[1.03] motion-reduce:transition-none"
      />
      <img
        src={wordmarkSrc}
        alt="bantu.in — Portal Kerja Informal"
        width={1389}
        height={434}
        decoding="async"
        className="h-8 w-auto shrink-0"
      />
    </Link>
  );
}
