import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./use-auth";

export type AppRole =
  | "kelly"
  | "coordenador"
  | "supervisor"
  | "comercial"
  | "financeiro"
  | "juridico"
  | "estagiario"
  | "recepcao"
  | "super_admin";

const ADMIN_ROLES: AppRole[] = ["kelly", "coordenador", "supervisor", "super_admin"];

export function useRoles() {
  const { user, loading: authLoading } = useAuth();
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setRoles([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .then(({ data }) => {
        if (cancelled) return;
        setRoles((data ?? []).map((r) => r.role as AppRole));
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user, authLoading]);

  const has = (r: AppRole) => roles.includes(r);
  const hasAny = (rs: AppRole[]) => rs.some((r) => roles.includes(r));
  const isAdmin = hasAny(ADMIN_ROLES);
  const isKelly = has("kelly") || has("super_admin");

  return { roles, has, hasAny, isAdmin, isKelly, loading };
}
