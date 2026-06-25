-- Migração: Criar tarefas automáticas para audiências e perícias
-- Objetivo: Quando um evento (audiência ou perícia) é criado, gerar automaticamente
--           tarefas preparatórias (30d, 15d, 7d, 3d, 1d antes do evento)
-- Data: 2026-06-25

-- ============================================================================
-- Função para calcular tarefas automáticas (VERSÃO SIMPLIFICADA)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.auto_create_event_tasks()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_due_date timestamp with time zone;
  v_title text;
  v_description text;
  v_sla_hours integer;
  v_days_before integer;
BEGIN
  -- Somente processar audiências e perícias
  IF NEW.event_type NOT IN ('audiencia', 'pericia') THEN
    RETURN NEW;
  END IF;

  -- Criar 5 tarefas preparatórias: 30d, 15d, 7d, 3d, 1d antes
  FOR v_days_before IN SELECT unnest(ARRAY[30, 15, 7, 3, 1]) LOOP
    -- Calcular data de vencimento
    v_due_date := (NEW.starts_at::date - (v_days_before || ' days')::interval)::timestamp with time zone;

    -- Determinar título e descrição baseado no tipo de evento
    IF NEW.event_type = 'audiencia' THEN
      CASE v_days_before
        WHEN 30 THEN
          v_title := 'Revisar processo';
          v_description := 'Revisar processo, jurisprudência e estratégia para a audiência';
        WHEN 15 THEN
          v_title := 'Solicitar documentos';
          v_description := 'Solicitar autos ao tribunal e verificar andamento';
        WHEN 7 THEN
          v_title := 'Conferir documentação';
          v_description := 'Conferir documentos e contatar cliente';
        WHEN 3 THEN
          v_title := 'Confirmar presença';
          v_description := 'Confirmar presença do cliente';
        WHEN 1 THEN
          v_title := 'Revisão final';
          v_description := 'Revisão final de estratégia';
      END CASE;
    ELSE -- pericia
      CASE v_days_before
        WHEN 30 THEN
          v_title := 'Solicitar exames/laudos';
          v_description := 'Solicitar exames necessários para a perícia';
        WHEN 15 THEN
          v_title := 'Acompanhar laudos';
          v_description := 'Acompanhar solicitação de laudos';
        WHEN 7 THEN
          v_title := 'Orientar cliente';
          v_description := 'Orientar cliente e preparar documentação';
        WHEN 3 THEN
          v_title := 'Confirmar comparecimento';
          v_description := 'Confirmar comparecimento do cliente';
        WHEN 1 THEN
          v_title := 'Revisão final perícia';
          v_description := 'Revisão final da perícia';
      END CASE;
    END IF;

    -- Determinar SLA hours
    v_sla_hours := CASE v_days_before
      WHEN 30 THEN 8
      WHEN 15 THEN 8
      WHEN 7 THEN 6
      WHEN 3 THEN 4
      WHEN 1 THEN 2
      ELSE 8
    END;

    -- Inserir tarefa (apenas com colunas que existem)
    BEGIN
      INSERT INTO public.tasks (
        title,
        description,
        status,
        priority,
        due_at,
        client_id,
        process_id,
        sla_hours
      ) VALUES (
        v_title,
        v_description,
        'todo'::task_status,
        'media'::task_priority,
        v_due_date,
        NEW.client_id,
        NEW.process_id,
        v_sla_hours
      );
    EXCEPTION WHEN OTHERS THEN
      -- Silenciosamente ignora erros (ex: client_id inválido)
      NULL;
    END;
  END LOOP;

  RETURN NEW;
END $$;

-- ============================================================================
-- Criar trigger
-- ============================================================================

DROP TRIGGER IF EXISTS tg_auto_event_tasks ON public.events;

CREATE TRIGGER tg_auto_event_tasks
  AFTER INSERT ON public.events
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_create_event_tasks();

-- ============================================================================
-- Comentários
-- ============================================================================

COMMENT ON FUNCTION public.auto_create_event_tasks IS
  'Cria tarefas preparatórias automáticas quando uma audiência ou perícia é criada';
