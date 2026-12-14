import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { BookOpen, History, Settings, SlidersHorizontal } from "lucide-react";
import type { DashboardSummaryDto, OrderListItemDto } from "@bantuin/shared";
import { dashboardApi, ordersApi } from "../lib/api";
import { useAuth } from "../lib/auth-context";
import { ProfileHistoryTab } from "../features/profile/ProfileHistoryTab";
import { ProfileOverviewTab } from "../features/profile/ProfileOverviewTab";
import { ProfileSettingsTab } from "../features/profile/ProfileSettingsTab";
import { ProfileSidebar } from "../features/profile/ProfileSidebar";
import { ProfileSkillsTab } from "../features/profile/ProfileSkillsTab";

type ProfileTab = "overview" | "history" | "skills" | "settings";

function resolveTab(raw: string | null, isWorker: boolean): ProfileTab {
  if (raw === "skills" && isWorker) return "skills";
  if (raw === "history" || raw === "settings") return raw;
  return "overview";
}

export function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = resolveTab(searchParams.get("tab"), user?.role === "WORKER");

  const [orders, setOrders] = useState<OrderListItemDto[]>([]);
  const [totalOrders, setTotalOrders] = useState(0);
  const [dashboard, setDashboard] = useState<DashboardSummaryDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    async function loadProfileData() {
      setLoading(true);
      setError(null);
      try {
        if (user?.role === "ADMIN") {
          const summary = await dashboardApi.getSummary();
          if (!cancelled) {
            setDashboard(summary);
            setOrders([]);
            setTotalOrders(summary.totals.totalOrders);
          }
        } else if (user?.role === "CUSTOMER" && user.customerId) {
          const res = await ordersApi.list({
            customerId: user.customerId,
            limit: 50,
            sortBy: "createdAt",
            sortOrder: "desc",
          });
          if (!cancelled) {
            setOrders(res.data);
            setTotalOrders(res.meta.total);
            setDashboard(null);
          }
        } else if (user?.role === "WORKER" && user.workerId) {
          const res = await ordersApi.list({
            workerId: user.workerId,
            limit: 50,
            sortBy: "createdAt",
            sortOrder: "desc",
          });
          if (!cancelled) {
            setOrders(res.data);
            setTotalOrders(res.meta.total);
            setDashboard(null);
          }
        }
      } catch (err) {
        if (!cancelled) setError(err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadProfileData();
    return () => {
      cancelled = true;
    };
  }, [user?.id, user?.role, user?.customerId, user?.workerId, reloadKey]);

  if (!user) return null;

  function setTab(next: ProfileTab) {
    if (next === "overview") {
      setSearchParams({});
    } else {
      setSearchParams({ tab: next });
    }
  }

  const historyLabel =
    user.role === "ADMIN"
      ? "Log Aktivitas"
      : user.role === "WORKER"
        ? "Riwayat Tugas"
        : "Riwayat Pesanan";

  const historyCount =
    user.role === "ADMIN" ? (dashboard?.recentLogs.length ?? 0) : totalOrders;

  const tabs: { key: ProfileTab; label: string; count?: number; icon: typeof BookOpen }[] = [
    { key: "overview", label: "Ringkasan", icon: BookOpen },
    { key: "history", label: historyLabel, count: historyCount, icon: History },
    ...(user.role === "WORKER"
      ? [
          {
            key: "skills" as const,
            label: "Keahlian & Ketersediaan",
            count: user.worker?.categories.length ?? 0,
            icon: SlidersHorizontal,
          },
        ]
      : []),
    { key: "settings", label: "Pengaturan Profil", icon: Settings },
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
      <div className="lg:col-span-4">
        <ProfileSidebar
          user={user}
          onEditProfile={() => setTab("settings")}
          onEditSkills={() => setTab("skills")}
        />
      </div>

      <div className="space-y-5 lg:col-span-8">
        <nav
          aria-label="Navigasi halaman profil"
          className="flex flex-wrap items-center gap-1 border-b border-border"
        >
          {tabs.map(({ key, label, count, icon: Icon }) => {
            const active = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`inline-flex min-h-11 items-center gap-2 border-b-2 px-3.5 text-sm font-semibold transition-colors ${
                  active
                    ? "border-primary text-foreground"
                    : "border-transparent text-muted-foreground hover:border-border hover:text-foreground"
                }`}
              >
                <Icon className="size-4" aria-hidden="true" />
                <span>{label}</span>
                {count !== undefined ? (
                  <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-foreground tabular">
                    {count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        {activeTab === "overview" ? (
          <ProfileOverviewTab
            user={user}
            orders={orders}
            totalOrders={totalOrders}
            dashboard={dashboard}
            loading={loading}
            error={error}
            onRetry={() => setReloadKey((k) => k + 1)}
          />
        ) : null}

        {activeTab === "history" ? (
          <ProfileHistoryTab
            user={user}
            orders={orders}
            dashboard={dashboard}
            loading={loading}
            error={error}
            onRetry={() => setReloadKey((k) => k + 1)}
          />
        ) : null}

        {activeTab === "skills" && user.role === "WORKER" ? (
          <ProfileSkillsTab
            user={user}
            onUpdated={async () => {
              await refreshUser();
              setReloadKey((k) => k + 1);
            }}
          />
        ) : null}

        {activeTab === "settings" ? (
          <ProfileSettingsTab
            user={user}
            onUpdated={async () => {
              await refreshUser();
              setReloadKey((k) => k + 1);
            }}
          />
        ) : null}
      </div>
    </div>
  );
}
