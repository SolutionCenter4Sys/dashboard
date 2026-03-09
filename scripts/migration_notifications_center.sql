-- Notification Center (persistent + multi-project)
-- Run this script in Supabase SQL editor.

CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    dedupe_key TEXT NOT NULL UNIQUE,
    project_id UUID NOT NULL REFERENCES public.projetos(id) ON DELETE CASCADE,
    bug_id UUID NULL REFERENCES public.falhas(id) ON DELETE SET NULL,
    type TEXT NOT NULL CHECK (type IN ('BUG', 'ATRASO', 'SISTEMA')),
    severity TEXT NOT NULL DEFAULT 'INFO' CHECK (severity IN ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFO')),
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    source_tab TEXT NOT NULL DEFAULT 'system' CHECK (source_tab IN ('bugs', 'execution', 'dashboard', 'planning', 'system')),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    read BOOLEAN NOT NULL DEFAULT FALSE,
    dismissed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_notifications_project_id ON public.notifications(project_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON public.notifications(read, dismissed);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON public.notifications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_type ON public.notifications(type);

CREATE OR REPLACE FUNCTION public.update_notifications_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_update_notifications_updated_at ON public.notifications;
CREATE TRIGGER trg_update_notifications_updated_at
BEFORE UPDATE ON public.notifications
FOR EACH ROW EXECUTE FUNCTION public.update_notifications_updated_at();

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- RLS helper with fallback for environments without user_project_access.
CREATE OR REPLACE FUNCTION public.notification_has_project_access(
  p_project_id UUID,
  p_require_admin BOOLEAN DEFAULT FALSE
)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
AS $$
DECLARE
  has_access_table BOOLEAN;
  has_role_column BOOLEAN;
  result_value BOOLEAN;
BEGIN
  -- No session user => deny.
  IF auth.uid() IS NULL THEN
    RETURN FALSE;
  END IF;

  SELECT to_regclass('public.user_project_access') IS NOT NULL INTO has_access_table;

  -- Fallback permissive when access table is absent in this environment.
  IF NOT has_access_table THEN
    RETURN TRUE;
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'user_project_access'
      AND column_name = 'role'
  ) INTO has_role_column;

  IF p_require_admin AND has_role_column THEN
    EXECUTE
      'SELECT EXISTS (
         SELECT 1
         FROM public.user_project_access upa
         WHERE upa.user_id = auth.uid()
           AND upa.project_id = $1
           AND upa.role = ''Admin''
       )'
    INTO result_value
    USING p_project_id;
    RETURN COALESCE(result_value, FALSE);
  END IF;

  EXECUTE
    'SELECT EXISTS (
       SELECT 1
       FROM public.user_project_access upa
       WHERE upa.user_id = auth.uid()
         AND upa.project_id = $1
     )'
  INTO result_value
  USING p_project_id;

  RETURN COALESCE(result_value, FALSE);
EXCEPTION
  WHEN undefined_table THEN
    RETURN TRUE;
END;
$$;

DROP POLICY IF EXISTS "Users can view notifications of their projects" ON public.notifications;
CREATE POLICY "Users can view notifications of their projects"
ON public.notifications FOR SELECT
USING (public.notification_has_project_access(notifications.project_id, FALSE));

DROP POLICY IF EXISTS "Users can insert notifications of their projects" ON public.notifications;
CREATE POLICY "Users can insert notifications of their projects"
ON public.notifications FOR INSERT
WITH CHECK (public.notification_has_project_access(notifications.project_id, FALSE));

DROP POLICY IF EXISTS "Users can update notifications of their projects" ON public.notifications;
CREATE POLICY "Users can update notifications of their projects"
ON public.notifications FOR UPDATE
USING (public.notification_has_project_access(notifications.project_id, FALSE))
WITH CHECK (public.notification_has_project_access(notifications.project_id, FALSE));

DROP POLICY IF EXISTS "Only Admin can delete notifications" ON public.notifications;
CREATE POLICY "Only Admin can delete notifications"
ON public.notifications FOR DELETE
USING (public.notification_has_project_access(notifications.project_id, TRUE));

-- Auto-create / refresh notification when a high-severity bug is saved.
CREATE OR REPLACE FUNCTION public.notify_high_critical_bug()
RETURNS TRIGGER AS $$
DECLARE
    v_severity TEXT;
BEGIN
    IF NEW.severidade NOT IN ('Crítico', 'Alto') THEN
        RETURN NEW;
    END IF;

    v_severity := CASE
        WHEN NEW.severidade = 'Crítico' THEN 'CRITICAL'
        ELSE 'HIGH'
    END;

    INSERT INTO public.notifications (
        dedupe_key,
        project_id,
        bug_id,
        type,
        severity,
        title,
        message,
        source_tab,
        metadata,
        read,
        dismissed
    )
    VALUES (
        'BUG:' || NEW.id::text,
        NEW.projeto_id,
        NEW.id,
        'BUG',
        v_severity,
        CASE WHEN NEW.severidade = 'Crítico' THEN 'Bug Crítico registrado' ELSE 'Bug Alto registrado' END,
        COALESCE(NEW.issue_key, 'BUG') || ' salvo com severidade ' || NEW.severidade || '.',
        'bugs',
        jsonb_build_object(
            'issue_key', NEW.issue_key,
            'status', NEW.status,
            'suite_id', NEW.suite_id
        ),
        FALSE,
        FALSE
    )
    ON CONFLICT (dedupe_key)
    DO UPDATE SET
        project_id = EXCLUDED.project_id,
        bug_id = EXCLUDED.bug_id,
        severity = EXCLUDED.severity,
        title = EXCLUDED.title,
        message = EXCLUDED.message,
        source_tab = EXCLUDED.source_tab,
        metadata = EXCLUDED.metadata,
        read = FALSE,
        dismissed = FALSE,
        updated_at = timezone('utc'::text, now());

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_notify_high_critical_bug ON public.falhas;
CREATE TRIGGER trg_notify_high_critical_bug
AFTER INSERT OR UPDATE OF severidade, status, issue_key, suite_id ON public.falhas
FOR EACH ROW EXECUTE FUNCTION public.notify_high_critical_bug();
