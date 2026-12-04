-- Additive, admin-only atomic renewal for a couple membership.
-- Apply only after review; this is not run automatically.
create or replace function public.admin_renew_couple(p_member uuid, p_plan uuid, p_start date)
returns void
language plpgsql
security definer
set search_path = public, auth
as $function$
declare
  v_couple uuid;
  v_partner uuid;
  v_plan public.plans%rowtype;
  v_end date;
begin
  if not public.is_admin() then raise exception 'Not allowed'; end if;

  select couple_id into v_couple from public.profiles where id = p_member;
  if v_couple is null then raise exception 'Member is not linked to a couple'; end if;
  select id into v_partner from public.profiles where couple_id = v_couple and id <> p_member order by id limit 1;
  if v_partner is null then raise exception 'Couple partner was not found'; end if;
  select * into v_plan from public.plans where id = p_plan and active = true;
  if not found then raise exception 'Active plan was not found'; end if;
  v_end := p_start + v_plan.duration_days - 1;

  perform public.admin_renew_member(p_member, p_plan, p_start);

  update public.memberships
  set plan_id = p_plan, start_date = p_start, end_date = v_end, status = 'active'
  where id = (
    select id from public.memberships where member_id = v_partner
    order by end_date desc, created_at desc limit 1
  );
  if not found then
    insert into public.memberships(member_id, plan_id, start_date, end_date, status)
    values(v_partner, p_plan, p_start, v_end, 'active');
  end if;
end;
$function$;

grant execute on function public.admin_renew_couple(uuid, uuid, date) to authenticated;
