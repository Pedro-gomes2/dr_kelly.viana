import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { canAccessTable, type AppRole } from "@/lib/governance-types";

interface UserRoleData {
  role: AppRole;
  isKelly: boolean;
  isAdmin: boolean;
  canAccess: (tableName: string) => boolean;
  isLoading: boolean;
  error: any;
}

export function useUserRole(): UserRoleData {
  const { user } = useAuth();

  const { data: profile, isLoading, error } = useQuery({
    queryKey: ["profile", user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const { data } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();
      return data;
    },
    enabled: !!user?.id,
  });

  const role = (profile?.role || "recepcao") as AppRole;
  const isKelly = role === "kelly";
  const isAdmin = role === "super_admin" || role === "kelly";

  return {
    role,
    isKelly,
    isAdmin,
    canAccess: (tableName: string) => canAccessTable([role], tableName),
    isLoading,
    error,
  };
}
