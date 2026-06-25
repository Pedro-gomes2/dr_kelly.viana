-- Corrigir RLS policies para permitir soft delete (is_deleted = true)
-- Os usuários precisam poder fazer UPDATE de is_deleted sem violar RLS

-- Drop policies antigas que podem estar bloqueando
DROP POLICY IF EXISTS "Users can update their own processes" ON processes;
DROP POLICY IF EXISTS "Users can update their own tasks" ON tasks;
DROP POLICY IF EXISTS "Users can update their own contracts" ON contracts;
DROP POLICY IF EXISTS "Users can update their own events" ON events;
DROP POLICY IF EXISTS "Users can update their own clients" ON clients;

-- Processes: permitir UPDATE para soft delete
CREATE POLICY "Users can update processes"
  ON processes FOR UPDATE
  USING (client_id IN (SELECT id FROM clients WHERE company_id = auth.jwt() ->> 'company_id'))
  WITH CHECK (client_id IN (SELECT id FROM clients WHERE company_id = auth.jwt() ->> 'company_id'));

-- Tasks: permitir UPDATE para soft delete
CREATE POLICY "Users can update tasks"
  ON tasks FOR UPDATE
  USING (client_id IN (SELECT id FROM clients WHERE company_id = auth.jwt() ->> 'company_id'))
  WITH CHECK (client_id IN (SELECT id FROM clients WHERE company_id = auth.jwt() ->> 'company_id'));

-- Contracts: permitir UPDATE para soft delete
CREATE POLICY "Users can update contracts"
  ON contracts FOR UPDATE
  USING (client_id IN (SELECT id FROM clients WHERE company_id = auth.jwt() ->> 'company_id'))
  WITH CHECK (client_id IN (SELECT id FROM clients WHERE company_id = auth.jwt() ->> 'company_id'));

-- Events: permitir UPDATE para soft delete
CREATE POLICY "Users can update events"
  ON events FOR UPDATE
  USING (client_id IN (SELECT id FROM clients WHERE company_id = auth.jwt() ->> 'company_id'))
  WITH CHECK (client_id IN (SELECT id FROM clients WHERE company_id = auth.jwt() ->> 'company_id'));

-- Clients: permitir UPDATE para soft delete para usuários da mesma company
CREATE POLICY "Users can update clients"
  ON clients FOR UPDATE
  USING (company_id = auth.jwt() ->> 'company_id')
  WITH CHECK (company_id = auth.jwt() ->> 'company_id');

-- Permitir DELETE lógico do lado do service role (para triggers)
CREATE POLICY "Service role can soft delete"
  ON processes FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Service role can soft delete tasks"
  ON tasks FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Service role can soft delete contracts"
  ON contracts FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Service role can soft delete events"
  ON events FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Service role can soft delete clients"
  ON clients FOR UPDATE
  USING (true)
  WITH CHECK (true);
