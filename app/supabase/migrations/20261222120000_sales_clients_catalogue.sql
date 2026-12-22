-- Λίστα Πελατών ως κατάλογος (B1): ό,τι χρειάζονται οι στήλες Επαφή, Συμφωνία και Επόμενο βήμα, σε μία ανάγνωση.
--  • sales_client_list: + όνομα και τηλέφωνο επαφής, μόνο για Πελάτη που ανοίγεις (can_open), όπως το email.
--  • sales_client_overview: + agreement_ends (η τελευταία μέρα της ενεργής Συμφωνίας· αν δεν υπάρχει ενεργή, πότε έληξε η
--    τελευταία) και το Επόμενο βήμα της ανοιχτής Ευκαιρίας με την πιο κοντινή προθεσμία. Ίδιοι έλεγχοι με τα υπόλοιπα
--    πεδία: authz.can_see_agreement ανά Συμφωνία, authz.can_see_opportunity_row ανά Ευκαιρία.
-- Αλλάζει ο τύπος επιστροφής και των δύο, άρα drop + create και ξανά τα grants.

drop function public.sales_client_list(text, integer, integer, uuid);

create function public.sales_client_list(
  p_query text default null,
  p_limit integer default 100,
  p_offset integer default 0,
  p_client uuid default null
)
returns table (
  id uuid,
  name text,
  city text,
  manager_id uuid,
  manager_name text,
  can_open boolean,
  open_opportunities integer,
  is_possible_duplicate boolean,
  afm text,
  contact_email text,
  contact_name text,
  contact_phone text
)
language sql stable security definer set search_path = ''
as $$
  select c.id,
         c.name,
         case when v.can_open then c.city else '' end,
         c.manager_id,
         m.name,
         v.can_open,
         case when v.can_open then (
           select count(*)::integer from public.opportunities o
            where o.client_id = c.id and o.outcome = 'open'
              and authz.can_see_opportunity_row(o.client_id, o.manager_id)
         ) end,
         authz.has('clients.merge') and exists (
           select 1 from public.client_duplicate_flags f
            where (f.client_id = c.id or f.matches_client_id = c.id) and f.resolved_at is null
         ),
         case when v.can_open then c.afm end,
         case when v.can_open then c.contact_email else '' end,
         case when v.can_open then c.contact_name else '' end,
         case when v.can_open then c.contact_phone else '' end
    from public.clients c
    left join public.team_users m on m.user_id = c.manager_id
    cross join lateral (select authz.can_see_client(c.id, c.manager_id) as can_open) v
   where (authz.has('clients.view') or authz.has('clients.manage'))
     and c.archived_at is null
     and (p_client is null or c.id = p_client)
     and (
       coalesce(trim(p_query), '') = ''
       or c.name ilike '%' || trim(p_query) || '%'
       or (v.can_open and (c.legal_name ilike '%' || trim(p_query) || '%' or c.city ilike '%' || trim(p_query) || '%'))
     )
   order by lower(c.name), c.id
   limit least(greatest(coalesce(p_limit, 100), 1), 100)
   offset greatest(coalesce(p_offset, 0), 0);
$$;

revoke all on function public.sales_client_list(text, integer, integer, uuid) from public, anon;
grant execute on function public.sales_client_list(text, integer, integer, uuid) to authenticated;


drop function public.sales_client_overview(uuid[], timestamptz);

create function public.sales_client_overview(p_ids uuid[], p_now timestamptz default null)
returns table (
  client_id uuid,
  status text,
  active_agreements integer,
  package_name text,
  provisions jsonb,
  next_filming timestamptz,
  balance_cents bigint,
  last_contact timestamptz,
  agreement_ends date,
  next_step text,
  next_step_due date
)
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_now timestamptz := coalesce(p_now, now());
  v_today date := (coalesce(p_now, now()) at time zone 'Europe/Athens')::date;
  v_agreements boolean := authz.has('agreements.view') or authz.has('agreements.draft') or authz.has('agreements.deviate');
  v_finance boolean := authz.has('finance.view') and coalesce(authz.scope('finance.amounts'), '') = 'all';
begin
  if cardinality(p_ids) > 100 then
    raise exception 'Έως 100 Πελάτες τη φορά' using errcode = 'P0001';
  end if;
  return query
    select c.id,
           authz.client_status(c.id),
           case when v_agreements then (
             select count(*)::integer from public.agreements a
               join public.opportunities o on o.id = a.opportunity_id
              where o.client_id = c.id and a.state = 'active' and authz.can_see_agreement(a.id)
           ) end,
           case when v_agreements then (
             select string_agg(distinct ci.name, ', ' order by ci.name)
               from public.agreements a
               join public.opportunities o on o.id = a.opportunity_id
               join public.agreement_lines l on l.agreement_id = a.id and l.line_kind = 'package'
               join public.catalogue_items ci on ci.id = l.item_id and ci.kind = 'package'
              where o.client_id = c.id and a.state = 'active' and authz.can_see_agreement(a.id)
           ) end,
           case when v_agreements then authz.client_overview_provisions(c.id, v_today) else '[]'::jsonb end,
           (select min(f.starts_at) from public.filmings f
             where f.client_id = c.id and f.state in ('pending', 'scheduled') and f.starts_at >= v_now
               and authz.can_see_filming(f.id)),
           case when v_finance then authz.client_overview_balance_cents(c.id) end,
           authz.client_last_contact(c.id),
           case when v_agreements then coalesce(
             (select max(pe.ends) from public.agreements a
                join public.opportunities o on o.id = a.opportunity_id
                join public.agreement_periods pe on pe.agreement_id = a.id
               where o.client_id = c.id and a.state = 'active' and authz.can_see_agreement(a.id)),
             (select max(pe.ends) from public.agreements a
                join public.opportunities o on o.id = a.opportunity_id
                join public.agreement_periods pe on pe.agreement_id = a.id
               where o.client_id = c.id and a.state in ('expired', 'dissolved') and authz.can_see_agreement(a.id))
           ) end,
           ns.next_step,
           ns.next_step_due
      from public.clients c
      left join lateral (
        select o.next_step, o.next_step_due from public.opportunities o
         where o.client_id = c.id and o.outcome = 'open'
           and authz.can_see_opportunity_row(o.client_id, o.manager_id)
         order by o.next_step_due, o.id
         limit 1
      ) ns on true
     where c.id = any (coalesce(p_ids, '{}'::uuid[]))
       and c.archived_at is null
       and (authz.has('clients.view') or authz.has('clients.manage'))
       and authz.can_see_client(c.id, c.manager_id)
     order by c.id;
end;
$$;

revoke all on function public.sales_client_overview(uuid[], timestamptz) from public, anon, authenticated;
grant execute on function public.sales_client_overview(uuid[], timestamptz) to authenticated;
