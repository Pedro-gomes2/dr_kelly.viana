import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ShieldCheck, History, UserPlus, Users, X, Filter } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useRoles, type AppRole } from "@/hooks/use-roles";
import { ROLE_META, ASSIGNABLE_ROLES, TABLE_LABELS, ACTION_META } from "@/lib/governance";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/equipe")({
  component: EquipePage,
});

type Member = {
  id: string;
  full_name: string | null;
  email?: string | null;
  roles: AppRole[];
};

type AuditRow = {
  id: number;
  occurred_at: string;
  actor_email: string | null;
  actor_id: string | null;
  table_name: string;
  record_id: string | null;
  action: "INSERT" | "UPDATE" | "DELETE";
  changed_fields: string[] | null;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
};

function EquipePage() {
  const { isAdmin, isKelly, loading: rolesLoading } = useRoles();
  const [tab, setTab] = useState("equipe");

  if (rolesLoading) {
    return <div className="p-8 text-sm text-muted-foreground">Carregando…</div>;
  }

  if (!isAdmin) {
    return (
      <div className="p-8">
        <div className="glass rounded-2xl p-10 text-center">
          <ShieldCheck className="mx-auto h-10 w-10 text-muted-foreground" />
          <h2 className="mt-4 font-display text-xl">Acesso restrito</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Esta área é exclusiva da Dra. Kelly e coordenação.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
            Governança
          </div>
          <h1 className="font-display text-3xl">Equipe & Auditoria</h1>
          <p className="text-sm text-muted-foreground">
            Perfis de acesso, controle de permissões e rastreabilidade total.
          </p>
        </div>
      </header>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="glass">
          <TabsTrigger value="equipe">
            <Users className="mr-2 h-4 w-4" /> Equipe
          </TabsTrigger>
          <TabsTrigger value="auditoria">
            <History className="mr-2 h-4 w-4" /> Auditoria
          </TabsTrigger>
        </TabsList>

        <TabsContent value="equipe" className="mt-4">
          <TeamPanel canManage={isKelly} />
        </TabsContent>
        <TabsContent value="auditoria" className="mt-4">
          <AuditPanel />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function TeamPanel({ canManage }: { canManage: boolean }) {
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, full_name")
      .order("full_name");
    const { data: roles } = await supabase.from("user_roles").select("user_id, role");
    const byUser = new Map<string, AppRole[]>();
    (roles ?? []).forEach((r) => {
      const arr = byUser.get(r.user_id) ?? [];
      arr.push(r.role as AppRole);
      byUser.set(r.user_id, arr);
    });
    setMembers(
      (profiles ?? []).map((p) => ({
        id: p.id,
        full_name: p.full_name,
        roles: byUser.get(p.id) ?? [],
      })),
    );
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const addRole = async (userId: string, role: AppRole) => {
    const { error } = await supabase.from("user_roles").insert({ user_id: userId, role });
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Perfil atribuído");
    load();
  };

  const removeRole = async (userId: string, role: AppRole) => {
    const { error } = await supabase
      .from("user_roles")
      .delete()
      .eq("user_id", userId)
      .eq("role", role);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Perfil removido");
    load();
  };

  return (
    <Card className="glass border-white/5">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="font-display text-lg">Membros do escritório</CardTitle>
        <Badge variant="outline" className="border-white/10">
          {members.length} {members.length === 1 ? "pessoa" : "pessoas"}
        </Badge>
      </CardHeader>
      <CardContent>
        {loading ? (
          <p className="text-sm text-muted-foreground">Carregando…</p>
        ) : members.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhum membro cadastrado.</p>
        ) : (
          <div className="divide-y divide-white/5">
            {members.map((m) => (
              <div
                key={m.id}
                className="flex flex-wrap items-center justify-between gap-4 py-4"
              >
                <div className="flex items-center gap-3">
                  <div className="grid h-10 w-10 place-items-center rounded-full gradient-neon text-sm font-semibold text-white">
                    {(m.full_name?.[0] ?? "?").toUpperCase()}
                  </div>
                  <div>
                    <div className="font-medium">{m.full_name ?? "Sem nome"}</div>
                    <div className="text-xs text-muted-foreground">{m.id.slice(0, 8)}…</div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {m.roles.length === 0 && (
                    <span className="text-xs text-muted-foreground">Sem perfil</span>
                  )}
                  {m.roles.map((r) => {
                    const meta = ROLE_META[r] ?? { label: r, tone: "from-slate-500 to-zinc-500", desc: "" };
                    return (
                      <span
                        key={r}
                        className={`inline-flex items-center gap-1 rounded-full bg-gradient-to-r ${meta.tone} px-2.5 py-0.5 text-[11px] font-medium text-white`}
                      >
                        {meta.label}
                        {canManage && (
                          <button
                            onClick={() => removeRole(m.id, r)}
                            className="ml-1 rounded-full hover:bg-black/20"
                            aria-label="Remover"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        )}
                      </span>
                    );
                  })}
                  {canManage && (
                    <Select onValueChange={(v) => addRole(m.id, v as AppRole)}>
                      <SelectTrigger className="h-8 w-[160px] text-xs">
                        <UserPlus className="mr-1 h-3 w-3" />
                        <SelectValue placeholder="Atribuir perfil" />
                      </SelectTrigger>
                      <SelectContent>
                        {ASSIGNABLE_ROLES.filter((r) => !m.roles.includes(r as AppRole)).map(
                          (r) => (
                            <SelectItem key={r} value={r}>
                              {ROLE_META[r]?.label ?? r}
                            </SelectItem>
                          ),
                        )}
                      </SelectContent>
                    </Select>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function AuditPanel() {
  const [rows, setRows] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [tableFilter, setTableFilter] = useState<string>("all");
  const [actionFilter, setActionFilter] = useState<string>("all");
  const [q, setQ] = useState("");

  const load = async () => {
    setLoading(true);
    let query = supabase
      .from("audit_log")
      .select("*")
      .order("occurred_at", { ascending: false })
      .limit(200);
    if (tableFilter !== "all") query = query.eq("table_name", tableFilter);
    if (actionFilter !== "all") query = query.eq("action", actionFilter);
    const { data } = await query;
    setRows((data as AuditRow[] | null) ?? []);
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tableFilter, actionFilter]);

  const filtered = useMemo(() => {
    if (!q) return rows;
    const needle = q.toLowerCase();
    return rows.filter(
      (r) =>
        (r.actor_email ?? "").toLowerCase().includes(needle) ||
        (r.record_id ?? "").toLowerCase().includes(needle) ||
        r.table_name.toLowerCase().includes(needle),
    );
  }, [q, rows]);

  return (
    <Card className="glass border-white/5">
      <CardHeader>
        <CardTitle className="font-display text-lg">Trilha de auditoria</CardTitle>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <div className="relative">
            <Filter className="absolute left-2 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar usuário, registro…"
              className="h-9 w-[240px] pl-7"
            />
          </div>
          <Select value={tableFilter} onValueChange={setTableFilter}>
            <SelectTrigger className="h-9 w-[160px]">
              <SelectValue placeholder="Tabela" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as tabelas</SelectItem>
              {Object.entries(TABLE_LABELS).map(([k, v]) => (
                <SelectItem key={k} value={k}>
                  {v}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={actionFilter} onValueChange={setActionFilter}>
            <SelectTrigger className="h-9 w-[140px]">
              <SelectValue placeholder="Ação" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas</SelectItem>
              <SelectItem value="INSERT">Criação</SelectItem>
              <SelectItem value="UPDATE">Edição</SelectItem>
              <SelectItem value="DELETE">Remoção</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={load}>
            Atualizar
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <p className="text-sm text-muted-foreground">Carregando…</p>
        ) : filtered.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhum registro.</p>
        ) : (
          <div className="divide-y divide-white/5">
            {filtered.map((r) => {
              const am = ACTION_META[r.action];
              const tbl = TABLE_LABELS[r.table_name] ?? r.table_name;
              return (
                <div key={r.id} className="flex items-start gap-3 py-3">
                  <span
                    className={`mt-0.5 inline-flex h-6 items-center rounded-full px-2 text-[10px] font-medium ring-1 ${am.tone}`}
                  >
                    {am.label}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm">
                      <span className="font-medium">{r.actor_email ?? "Sistema"}</span>{" "}
                      <span className="text-muted-foreground">
                        {r.action === "INSERT"
                          ? "criou"
                          : r.action === "DELETE"
                            ? "removeu"
                            : "alterou"}{" "}
                        {tbl.toLowerCase()}
                      </span>{" "}
                      <span className="text-xs text-muted-foreground">
                        #{(r.record_id ?? "").slice(0, 8)}
                      </span>
                    </div>
                    {r.changed_fields && r.changed_fields.length > 0 && (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {r.changed_fields.map((f) => (
                          <Badge
                            key={f}
                            variant="outline"
                            className="border-white/10 text-[10px]"
                          >
                            {f}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="whitespace-nowrap text-[11px] text-muted-foreground">
                    {format(new Date(r.occurred_at), "dd/MM HH:mm", { locale: ptBR })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
