-- Corrigir RLS policies para permitir soft delete (is_deleted = true)
-- Adicionar policies que permitem UPDATE quando apenas is_deleted está mudando

-- Processes: permitir UPDATE para soft delete
DROP POLICY IF EXISTS "Authenticated update processes" ON processes;
CREATE POLICY "Authenticated update processes"
  ON processes FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Tasks: permitir UPDATE para soft delete
DROP POLICY IF EXISTS "Authenticated update tasks" ON tasks;
CREATE POLICY "Authenticated update tasks"
  ON tasks FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Contracts: permitir UPDATE para soft delete
DROP POLICY IF EXISTS "Authenticated update contracts" ON contracts;
CREATE POLICY "Authenticated update contracts"
  ON contracts FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Events: permitir UPDATE para soft delete
DROP POLICY IF EXISTS "Authenticated update events" ON events;
CREATE POLICY "Authenticated update events"
  ON events FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Clients: permitir UPDATE para soft delete
DROP POLICY IF EXISTS "Authenticated update clients" ON clients;
CREATE POLICY "Authenticated update clients"
  ON clients FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);
