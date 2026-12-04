ALTER TABLE public.payouts ADD COLUMN action_by uuid;
CREATE TABLE public.payout_audit_logs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), actor_id uuid, subject_user_id uuid, payout_id uuid,
 action text NOT NULL, before_data jsonb NOT NULL DEFAULT '{}'::jsonb, after_data jsonb NOT NULL DEFAULT '{}'::jsonb,
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.payout_audit_logs TO authenticated;
GRANT ALL ON public.payout_audit_logs TO service_role;
ALTER TABLE public.payout_audit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read payout audit" ON public.payout_audit_logs FOR SELECT TO authenticated USING ((select app_private.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE INDEX payout_audit_created_idx ON public.payout_audit_logs (created_at DESC);
CREATE INDEX payout_audit_actor_idx ON public.payout_audit_logs (actor_id, created_at DESC);
CREATE INDEX payout_audit_subject_idx ON public.payout_audit_logs (subject_user_id, created_at DESC);
CREATE INDEX payout_audit_payout_idx ON public.payout_audit_logs (payout_id, created_at DESC);
CREATE TABLE public.payout_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, payout_id uuid,
 event_name text NOT NULL, metadata jsonb NOT NULL DEFAULT '{}'::jsonb, created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.payout_events TO authenticated;
GRANT ALL ON public.payout_events TO service_role;
ALTER TABLE public.payout_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read payout events" ON public.payout_events FOR SELECT TO authenticated USING ((select app_private.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE INDEX payout_events_user_idx ON public.payout_events (user_id, created_at DESC);
CREATE INDEX payout_events_created_idx ON public.payout_events (created_at DESC);
CREATE INDEX payout_events_payout_idx ON public.payout_events (payout_id, created_at DESC);
CREATE FUNCTION public.capture_payout_activity() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE actor uuid; action_name text; previous jsonb := '{}'::jsonb; current_data jsonb; event_label text;
BEGIN
 IF TG_TABLE_NAME = 'payout_settings' THEN
  previous := jsonb_build_object('auto_enabled', OLD.auto_enabled, 'min_amount', OLD.min_amount, 'max_auto_amount', OLD.max_auto_amount, 'currency', OLD.currency);
  current_data := jsonb_build_object('auto_enabled', NEW.auto_enabled, 'min_amount', NEW.min_amount, 'max_auto_amount', NEW.max_auto_amount, 'currency', NEW.currency);
  IF previous IS DISTINCT FROM current_data THEN
   INSERT INTO public.payout_audit_logs(actor_id, action, before_data, after_data) VALUES(auth.uid(), 'settings_updated', previous, current_data);
  END IF;
 ELSIF TG_TABLE_NAME = 'stripe_accounts' THEN
  IF TG_OP = 'INSERT' THEN event_label := 'stripe_account_linked';
  ELSIF NEW.payouts_enabled AND NOT OLD.payouts_enabled THEN event_label := 'stripe_account_ready'; END IF;
  IF event_label IS NOT NULL THEN
   INSERT INTO public.payout_events(user_id, event_name, metadata) VALUES(NEW.user_id, event_label, jsonb_build_object('payouts_enabled', NEW.payouts_enabled));
  END IF;
 ELSE
  actor := auth.uid();
  IF actor IS NULL AND (TG_OP = 'INSERT' OR NEW.action_by IS DISTINCT FROM OLD.action_by OR NEW.status IS DISTINCT FROM OLD.status) THEN actor := NEW.action_by; END IF;
  current_data := jsonb_build_object('status', NEW.status, 'amount', NEW.amount, 'method', NEW.method);
  IF TG_OP = 'INSERT' THEN event_label := 'payout_requested';
  ELSIF NEW.status IS DISTINCT FROM OLD.status THEN
   previous := jsonb_build_object('status', OLD.status, 'amount', OLD.amount, 'method', OLD.method);
   event_label := CASE NEW.status WHEN 'processing' THEN 'transfer_started' WHEN 'paid' THEN 'transfer_succeeded' WHEN 'failed' THEN 'transfer_failed' WHEN 'rejected' THEN 'payout_rejected' ELSE 'payout_status_changed' END;
   INSERT INTO public.payout_audit_logs(actor_id, subject_user_id, payout_id, action, before_data, after_data)
   VALUES(actor, NEW.user_id, NEW.id, event_label, previous, current_data);
  END IF;
  IF event_label IS NOT NULL THEN
   INSERT INTO public.payout_events(user_id, payout_id, event_name, metadata) VALUES(NEW.user_id, NEW.id, event_label, current_data);
  END IF;
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.capture_payout_activity() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER payout_settings_audit AFTER UPDATE ON public.payout_settings FOR EACH ROW EXECUTE FUNCTION public.capture_payout_activity();
CREATE TRIGGER payout_activity AFTER INSERT OR UPDATE ON public.payouts FOR EACH ROW EXECUTE FUNCTION public.capture_payout_activity();
CREATE TRIGGER stripe_account_activity AFTER INSERT OR UPDATE ON public.stripe_accounts FOR EACH ROW EXECUTE FUNCTION public.capture_payout_activity();