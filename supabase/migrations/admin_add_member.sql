-- Reference copy of public.admin_add_member(text,text,text,uuid,date,boolean).
-- Read from pg_get_functiondef on 2026-12-04. Do not run this reference file.
CREATE OR REPLACE FUNCTION public.admin_add_member(p_name text, p_phone text, p_email text, p_plan uuid, p_start date, p_wa boolean DEFAULT true)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$
declare uid uuid:=gen_random_uuid(); pl public.plans%rowtype; em text;
begin
 if not public.is_admin() then raise exception 'Not allowed'; end if;
 em:=coalesce(nullif(trim(p_email),''), regexp_replace(p_phone,'\\D','','g')||'@member.smfitness.local');
 insert into auth.users(instance_id,id,aud,role,email,email_confirmed_at,raw_user_meta_data,raw_app_meta_data,created_at,updated_at,confirmation_token,recovery_token,email_change,email_change_token_new)
 values('00000000-0000-0000-0000-000000000000',uid,'authenticated','authenticated',em,now(),jsonb_build_object('name',p_name,'phone',p_phone,'whatsapp_opt_in',p_wa),'{"provider":"email","providers":["email"]}',now(),now(),'','','','');
 if p_plan is not null then
  select * into pl from public.plans where id=p_plan;
  insert into public.memberships(member_id,plan_id,start_date,end_date,status) values(uid,pl.id,p_start,p_start+pl.duration_days-1,'active');
  insert into public.orders(member_id,type,plan_id,membership_duration_days,amount,status) values(uid,'membership',pl.id,pl.duration_days,pl.price,'paid');
 end if;
 return uid;
end $function$;
