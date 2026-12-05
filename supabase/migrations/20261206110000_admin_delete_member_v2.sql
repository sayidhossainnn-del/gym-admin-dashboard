-- Admin-only member removal. Single-member couple removal preserves the shared history for the partner.
CREATE OR REPLACE FUNCTION public.admin_delete_member_v2(p_member uuid, p_delete_both boolean DEFAULT false)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, storage
AS $function$
DECLARE
  v_couple uuid;
  v_partner uuid;
  v_targets uuid[];
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Not allowed'; END IF;
  SELECT couple_id INTO v_couple FROM public.profiles WHERE id=p_member AND role='member'::public.app_role FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Member was not found'; END IF;
  IF v_couple IS NOT NULL THEN
    SELECT id INTO v_partner FROM public.profiles WHERE couple_id=v_couple AND id<>p_member AND role='member'::public.app_role LIMIT 1 FOR UPDATE;
  END IF;
  v_targets := CASE WHEN p_delete_both AND v_partner IS NOT NULL THEN ARRAY[p_member,v_partner] ELSE ARRAY[p_member] END;

  -- Storage's object delete trigger queues physical object cleanup; scope strictly to these member prefixes.
  DELETE FROM storage.objects WHERE bucket_id='member-photos' AND (storage.foldername(name))[1] = ANY(SELECT unnest(v_targets)::text);
  IF v_couple IS NOT NULL AND v_partner IS NOT NULL AND NOT p_delete_both THEN
    UPDATE public.monthly_payments SET couple_id=NULL, member_id=v_partner WHERE couple_id=v_couple;
    DELETE FROM public.monthly_payments WHERE member_id=p_member;
    UPDATE public.profiles SET couple_id=NULL WHERE id=v_partner;
  ELSE
    DELETE FROM public.monthly_payments WHERE member_id=ANY(v_targets);
    DELETE FROM public.monthly_payments WHERE couple_id=v_couple AND v_couple IS NOT NULL;
    IF v_partner IS NOT NULL AND p_delete_both THEN
      DELETE FROM public.memberships WHERE member_id=ANY(v_targets);
      DELETE FROM public.orders WHERE member_id=ANY(v_targets);
      DELETE FROM auth.users WHERE id=ANY(v_targets);
      RETURN;
    END IF;
  END IF;
  DELETE FROM public.memberships WHERE member_id=p_member;
  DELETE FROM public.orders WHERE member_id=p_member;
  DELETE FROM auth.users WHERE id=p_member;
END
$function$;
REVOKE ALL ON FUNCTION public.admin_delete_member_v2(uuid,boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_delete_member_v2(uuid,boolean) TO authenticated;
