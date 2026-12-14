import type { CSSProperties } from "react";

export type BotanicalBackdropVariant = "full" | "subtle" | "minimal";

interface GrassBlade {
  x: number;
  height: number;
  lean: number;
  width: number;
  fill: string;
  duration: string;
  delay: string;
}

const FULL_GRASS_BLADES: GrassBlade[] = [
  // Left cluster
  { x: 24, height: 118, lean: -14, width: 12, fill: "#1c7c54", duration: "4.4s", delay: "-0.4s" },
  { x: 48, height: 152, lean: 10, width: 14, fill: "#288f62", duration: "5.1s", delay: "-1.2s" },
  { x: 76, height: 98, lean: -8, width: 11, fill: "#48a979", duration: "4.2s", delay: "-2.1s" },
  { x: 106, height: 136, lean: 14, width: 13, fill: "#1b512d", duration: "5.4s", delay: "-0.8s" },
  { x: 142, height: 84, lean: 6, width: 10, fill: "#7bc79a", duration: "3.9s", delay: "-1.7s" },
  { x: 186, height: 112, lean: -12, width: 11, fill: "#2d9466", duration: "4.7s", delay: "-2.9s" },
  { x: 234, height: 76, lean: 9, width: 9, fill: "#93d5aa", duration: "4.3s", delay: "-0.3s" },
  // Center-left low meadow
  { x: 318, height: 68, lean: -7, width: 9, fill: "#79c597", duration: "4.8s", delay: "-1.6s" },
  { x: 356, height: 92, lean: 11, width: 11, fill: "#389c6f", duration: "5.2s", delay: "-2.4s" },
  { x: 392, height: 62, lean: -6, width: 8, fill: "#9fdab3", duration: "4.0s", delay: "-0.9s" },
  { x: 488, height: 72, lean: 8, width: 9, fill: "#69bb8b", duration: "4.5s", delay: "-3.1s" },
  { x: 522, height: 56, lean: -5, width: 8, fill: "#a5deb9", duration: "3.8s", delay: "-1.4s" },
  // Center subtle reeds
  { x: 678, height: 64, lean: 7, width: 9, fill: "#82cca0", duration: "4.9s", delay: "-2.2s" },
  { x: 712, height: 84, lean: -9, width: 10, fill: "#3e9f73", duration: "5.3s", delay: "-0.7s" },
  { x: 744, height: 58, lean: 6, width: 8, fill: "#a7dfb9", duration: "4.1s", delay: "-1.9s" },
  { x: 890, height: 70, lean: -8, width: 9, fill: "#74c294", duration: "4.6s", delay: "-2.8s" },
  { x: 926, height: 94, lean: 12, width: 11, fill: "#2b8f63", duration: "5.0s", delay: "-1.1s" },
  // Right cluster
  { x: 1086, height: 74, lean: -7, width: 9, fill: "#84cea1", duration: "4.3s", delay: "-0.5s" },
  { x: 1126, height: 108, lean: 10, width: 12, fill: "#2d9466", duration: "5.2s", delay: "-2.3s" },
  { x: 1168, height: 86, lean: -11, width: 10, fill: "#5bb587", duration: "4.5s", delay: "-1.5s" },
  { x: 1244, height: 122, lean: 13, width: 12, fill: "#1c7c54", duration: "4.9s", delay: "-3.0s" },
  { x: 1284, height: 96, lean: -9, width: 11, fill: "#6cc090", duration: "4.2s", delay: "-0.9s" },
  { x: 1322, height: 148, lean: 11, width: 14, fill: "#1b512d", duration: "5.5s", delay: "-1.8s" },
  { x: 1362, height: 116, lean: -13, width: 12, fill: "#2e9668", duration: "4.6s", delay: "-2.6s" },
  { x: 1402, height: 138, lean: 8, width: 13, fill: "#1c7c54", duration: "5.1s", delay: "-0.2s" },
];

const SUBTLE_GRASS_BLADES: GrassBlade[] = [
  { x: 36, height: 96, lean: -10, width: 11, fill: "#2d9466", duration: "5.2s", delay: "-0.6s" },
  { x: 74, height: 120, lean: 9, width: 12, fill: "#48a979", duration: "5.8s", delay: "-1.8s" },
  { x: 116, height: 78, lean: -7, width: 10, fill: "#84cea1", duration: "4.8s", delay: "-2.4s" },
  { x: 168, height: 68, lean: 8, width: 9, fill: "#9fdab3", duration: "5.0s", delay: "-1.1s" },
  { x: 1272, height: 74, lean: -8, width: 10, fill: "#84cea1", duration: "4.9s", delay: "-1.5s" },
  { x: 1318, height: 112, lean: 10, width: 12, fill: "#2d9466", duration: "5.6s", delay: "-2.7s" },
  { x: 1364, height: 90, lean: -9, width: 11, fill: "#5bb587", duration: "5.1s", delay: "-0.9s" },
  { x: 1406, height: 124, lean: 8, width: 12, fill: "#1c7c54", duration: "5.9s", delay: "-2.0s" },
];

const MINIMAL_GRASS_BLADES: GrassBlade[] = [
  { x: 1288, height: 66, lean: -7, width: 9, fill: "#7bc79a", duration: "5.4s", delay: "-1.2s" },
  { x: 1326, height: 94, lean: 9, width: 11, fill: "#389c6f", duration: "6.0s", delay: "-2.3s" },
  { x: 1362, height: 78, lean: -8, width: 10, fill: "#5bb587", duration: "5.2s", delay: "-0.7s" },
  { x: 1398, height: 106, lean: 7, width: 12, fill: "#1c7c54", duration: "6.2s", delay: "-1.9s" },
];

function swayStyle(duration: string, delay: string): CSSProperties {
  return {
    "--sway-dur": duration,
    "--sway-delay": delay,
  } as CSSProperties;
}

function driftStyle(duration: string, delay: string): CSSProperties {
  return {
    "--drift-dur": duration,
    "--drift-delay": delay,
  } as CSSProperties;
}

function bladePath(blade: GrassBlade): string {
  const baseY = 900;
  const tipX = blade.x + blade.lean;
  const tipY = baseY - blade.height;
  const ctrlX1 = blade.x - blade.width * 0.45 + blade.lean * 0.35;
  const ctrlY1 = baseY - blade.height * 0.55;
  const ctrlX2 = blade.x + blade.width * 0.55 + blade.lean * 0.45;
  const ctrlY2 = baseY - blade.height * 0.52;
  return `M ${blade.x - blade.width / 2} ${baseY} Q ${ctrlX1} ${ctrlY1} ${tipX} ${tipY} Q ${ctrlX2} ${ctrlY2} ${blade.x + blade.width / 2} ${baseY} Z`;
}

export function BotanicalBackdrop({
  variant = "full",
  className = "",
}: {
  variant?: BotanicalBackdropVariant;
  className?: string;
}) {
  const isFull = variant === "full";
  const isSubtle = variant === "subtle";
  const blades = isFull
    ? FULL_GRASS_BLADES
    : isSubtle
      ? SUBTLE_GRASS_BLADES
      : MINIMAL_GRASS_BLADES;

  const washBackground = isFull
    ? "radial-gradient(62% 48% at 14% 12%, rgba(222, 244, 198, 0.52) 0%, rgba(246, 248, 246, 0) 70%), radial-gradient(50% 42% at 88% 18%, rgba(115, 226, 167, 0.24) 0%, rgba(246, 248, 246, 0) 68%), linear-gradient(180deg, #f6f8f6 0%, #f1f7f2 68%, #e4f1e7 100%)"
    : isSubtle
      ? "radial-gradient(55% 36% at 10% 8%, rgba(222, 244, 198, 0.34) 0%, rgba(246, 248, 246, 0) 70%), radial-gradient(45% 34% at 92% 10%, rgba(115, 226, 167, 0.16) 0%, rgba(246, 248, 246, 0) 68%)"
      : "radial-gradient(42% 38% at 94% 94%, rgba(203, 234, 212, 0.34) 0%, rgba(246, 248, 246, 0) 72%)";

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-0 overflow-hidden select-none ${className}`}
    >
      <div className="absolute inset-0" style={{ background: washBackground }} />

      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-0 size-full"
        fill="none"
      >
        {/* Top corner overhanging branches (full & subtle) */}
        {isFull || isSubtle ? (
          <>
            <g
              className="botanical-branch-top"
              style={swayStyle("8.2s", "-1.1s")}
              opacity={isFull ? "0.55" : "0.34"}
            >
              <path d="M-12 -6 C38 36 86 64 148 82" stroke="#1c7c54" strokeWidth="4" strokeLinecap="round" opacity="0.4" />
              <ellipse cx="52" cy="36" rx="28" ry="11" transform="rotate(24 52 36)" fill="#9fd4b1" />
              <ellipse cx="96" cy="52" rx="26" ry="10" transform="rotate(-16 96 52)" fill="#7dc699" />
              <ellipse cx="136" cy="76" rx="24" ry="9" transform="rotate(14 136 76)" fill="#bce2c8" />
            </g>
            <g
              className="botanical-branch-top"
              style={swayStyle("7.4s", "-3.4s")}
              opacity={isFull ? "0.55" : "0.34"}
            >
              <path d="M1452 -6 C1396 38 1348 70 1282 90" stroke="#1c7c54" strokeWidth="4" strokeLinecap="round" opacity="0.4" />
              <ellipse cx="1386" cy="38" rx="30" ry="11" transform="rotate(-22 1386 38)" fill="#9fd4b1" />
              <ellipse cx="1340" cy="58" rx="26" ry="10" transform="rotate(18 1340 58)" fill="#74c293" />
              <ellipse cx="1296" cy="82" rx="24" ry="9" transform="rotate(-12 1296 82)" fill="#bce2c8" />
            </g>
          </>
        ) : null}

        {/* Full botanical garden scenery for auth pages */}
        {isFull ? (
          <>
            <path
              d="M0 765 Q240 695 520 748 T1060 738 T1440 712 L1440 900 L0 900 Z"
              fill="#e2f0e6"
            />
            <path
              d="M0 808 Q340 756 680 798 T1260 778 L1440 792 L1440 900 L0 900 Z"
              fill="#d3e8d9"
            />

            {/* Left swaying botanical tree */}
            <g className="botanical-tree" style={swayStyle("9.2s", "-1.4s")}>
              <path
                d="M78 860 C74 745 64 625 84 480 C90 436 100 398 112 365"
                stroke="#245739"
                strokeWidth="12"
                strokeLinecap="round"
                opacity="0.32"
              />
              <path
                d="M76 595 C48 564 26 534 10 495"
                stroke="#245739"
                strokeWidth="6"
                strokeLinecap="round"
                opacity="0.28"
              />
              <path
                d="M84 530 C118 498 144 476 172 454"
                stroke="#245739"
                strokeWidth="6"
                strokeLinecap="round"
                opacity="0.28"
              />
              <g className="botanical-canopy" style={swayStyle("7.1s", "-0.6s")}>
                <ellipse cx="42" cy="435" rx="76" ry="56" fill="#bce0c7" opacity="0.78" />
                <ellipse cx="118" cy="378" rx="88" ry="64" fill="#9bd2ad" opacity="0.72" />
                <ellipse cx="164" cy="442" rx="68" ry="48" fill="#cde8d4" opacity="0.82" />
                <ellipse cx="82" cy="458" rx="74" ry="46" fill="#7dc598" opacity="0.48" />
                <path d="M128 344 C156 324 188 326 204 348 C178 362 148 360 128 344 Z" fill="#1c7c54" opacity="0.28" />
                <path d="M22 412 C-2 384 -4 352 16 334 C34 360 36 390 22 412 Z" fill="#1c7c54" opacity="0.24" />
              </g>
            </g>

            {/* Left secondary sapling */}
            <g className="botanical-tree" style={swayStyle("7.6s", "-3.1s")}>
              <path
                d="M206 865 C208 790 218 730 232 678"
                stroke="#245739"
                strokeWidth="6"
                strokeLinecap="round"
                opacity="0.26"
              />
              <g className="botanical-canopy" style={swayStyle("6.1s", "-1.9s")}>
                <ellipse cx="234" cy="662" rx="46" ry="34" fill="#a8d9b8" opacity="0.72" />
                <ellipse cx="204" cy="690" rx="34" ry="26" fill="#cde9d4" opacity="0.78" />
                <ellipse cx="258" cy="692" rx="30" ry="22" fill="#7fc79b" opacity="0.45" />
              </g>
            </g>

            {/* Right swaying botanical tree */}
            <g className="botanical-tree" style={swayStyle("10.1s", "-2.2s")}>
              <path
                d="M1374 865 C1382 738 1392 605 1368 448 C1360 398 1346 355 1330 318"
                stroke="#1b512d"
                strokeWidth="13"
                strokeLinecap="round"
                opacity="0.28"
              />
              <path
                d="M1374 565 C1338 528 1310 502 1280 480"
                stroke="#1b512d"
                strokeWidth="6"
                strokeLinecap="round"
                opacity="0.25"
              />
              <path
                d="M1368 478 C1398 444 1420 422 1445 398"
                stroke="#1b512d"
                strokeWidth="6"
                strokeLinecap="round"
                opacity="0.25"
              />
              <g className="botanical-canopy" style={swayStyle("7.8s", "-0.9s")}>
                <ellipse cx="1320" cy="342" rx="94" ry="68" fill="#9fd4b1" opacity="0.72" />
                <ellipse cx="1404" cy="402" rx="84" ry="60" fill="#bce2c8" opacity="0.82" />
                <ellipse cx="1272" cy="458" rx="68" ry="48" fill="#cfe9d6" opacity="0.82" />
                <ellipse cx="1352" cy="436" rx="76" ry="50" fill="#6ebd8e" opacity="0.44" />
                <path d="M1260 368 C1228 352 1202 362 1190 384 C1218 394 1244 388 1260 368 Z" fill="#1c7c54" opacity="0.26" />
              </g>
            </g>

            {/* Drifting breeze leaves */}
            <g className="botanical-leaf" style={driftStyle("17s", "-2s")}>
              <path d="M220 260 C236 248 254 252 260 266 C244 274 228 272 220 260 Z" fill="#4aa777" />
            </g>
            <g className="botanical-leaf" style={driftStyle("21s", "-9s")}>
              <path d="M980 210 C994 200 1010 204 1014 216 C1000 223 986 220 980 210 Z" fill="#73c596" />
            </g>
            <g className="botanical-leaf" style={driftStyle("19s", "-14s")}>
              <path d="M560 175 C572 167 586 170 590 180 C578 186 566 184 560 175 Z" fill="#1c7c54" />
            </g>

            {/* Foreground ground mound */}
            <path
              d="M0 858 Q280 826 560 852 T1120 842 T1440 832 L1440 900 L0 900 Z"
              fill="#c4e2cd"
            />
          </>
        ) : null}

        {/* Gentle swaying tropical frond accent on bottom-right (all variants, lighter on subtle/minimal) */}
        <g
          className="botanical-tree"
          style={swayStyle("6.8s", "-4.0s")}
          opacity={isFull ? "1" : isSubtle ? "0.52" : "0.34"}
        >
          <path
            d="M1248 860 C1232 795 1218 745 1196 694"
            stroke="#1c7c54"
            strokeWidth="5"
            strokeLinecap="round"
            opacity="0.3"
          />
          <ellipse cx="1194" cy="692" rx="34" ry="14" transform="rotate(-28 1194 692)" fill="#7dc699" opacity="0.58" />
          <ellipse cx="1224" cy="726" rx="30" ry="12" transform="rotate(18 1224 726)" fill="#9fd6b3" opacity="0.68" />
          <ellipse cx="1178" cy="738" rx="28" ry="11" transform="rotate(-14 1178 738)" fill="#59b283" opacity="0.48" />
        </g>

        {/* Swaying grass blades calibrated per variant */}
        <g opacity={isFull ? "0.62" : isSubtle ? "0.4" : "0.28"}>
          {blades.map((blade) => (
            <path
              key={`${blade.x}-${blade.height}`}
              d={bladePath(blade)}
              fill={blade.fill}
              className="botanical-grass"
              style={swayStyle(blade.duration, blade.delay)}
            />
          ))}
        </g>

        {isFull ? (
          <path
            d="M0 882 Q360 868 720 880 T1440 872 L1440 900 L0 900 Z"
            fill="#1c7c54"
            opacity="0.22"
          />
        ) : null}
      </svg>
    </div>
  );
}
