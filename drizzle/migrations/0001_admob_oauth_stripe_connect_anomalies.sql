CREATE TABLE public.integration_tokens (
  provider text PRIMARY KEY,
  access_token text,
  refresh_token text,
  expires_at timestamptz,
  account_id text,
  connected_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.integration_tokens TO service_role;
ALTER TABLE public.integration_tokens ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.oauth_states (
  state text PRIMARY KEY,
  user_id uuid NOT NULL,
  return_to text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.oauth_states TO service_role;
ALTER TABLE public.oauth_states ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.payout_settings (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  auto_enabled boolean NOT NULL DEFAULT false,
  min_amount numeric NOT NULL DEFAULT 1,
  max_auto_amount numeric NOT NULL DEFAULT 20,
  currency text NOT NULL DEFAULT 'usd',
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.payout_settings (id) VALUES (1);
GRANT SELECT, UPDATE ON public.payout_settings TO authenticated;
GRANT ALL ON public.payout_settings TO service_role;
ALTER TABLE public.payout_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in read payout settings" ON public.payout_settings FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins update payout settings" ON public.payout_settings FOR UPDATE TO authenticated
  USING ((select app_private.has_role((select auth.uid()), 'admin'::app_role)))
  WITH CHECK ((select app_private.has_role((select auth.uid()), 'admin'::app_role)));

CREATE TABLE public.stripe_accounts (
  user_id uuid PRIMARY KEY,
  stripe_account_id text NOT NULL,
  payouts_enabled boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.stripe_accounts TO authenticated;
GRANT ALL ON public.stripe_accounts TO service_role;
ALTER TABLE public.stripe_accounts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own or admin read stripe account" ON public.stripe_accounts FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select app_private.has_role((select auth.uid()), 'admin'::app_role)));

ALTER TABLE public.payouts ADD COLUMN stripe_transfer_id text, ADD COLUMN failure_reason text;
ALTER TABLE public.payouts REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.payouts;

CREATE TABLE public.reward_anomaly_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by uuid NOT NULL,
  record_count integer NOT NULL DEFAULT 0,
  summary text,
  findings jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX reward_anomaly_reports_created_idx ON public.reward_anomaly_reports (created_at DESC);
GRANT SELECT ON public.reward_anomaly_reports TO authenticated;
GRANT ALL ON public.reward_anomaly_reports TO service_role;
ALTER TABLE public.reward_anomaly_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read anomaly reports" ON public.reward_anomaly_reports FOR SELECT TO authenticated
  USING ((select app_private.has_role((select auth.uid()), 'admin'::app_role)));