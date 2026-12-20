-- Η Συναίνεση δημοσίευσης γίνεται προαιρετική (απόφαση Ιδιοκτήτη, 20/12/2026): η ευθύνη για την άδεια είναι του πελάτη.
-- Το «Φαίνεται στην Ιστοσελίδα» ανάβει χωρίς Συναίνεση και η δημόσια ανάγνωση δεν τη ζητά. Το ιστορικό Συναινέσεων
-- μένει για όποιον θέλει να το κρατά, και μια καταγεγραμμένη ανάκληση εξακολουθεί να κατεβάζει την καταχώριση.

-- Πότε/ποιος· το αναγνωριστικό δεν αλλάζει.
create or replace function authz.website_guard_row() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.created_at := now();
  elsif new.id <> old.id or new.created_at is distinct from old.created_at then
    raise exception 'Το αναγνωριστικό μιας καταχώρισης της Ιστοσελίδας δεν αλλάζει' using errcode = 'P0001';
  end if;
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end;
$$;

-- Φαίνεται δημόσια μια Δουλειά;
create or replace function authz.website_work_public(p_id uuid) returns boolean
language plpgsql stable security definer set search_path = ''
as $$
begin
  return (select exists (select 1 from public.website_works w where w.id = p_id and w.is_shown));
end;
$$;

-- Ίδια με το 20261219100000, χωρίς τον έλεγχο Συναίνεσης στα λογότυπα και στην Ομάδα.
create or replace function public.website_home() returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'sectors', coalesce((
      select jsonb_agg(jsonb_build_object('slug', s.slug, 'name', s.name_el, 'intro', s.intro_el, 'graphic', s.graphic)
             order by s.sort_order, s.id)
        from public.website_sectors s where s.is_shown), '[]'::jsonb),
    'works', coalesce((
      select jsonb_agg(jsonb_build_object(
               'slug', w.slug, 'clientName', w.client_name, 'industry', w.industry_el, 'services', w.services_el,
               'summary', w.summary_el, 'isFeatured', w.is_featured, 'hasStory', w.lead_el is not null,
               'card', jsonb_build_object('key', w.card_image_key, 'alt', w.card_image_alt_el,
                                          'position', w.card_image_position))
             order by w.sort_order, w.id)
        from public.website_works w where w.is_shown), '[]'::jsonb),
    'reels', coalesce((
      select jsonb_agg(jsonb_build_object(
               'slug', w.slug, 'clientName', w.client_name, 'caption', w.reel_caption, 'webm', w.reel_webm_key,
               'mp4', w.reel_mp4_key, 'poster', w.reel_poster_key, 'alt', w.reel_alt_el)
             order by w.hero_order nulls last, w.id)
        from public.website_works w
       where w.is_in_hero and w.reel_mp4_key is not null and w.is_shown), '[]'::jsonb),
    'logos', coalesce((
      select jsonb_agg(jsonb_build_object(
               'name', l.client_name, 'image', l.image_key, 'width', l.image_width, 'height', l.image_height,
               'displayWidth', l.display_width)
             order by l.sort_order, l.id)
        from public.website_logos l where l.is_shown), '[]'::jsonb),
    'team', coalesce((
      select jsonb_agg(jsonb_build_object(
               'name', t.name, 'title', t.title_el, 'photo', t.photo_key, 'focus', t.focus, 'isWide', t.is_wide)
             order by t.sort_order, t.id)
        from public.website_team t where t.is_shown), '[]'::jsonb));
$$;
