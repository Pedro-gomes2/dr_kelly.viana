-- FASE 1: RLS Security Hardening
-- Objetivo: Restringir acesso baseado em created_by e roles
-- Data: 2026-06-24

-- ============================================================================
-- 1. FUNÇÃO HELPER: Verificar se usuário tem role específica
-- ============================================================================
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- ============================================================================
-- 2. FUNÇÃO HELPER: Verificar se usuário pode acessar cliente
-- ============================================================================
CREATE OR REPLACE FUNCTION public.can_access_client(_user_id uuid, _client_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.clients
    WHERE id = _client_id AND (
      created_by = _user_id
      OR public.is_admin(_user_id)
      OR EXISTS (
        SELECT 1 FROM public.user_roles ur
        WHERE ur.user_id = _user_id AND ur.role IN ('kelly', 'coordenador', 'supervisor')
      )
    )
  )
$$;

-- ============================================================================
-- 3. RIPARAR: Políticas RLS para CLIENTS (principal tabela)
-- ============================================================================

-- DROP todas as políticas antigas
DROP POLICY IF EXISTS "Authenticated select clients" ON public.clients;
DROP POLICY IF EXISTS "Authenticated insert clients" ON public.clients;
DROP POLICY IF EXISTS "Authenticated update clients" ON public.clients;
DROP POLICY IF EXISTS "Authenticated delete clients" ON public.clients;

-- ✅ CORRIGIDO: SELECT apenas clientes que o usuário criou OU é admin/coordenador
CREATE POLICY "users_select_own_clients_strict" ON public.clients
  FOR SELECT TO authenticated
  USING (
    created_by = auth.uid()
    OR public.is_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role IN ('kelly', 'coordenador', 'supervisor', 'comercial')
    )
  );

-- ✅ CORRIGIDO: INSERT apenas o criador e admins
CREATE POLICY "users_insert_own_clients" ON public.clients
  FOR INSERT TO authenticated
  WITH CHECK (created_by = auth.uid() OR public.is_admin(auth.uid()));

-- ✅ CORRIGIDO: UPDATE apenas o criador e admins
CREATE POLICY "users_update_own_clients" ON public.clients
  FOR UPDATE TO authenticated
  USING (
    created_by = auth.uid()
    OR public.is_admin(auth.uid())
  )
  WITH CHECK (
    created_by = auth.uid()
    OR public.is_admin(auth.uid())
  );

-- ✅ CORRIGIDO: DELETE apenas admins
CREATE POLICY "admins_delete_clients" ON public.clients
  FOR DELETE TO authenticated
  USING (public.is_admin(auth.uid()));

-- ============================================================================
-- 4. RIPARAR: Políticas RLS para PROCESSES (processos jurídicos)
-- ============================================================================

DROP POLICY IF EXISTS "Authenticated select processes" ON public.processes;
DROP POLICY IF EXISTS "Authenticated insert processes" ON public.processes;
DROP POLICY IF EXISTS "Authenticated update processes" ON public.processes;
DROP POLICY IF EXISTS "Authenticated delete processes" ON public.processes;

-- ✅ Jurídico + Admin podem ver todos; outros só seus
CREATE POLICY "users_select_own_processes" ON public.processes
  FOR SELECT TO authenticated
  USING (
    created_by = auth.uid()
    OR responsible_id = auth.uid()
    OR public.has_role(auth.uid(), 'juridico')
    OR public.has_role(auth.uid(), 'kelly')
    OR public.is_admin(auth.uid())
  );

CREATE POLICY "users_insert_processes" ON public.processes
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_role(auth.uid(), 'juridico')
    OR public.is_admin(auth.uid())
    OR public.has_role(auth.uid(), 'kelly')
  );

CREATE POLICY "users_update_processes" ON public.processes
  FOR UPDATE TO authenticated
  USING (
    created_by = auth.uid()
    OR responsible_id = auth.uid()
    OR public.is_admin(auth.uid())
  )
  WITH CHECK (
    created_by = auth.uid()
    OR responsible_id = auth.uid()
    OR public.is_admin(auth.uid())
  );

CREATE POLICY "admins_delete_processes" ON public.processes
  FOR DELETE TO authenticated
  USING (public.is_admin(auth.uid()));

-- ============================================================================
-- 5. RIPARAR: Políticas RLS para CONTRACTS (contratos + financeiro)
-- ============================================================================

DROP POLICY IF EXISTS "Authenticated select contracts" ON public.contracts;
DROP POLICY IF EXISTS "Authenticated insert contracts" ON public.contracts;
DROP POLICY IF EXISTS "Authenticated update contracts" ON public.contracts;
DROP POLICY IF EXISTS "Authenticated delete contracts" ON public.contracts;

-- ✅ Financeiro + Comercial + Admin
CREATE POLICY "users_select_contracts" ON public.contracts
  FOR SELECT TO authenticated
  USING (
    created_by = auth.uid()
    OR public.has_role(auth.uid(), 'financeiro')
    OR public.has_role(auth.uid(), 'comercial')
    OR public.has_role(auth.uid(), 'kelly')
    OR public.is_admin(auth.uid())
  );

CREATE POLICY "users_insert_contracts" ON public.contracts
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_role(auth.uid(), 'financeiro')
    OR public.has_role(auth.uid(), 'comercial')
    OR public.is_admin(auth.uid())
  );

CREATE POLICY "users_update_contracts" ON public.contracts
  FOR UPDATE TO authenticated
  USING (
    created_by = auth.uid()
    OR public.has_role(auth.uid(), 'financeiro')
    OR public.is_admin(auth.uid())
  )
  WITH CHECK (
    created_by = auth.uid()
    OR public.has_role(auth.uid(), 'financeiro')
    OR public.is_admin(auth.uid())
  );

CREATE POLICY "admins_delete_contracts" ON public.contracts
  FOR DELETE TO authenticated
  USING (public.is_admin(auth.uid()));

-- ============================================================================
-- 6. RIPARAR: Políticas RLS para INSTALLMENTS (parcelas financeiras)
-- ============================================================================

DROP POLICY IF EXISTS "Authenticated select installments" ON public.installments;
DROP POLICY IF EXISTS "Authenticated insert installments" ON public.installments;
DROP POLICY IF EXISTS "Authenticated update installments" ON public.installments;
DROP POLICY IF EXISTS "Authenticated delete installments" ON public.installments;

-- ✅ Apenas financeiro + admin
CREATE POLICY "financeiro_select_installments" ON public.installments
  FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'financeiro')
    OR public.has_role(auth.uid(), 'kelly')
    OR public.is_admin(auth.uid())
  );

CREATE POLICY "financeiro_insert_installments" ON public.installments
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_role(auth.uid(), 'financeiro')
    OR public.is_admin(auth.uid())
  );

CREATE POLICY "financeiro_update_installments" ON public.installments
  FOR UPDATE TO authenticated
  USING (
    public.has_role(auth.uid(), 'financeiro')
    OR public.is_admin(auth.uid())
  )
  WITH CHECK (
    public.has_role(auth.uid(), 'financeiro')
    OR public.is_admin(auth.uid())
  );

CREATE POLICY "admins_delete_installments" ON public.installments
  FOR DELETE TO authenticated
  USING (public.is_admin(auth.uid()));

-- ============================================================================
-- 7. RIPARAR: Políticas RLS para LEADS (CRM comercial)
-- ============================================================================

DROP POLICY IF EXISTS "Authenticated select leads" ON public.leads;
DROP POLICY IF EXISTS "Authenticated insert leads" ON public.leads;
DROP POLICY IF EXISTS "Authenticated update leads" ON public.leads;
DROP POLICY IF EXISTS "Authenticated delete leads" ON public.leads;

-- ✅ Comercial + Admin + assigned_to
CREATE POLICY "users_select_leads" ON public.leads
  FOR SELECT TO authenticated
  USING (
    created_by = auth.uid()
    OR assigned_to = auth.uid()
    OR public.has_role(auth.uid(), 'comercial')
    OR public.has_role(auth.uid(), 'kelly')
    OR public.is_admin(auth.uid())
  );

CREATE POLICY "comercial_insert_leads" ON public.leads
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_role(auth.uid(), 'comercial')
    OR public.is_admin(auth.uid())
  );

CREATE POLICY "users_update_leads" ON public.leads
  FOR UPDATE TO authenticated
  USING (
    assigned_to = auth.uid()
    OR created_by = auth.uid()
    OR public.is_admin(auth.uid())
  )
  WITH CHECK (
    assigned_to = auth.uid()
    OR created_by = auth.uid()
    OR public.is_admin(auth.uid())
  );

CREATE POLICY "admins_delete_leads" ON public.leads
  FOR DELETE TO authenticated
  USING (public.is_admin(auth.uid()));

-- ============================================================================
-- 8. RIPARAR: Políticas RLS para TASKS (tarefas)
-- ============================================================================

DROP POLICY IF EXISTS "Authenticated select tasks" ON public.tasks;
DROP POLICY IF EXISTS "Authenticated insert tasks" ON public.tasks;
DROP POLICY IF EXISTS "Authenticated update tasks" ON public.tasks;
DROP POLICY IF EXISTS "Authenticated delete tasks" ON public.tasks;

-- ✅ Assigned_to + created_by + admin
CREATE POLICY "users_select_tasks" ON public.tasks
  FOR SELECT TO authenticated
  USING (
    assigned_to = auth.uid()
    OR created_by = auth.uid()
    OR public.is_admin(auth.uid())
  );

CREATE POLICY "users_insert_tasks" ON public.tasks
  FOR INSERT TO authenticated
  WITH CHECK (created_by = auth.uid() OR public.is_admin(auth.uid()));

CREATE POLICY "users_update_tasks" ON public.tasks
  FOR UPDATE TO authenticated
  USING (
    assigned_to = auth.uid()
    OR created_by = auth.uid()
    OR public.is_admin(auth.uid())
  )
  WITH CHECK (
    assigned_to = auth.uid()
    OR created_by = auth.uid()
    OR public.is_admin(auth.uid())
  );

CREATE POLICY "admins_delete_tasks" ON public.tasks
  FOR DELETE TO authenticated
  USING (public.is_admin(auth.uid()));

-- ============================================================================
-- 9. RIPARAR: Políticas RLS para EVENTS (agenda)
-- ============================================================================

DROP POLICY IF EXISTS "Authenticated select events" ON public.events;
DROP POLICY IF EXISTS "Authenticated insert events" ON public.events;
DROP POLICY IF EXISTS "Authenticated update events" ON public.events;
DROP POLICY IF EXISTS "Authenticated delete events" ON public.events;

-- ✅ Owner + staff + admin
CREATE POLICY "users_select_events" ON public.events
  FOR SELECT TO authenticated
  USING (
    owner_id = auth.uid()
    OR public.is_staff(auth.uid())
    OR public.is_admin(auth.uid())
  );

CREATE POLICY "users_insert_events" ON public.events
  FOR INSERT TO authenticated
  WITH CHECK (public.is_staff(auth.uid()) OR public.is_admin(auth.uid()));

CREATE POLICY "users_update_events" ON public.events
  FOR UPDATE TO authenticated
  USING (
    owner_id = auth.uid()
    OR created_by = auth.uid()
    OR public.is_admin(auth.uid())
  )
  WITH CHECK (
    owner_id = auth.uid()
    OR created_by = auth.uid()
    OR public.is_admin(auth.uid())
  );

CREATE POLICY "admins_delete_events" ON public.events
  FOR DELETE TO authenticated
  USING (public.is_admin(auth.uid()));

-- ============================================================================
-- 10. RIPARAR: Políticas RLS para DOCUMENTS (documentos sigilosos)
-- ============================================================================

DROP POLICY IF EXISTS "Authenticated select documents" ON public.documents;
DROP POLICY IF EXISTS "Authenticated insert documents" ON public.documents;
DROP POLICY IF EXISTS "Authenticated update documents" ON public.documents;
DROP POLICY IF EXISTS "Authenticated delete documents" ON public.documents;

-- ✅ Jurídico + Financeiro + Client owner + Admin
CREATE POLICY "users_select_documents" ON public.documents
  FOR SELECT TO authenticated
  USING (
    created_by = auth.uid()
    OR public.has_role(auth.uid(), 'juridico')
    OR public.has_role(auth.uid(), 'financeiro')
    OR public.has_role(auth.uid(), 'kelly')
    OR public.is_admin(auth.uid())
  );

CREATE POLICY "users_insert_documents" ON public.documents
  FOR INSERT TO authenticated
  WITH CHECK (created_by = auth.uid() OR public.is_admin(auth.uid()));

CREATE POLICY "users_update_documents" ON public.documents
  FOR UPDATE TO authenticated
  USING (
    created_by = auth.uid()
    OR public.is_admin(auth.uid())
  )
  WITH CHECK (
    created_by = auth.uid()
    OR public.is_admin(auth.uid())
  );

CREATE POLICY "admins_delete_documents" ON public.documents
  FOR DELETE TO authenticated
  USING (public.is_admin(auth.uid()));

-- ============================================================================
-- 11. RIPARAR: Políticas RLS para WHATSAPP_MESSAGES
-- ============================================================================

DROP POLICY IF EXISTS "Authenticated select whatsapp_messages" ON public.whatsapp_messages;
DROP POLICY IF EXISTS "Authenticated insert whatsapp_messages" ON public.whatsapp_messages;

-- ✅ Comercial + Financeiro + Juridico + Admin
CREATE POLICY "staff_select_messages" ON public.whatsapp_messages
  FOR SELECT TO authenticated
  USING (
    public.is_staff(auth.uid())
    OR public.is_admin(auth.uid())
  );

CREATE POLICY "system_insert_messages" ON public.whatsapp_messages
  FOR INSERT TO authenticated, service_role
  WITH CHECK (true);

-- ============================================================================
-- TESTE: Validar que políticas foram aplicadas
-- ============================================================================
-- SELECT pg_policies.* FROM pg_policies WHERE schemaname = 'public' ORDER BY tablename;
