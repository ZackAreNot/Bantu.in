// frontend/src/features/orders/OrdersPage.tsx
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, Plus, RotateCcw, Search, X } from "lucide-react";
import {
  listOrders,
  listCategories,
  isAbort,
  isPreviewMode,
  setPreviewMode,
  extractErrorInfo,
  formatRupiah,
  formatDate,
  categoryCode,
  categoryPhoto,
  parseStatusQuery,
  STATUS_META,
  STATUS_ORDER,
  SORT_OPTIONS,
  type Order,
  type Paged,
  type Category,
  type StatusGroup,
  type SortKey,
} from "./ordersApi";
import {
  Barcode,
  EmptyState,
  ErrorBox,
  Highlight,
  PageShell,
  SkeletonGrid,
  StatusBadge,
} from "./orderUi";

const PAGE_SIZES = [5, 10, 20];
const DEFAULT_LIMIT = 5;

export default function OrdersPage() {
  const [params, setParams] = useSearchParams();
  const search = params.get("search") ?? params.get("q") ?? "";
  const status: StatusGroup | "" = parseStatusQuery(params.get("status"));
  const categoryId = params.get("categoryId") ?? params.get("kategori") ?? "";
  const sortParam = params.get("sort") ?? params.get("urut") ?? "";
  const sort: SortKey = SORT_OPTIONS.some((s) => s.key === sortParam)
    ? (sortParam as SortKey)
    : "newest";
  const page = Math.max(1, Number(params.get("page") ?? params.get("hal")) || 1);
  const rawLimit = Number(params.get("limit") ?? params.get("per"));
  const limit = PAGE_SIZES.includes(rawLimit) ? rawLimit : DEFAULT_LIMIT;

  const update = (patch: Record<string, string | null>) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete("q");
        next.delete("kategori");
        next.delete("urut");
        next.delete("hal");
        next.delete("per");
        Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
        return next;
      },
      { replace: true },
    );

  const [searchInput, setSearchInput] = useState(search);
  useEffect(() => {
    if (searchInput.trim() === search) return;
    const t = setTimeout(() => update({ search: searchInput.trim() || null, page: null }), 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);
  useEffect(() => {
    setSearchInput((cur) => (cur.trim() === search ? cur : search));
  }, [search]);

  const [preview, setPreview] = useState(isPreviewMode);
  const togglePreview = () => {
    const next = !preview;
    setPreviewMode(next);
    setPreview(next);
  };

  const [categories, setCategories] = useState<Category[]>([]);
  useEffect(() => {
    const ctrl = new AbortController();
    listCategories(ctrl.signal)
      .then(setCategories)
      .catch(() => {
        /* filter kategori opsional */
      });
    return () => ctrl.abort();
  }, [preview]);

  const [result, setResult] = useState<Paged<Order> | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorInfo, setErrorInfo] = useState<ReturnType<typeof extractErrorInfo> | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true);
    setErrorInfo(null);
    listOrders({ search, status, categoryId, sort, page, limit }, ctrl.signal)
      .then((r) => {
        setResult(r);
        if (page > r.totalPages) update({ page: r.totalPages > 1 ? String(r.totalPages) : null });
      })
      .catch((e) => {
        if (!isAbort(e)) setErrorInfo(extractErrorInfo(e));
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, status, categoryId, sort, page, limit, reloadKey, preview]);

  const topRef = useRef<HTMLDivElement>(null);
  const goToPage = (p: number) => {
    update({ page: p > 1 ? String(p) : null });
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const hasFilter = Boolean(search || status || categoryId);
  const resetFilters = () => {
    setSearchInput("");
    update({ search: null, status: null, categoryId: null, page: null });
  };

  return (
    <PageShell
      docCode="FILE_02 // ORDER DOSSIERS"
      tag="CASE REGISTRY"
      eyebrow="SEARCH · FILTER · SORT · PAGINATION"
      heroImage="/visuals/doc-home.jpg"
      heroAlt="Mitra tenaga kerja lokal merapikan barang dan ruang keluarga"
      title="ORDER"
      highlight="DOSSIERS"
      metaLine="ARSIP PESANAN TERKONTROL · ESCROW LOCKED · FILTER URL PERSISTEN"
      subtitle="Telusuri berkas pesanan berdasarkan judul, kode, pemesan, atau area. Buka detail dossier untuk menugaskan mitra, check-in asuransi, atau mediasi SOS."
      previewMode={preview}
      onTogglePreview={togglePreview}
      actions={
        <Link to="/orders/new" className="bt-btn bt-btn--primary bt-btn--big">
          <Plus className="size-4" aria-hidden="true" />
          Buat Pesanan Baru
        </Link>
      }
    >
      <div className="bt-toolbar" ref={topRef}>
        <label className="bt-search">
          <Search className="size-4 text-[#9b988a]" aria-hidden="true" />
          <span className="bt-sr">Cari pesanan</span>
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Cari judul, kode pesanan, nama pemesan, atau area..."
            autoComplete="off"
          />
          {searchInput && (
            <button
              type="button"
              className="bt-search__clear"
              onClick={() => setSearchInput("")}
              aria-label="Hapus pencarian"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          )}
        </label>

        <div className="bt-chips" role="group" aria-label="Filter status pesanan">
          <button
            type="button"
            className="bt-chip"
            aria-pressed={!status}
            onClick={() => update({ status: null, page: null })}
          >
            Semua Status
          </button>
          {STATUS_ORDER.map((g) => (
            <button
              key={g}
              type="button"
              className="bt-chip"
              aria-pressed={status === g}
              onClick={() => update({ status: status === g ? null : g, page: null })}
              title={STATUS_META[g].hint}
            >
              {STATUS_META[g].code} · {STATUS_META[g].label}
            </button>
          ))}
        </div>

        <div className="bt-selects">
          <label className="bt-field">
            <span>Jenis Pekerjaan</span>
            <select
              value={categoryId}
              onChange={(e) => update({ categoryId: e.target.value || null, page: null })}
            >
              <option value="">Semua kategori</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="bt-field">
            <span>Urutkan</span>
            <select
              value={sort}
              onChange={(e) =>
                update({ sort: e.target.value === "newest" ? null : e.target.value, page: null })
              }
            >
              {SORT_OPTIONS.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <label className="bt-field">
            <span>Tampilkan</span>
            <select
              value={limit}
              onChange={(e) =>
                update({
                  limit: Number(e.target.value) === DEFAULT_LIMIT ? null : e.target.value,
                  page: null,
                })
              }
            >
              {PAGE_SIZES.map((n) => (
                <option key={n} value={n}>
                  {n} per halaman
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="bt-resultinfo" aria-live="polite">
        {result && !errorInfo && (
          <span>
            {result.total === 0
              ? "INDEX // 0 BERKAS"
              : `INDEX // MENAMPILKAN ${(result.page - 1) * result.limit + 1}–${Math.min(
                  result.page * result.limit,
                  result.total,
                )} DARI ${result.total} BERKAS`}
            {search ? ` · QUERY: "${search}"` : ""}
          </span>
        )}
        {hasFilter && (
          <button type="button" className="bt-link" onClick={resetFilters}>
            <RotateCcw className="inline size-3 mr-1" aria-hidden="true" />
            Hapus Semua Filter
          </button>
        )}
      </div>

      {errorInfo ? (
        <ErrorBox
          code={errorInfo.code}
          message={errorInfo.message}
          fieldErrors={errorInfo.fieldErrors}
          onRetry={() => setReloadKey((k) => k + 1)}
          onPreview={!preview ? togglePreview : undefined}
        />
      ) : loading && !result ? (
        <SkeletonGrid count={limit > 6 ? 6 : limit} />
      ) : result && result.items.length === 0 ? (
        <EmptyState
          title={hasFilter ? "Berkas tidak ditemukan" : "Belum ada pesanan"}
          text={
            hasFilter
              ? "Ubah kata kunci pencarian atau hapus filter untuk melihat seluruh arsip pesanan."
              : "Pesanan yang dibuat akan muncul di arsip ini."
          }
          action={
            hasFilter ? (
              <button type="button" className="bt-btn" onClick={resetFilters}>
                Hapus Filter
              </button>
            ) : (
              <Link to="/orders/new" className="bt-btn bt-btn--primary">
                Buat Pesanan
              </Link>
            )
          }
        />
      ) : result ? (
        <div className={`bt-dossier-grid${loading ? " is-loading" : ""}`}>
          {result.items.map((o, index) => (
            <OrderDossierCard key={o.id} order={o} query={search} darkCard={index % 2 === 1} />
          ))}
        </div>
      ) : null}

      {result && result.totalPages > 1 && !errorInfo && (
        <Pagination page={result.page} totalPages={result.totalPages} onChange={goToPage} />
      )}
    </PageShell>
  );
}

function OrderDossierCard({
  order: o,
  query,
  darkCard,
}: {
  order: Order;
  query: string;
  darkCard: boolean;
}) {
  return (
    <article
      className={`bt-dossier${o.statusGroup === "dispute" ? " bt-dossier--dispute" : ""}`}
    >
      <div className="bt-dossier__tab">
        <span>FILE //</span>
        <Highlight text={o.code} query={query} />
      </div>

      <div className="bt-dossier__photo">
        <img src={categoryPhoto(o.categoryName)} alt={o.categoryName} />
        <div className="bt-dossier__photo-top">
          <span className="bt-dossier__catpill">{categoryCode(o.categoryName)}</span>
          <StatusBadge status={o.status} />
        </div>
        <div className="bt-dossier__photo-bot">
          <span>{o.categoryName}</span>
          <span>
            {o.assignedWorkersCount}/{o.workerCount} MITRA
          </span>
        </div>
      </div>

      <div className="bt-dossier__body">
        <h2 className="bt-dossier__title">
          <Highlight text={o.title} query={query} />
        </h2>

        <dl className="bt-dossier__facts">
          <div>
            <dt>Pemesan</dt>
            <dd>
              <Highlight text={o.customerName} query={query} />
            </dd>
          </div>
          <div>
            <dt>Mulai Kerja</dt>
            <dd>{formatDate(o.startDate, false)}</dd>
          </div>
          <div>
            <dt>Durasi</dt>
            <dd>{o.durationDays} hari</dd>
          </div>
          <div>
            <dt>Kuota Mitra</dt>
            <dd>
              {o.assignedWorkersCount}/{o.workerCount} orang
            </dd>
          </div>
          {o.address && (
            <div className="is-wide">
              <dt>Area Lokasi</dt>
              <dd>
                <Highlight text={o.address} query={query} />
              </dd>
            </div>
          )}
        </dl>

        <div className="bt-dossier__foot">
          <div>
            <div className="bt-dossier__escrow">
              <small>Dana Escrow</small>
              <strong>{formatRupiah(o.totalPrice)}</strong>
            </div>
            <div style={{ marginTop: "0.45em" }}>
              <Barcode value={o.code} inverted={darkCard} />
            </div>
          </div>

          <Link
            to={`/orders/${o.id}`}
            className={`bt-btn bt-btn--small ${darkCard ? "bt-btn--ivory" : "bt-btn--primary"}`}
          >
            Open Dossier
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}

function pageList(cur: number, total: number): (number | "…")[] {
  const nums = [...new Set([1, total, cur - 1, cur, cur + 1])]
    .filter((p) => p >= 1 && p <= total)
    .sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  nums.forEach((p, i) => {
    if (i > 0 && p - nums[i - 1] > 1) out.push("…");
    out.push(p);
  });
  return out;
}

function Pagination({
  page,
  totalPages,
  onChange,
}: {
  page: number;
  totalPages: number;
  onChange: (p: number) => void;
}) {
  return (
    <nav className="bt-pager" aria-label="Navigasi halaman">
      <button
        type="button"
        className="bt-btn bt-btn--small"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        ← Sebelumnya
      </button>
      <ol>
        {pageList(page, totalPages).map((p, i) =>
          p === "…" ? (
            <li key={`gap${i}`} className="bt-pager__gap" aria-hidden="true">
              …
            </li>
          ) : (
            <li key={p}>
              <button
                type="button"
                aria-current={p === page ? "page" : undefined}
                aria-label={`Halaman ${p}`}
                onClick={() => onChange(p)}
              >
                {p}
              </button>
            </li>
          ),
        )}
      </ol>
      <button
        type="button"
        className="bt-btn bt-btn--small"
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
      >
        Berikutnya →
      </button>
      <p className="bt-pager__info">
        PAGE {page} / {totalPages}
      </p>
    </nav>
  );
}
