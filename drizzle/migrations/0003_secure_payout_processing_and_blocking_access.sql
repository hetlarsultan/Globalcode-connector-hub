DROP POLICY "Roles viewable by authenticated" ON public.user_roles;
DROP POLICY "Admins manage roles" ON public.user_roles;
CREATE POLICY "Own or admin role read" ON public.user_roles FOR SELECT TO authenticated USING (user_id = (select auth.uid()) OR (select app_private.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins insert roles" ON public.user_roles FOR INSERT TO authenticated WITH CHECK ((select app_private.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins update roles" ON public.user_roles FOR UPDATE TO authenticated USING ((select app_private.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select app_private.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins delete roles" ON public.user_roles FOR DELETE TO authenticated USING ((select app_private.has_role((select auth.uid()), 'admin')));
CREATE FUNCTION public.get_member_badges(p_ids uuid[]) RETURNS TABLE(user_id uuid, badge text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT p.id, CASE WHEN bool_or(r.role='admin') THEN 'admin' WHEN bool_or(r.role='moderator') THEN 'moderator' WHEN bool_or(r.role='visitor') THEN 'visitor' ELSE 'member' END
 FROM public.profiles p LEFT JOIN public.user_roles r ON r.user_id=p.id
 WHERE auth.uid() IS NOT NULL AND p.id=ANY(p_ids[1:200]) GROUP BY p.id;
$$;
REVOKE ALL ON FUNCTION public.get_member_badges(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_member_badges(uuid[]) TO authenticated, service_role;
DROP POLICY "Messages viewable by authenticated" ON public.messages;
CREATE POLICY "Read messages in accessible rooms" ON public.messages FOR SELECT TO authenticated USING (room_id IN (SELECT id FROM public.rooms));
DROP POLICY "Signed-in read payout settings" ON public.payout_settings;
CREATE POLICY "Admins read payout settings" ON public.payout_settings FOR SELECT TO authenticated USING ((select app_private.has_role((select auth.uid()), 'admin')));
CREATE OR REPLACE FUNCTION public.request_payout(p_amount numeric, p_method text, p_account_details text) RETURNS TABLE(payout_id uuid, new_balance numeric) LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_uid uuid := auth.uid(); v_balance numeric; v_id uuid; v_min numeric; v_method text := COALESCE(NULLIF(btrim(p_method),''),'manual');
BEGIN
 IF v_uid IS NULL THEN RAISE EXCEPTION 'not_authenticated'; END IF;
 IF p_amount IS NULL OR p_amount::text IN ('NaN','Infinity','-Infinity') OR p_amount<=0 THEN RAISE EXCEPTION 'invalid_amount'; END IF;
 SELECT min_amount INTO v_min FROM public.payout_settings WHERE id=1;
 IF v_min IS NULL THEN RAISE EXCEPTION 'payouts_not_configured'; END IF;
 IF p_amount<v_min THEN RAISE EXCEPTION 'below_minimum'; END IF;
 IF v_method='stripe' THEN
  IF NOT EXISTS(SELECT 1 FROM public.stripe_accounts WHERE user_id=v_uid AND payouts_enabled) THEN RAISE EXCEPTION 'no_payout_account'; END IF;
 ELSE
  IF p_account_details IS NULL OR length(btrim(p_account_details))<3 THEN RAISE EXCEPTION 'invalid_account'; END IF;
 END IF;
 SELECT balance INTO v_balance FROM public.wallets WHERE user_id=v_uid FOR UPDATE;
 IF v_balance IS NULL OR v_balance<p_amount THEN RAISE EXCEPTION 'insufficient_balance'; END IF;
 UPDATE public.wallets SET balance=balance-p_amount, updated_at=now() WHERE user_id=v_uid RETURNING balance INTO v_balance;
 INSERT INTO public.payouts(user_id,amount,method,account_details) VALUES(v_uid,p_amount,v_method,CASE WHEN v_method='stripe' THEN 'Stripe Connect' ELSE btrim(p_account_details) END) RETURNING id INTO v_id;
 RETURN QUERY SELECT v_id,v_balance;
END;
$$;
CREATE FUNCTION public.finalize_stripe_payout(p_payout_id uuid, p_status text, p_transfer_id text DEFAULT NULL, p_reason text DEFAULT NULL) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_row public.payouts%ROWTYPE;
BEGIN
 IF p_status NOT IN ('paid','failed') THEN RAISE EXCEPTION 'invalid_status'; END IF;
 SELECT * INTO v_row FROM public.payouts WHERE id=p_payout_id FOR UPDATE;
 IF v_row.id IS NULL THEN RAISE EXCEPTION 'not_found'; END IF;
 IF v_row.status IN ('paid','failed') THEN RETURN v_row.status; END IF;
 IF v_row.status<>'processing' OR v_row.method<>'stripe' THEN RAISE EXCEPTION 'not_processing'; END IF;
 IF p_status='paid' AND (p_transfer_id IS NULL OR p_transfer_id !~ '^tr_[A-Za-z0-9]+$') THEN RAISE EXCEPTION 'invalid_transfer'; END IF;
 IF p_status='failed' THEN
  UPDATE public.wallets SET balance=balance+v_row.amount,updated_at=now() WHERE user_id=v_row.user_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'wallet_missing'; END IF;
 END IF;
 UPDATE public.payouts SET status=p_status,stripe_transfer_id=p_transfer_id,failure_reason=p_reason,processed_at=now(),updated_at=now() WHERE id=p_payout_id;
 RETURN p_status;
END;
$$;
REVOKE ALL ON FUNCTION public.finalize_stripe_payout(uuid,text,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.finalize_stripe_payout(uuid,text,text,text) TO service_role;
REVOKE ALL ON FUNCTION public.request_payout(numeric,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.request_payout(numeric,text,text) TO authenticated,service_role;