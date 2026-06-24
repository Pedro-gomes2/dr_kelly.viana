// Página de Governança e Permissões (FASE 2)
import { createFileRoute } from "@tanstack/react-router";
import { useAuth } from "@/hooks/use-auth";
import { useGovernance } from "@/hooks/use-governance";
import { RolePermissionManager } from "@/components/governance/RolePermissionManager";
import { AuditLogTab } from "@/components/AuditLogTab";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, Lock, Eye, Users } from "lucide-react";

function GovernanceContent() {
  const { user } = useAuth();
  const { isAdmin } = useGovernance();

  if (!isAdmin) {
    return (
      <div className="container mx-auto py-8 px-4">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Apenas administradores podem acessar esta página.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4 space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-4xl font-bold">Governança e Permissões</h1>
        <p className="text-lg text-slate-600 mt-2">
          Gerencie roles, permissões e acesso de usuários ao sistema
        </p>
      </div>

      {/* Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Users className="w-4 h-4" />
              Roles do Sistema
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">9</p>
            <p className="text-xs text-slate-600 mt-1">
              Kelly, Comercial, Financeiro, Jurídico, etc.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Eye className="w-4 h-4" />
              Tabelas Monitoradas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">12</p>
            <p className="text-xs text-slate-600 mt-1">
              Clientes, Leads, Processos, Contratos, etc.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Lock className="w-4 h-4" />
              Permissões Ativas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">60+</p>
            <p className="text-xs text-slate-600 mt-1">
              Granulares (tabela, coluna, linha, dados)
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="permissions" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="permissions">Permissões</TabsTrigger>
          <TabsTrigger value="roles">Roles</TabsTrigger>
          <TabsTrigger value="audit">Auditoria</TabsTrigger>
        </TabsList>

        {/* Permissions Tab */}
        <TabsContent value="permissions" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Gerenciar Permissões</CardTitle>
              <CardDescription>
                Edite ou delete permissões de roles. As mudanças são aplicadas
                imediatamente.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <RolePermissionManager />
            </CardContent>
          </Card>
        </TabsContent>

        {/* Roles Tab */}
        <TabsContent value="roles" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Visão Geral de Roles</CardTitle>
              <CardDescription>
                Estrutura de roles e responsabilidades
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Kelly */}
                <Card className="border-2 border-amber-200 bg-amber-50">
                  <CardHeader>
                    <CardTitle className="text-lg">Dra. Kelly</CardTitle>
                    <CardDescription>Proprietária</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <p className="text-sm">
                      ✅ Acesso total ao sistema
                    </p>
                    <p className="text-sm">
                      ✅ Gerencia roles e permissões
                    </p>
                    <p className="text-sm">
                      ✅ Vê audit log completo
                    </p>
                  </CardContent>
                </Card>

                {/* Comercial */}
                <Card className="border-2 border-blue-200 bg-blue-50">
                  <CardHeader>
                    <CardTitle className="text-lg">Comercial</CardTitle>
                    <CardDescription>
                      Gestão de leads e clientes
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <p className="text-sm">
                      ✅ Vê clientes e leads
                    </p>
                    <p className="text-sm">
                      ✅ Cria e edita propostas
                    </p>
                    <p className="text-sm text-red-600">
                      ❌ Não vê dados financeiros
                    </p>
                  </CardContent>
                </Card>

                {/* Financeiro */}
                <Card className="border-2 border-green-200 bg-green-50">
                  <CardHeader>
                    <CardTitle className="text-lg">Financeiro</CardTitle>
                    <CardDescription>
                      Gestão de contratos e parcelas
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <p className="text-sm">
                      ✅ Vê contratos e parcelas
                    </p>
                    <p className="text-sm">
                      ✅ Emite cobranças
                    </p>
                    <p className="text-sm text-red-600">
                      ❌ Não vê processos jurídicos
                    </p>
                  </CardContent>
                </Card>

                {/* Jurídico */}
                <Card className="border-2 border-purple-200 bg-purple-50">
                  <CardHeader>
                    <CardTitle className="text-lg">Jurídico</CardTitle>
                    <CardDescription>
                      Gestão de processos
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <p className="text-sm">
                      ✅ Vê processos e documentos
                    </p>
                    <p className="text-sm">
                      ✅ Cria e edita peças
                    </p>
                    <p className="text-sm text-red-600">
                      ❌ Não vê valores financeiros
                    </p>
                  </CardContent>
                </Card>
              </div>

              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Cada role tem permissões específicas e granulares. Edite as
                  permissões na aba "Permissões" para fazer mudanças.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Audit Tab */}
        <TabsContent value="audit" className="space-y-4">
          <AuditLogTab />
        </TabsContent>
      </Tabs>

      {/* Documentation */}
      <Card className="bg-slate-50 border-slate-200">
        <CardHeader>
          <CardTitle className="text-sm">📚 Documentação</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p>
            <strong>Role Permissions:</strong> Definem quem pode fazer o quê em
            cada tabela (select, insert, update, delete)
          </p>
          <p>
            <strong>Scope:</strong> Pode ser granular (tabela inteira, colunas
            específicas, linhas, dados)
          </p>
          <p>
            <strong>Auditoria:</strong> Todos os acessos a dados sensíveis são
            registrados
          </p>
          <p>
            <strong>RLS (Row Level Security):</strong> Aplicado automaticamente
            baseado em roles
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export const Route = createFileRoute("/_authenticated/governanca")({
  component: GovernanceContent,
});
