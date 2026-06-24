import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Users,
  KanbanSquare,
  Calendar,
  Scale,
  Wallet,
  FileText,
  Sparkles,
  LogOut,
  Scale as Gavel,
  ListTodo,
  MessageCircle,
  ShieldCheck,
  Building2,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useRoles } from "@/hooks/use-roles";

const items: { title: string; url: string; icon: typeof LayoutDashboard; group: string; soon?: boolean; adminOnly?: boolean }[] = [
  { title: "Painel", url: "/dashboard", icon: LayoutDashboard, group: "Visão Geral" },
  { title: "Funil Comercial", url: "/crm", icon: KanbanSquare, group: "Comercial" },
  { title: "Clientes", url: "/clients", icon: Users, group: "Comercial" },
  { title: "Agenda", url: "/agenda", icon: Calendar, group: "Operacional" },
  { title: "Tarefas & SLA", url: "/tasks", icon: ListTodo, group: "Operacional" },
  { title: "Processos", url: "/processos", icon: Gavel, group: "Operacional" },
  { title: "Tribunais", url: "/court-integration", icon: Building2, group: "Operacional" },
  { title: "WhatsApp", url: "/whatsapp", icon: MessageCircle, group: "Atendimento" },
  { title: "Financeiro", url: "/financeiro", icon: Wallet, group: "Gestão" },
  { title: "Documentos", url: "/documentos", icon: FileText, group: "Gestão" },
  { title: "IA Gerencial", url: "/ia", icon: Sparkles, group: "Gestão" },
  { title: "IA Gerencial (3-Pilares)", url: "/ia-gerencial", icon: Sparkles, group: "Gestão" },
  { title: "Equipe", url: "/equipe", icon: ShieldCheck, group: "Governança", adminOnly: true },
];

export function AppSidebar() {
  const pathname = useRouterState({ select: (r) => r.location.pathname });
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isAdmin } = useRoles();

  const visible = items.filter((it) => !it.adminOnly || isAdmin);
  const grouped = visible.reduce<Record<string, typeof items>>((acc, it) => {
    (acc[it.group] ||= []).push(it);
    return acc;
  }, {});

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

  return (
    <Sidebar collapsible="icon" className="border-r border-white/5">
      <SidebarHeader className="p-4">
        <Link to="/dashboard" className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl gradient-neon neon-glow">
            <Scale className="h-5 w-5 text-white" />
          </div>
          <div className="leading-tight">
            <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Escritório</div>
            <div className="font-display text-sm font-semibold neon-text">Dra. Kelly Viana</div>
          </div>
        </Link>
      </SidebarHeader>

      <SidebarContent className="px-2">
        {Object.entries(grouped).map(([groupName, list]) => (
          <SidebarGroup key={groupName}>
            <SidebarGroupLabel className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground/70">
              {groupName}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {list.map((item) => {
                  const isActive = pathname === item.url || pathname.startsWith(item.url + "/");
                  return (
                    <SidebarMenuItem key={item.url}>
                      <SidebarMenuButton
                        asChild
                        isActive={isActive}
                        className="data-[active=true]:bg-white/5 data-[active=true]:text-foreground"
                      >
                        <Link to={item.url} className="group relative flex items-center gap-3">
                          {isActive && (
                            <span className="absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r gradient-neon" />
                          )}
                          <item.icon className="h-4 w-4" />
                          <span className="flex-1">{item.title}</span>
                          {item.soon && (
                            <span className="text-[9px] uppercase tracking-wider text-muted-foreground/60">
                              em breve
                            </span>
                          )}
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="p-3">
        <div className="glass flex items-center gap-3 rounded-xl p-3">
          <div className="grid h-9 w-9 place-items-center rounded-full gradient-neon text-xs font-semibold text-white">
            {(user?.email?.[0] ?? "?").toUpperCase()}
          </div>
          <div className="min-w-0 flex-1 leading-tight">
            <div className="truncate text-xs font-medium">{user?.email ?? "Visitante"}</div>
            <div className="text-[10px] text-muted-foreground">Operador</div>
          </div>
          <button
            onClick={handleSignOut}
            className="rounded-md p-1.5 text-muted-foreground transition hover:bg-white/5 hover:text-foreground"
            aria-label="Sair"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
