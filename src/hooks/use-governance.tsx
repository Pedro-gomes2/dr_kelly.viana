// Hook para usar governança e permissões no front-end
import React from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "./use-auth";
import { supabase } from "@/integrations/supabase/client";
import {
  AppRole,
  ROLE_VISIBILITY,
  canAccessTable,
  getAllowedColumns,
  hasRestriction,
} from "@/lib/governance-types";

export function useGovernance() {
  const { user } = useAuth();

  // Query para obter roles do usuário
  const { data: userRoles = [], isLoading: rolesLoading } = useQuery({
    queryKey: ["user-roles", user?.id],
    queryFn: async () => {
      if (!user) return [];

      const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id);

      return error ? [] : (data?.map((r) => r.role as AppRole) ?? []);
    },
    enabled: !!user,
    staleTime: 5 * 60 * 1000, // 5 minutos
  });

  // Obter union de todas as tabelas visíveis
  const visibleTables = userRoles.length > 0
    ? Array.from(
        new Set(
          userRoles.flatMap(
            (r) => ROLE_VISIBILITY[r]?.canSeeTables ?? []
          )
        )
      )
    : [];

  // Obter restrições de colunas consolidadas
  const columnRestrictions = userRoles.length > 0
    ? userRoles.reduce(
        (acc, r) => {
          const cols = ROLE_VISIBILITY[r]?.columnRestrictions ?? {};
          return { ...acc, ...cols };
        },
        {} as Record<string, string[]>
      )
    : {};

  // Obter restrições de dados (mascaramento, etc)
  const dataRestrictions = userRoles.length > 0
    ? userRoles.reduce(
        (acc, r) => {
          const restr = ROLE_VISIBILITY[r]?.dataRestrictions ?? {};
          return { ...acc, ...restr };
        },
        {} as Record<string, boolean>
      )
    : {};

  // Helpers
  const hasRole = (role: AppRole): boolean => userRoles.includes(role);

  const canAccess = (tableName: string): boolean =>
    visibleTables.includes(tableName);

  const getVisibleColumns = (tableName: string): string[] | null =>
    getAllowedColumns(userRoles, tableName);

  const hasDataRestriction = (restriction: string): boolean =>
    hasRestriction(userRoles, restriction);

  const isKelly = hasRole("kelly");
  const isAdmin = hasRole("kelly") || hasRole("super_admin");
  const isComercial = hasRole("comercial");
  const isFinanceiro = hasRole("financeiro");
  const isJuridico = hasRole("juridico");
  const isCoordenador =
    hasRole("coordenador") || hasRole("supervisor") || isAdmin;

  // Mascarar dados sensíveis
  const maskCPF = (cpf: string | null | undefined): string => {
    if (!cpf) return "";
    if (hasDataRestriction("maskCPF")) {
      return cpf.slice(0, 3) + ".***.***-" + cpf.slice(-2);
    }
    return cpf;
  };

  const maskPhone = (phone: string | null | undefined): string => {
    if (!phone) return "";
    if (hasDataRestriction("hidePhonePartial")) {
      return phone.slice(0, 5) + "****" + phone.slice(-2);
    }
    return phone;
  };

  const maskEmail = (email: string | null | undefined): string => {
    if (!email) return "";
    if (hasDataRestriction("maskEmail")) {
      const [local, domain] = email.split("@");
      return local.slice(0, 2) + "****@" + domain;
    }
    return email;
  };

  const maskValue = (
    value: number | null | undefined,
    label: string = "R$"
  ): string | number => {
    if (value === null || value === undefined) return "";
    if (hasDataRestriction("maskFinancial") || hasDataRestriction("hideValues")) {
      return "***";
    }
    return value;
  };

  return {
    // Estado
    user,
    userRoles,
    rolesLoading,
    visibleTables,
    columnRestrictions,
    dataRestrictions,

    // Verificações
    hasRole,
    canAccess,
    getVisibleColumns,
    hasDataRestriction,

    // Shortcuts de role
    isKelly,
    isAdmin,
    isComercial,
    isFinanceiro,
    isJuridico,
    isCoordenador,

    // Mascaramento
    maskCPF,
    maskPhone,
    maskEmail,
    maskValue,

    // Verificações de acesso a tabelas específicas
    canSeeClients: visibleTables.includes("clients"),
    canSeeLeads: visibleTables.includes("leads"),
    canSeeProcesses: visibleTables.includes("processes"),
    canSeeContracts: visibleTables.includes("contracts"),
    canSeeInstallments: visibleTables.includes("installments"),
    canSeeDocuments: visibleTables.includes("documents"),
    canSeeAuditLog: visibleTables.includes("audit_log"),
  };
}

/**
 * Component wrapper para proteger conteúdo por permissão
 */
export function PermissionGuard({
  children,
  tableName,
  fallback = null,
}: {
  children: React.ReactNode;
  tableName: string;
  fallback?: React.ReactNode;
}) {
  const { canAccess, rolesLoading } = useGovernance();

  if (rolesLoading) {
    return <div className="animate-pulse">Carregando permissões...</div>;
  }

  if (!canAccess(tableName)) {
    return (
      <>
        {fallback || (
          <div className="p-4 bg-yellow-100 border border-yellow-400 rounded">
            <p className="text-yellow-800">
              Você não tem permissão para acessar este conteúdo.
            </p>
          </div>
        )}
      </>
    );
  }

  return <>{children}</>;
}

/**
 * Component para mascarar valores sensíveis
 */
export function MaskedValue({
  value,
  type = "generic",
  fallback = "***",
}: {
  value: string | number | null | undefined;
  type?: "cpf" | "phone" | "email" | "value" | "generic";
  fallback?: string;
}) {
  const governance = useGovernance();

  if (!value) return <span>{fallback}</span>;

  let masked: string | number = String(value);

  switch (type) {
    case "cpf":
      masked = governance.maskCPF(String(value));
      break;
    case "phone":
      masked = governance.maskPhone(String(value));
      break;
    case "email":
      masked = governance.maskEmail(String(value));
      break;
    case "value":
      masked = governance.maskValue(Number(value)) || fallback;
      break;
  }

  return <span>{masked}</span>;
}
