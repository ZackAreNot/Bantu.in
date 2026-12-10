// frontend/src/features/orders/orderUi.tsx
// Komponen UI: Tactical Archival Dossier × Dark Editorial Photographic Showcase (tanpa emoji).
import { useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { AlertTriangle, Eye, Inbox, Radio, RefreshCw } from "lucide-react";
import { STATUS_META, toStatusGroup } from "./ordersApi";
import "./bantuin.css";

const SIZES = [
  { key: "normal", label: "A", name: "Ukuran normal" },
  { key: "besar", label: "A+", name: "Ukuran besar" },
  { key: "sangat-besar", label: "A++", name: "Ukuran sangat besar" },
] as const;
type SizeKey = (typeof SIZES)[number]["key"];
const SIZE_STORAGE = "bantuin:ukuran-huruf";

function readSize(): SizeKey {
  try {
    const v = localStorage.getItem(SIZE_STORAGE);
    if (SIZES.some((s) => s.key === v)) return v as SizeKey;
  } catch {
    /* abaikan */
  }
  return "normal";
}

const INDEX_TABS = [
  { to: "/dashboard", label: "01 // Archive" },
  { to: "/orders", label: "02 // Dossiers" },
  { to: "/orders/new", label: "03 // Dispatch" },
] as const;

export function Barcode({ value, inverted = false }: { value: string; inverted?: boolean }) {
  // Pola batang deterministik dari string kode agar tampak autentik seperti arsip cetak
  const bars: { x: number; w: number }[] = [];
  let cursor = 0;
  for (let i = 0; i < 28; i++) {
    const code = value.charCodeAt(i % Math.max(1, value.length)) + i * 17;
    const width = (code % 3) + 1;
    const gap = ((code >> 2) % 2) + 1.5;
    bars.push({ x: cursor, w: width });
    cursor += width + gap;
  }
  return (
    <div className="bt-barcode" aria-label={`Barcode ${value}`}>
      <svg viewBox={`0 0 ${Math.ceil(cursor)} 24`} fill="none" aria-hidden="true">
        {bars.map((b, idx) => (
          <rect
            key={idx}
            x={b.x}
            y={0}
            width={b.w}
            height={24}
            fill={inverted ? "#EAE4D3" : "#181915"}
          />
        ))}
      </svg>
      <span>{value}</span>
    </div>
  );
}

interface ShellProps {
  docCode: string;
  eyebrow: string;
  tag?: string;
  heroImage: string;
  heroAlt: string;
  title: string;
  highlight?: string;
  subtitle?: string;
  metaLine?: string;
  actions?: ReactNode;
  previewMode?: boolean;
  onTogglePreview?: () => void;
  children: ReactNode;
}

export function PageShell({
  docCode,
  eyebrow,
  tag = "BANTU.IN ARCHIVE",
  heroImage,
  heroAlt,
  title,
  highlight,
  subtitle,
  metaLine = "SURABAYA METRO · 1–7 HARI · ESCROW & ASURANSI MIKRO",
  actions,
  previewMode = false,
  onTogglePreview,
  children,
}: ShellProps) {
  const [size, setSize] = useState<SizeKey>(readSize);
  const location = useLocation();

  const changeSize = (k: SizeKey) => {
    setSize(k);
    try {
      localStorage.setItem(SIZE_STORAGE, k);
    } catch {
      /* abaikan */
    }
  };

  const now = new Date();
  const dateDisplay = now.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const weekdayDisplay = now.toLocaleDateString("id-ID", { weekday: "long" });

  return (
    <div className="bt-arch" data-size={size}>
      {/* Technical Top Bar */}
      <div className="bt-topbar">
        <div className="bt-topbar__left">
          <span className="bt-docid">
            <span className="bt-docid__dot" aria-hidden="true" />
            {docCode}
          </span>
          <nav className="bt-indexnav" aria-label="Navigasi dokumen">
            {INDEX_TABS.map((t) => (
              <Link
                key={t.to}
                to={t.to}
                className={location.pathname === t.to ? "is-active" : undefined}
              >
                {t.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="bt-topbar__right">
          <div className="bt-fontsize" role="group" aria-label="Ukuran teks">
            {SIZES.map((s) => (
              <button
                key={s.key}
                type="button"
                aria-pressed={size === s.key}
                title={s.name}
                onClick={() => changeSize(s.key)}
              >
                {s.label}
              </button>
            ))}
          </div>

          {onTogglePreview && (
            <button
              type="button"
              className={`bt-modebtn${previewMode ? " is-preview" : ""}`}
              onClick={onTogglePreview}
            >
              {previewMode ? (
                <>
                  <Eye className="size-3.5" aria-hidden="true" />
                  Preview Data
                </>
              ) : (
                <>
                  <Radio className="size-3.5" aria-hidden="true" />
                  Mode Preview
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Cinematic Dark Editorial Hero */}
      <header className="bt-hero">
        <div className="bt-hero__media" aria-hidden="true">
          <img src={heroImage} alt={heroAlt} />
        </div>
        <div className="bt-hero__grid" aria-hidden="true" />

        <div className="bt-hero__content">
          <div className="bt-hero__eyebrow">
            <span className="bt-hero__tag">{tag}</span>
            <span>{eyebrow}</span>
          </div>
          <h1 className="bt-hero__title">
            {title} {highlight && <span>{highlight}</span>}
          </h1>
          <p className="bt-hero__meta">{metaLine}</p>
          {subtitle && <p className="bt-hero__sub">{subtitle}</p>}
          {actions && <div className="bt-hero__actions">{actions}</div>}
        </div>

        <div className="bt-hero__side">
          <div className="bt-reticle-box">
            <span className="bt-reticle-box__label">LOG DATE // {weekdayDisplay}</span>
            <span className="bt-reticle-box__date">{dateDisplay}</span>
          </div>
        </div>
      </header>

      {previewMode && onTogglePreview && (
        <div className="bt-preview-bar" role="status">
          <span>
            <strong>SIMULATION // PREVIEW DATA</strong> — Menampilkan arsip operasional contoh
            Surabaya agar seluruh folder dokumen, barcode, dan foto dapat ditinjau saat API offline.
          </span>
          <button type="button" className="bt-btn bt-btn--small" onClick={onTogglePreview}>
            Kembali ke Live API
          </button>
        </div>
      )}

      {children}
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const g = toStatusGroup(status);
  const m = STATUS_META[g];
  return (
    <span className={`bt-badge bt-badge--${g}`} title={m.hint}>
      <span className="bt-badge__dot" aria-hidden="true" />
      <span>{m.label}</span>
    </span>
  );
}

export function DocumentSheet({
  code,
  title,
  right,
  surface = "ivory",
  children,
}: {
  code: string;
  title: string;
  right?: ReactNode;
  surface?: "ivory" | "obsidian";
  children: ReactNode;
}) {
  return (
    <section className={`bt-sheet bt-sheet--${surface}`}>
      <header className="bt-sheet__head">
        <div className="bt-sheet__titlegroup">
          <span className="bt-sheet__code">{code}</span>
          <h2>{title}</h2>
        </div>
        {right}
      </header>
      <div className="bt-sheet__body">{children}</div>
    </section>
  );
}

export function EmptyState({
  title,
  text,
  action,
}: {
  title: string;
  text: string;
  action?: ReactNode;
}) {
  return (
    <div className="bt-empty">
      <div className="bt-empty__icon" aria-hidden="true">
        <Inbox className="size-5" />
      </div>
      <h3>{title}</h3>
      <p>{text}</p>
      {action}
    </div>
  );
}

export function ErrorBox({
  message,
  code,
  fieldErrors,
  onRetry,
  onPreview,
}: {
  message: string;
  code?: string;
  fieldErrors?: Record<string, string[]>;
  onRetry?: () => void;
  onPreview?: () => void;
}) {
  const entries = fieldErrors ? Object.entries(fieldErrors) : [];
  return (
    <div className="bt-error" role="alert">
      <AlertTriangle className="bt-error__icon size-5" aria-hidden="true" />
      <div>
        <strong>
          {code && <span className="bt-error__code">{code}</span>}
          Koneksi / Validasi API
        </strong>
        <p>{message}</p>
        {entries.length > 0 && (
          <ul className="bt-error__fields">
            {entries.map(([field, msgs]) => (
              <li key={field}>
                <strong>{field}:</strong> {msgs.join(", ")}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="bt-error__actions">
        {onPreview && (
          <button type="button" className="bt-btn bt-btn--small bt-btn--primary" onClick={onPreview}>
            <Eye className="size-3.5" aria-hidden="true" />
            Buka Preview Data
          </button>
        )}
        {onRetry && (
          <button type="button" className="bt-btn bt-btn--small" onClick={onRetry}>
            <RefreshCw className="size-3.5" aria-hidden="true" />
            Coba Lagi
          </button>
        )}
      </div>
    </div>
  );
}

export function SkeletonGrid({ count = 6 }: { count?: number }) {
  return (
    <div className="bt-dossier-grid" aria-busy="true" aria-label="Sedang memuat">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="bt-skeleton" />
      ))}
    </div>
  );
}

export function Highlight({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  if (!q) return <>{text}</>;
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark className="bt-mark">{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  );
}
