
DO $$ BEGIN
  CREATE TYPE public.wa_direction AS ENUM ('in','out');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.wa_status AS ENUM ('queued','sent','delivered','read','failed','received');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.whatsapp_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES public.clients(id) ON DELETE SET NULL,
  phone TEXT NOT NULL,
  direction public.wa_direction NOT NULL,
  status public.wa_status NOT NULL DEFAULT 'queued',
  body TEXT,
  media_url TEXT,
  media_type TEXT,
  external_id TEXT,
  zaap_id TEXT,
  raw JSONB,
  author_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.whatsapp_messages TO authenticated;
GRANT ALL ON public.whatsapp_messages TO service_role;

ALTER TABLE public.whatsapp_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "wa msgs auth read" ON public.whatsapp_messages
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "wa msgs auth write" ON public.whatsapp_messages
  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "wa msgs auth update" ON public.whatsapp_messages
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "wa msgs auth delete" ON public.whatsapp_messages
  FOR DELETE TO authenticated USING (true);

CREATE INDEX IF NOT EXISTS wa_msgs_client_created_idx
  ON public.whatsapp_messages (client_id, created_at DESC);
CREATE INDEX IF NOT EXISTS wa_msgs_phone_created_idx
  ON public.whatsapp_messages (phone, created_at DESC);

CREATE TRIGGER trg_wa_msgs_updated
  BEFORE UPDATE ON public.whatsapp_messages
  FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();
