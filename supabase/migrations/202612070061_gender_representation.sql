begin;
-- Aggregate programme figures only. This metadata stays on the existing private event record.
alter table portal_private.events add column gender_representation_draft jsonb,
 add column gender_representation_approved jsonb,
 add column gender_representation_revision integer not null default 0;

update portal_private.events set gender_representation_draft =
 '[{"label":"Female","panellists":5,"combined":5,"panellistsPercent":50,"combinedPercent":39},
   {"label":"Male","panellists":5,"combined":8,"panellistsPercent":50,"combinedPercent":61}]'::jsonb
where id = 'off-air';

create function portal_private.validate_gender_representation(p_rows jsonb) returns void
language plpgsql set search_path='' as $$
declare item jsonb; key text; labels text[] := '{}'; label text; panels integer; combined integer;
begin
 if jsonb_typeof(p_rows) is distinct from 'array' then raise exception 'invalid_representation'; end if;
 if jsonb_array_length(p_rows) not between 1 and 12 then raise exception 'invalid_representation'; end if;
 for item in select value from jsonb_array_elements(p_rows) loop
  if jsonb_typeof(item) is distinct from 'object' then raise exception 'invalid_representation'; end if;
  label := item->>'label';
  if (select count(*) from jsonb_object_keys(item)) <> 5 or jsonb_typeof(item->'label') is distinct from 'string'
     or length(label) not between 1 and 60 or btrim(label) <> label or label ~ '[[:cntrl:]]' or lower(label) = any(labels) then
   raise exception 'invalid_representation';
  end if;
  labels := array_append(labels, lower(label));
  foreach key in array array['panellists','combined','panellistsPercent','combinedPercent'] loop
   if jsonb_typeof(item->key) is distinct from 'number' or (item->>key) !~ '^[0-9]{1,5}$' then raise exception 'invalid_representation'; end if;
  end loop;
  if (item->>'combined')::int < (item->>'panellists')::int
     or (item->>'panellistsPercent')::int > 100 or (item->>'combinedPercent')::int > 100 then
   raise exception 'invalid_representation';
  end if;
 end loop;
 select sum((v->>'panellists')::int),sum((v->>'combined')::int) into panels,combined from jsonb_array_elements(p_rows) v;
 if panels = 0 or combined = 0 or exists (
  select 1 from jsonb_array_elements(p_rows) v where
   abs((v->>'panellistsPercent')::int - 100.0*(v->>'panellists')::int / panels) >= 1 or
   abs((v->>'combinedPercent')::int - 100.0*(v->>'combined')::int / combined) >= 1
 ) or (select sum((v->>'panellistsPercent')::int) <> 100 or sum((v->>'combinedPercent')::int) <> 100 from jsonb_array_elements(p_rows) v) then
  raise exception 'invalid_representation';
 end if;
end $$;
revoke all on function portal_private.validate_gender_representation(jsonb) from public,anon,authenticated;

create function public.portal_owner_gender_representation(
 p_event text default null, p_action text default 'list', p_rows jsonb default null, p_revision integer default null
) returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid; updated portal_private.events;
begin
 actor := portal_private.require_owner();
 if p_action = 'list' then
  return jsonb_build_object('events',coalesce((select jsonb_agg(jsonb_build_object(
   'id',id,'name',title,'draft',gender_representation_draft,'approved',gender_representation_approved,
   'revision',gender_representation_revision) order by event_date desc) from portal_private.events),'[]'::jsonb));
 end if;
 if p_action is null or p_action not in ('draft','approve','unpublish') then raise exception 'invalid_action'; end if;
 if p_action <> 'unpublish' then perform portal_private.validate_gender_representation(p_rows); end if;
 update portal_private.events set
  gender_representation_draft = case when p_action = 'unpublish' then gender_representation_draft else p_rows end,
  gender_representation_approved = case p_action when 'approve' then p_rows when 'unpublish' then null else gender_representation_approved end,
  gender_representation_revision = gender_representation_revision + 1
 where id = p_event and gender_representation_revision = p_revision returning * into updated;
 if not found then raise exception 'stale_representation'; end if;
 insert into portal_private.audit(actor,event_id,action) values(actor,p_event,'gender_representation_'||p_action);
 return jsonb_build_object('id',updated.id,'name',updated.title,'draft',updated.gender_representation_draft,
  'approved',updated.gender_representation_approved,'revision',updated.gender_representation_revision);
end $$;

create function public.portal_gender_representation(p_event text,p_sponsor uuid,p_export boolean default false)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid;
begin
 if p_sponsor is null then
  perform portal_private.require_owner();
 elsif p_event = 'mpts-reception-2027' then
  perform portal_private.require_mpts_report(p_sponsor);
  if p_export and (clock_timestamp() < portal_private.mpts_report_ends_at()
     or clock_timestamp() >= portal_private.mpts_report_ends_at() + interval '21 days') then
   raise exception using errcode='42501',message='mpts_download_unavailable';
  end if;
 elsif p_event = 'off-air' then
  actor := portal_private.require_sponsor(p_event,p_sponsor);
  if not exists(select 1 from portal_private.terms_acceptance where user_id=actor and terms_version='off-air-2026-11-16-v2') then
   raise exception using errcode='42501',message='terms_required';
  end if;
  if p_export then perform portal_private.assert_report_download_window(); end if;
 else
  raise exception using errcode='42501',message='sponsor_access_required';
 end if;
 return jsonb_build_object('rows',(select gender_representation_approved from portal_private.events where id=p_event));
end $$;
revoke all on function public.portal_owner_gender_representation(text,text,jsonb,integer),
 public.portal_gender_representation(text,uuid,boolean) from public,anon,authenticated;
grant execute on function public.portal_owner_gender_representation(text,text,jsonb,integer),
 public.portal_gender_representation(text,uuid,boolean) to authenticated;
commit;
