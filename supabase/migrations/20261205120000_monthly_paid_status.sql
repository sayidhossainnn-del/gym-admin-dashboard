-- Monthly Paid / Not Paid tracking for the admin dashboard.
-- Existing order rows remain unchanged. Imported notebook payments stay out of revenue totals.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;

CREATE TABLE IF NOT EXISTS public.monthly_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id uuid NOT NULL REFERENCES public.profiles(id),
  couple_id uuid,
  period_month date NOT NULL CHECK (period_month = date_trunc('month', period_month)::date),
  amount integer NOT NULL DEFAULT 0 CHECK (amount >= 0),
  payment_method text NOT NULL DEFAULT 'Cash' CHECK (payment_method IN ('Cash', 'UPI', 'Other')),
  paid_at timestamptz,
  is_paid boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS monthly_payments_member_period_uq
  ON public.monthly_payments (member_id, period_month);
CREATE UNIQUE INDEX IF NOT EXISTS monthly_payments_couple_period_uq
  ON public.monthly_payments (couple_id, period_month)
  WHERE couple_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS monthly_payments_period_paid_idx
  ON public.monthly_payments (period_month, is_paid, paid_at DESC);

-- Copy legacy paid membership totals once, leaving the source orders and timestamps untouched.
-- Notebook-import payments are represented as December 2026 status only, not as collected revenue.
INSERT INTO public.monthly_payments (member_id, couple_id, period_month, amount, payment_method, paid_at, is_paid)
SELECT source.member_id, source.couple_id, source.period_month, source.amount,
       source.payment_method, source.paid_at, true
FROM (
  SELECT (array_agg(p.id ORDER BY p.id))[1] AS member_id,
         (array_agg(p.couple_id ORDER BY p.id))[1] AS couple_id,
         date_trunc('month', o.created_at)::date AS period_month,
         sum(coalesce(o.membership_fee, o.amount - coalesce(o.admission_fee, 0)))::integer AS amount,
         (array_agg(coalesce(o.payment_method, 'Other') ORDER BY o.created_at DESC))[1] AS payment_method,
         max(o.created_at) AS paid_at
  FROM public.orders o
  JOIN public.profiles p ON p.id = o.member_id
  WHERE o.type = 'membership'
    AND o.status = 'paid'
    AND p.import_batch IS DISTINCT FROM 'notebook-2026-12'
  GROUP BY coalesce(p.couple_id, p.id), date_trunc('month', o.created_at)::date
) source
ON CONFLICT DO NOTHING;

ALTER TABLE public.monthly_payments ENABLE ROW LEVEL SECURITY;

DO $policy$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'monthly_payments'
      AND policyname = 'Admins manage monthly payments'
  ) THEN
    CREATE POLICY "Admins manage monthly payments"
      ON public.monthly_payments
      FOR ALL TO authenticated
      USING (public.is_admin())
      WITH CHECK (public.is_admin());
  END IF;
END;
$policy$;

REVOKE ALL ON TABLE public.monthly_payments FROM PUBLIC, anon;
GRANT SELECT ON TABLE public.monthly_payments TO authenticated;

-- The view previously ran with its owner's privileges and could bypass profile RLS.
CREATE OR REPLACE VIEW public.member_overview WITH (security_invoker = true) AS
 SELECT p.id,
    p.name,
    p.phone,
    p.email,
    p.whatsapp_opt_in,
    p.device_user_id,
    p.created_at,
    m.id AS membership_id,
    m.plan_id,
    pl.name AS plan_name,
    pl.price AS plan_price,
    m.start_date,
    m.end_date,
    (m.end_date - CURRENT_DATE) AS days_left,
        CASE
            WHEN (m.end_date IS NULL) THEN 'none'::text
            WHEN (m.end_date < CURRENT_DATE) THEN 'ended'::text
            WHEN (m.end_date <= (CURRENT_DATE + 7)) THEN 'exp'::text
            ELSE 'active'::text
        END AS state,
    p.photo_url
   FROM ((public.profiles p
     LEFT JOIN LATERAL ( SELECT x.id,
            x.member_id,
            x.plan_id,
            x.start_date,
            x.end_date,
            x.status,
            x.created_at
           FROM public.memberships x
          WHERE (x.member_id = p.id)
          ORDER BY x.end_date DESC
         LIMIT 1) m ON (true))
     LEFT JOIN public.plans pl ON ((pl.id = m.plan_id)))
  WHERE (p.role = 'member'::public.app_role);

REVOKE ALL ON public.member_overview FROM PUBLIC, anon;
GRANT SELECT ON public.member_overview TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_monthly_members(
  p_period_month date,
  p_search text DEFAULT '',
  p_filter text DEFAULT 'all',
  p_limit integer DEFAULT 50,
  p_offset integer DEFAULT 0
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $function$
DECLARE
  v_month date;
  v_month_end date;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Not allowed'; END IF;
  IF p_period_month IS NULL THEN RAISE EXCEPTION 'A month is required'; END IF;
  IF coalesce(p_filter, 'all') NOT IN ('all', 'paid', 'unpaid') THEN
    RAISE EXCEPTION 'Invalid payment filter';
  END IF;
  v_month := date_trunc('month', p_period_month)::date;
  v_month_end := (v_month + interval '1 month - 1 day')::date;

  RETURN (
    WITH base AS (
      SELECT p.id, p.name, p.phone, p.photo_url, p.whatsapp_opt_in,
             p.couple_id, p.import_batch, membership.plan_id,
             coalesce((SELECT min(oldest.start_date) FROM public.memberships oldest WHERE oldest.member_id = p.id), p.created_at::date) AS joined_date,
             coalesce(pl.name, 'No plan') AS plan_name,
             coalesce(pl.price, 0)::integer AS amount,
             pm.id AS payment_id, pm.is_paid AS payment_override,
             pm.payment_method, pm.paid_at
      FROM public.profiles p
      LEFT JOIN LATERAL (
        SELECT m.plan_id
        FROM public.memberships m
        WHERE m.member_id = p.id AND m.start_date <= v_month_end
        ORDER BY m.start_date DESC, m.created_at DESC
        LIMIT 1
      ) membership ON true
      LEFT JOIN public.plans pl ON pl.id = membership.plan_id
      LEFT JOIN LATERAL (
        SELECT x.id, x.is_paid, x.payment_method, x.paid_at
        FROM public.monthly_payments x
        WHERE x.period_month = v_month
          AND (x.member_id = p.id OR (p.couple_id IS NOT NULL AND x.couple_id = p.couple_id))
        ORDER BY x.paid_at DESC NULLS LAST
        LIMIT 1
      ) pm ON true
      WHERE p.role = 'member'::public.app_role
        AND p.is_active
        AND coalesce((SELECT min(oldest.start_date) FROM public.memberships oldest WHERE oldest.member_id = p.id), p.created_at::date) <= v_month_end
    ), cohort AS (
      SELECT b.*,
        CASE
          WHEN b.payment_id IS NOT NULL THEN b.payment_override
          WHEN b.import_batch = 'notebook-2026-12'
            AND v_month = DATE '2026-12-01'
            AND EXISTS (
              SELECT 1 FROM public.orders o
              WHERE o.member_id = b.id AND o.type = 'membership'::public.order_type
                AND o.status = 'paid'::public.record_status
                AND o.created_at >= v_month AND o.created_at < v_month + interval '1 month'
            ) THEN true
          ELSE false
        END AS is_paid,
        coalesce('couple:' || b.couple_id::text, 'member:' || b.id::text) AS billing_key
      FROM base b
    ), billing_units AS (
      SELECT billing_key, max(amount) AS amount, bool_or(is_paid) AS is_paid
      FROM cohort GROUP BY billing_key
    ), totals AS (
      SELECT count(*) FILTER (WHERE is_paid)::integer AS paid_count,
             count(*) FILTER (WHERE NOT is_paid)::integer AS unpaid_count,
             count(*)::integer AS member_count
      FROM cohort
    ), filtered AS (
      SELECT c.* FROM cohort c
      WHERE (coalesce(p_filter, 'all') = 'all'
          OR (p_filter = 'paid' AND c.is_paid)
          OR (p_filter = 'unpaid' AND NOT c.is_paid))
        AND (coalesce(p_search, '') = ''
          OR c.name ILIKE '%' || p_search || '%'
          OR c.phone ILIKE '%' || p_search || '%')
    ), page_rows AS (
      SELECT id, name, phone, photo_url, whatsapp_opt_in, couple_id, plan_id,
             joined_date, plan_name, amount, is_paid, payment_method, paid_at
      FROM filtered
      ORDER BY is_paid ASC, name ASC
      LIMIT greatest(1, least(coalesce(p_limit, 50), 100))
      OFFSET greatest(coalesce(p_offset, 0), 0)
    )
    SELECT jsonb_build_object(
      'rows', coalesce((SELECT jsonb_agg(to_jsonb(r) ORDER BY r.is_paid ASC, r.name ASC) FROM page_rows r), '[]'::jsonb),
      'total', (SELECT count(*)::integer FROM filtered),
      'summary', jsonb_build_object(
        'paid_count', totals.paid_count,
        'unpaid_count', totals.unpaid_count,
        'member_count', totals.member_count,
        'collected', coalesce((SELECT sum(x.amount) FROM public.monthly_payments x WHERE x.period_month = v_month AND x.is_paid), 0),
        'pending', coalesce((SELECT sum(u.amount) FROM billing_units u WHERE NOT u.is_paid), 0)
      )
    )
    FROM totals
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.admin_monthly_member_history(
  p_member_id uuid,
  p_through_month date DEFAULT date_trunc('month', CURRENT_DATE)::date,
  p_months integer DEFAULT 12
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $function$
DECLARE
  v_through date;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Not allowed'; END IF;
  v_through := date_trunc('month', coalesce(p_through_month, CURRENT_DATE))::date;
  RETURN (
    SELECT coalesce(jsonb_agg(jsonb_build_object(
      'period_month', x.period_month,
      'is_paid', x.is_paid,
      'amount', x.amount,
      'payment_method', x.payment_method,
      'paid_at', x.paid_at
    ) ORDER BY x.period_month DESC), '[]'::jsonb)
    FROM (
      SELECT g.period_month::date AS period_month,
             coalesce(pl.price, 0)::integer AS amount,
             CASE
               WHEN pm.id IS NOT NULL THEN pm.is_paid
               WHEN p.import_batch = 'notebook-2026-12'
                 AND g.period_month::date = DATE '2026-12-01'
                 AND EXISTS (
                   SELECT 1 FROM public.orders o
                   WHERE o.member_id = p.id AND o.type = 'membership'::public.order_type
                     AND o.status = 'paid'::public.record_status
                     AND o.created_at >= g.period_month AND o.created_at < g.period_month + interval '1 month'
                 ) THEN true
               ELSE false
             END AS is_paid,
             pm.payment_method, pm.paid_at
      FROM public.profiles p
      CROSS JOIN LATERAL generate_series(
        v_through - (greatest(1, least(coalesce(p_months, 12), 24)) - 1) * interval '1 month',
        v_through,
        interval '1 month'
      ) AS g(period_month)
      LEFT JOIN LATERAL (
        SELECT m.plan_id FROM public.memberships m
        WHERE m.member_id = p.id AND m.start_date <= (g.period_month + interval '1 month - 1 day')::date
        ORDER BY m.start_date DESC, m.created_at DESC LIMIT 1
      ) membership ON true
      LEFT JOIN public.plans pl ON pl.id = membership.plan_id
      LEFT JOIN LATERAL (
        SELECT x.id, x.is_paid, x.payment_method, x.paid_at FROM public.monthly_payments x
        WHERE x.period_month = g.period_month::date
          AND (x.member_id = p.id OR (p.couple_id IS NOT NULL AND x.couple_id = p.couple_id))
        ORDER BY x.paid_at DESC NULLS LAST LIMIT 1
      ) pm ON true
      WHERE p.id = p_member_id AND p.role = 'member'::public.app_role
        AND coalesce((SELECT min(m.start_date) FROM public.memberships m WHERE m.member_id = p.id), p.created_at::date)
          <= (g.period_month + interval '1 month - 1 day')::date
    ) x
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.admin_set_monthly_payment(
  p_member_id uuid,
  p_period_month date,
  p_paid boolean,
  p_payment_method text DEFAULT 'Cash'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $function$
DECLARE
  v_month date;
  v_member record;
  v_amount integer;
  v_imported_paid boolean := false;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Not allowed'; END IF;
  IF p_period_month IS NULL OR p_paid IS NULL THEN RAISE EXCEPTION 'Member, month, and status are required'; END IF;
  IF p_paid AND coalesce(p_payment_method, 'Cash') NOT IN ('Cash', 'UPI', 'Other') THEN
    RAISE EXCEPTION 'Invalid payment method';
  END IF;
  v_month := date_trunc('month', p_period_month)::date;
  SELECT p.id, p.role, p.is_active, p.couple_id, p.import_batch
    INTO v_member FROM public.profiles p WHERE p.id = p_member_id;
  IF NOT FOUND OR v_member.role <> 'member'::public.app_role THEN RAISE EXCEPTION 'Member was not found'; END IF;
  IF NOT v_member.is_active THEN RAISE EXCEPTION 'Inactive members cannot be marked paid'; END IF;

  SELECT pl.price INTO v_amount
  FROM public.memberships m
  JOIN public.plans pl ON pl.id = m.plan_id
  WHERE m.member_id = p_member_id
    AND m.start_date <= (v_month + interval '1 month - 1 day')::date
  ORDER BY m.start_date DESC, m.created_at DESC
  LIMIT 1;
  IF v_amount IS NULL THEN RAISE EXCEPTION 'Assign a plan before recording this month'; END IF;

  v_imported_paid := v_member.import_batch = 'notebook-2026-12'
    AND v_month = DATE '2026-12-01'
    AND EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.member_id = p_member_id AND o.type = 'membership'::public.order_type
        AND o.status = 'paid'::public.record_status
        AND o.created_at >= v_month AND o.created_at < v_month + interval '1 month'
    );

  IF p_paid THEN
    IF v_member.couple_id IS NULL THEN
      INSERT INTO public.monthly_payments(member_id, couple_id, period_month, amount, payment_method, paid_at, is_paid)
      VALUES (p_member_id, NULL, v_month, v_amount, coalesce(p_payment_method, 'Cash'), now(), true)
      ON CONFLICT (member_id, period_month) DO UPDATE
        SET amount = EXCLUDED.amount, payment_method = EXCLUDED.payment_method, paid_at = now(), is_paid = true;
    ELSE
      INSERT INTO public.monthly_payments(member_id, couple_id, period_month, amount, payment_method, paid_at, is_paid)
      VALUES (p_member_id, v_member.couple_id, v_month, v_amount, coalesce(p_payment_method, 'Cash'), now(), true)
      ON CONFLICT (couple_id, period_month) WHERE couple_id IS NOT NULL DO UPDATE
        SET amount = EXCLUDED.amount, payment_method = EXCLUDED.payment_method, paid_at = now(), is_paid = true;
    END IF;
  ELSE
    DELETE FROM public.monthly_payments x
    WHERE x.period_month = v_month
      AND (x.member_id = p_member_id OR (v_member.couple_id IS NOT NULL AND x.couple_id = v_member.couple_id));
    IF v_imported_paid THEN
      IF v_member.couple_id IS NULL THEN
        INSERT INTO public.monthly_payments(member_id, couple_id, period_month, amount, payment_method, paid_at, is_paid)
        VALUES (p_member_id, NULL, v_month, 0, 'Other', NULL, false)
        ON CONFLICT (member_id, period_month) DO UPDATE
          SET amount = 0, payment_method = 'Other', paid_at = NULL, is_paid = false;
      ELSE
        INSERT INTO public.monthly_payments(member_id, couple_id, period_month, amount, payment_method, paid_at, is_paid)
        VALUES (p_member_id, v_member.couple_id, v_month, 0, 'Other', NULL, false)
        ON CONFLICT (couple_id, period_month) WHERE couple_id IS NOT NULL DO UPDATE
          SET amount = 0, payment_method = 'Other', paid_at = NULL, is_paid = false;
      END IF;
    END IF;
  END IF;

  RETURN jsonb_build_object('member_id', p_member_id, 'period_month', v_month, 'is_paid', p_paid);
END;
$function$;

REVOKE ALL ON FUNCTION public.admin_monthly_members(date, text, text, integer, integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_monthly_member_history(uuid, date, integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_set_monthly_payment(uuid, date, boolean, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_monthly_members(date, text, text, integer, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_monthly_member_history(uuid, date, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_monthly_payment(uuid, date, boolean, text) TO authenticated;

-- Keep database mutations on the authenticated admin path; member removal is replaced by marking inactive.
REVOKE ALL ON FUNCTION public.admin_add_member(text, text, text, uuid, date, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_add_member(text, text, text, uuid, date, boolean) TO authenticated;
REVOKE ALL ON FUNCTION public.admin_add_couple(text, text, text, text, text, text, uuid, date, boolean, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_add_couple(text, text, text, text, text, text, uuid, date, boolean, text, boolean) TO authenticated;
REVOKE ALL ON FUNCTION public.admin_renew_member(uuid, uuid, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_renew_member(uuid, uuid, date) TO authenticated;
REVOKE ALL ON FUNCTION public.admin_renew_couple(uuid, uuid, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_renew_couple(uuid, uuid, date) TO authenticated;
REVOKE ALL ON FUNCTION public.admin_delete_member(uuid) FROM PUBLIC, anon, authenticated;
REVOKE DELETE ON TABLE public.profiles FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

