import { createContext, useContext, useState, type ReactNode } from "react";
import type { ActorRole } from "@bantuin/shared";

export type DemoRole = Exclude<ActorRole, "SYSTEM">;

interface DemoRoleContextValue {
  role: DemoRole;
  setRole: (role: DemoRole) => void;
}

const DemoRoleContext = createContext<DemoRoleContextValue | null>(null);

export const DEMO_ROLE_OPTIONS: { value: DemoRole; label: string }[] = [
  { value: "CUSTOMER", label: "Pencari Jasa" },
  { value: "WORKER", label: "Mitra Pekerja" },
  { value: "ADMIN", label: "Admin / Mediator" },
];

export function DemoRoleProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<DemoRole>("CUSTOMER");
  return (
    <DemoRoleContext.Provider value={{ role, setRole }}>
      {children}
    </DemoRoleContext.Provider>
  );
}

export function useDemoRole() {
  const ctx = useContext(DemoRoleContext);
  if (!ctx) {
    throw new Error("useDemoRole harus dipakai di dalam DemoRoleProvider.");
  }
  return ctx;
}
