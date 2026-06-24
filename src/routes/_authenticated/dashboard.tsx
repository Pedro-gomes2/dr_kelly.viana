import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { LayoutDashboard, TrendingUp, Wallet, Activity, Users } from "lucide-react";

import { AppShell } from "@/components/app-shell";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Painel da Dra. Kelly" }] }),
  component: DashboardLayout,
});

type Tab = { to: string; label: string; icon: typeof LayoutDashboard; exact?: boolean };
const TABS: Tab[] = [
  { to: "/dashboard", label: "Painel da Dra. Kelly", icon: LayoutDashboard, exact: true },
  { to: "/dashboard/comercial", label: "Comercial", icon: TrendingUp },
  { to: "/dashboard/financeiro", label: "Financeiro", icon: Wallet },
  { to: "/dashboard/operacional", label: "Operacional", icon: Activity },
  { to: "/dashboard/equipe-perf", label: "Equipe", icon: Users },
];

function DashboardLayout() {
  const pathname = useRouterState({ select: (r) => r.location.pathname });

  return (
    <AppShell title="Painel" subtitle="Centro de comando da Dra. Kelly">
      <div className="mb-6 flex flex-wrap gap-1.5 rounded-2xl border border-white/5 bg-white/[0.02] p-1.5">
        {TABS.map((t) => {
          const active = t.exact ? pathname === t.to : pathname.startsWith(t.to);
          const Icon = t.icon;
          return (
            <Link
              key={t.to}
              to={t.to as any}
              className={`relative flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium transition ${
                active
                  ? "gradient-neon text-white shadow-md"
                  : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </Link>
          );
        })}
      </div>
      <Outlet />
    </AppShell>
  );
}
