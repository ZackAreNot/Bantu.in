import { Link } from "react-router-dom";

interface BantuinLogoProps {
  tone?: "default" | "inverse";
  className?: string;
}

/**
 * Geometric direct-stroke 'B' mark paired with the bantu.in wordmark.
 * Mirrors Rintara's brand identity discipline: Forest on light, Mint + white on Deep Forest.
 */
export function BantuinLogo({ tone = "default", className = "" }: BantuinLogoProps) {
  const isInverse = tone === "inverse";
  const primaryStroke = isInverse ? "#73E2A7" : "#1C7C54";
  const accentFill = isInverse ? "#DEF4C6" : "#1B512D";

  return (
    <Link
      to="/"
      aria-label="bantu.in, kembali ke beranda"
      className={`group/logo inline-flex min-h-11 items-center gap-2.5 font-semibold tracking-tight outline-none ${className}`}
    >
      <span className="grid size-9 shrink-0 place-items-center">
        <svg
          viewBox="0 0 36 40"
          fill="none"
          aria-hidden="true"
          className="h-8 w-auto transition-transform duration-150 group-hover/logo:scale-[1.03]"
        >
          {/* Vertical spine */}
          <rect x="4" y="4" width="7.5" height="32" rx="3.75" fill={accentFill} />
          {/* Upper geometric loop */}
          <path
            d="M11.5 7.75H20.5C24.366 7.75 27.5 10.6601 27.5 14.25C27.5 17.8399 24.366 20.75 20.5 20.75H11.5"
            stroke={primaryStroke}
            strokeWidth="7.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Lower wider geometric loop */}
          <path
            d="M11.5 19.75H22.25C26.5302 19.75 30 22.884 30 26.75C30 30.616 26.5302 33.75 22.25 33.75H11.5"
            stroke={primaryStroke}
            strokeWidth="7.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span
        className={`text-xl font-bold tracking-[-0.025em] ${
          isInverse ? "text-white" : "text-[#1B512D]"
        }`}
      >
        bantu.in
      </span>
    </Link>
  );
}
