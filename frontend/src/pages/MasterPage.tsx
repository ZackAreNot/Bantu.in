import { useState } from "react";
import { Layers, Users, Wrench } from "lucide-react";
import { PageHeader } from "../components/ui/PageHeader";
import { CategoriesTab } from "../features/master/CategoriesTab";
import { CustomersTab } from "../features/master/CustomersTab";
import { WorkersTab } from "../features/master/WorkersTab";

type MasterTab = "categories" | "customers" | "workers";

export function MasterPage() {
  const [activeTab, setActiveTab] = useState<MasterTab>("categories");

  const tabs: { id: MasterTab; label: string; icon: typeof Layers }[] = [
    { id: "categories", label: "Kategori & Tarif", icon: Layers },
    { id: "customers", label: "Pemesan & Top-up", icon: Users },
    { id: "workers", label: "Mitra & Keahlian (M:N)", icon: Wrench },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Master data"
        description="Kelola kategori & standarisasi tarif harian, data pemesan (KYC & top-up saldo), serta mitra dan keahliannya."
      />

      <div className="flex flex-wrap gap-2 rounded-xl border border-border bg-card p-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex h-11 items-center gap-2 rounded-[10px] px-4 text-sm font-semibold transition-colors ${
                isActive
                  ? "bg-primary text-white"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <Icon className="size-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === "categories" && <CategoriesTab />}
      {activeTab === "customers" && <CustomersTab />}
      {activeTab === "workers" && <WorkersTab />}
    </div>
  );
}
