// frontend/src/features/dashboard/DashboardPage.tsx
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Pause, Play, Plus, RefreshCw, RotateCcw } from "lucide-react";
import {
  getDashboard,
  listCategories,
  isAbort,
  isPreviewMode,
  setPreviewMode,
  extractErrorInfo,
  formatRupiah,
  timeAgo,
  categoryCode,
  categoryPhoto,
  STATUS_META,
  STATUS_ORDER,
  type Category,
  type DashboardData,
  type StatusGroup,
} from "../orders/ordersApi";
import {
  Barcode,
  DocumentSheet,
  EmptyState,
  ErrorBox,
  PageShell,
  StatusBadge,
} from "../orders/orderUi";

const REFRESH_SECONDS = 15;

export default function DashboardPage() {
  const [preview, setPreview] = useState(isPreviewMode);
  const [data, setData] = useState<DashboardData | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryId, setCategoryId] = useState("");
  const [status, setStatus] = useState<StatusGroup | "">("");
  const [errorInfo, setErrorInfo] = useState<ReturnType<typeof extractErrorInfo> | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [paused, setPaused] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(REFRESH_SECONDS);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const togglePreview = () => {
    const next = !preview;
    setPreviewMode(next);
    setPreview(next);
  };

  useEffect(() => {
    const ctrl = new AbortController();
    listCategories(ctrl.signal)
      .then(setCategories)
      .catch(() => {
        /* dropdown filter opsional */
      });
    return () => ctrl.abort();
  }, [preview]);

  const load = useCallback(async () => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setRefreshing(true);
    try {
      setData(await getDashboard({ categoryId, status }, ctrl.signal));
      setErrorInfo(null);
      setLastUpdated(new Date());
    } catch (e) {
      if (!isAbort(e)) setErrorInfo(extractErrorInfo(e));
    } finally {
      if (!ctrl.signal.aborted) {
        setRefreshing(false);
        setSecondsLeft(REFRESH_SECONDS);
      }
    }
  }, [categoryId, status, preview]);

  useEffect(() => {
    load();
    return () => abortRef.current?.abort();
  }, [load]);

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => {
      if (document.visibilityState === "visible") setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [paused]);

  useEffect(() => {
    if (secondsLeft === 0 && !refreshing) load();
  }, [secondsLeft, refreshing, load]);

  const hasFilter = Boolean(categoryId || status);

  return (
    <PageShell
      docCode="FILE_01 // ARCHIVE MONITORING"
      tag="DAILY OPERATIONS"
      eyebrow="ESCROW & DISPATCH TELEMETRY"
      heroImage="/visuals/doc-umkm.jpg"
      heroAlt="Mitra UMKM lokal merapikan stok di balik meja kayu pada pagi hari"
      title="BANTU DAILY"
      highlight="01–06"
      metaLine="AGREGASI POSTGRESQL GLOBAL · AUTO-SYNC 15 DETIK · 6 STATUS SIKLUS ESCROW"
      subtitle="Pantau seluruh arsip pesanan 1–7 hari, dana escrow ditahan, pencairan upah mitra, serta laporan sengketa SOS dalam satu tampilan dokumen."
      previewMode={preview}
      onTogglePreview={togglePreview}
      actions={
        <>
          <Link to="/orders/new" className="bt-btn bt-btn--primary bt-btn--big">
            <Plus className="size-4" aria-hidden="true" />
            Buat Pesanan Baru
          </Link>
          <Link to="/orders" className="bt-btn bt-btn--big">
            Buka Arsip Pesanan
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </>
      }
    >
      {/* Telemetry Auto-Refresh & Global Filters */}
      <div className="bt-sync-bar">
        <div className="bt-sync-left">
          <SyncRing secondsLeft={secondsLeft} paused={paused} refreshing={refreshing} />
          <div className="bt-sync-text" aria-live="polite">
            <span>
              {refreshing
                ? "Menarik agregasi terbaru dari database..."
                : paused
                  ? "Auto-refresh dijeda sementara."
                  : `Auto-sync dalam ${secondsLeft} detik`}
            </span>
            <small>
              {lastUpdated
                ? `LAST SYNC // ${lastUpdated.toLocaleTimeString("id-ID", {
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                  })}`
                : "MENUNGGU RESPON SERVER"}
            </small>
          </div>
        </div>
        <div className="bt-sync-actions">
          <button
            type="button"
            className="bt-btn bt-btn--small"
            onClick={load}
            disabled={refreshing}
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            Sync Sekarang
          </button>
          <button
            type="button"
            className="bt-btn bt-btn--small"
            onClick={() => setPaused((p) => !p)}
            aria-pressed={paused}
          >
            {paused ? (
              <>
                <Play className="size-3.5" aria-hidden="true" />
                Lanjutkan
              </>
            ) : (
              <>
                <Pause className="size-3.5" aria-hidden="true" />
                Jeda
              </>
            )}
          </button>
        </div>
      </div>

      <div className="bt-filter-strip" aria-label="Filter global dashboard">
        <label className="bt-field">
          <span>Filter Kategori (Global)</span>
          <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            <option value="">Semua kategori</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>

        <label className="bt-field">
          <span>Filter Status (Global)</span>
          <select value={status} onChange={(e) => setStatus(e.target.value as StatusGroup | "")}>
            <option value="">Semua status</option>
            {STATUS_ORDER.map((g) => (
              <option key={g} value={g}>
                {STATUS_META[g].code} — {STATUS_META[g].label}
              </option>
            ))}
          </select>
        </label>

        {hasFilter && (
          <button
            type="button"
            className="bt-btn bt-btn--small"
            onClick={() => {
              setCategoryId("");
              setStatus("");
            }}
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            Reset Filter
          </button>
        )}
      </div>

      {errorInfo && (
        <ErrorBox
          code={errorInfo.code}
          message={errorInfo.message}
          fieldErrors={errorInfo.fieldErrors}
          onRetry={load}
          onPreview={!preview ? togglePreview : undefined}
        />
      )}

      {!data && !errorInfo ? (
        <div className="bt-skeleton bt-skeleton--tall" aria-busy="true" />
      ) : data ? (
        <>
          {/* SIGNATURE ELEMENT: Interactive Overlapping Archival Folder Deck (GRID DAILY_01-05) */}
          <ArchivalFolderDeck data={data} categoryId={categoryId} />

          <div className="bt-dash-grid">
            {/* Tactile Archival Ivory Document Sheet */}
            <DocumentSheet
              code="LEDGER_01 // STATUS BREAKDOWN"
              title="Distribusi Siklus Pesanan"
              surface="ivory"
              right={
                <Link to="/orders" className="bt-link bt-link--dark">
                  Lihat Arsip →
                </Link>
              }
            >
              <StatusLedger counts={data.byStatus} escrowByStatus={data.byStatusEscrow} />
              <AttentionStrip pending={data.byStatus.pending} dispute={data.byStatus.dispute} />
            </DocumentSheet>

            {/* Dark Obsidian Photographic Category Showcase */}
            <DocumentSheet
              code="DOSSIER_02 // CATEGORY PORTFOLIO"
              title="Rekap Per Kategori Pekerjaan"
              surface="obsidian"
              right={
                <Link to="/master" className="bt-link">
                  Kelola Tarif →
                </Link>
              }
            >
              {data.byCategory.length === 0 ? (
                <EmptyState
                  title="Belum ada kategori"
                  text="Tambahkan kategori pekerjaan melalui halaman Master Registry."
                />
              ) : (
                <div className="bt-photo-grid">
                  {data.byCategory.map((cat) => (
                    <Link
                      key={cat.categoryId}
                      to={`/orders?categoryId=${cat.categoryId}`}
                      className="bt-photo-card"
                    >
                      <div className="bt-photo-card__img">
                        <span className="bt-photo-card__code">{categoryCode(cat.categoryName)}</span>
                        <img src={categoryPhoto(cat.categoryName)} alt={cat.categoryName} />
                      </div>
                      <div className="bt-photo-card__body">
                        <strong>{cat.categoryName}</strong>
                        <div className="bt-photo-card__meta">
                          <span>{cat.count} pesanan</span>
                          <span>{formatRupiah(cat.escrowAmount)}</span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </DocumentSheet>
          </div>

          {/* Recent Order Dossiers */}
          <DocumentSheet
            code="INDEX_03 // RECENT DISPATCHES"
            title="Arsip Pesanan Terbaru"
            surface="obsidian"
            right={
              <Link to="/orders" className="bt-link">
                Semua Dossier →
              </Link>
            }
          >
            {data.recent.length === 0 ? (
              <EmptyState
                title="Belum ada pesanan"
                text={
                  hasFilter
                    ? "Tidak ada pesanan yang cocok dengan filter dashboard saat ini."
                    : "Pesanan baru yang dibuat akan langsung tercatat di sini."
                }
                action={
                  <Link to="/orders/new" className="bt-btn bt-btn--primary">
                    Buat Pesanan Pertama
                  </Link>
                }
              />
            ) : (
              <ul className="bt-recent-list">
                {data.recent.slice(0, 6).map((o) => (
                  <li key={o.id}>
                    <Link to={`/orders/${o.id}`} className="bt-recent-item">
                      <span className="bt-recent-item__thumb">
                        <img src={categoryPhoto(o.categoryName)} alt="" />
                      </span>
                      <span className="bt-recent-item__main">
                        <strong>{o.title}</strong>
                        <small>
                          {o.code} · {o.customerName} · {o.assignedWorkersCount}/{o.workerCount}{" "}
                          mitra · {formatRupiah(o.totalPrice)} · {timeAgo(o.createdAt)}
                        </small>
                      </span>
                      <StatusBadge status={o.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </DocumentSheet>
        </>
      ) : null}
    </PageShell>
  );
}

/* ---------------- Interactive GRID DAILY_01-05 Overlapping Folder Deck ---------------- */
function ArchivalFolderDeck({
  data,
  categoryId,
}: {
  data: DashboardData;
  categoryId: string;
}) {
  const [activeKey, setActiveKey] = useState<string>("archive");

  const catQuery = categoryId ? `&categoryId=${categoryId}` : "";

  const folders = [
    {
      key: "archive",
      tone: "stone",
      tab: "ARCHIVE LOG",
      spineTitle: "BANTU DAILY_01-06",
      spineNum: "00",
      code: "FILE_00 // GLOBAL SUMMARY",
      heading: "Ringkasan Arsip & Escrow",
      photo: "/visuals/doc-umkm.jpg",
      photoCap: "UNIT UMKM · SURABAYA",
      barcode: "BANTU-ARCHIVE-00",
      invertedBarcode: false,
      to: `/orders${categoryId ? `?categoryId=${categoryId}` : ""}`,
      cta: "Buka Semua Arsip",
      metrics: [
        { label: "Total Pesanan", value: String(data.total) },
        { label: "Escrow Aktif", value: formatRupiah(data.escrowHeld) },
        { label: "Upah Cair", value: formatRupiah(data.disbursedWages) },
        {
          label: "Mitra Tersedia",
          value: `${data.availableWorkersCount}/${data.totalWorkersCount}`,
        },
      ],
    },
    {
      key: "pending",
      tone: "ivory",
      tab: "01 // MENUNGGU",
      spineTitle: "MENUNGGU MITRA",
      spineNum: "01",
      code: "CODE_001 // MENUNGGU MITRA",
      heading: "Menunggu Penugasan Mitra",
      photo: "/visuals/doc-home.jpg",
      photoCap: "01-A // ANTRIAN PENUGASAN",
      barcode: "CODE-001-PENDING",
      invertedBarcode: false,
      to: `/orders?status=pending${catQuery}`,
      cta: "Tugaskan Mitra",
      metrics: [
        { label: "Pesanan Menunggu", value: String(data.byStatus.pending) },
        { label: "Escrow Ditahan", value: formatRupiah(data.byStatusEscrow.pending) },
        { label: "Mitra Tersedia", value: `${data.availableWorkersCount} siap` },
        { label: "Prioritas", value: data.byStatus.pending > 0 ? "PERLU AKSI" : "AMAN" },
      ],
    },
    {
      key: "matched",
      tone: "slate",
      tab: "02 // KONFIRMASI",
      spineTitle: "TERKONFIRMASI",
      spineNum: "02",
      code: "CODE_002 // TERKONFIRMASI",
      heading: "Kuota Terpenuhi & Siap Check-In",
      photo: "/visuals/bantuin-local-work.jpg",
      photoCap: "LOG // KUOTA TERPENUHI",
      barcode: "CODE-002-CONFIRMED",
      invertedBarcode: true,
      to: `/orders?status=matched${catQuery}`,
      cta: "Lihat Terkonfirmasi",
      metrics: [
        { label: "Pesanan Siap", value: String(data.byStatus.matched) },
        { label: "Escrow Terkunci", value: formatRupiah(data.byStatusEscrow.matched) },
        { label: "Kompensasi Batal", value: "20% / hari" },
        { label: "Status Tugas", value: "SIAP CHECK-IN" },
      ],
    },
    {
      key: "ongoing",
      tone: "kraft",
      tab: "03 // BERJALAN",
      spineTitle: "BERLANGSUNG",
      spineNum: "03",
      code: "CODE_003 // ON-DUTY & ASURANSI",
      heading: "Sedang Dikerjakan Di Lokasi",
      photo: "/visuals/doc-umkm.jpg",
      photoCap: "ACTIVE // POLIS MIKRO ON",
      barcode: "CODE-003-ONGOING",
      invertedBarcode: false,
      to: `/orders?status=ongoing${catQuery}`,
      cta: "Pantau On-Duty",
      metrics: [
        { label: "Sedang Berjalan", value: String(data.byStatus.ongoing) },
        { label: "Polis Aktif", value: `${data.activeInsurancePolicies} polis` },
        { label: "Escrow Aktif", value: formatRupiah(data.byStatusEscrow.ongoing) },
        { label: "Proteksi", value: "MIKRO AKTIF" },
      ],
    },
    {
      key: "done",
      tone: "obsidian",
      tab: "04 // SELESAI",
      spineTitle: "SELESAI & CAIR",
      spineNum: "04",
      code: "CODE_004 // DISBURSED",
      heading: "Selesai & Upah Sudah Cair",
      photo: "/visuals/doc-home.jpg",
      photoCap: "ARCHIVED // SETTLEMENT OK",
      barcode: "CODE-004-COMPLETED",
      invertedBarcode: true,
      to: `/orders?status=done${catQuery}`,
      cta: "Riwayat Selesai",
      metrics: [
        { label: "Pesanan Selesai", value: String(data.byStatus.done) },
        { label: "Upah Cair Total", value: formatRupiah(data.disbursedWages) },
        { label: "Escrow Selesai", value: formatRupiah(data.byStatusEscrow.done) },
        { label: "Audit Log", value: "TERVERIFIKASI" },
      ],
    },
    {
      key: "dispute",
      tone: "moss",
      tab: "05 // SENGKETA",
      spineTitle: "SENGKETA SOS",
      spineNum: "05",
      code: "CODE_005 // SOS MEDIATION",
      heading: "Laporan Darurat & Mediasi",
      photo: "/visuals/bantuin-local-work.jpg",
      photoCap: "ESCROW ON HOLD // MEDIASI",
      barcode: "CODE-005-DISPUTE",
      invertedBarcode: true,
      to: `/orders?status=dispute${catQuery}`,
      cta: "Tindak Lanjuti SOS",
      metrics: [
        { label: "Sengketa Aktif", value: String(data.byStatus.dispute) },
        { label: "Escrow Ditahan", value: formatRupiah(data.byStatusEscrow.dispute) },
        { label: "Dibatalkan", value: String(data.byStatus.cancelled) },
        { label: "Status Mediasi", value: data.byStatus.dispute > 0 ? "BUTUH MEDIATOR" : "NIHIL" },
      ],
    },
  ] as const;

  return (
    <div className="bt-deck-wrap">
      <div className="bt-section-head">
        <span className="bt-section-pill">ARCHIVE DECK // 01–06</span>
        <span className="bt-section-rule" aria-hidden="true" />
        <span className="bt-section-title">KLIK TAB MAP UNTUK MEMBUKA BERKAS STATUS</span>
      </div>

      <div className="bt-deck" role="tablist" aria-label="Berkas arsip status pesanan">
        {folders.map((f) => {
          const open = activeKey === f.key;
          return (
            <div
              key={f.key}
              role="tab"
              tabIndex={0}
              aria-selected={open}
              onClick={() => setActiveKey(f.key)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setActiveKey(f.key);
                }
              }}
              className={`bt-folder-blade bt-folder-blade--${f.tone}${open ? " is-open" : ""}`}
            >
              <div className="bt-folder-blade__tab" aria-hidden="true">
                <span>{f.tab}</span>
              </div>

              <div className="bt-folder-blade__spine">
                <span className="bt-folder-blade__spine-num">{f.spineNum}</span>
                <span className="bt-folder-blade__spine-title">{f.spineTitle}</span>
                <span className="bt-folder-blade__spine-dot" aria-hidden="true" />
              </div>

              <div className="bt-folder-blade__body">
                <div className="bt-folder-blade__head">
                  <div>
                    <div className="bt-folder-blade__code">{f.code}</div>
                    <h2 className="bt-folder-blade__heading">{f.heading}</h2>
                  </div>
                  <Link
                    to={f.to}
                    onClick={(e) => e.stopPropagation()}
                    className={`bt-btn bt-btn--small ${
                      f.tone === "obsidian" || f.tone === "moss" || f.tone === "slate"
                        ? "bt-btn--primary"
                        : "bt-btn--dark-outline"
                    }`}
                  >
                    {f.cta}
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>

                <div className="bt-folder-blade__grid">
                  <div className="bt-folder-blade__metrics">
                    {f.metrics.map((m) => (
                      <div key={m.label} className="bt-metric-cell">
                        <small>{m.label}</small>
                        <strong>{m.value}</strong>
                      </div>
                    ))}
                  </div>
                  <div className="bt-folder-blade__photo">
                    <img src={f.photo} alt={f.heading} />
                    <span className="bt-folder-blade__photo-cap">{f.photoCap}</span>
                  </div>
                </div>

                <div className="bt-folder-blade__foot">
                  <Barcode value={f.barcode} inverted={f.invertedBarcode} />
                  <span className="bt-mono" style={{ fontSize: "0.72em", opacity: 0.78 }}>
                    TOTAL KESELURUHAN: {data.total} BERKAS
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SyncRing({
  secondsLeft,
  paused,
  refreshing,
}: {
  secondsLeft: number;
  paused: boolean;
  refreshing: boolean;
}) {
  const R = 17;
  const C = 2 * Math.PI * R;
  const progress = secondsLeft / REFRESH_SECONDS;
  return (
    <svg className="bt-sync-ring" viewBox="0 0 44 44" aria-hidden="true">
      <circle cx="22" cy="22" r={R} className="bt-sync-track" />
      <circle
        cx="22"
        cy="22"
        r={R}
        className="bt-sync-prog"
        strokeDasharray={C}
        strokeDashoffset={C * (1 - progress)}
        transform="rotate(-90 22 22)"
      />
      <text x="22" y="26.5" textAnchor="middle">
        {refreshing ? ".." : paused ? "II" : secondsLeft}
      </text>
    </svg>
  );
}

function StatusLedger({
  counts,
  escrowByStatus,
}: {
  counts: Record<StatusGroup, number>;
  escrowByStatus: Record<StatusGroup, number>;
}) {
  const total = STATUS_ORDER.reduce((a, g) => a + counts[g], 0);
  if (total === 0) {
    return (
      <p style={{ fontSize: "0.88em", opacity: 0.72 }}>
        Belum ada data pesanan untuk ditampilkan.
      </p>
    );
  }
  return (
    <>
      <div
        className="bt-statusbar"
        role="img"
        aria-label={STATUS_ORDER.map((g) => `${STATUS_META[g].label} ${counts[g]}`).join(", ")}
      >
        {STATUS_ORDER.filter((g) => counts[g] > 0).map((g) => (
          <span
            key={g}
            className={`bt-statusbar__seg bt-seg--${g}`}
            style={{ flexGrow: counts[g] }}
          />
        ))}
      </div>
      <ul className="bt-ledger">
        {STATUS_ORDER.map((g) => (
          <li key={g}>
            <span className={`bt-ledger__dot bt-seg--${g}`} aria-hidden="true" />
            <span className="bt-ledger__code">{STATUS_META[g].code}</span>
            <strong>{STATUS_META[g].label}</strong>
            <span className="bt-ledger__val">
              {counts[g]} ({Math.round((counts[g] / total) * 100)}%) ·{" "}
              {formatRupiah(escrowByStatus[g])}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

function AttentionStrip({ pending, dispute }: { pending: number; dispute: number }) {
  if (dispute > 0) {
    return (
      <div className="bt-alert-strip bt-alert-strip--danger">
        <span>
          <strong>{dispute} BERKAS SENGKETA (SOS)</strong> — Dana escrow ditahan menunggu keputusan
          mediator.
        </span>
        <Link to="/orders?status=dispute" className="bt-btn bt-btn--small bt-btn--primary">
          Tindak Lanjuti
        </Link>
      </div>
    );
  }
  if (pending > 0) {
    return (
      <div className="bt-alert-strip">
        <span>
          <strong>{pending} PESANAN MENUNGGU MITRA</strong> — Tugaskan pekerja terverifikasi agar
          status terkonfirmasi.
        </span>
        <Link to="/orders?status=pending" className="bt-btn bt-btn--small bt-btn--dark-outline">
          Cek Antrian
        </Link>
      </div>
    );
  }
  return (
    <div className="bt-alert-strip">
      <span>Seluruh antrian penugasan dan mediasi SOS saat ini dalam kondisi bersih.</span>
    </div>
  );
}
