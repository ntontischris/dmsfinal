-- Ιστοσελίδα Qα (#290): περιεχόμενο της Ιστοσελίδας στο DMS (ADR 0013). Τομείς, Δουλειές (με case study), λογότυπα
-- πελατών, Ομάδα, Συναίνεση δημοσίευσης με ιστορικό, και τα μέσα του site στο Storage.
--
--  • Πίνακες κλειστοί (RLS χωρίς policies, revoke). Πρόσβαση μόνο από τις συναρτήσεις αυτού του αρχείου.
--  • Διαχείριση: Δικαίωμα «Διαχειρίζεται Ιστοσελίδα» (website.manage, Εύρος «όλα»), έλεγχος ΠΡΩΤΟΣ.
--  • Δημόσια ανάγνωση (anon και authenticated): public.website_home(), public.website_work(slug), public.website_work_slugs().
--    Δίνουν μόνο ό,τι φαίνεται ΚΑΙ έχει Συναίνεση δημοσίευσης (ή είναι δική μας παραγωγή), ποτέ client_id, user_id,
--    Συναινέσεις ή «ενημερώθηκε από».
--  • ΣΥΝΑΙΝΕΣΗ: ιστορικό μόνο προσθήκης (website_consents). Τρέχουσα = η πιο πρόσφατη εγγραφή είναι «given». Ο κανόνας
--    ισχύει στη βάση για όλους (trigger): Δουλειά (όχι δική μας παραγωγή), λογότυπο ή κάρτα Ομάδας δεν γίνεται
--    is_shown χωρίς τρέχουσα Συναίνεση, και η ανάκληση την κατεβάζει αμέσως.
--  • ΑΡΧΕΙΑ: bucket «site», ΔΗΜΟΣΙΟ (η αρχική διαβάζει .../storage/v1/object/public/site/<key>). Καμία policy στο
--    storage.objects: γράφει και σβήνει μόνο ο server, αφού η βάση ελέγξει το website.manage (website_upload_slot).
--    Ανέβασμα κατευθείαν από τον browser με signed upload URL. Ένα δημόσιο bucket δεν κρύβει μεμονωμένα αρχεία: όποιος
--    ξέρει τη διαδρομή διαβάζει το αρχείο, και πριν δημοσιευτεί η καταχώριση. Γι' αυτό οι διαδρομές είναι τυχαίες
--    (img/<uuid>.<ext>, video/<uuid>.<ext>) και δεν μαντεύονται· τις δίνει μόνο η βάση.
--    Τα συνημμένα της Συναίνεσης (π.χ. υπογεγραμμένο έντυπο) είναι προσωπικά: ζουν στο ΙΔΙΩΤΙΚΟ bucket «site-consents»
--    και ανοίγουν μόνο με signed URL από τον server.
--    Τα RPC που αλλάζουν ή σβήνουν μέσα επιστρέφουν removedKeys (όσα δεν χρησιμοποιεί πια καμία καταχώριση)· τα σβήνει
--    ο server (το Storage δεν επιτρέπει διαγραφή με SQL).
--  • Ίχνος ενεργειών: όχι ακόμα. Το «ενημερώθηκε από» (updated_by) και το ιστορικό Συναινέσεων καλύπτουν το Qα.

-- ───────────── Buckets ─────────────

do $$
declare
  v_site_mimes text[] := array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'video/mp4', 'video/webm'];
  v_consent_mimes text[] := array['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
begin
  if to_regclass('storage.buckets') is null then
    return;
  end if;
  if exists (
    select 1 from information_schema.columns
     where table_schema = 'storage' and table_name = 'buckets' and column_name = 'file_size_limit'
  ) and exists (
    select 1 from information_schema.columns
     where table_schema = 'storage' and table_name = 'buckets' and column_name = 'allowed_mime_types'
  ) then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('site', 'site', true, 104857600, v_site_mimes)
    on conflict (id) do nothing;
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('site-consents', 'site-consents', false, 10485760, v_consent_mimes)
    on conflict (id) do nothing;
  else
    insert into storage.buckets (id, name, public) values ('site', 'site', true) on conflict (id) do nothing;
    insert into storage.buckets (id, name, public) values ('site-consents', 'site-consents', false)
    on conflict (id) do nothing;
  end if;
end;
$$;

-- ───────────── Έλεγχοι τιμών ─────────────

-- Κείμενο χωρίς κενά στις άκρες, από 1 έως p_max χαρακτήρες. Το null περνά (το «υποχρεωτικό» το λέει το not null).
create function authz.website_text_ok(p text, p_max integer) returns boolean
language sql immutable set search_path = ''
as $$ select p = pg_catalog.btrim(p) and pg_catalog.length(p) between 1 and p_max; $$;

-- Λίστα κειμένων: 1 έως p_count στοιχεία, το καθένα έγκυρο κείμενο έως p_max.
create function authz.website_list_ok(p text[], p_count integer, p_max integer) returns boolean
language sql immutable set search_path = ''
as $$
  select pg_catalog.cardinality(p) between 1 and p_count
     and not exists (select 1 from unnest(p) x where not coalesce(authz.website_text_ok(x, p_max), false));
$$;

-- Κλειδί μέσου στο bucket «site»: μόνο όσα δίνει το website_upload_slot.
create function authz.website_key_ok(p text) returns boolean
language sql immutable set search_path = ''
as $$
  select p ~ '^(img/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp|avif)|video/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(mp4|webm))$';
$$;

-- Συνημμένο Συναίνεσης στο ιδιωτικό bucket «site-consents».
create function authz.website_consent_key_ok(p text) returns boolean
language sql immutable set search_path = ''
as $$
  select p ~ '^consent/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|jpg|png|webp)$';
$$;

-- CSS object-position, π.χ. «50% 30%».
create function authz.website_position_ok(p text) returns boolean
language sql immutable set search_path = ''
as $$ select p ~ '^(100|[1-9]?[0-9])% (100|[1-9]?[0-9])%$'; $$;

-- ───────────── Πίνακες ─────────────

-- Τομέας: περιοχή δουλειάς με δική της σελίδα· δεν χρειάζεται Συναίνεση.
create table public.website_sectors (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 80),
  name_el text not null check (authz.website_text_ok(name_el, 80)),
  name_en text check (authz.website_text_ok(name_en, 80)),
  intro_el text not null check (authz.website_text_ok(intro_el, 600)),
  intro_en text check (authz.website_text_ok(intro_en, 600)),
  -- Το brand γραφικό της κάρτας (κλάση CSS του site).
  graphic text not null check (graphic in ('motion', 'play', 'rec', 'flash', 'pattern', 'write')),
  is_shown boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);

-- Πακέτα και Υπηρεσίες του Καταλόγου ενός Τομέα (τιμές της σελίδας και προεπιλογή της φόρμας ενδιαφέροντος).
create table public.website_sector_items (
  sector_id uuid not null references public.website_sectors (id) on delete cascade,
  item_id uuid not null references public.catalogue_items (id) on delete cascade,
  primary key (sector_id, item_id)
);

create index website_sector_items_item_idx on public.website_sector_items (item_id);

-- Δουλειά: δείγμα στην Ιστοσελίδα. Με lead_el είναι case study με δική του σελίδα.
create table public.website_works (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 80),
  client_name text not null check (authz.website_text_ok(client_name, 120)),
  -- Εσωτερικό: ο Πελάτης του CRM, για αναφορά. Δεν δημοσιεύεται ποτέ.
  client_id uuid references public.clients (id) on delete set null,
  -- Δική μας παραγωγή χωρίς πελάτη: δεν χρειάζεται Συναίνεση.
  is_own_production boolean not null default false,
  -- Η ένδειξη «Case study» στο πλέγμα της αρχικής.
  is_featured boolean not null default false,
  industry_el text not null check (authz.website_text_ok(industry_el, 60)),
  -- Η ετικέτα της κάρτας στην αρχική (π.χ. «Reels»).
  services_el text not null check (authz.website_text_ok(services_el, 80)),
  -- «Τι κάναμε» στη σελίδα του case study: ένα στοιχείο ανά γραμμή.
  deeds_el text[] check (deeds_el is null or authz.website_list_ok(deeds_el, 12, 80)),
  summary_el text check (authz.website_text_ok(summary_el, 200)),
  summary_en text check (authz.website_text_ok(summary_en, 200)),
  lead_el text check (authz.website_text_ok(lead_el, 1200)),
  lead_en text check (authz.website_text_ok(lead_en, 1200)),
  -- Η meta description της σελίδας.
  description_el text check (authz.website_text_ok(description_el, 300)),
  shoot_date date,
  card_image_key text not null check (authz.website_key_ok(card_image_key)),
  card_image_alt_el text not null check (authz.website_text_ok(card_image_alt_el, 200)),
  card_image_position text check (authz.website_position_ok(card_image_position)),
  cover_key text check (authz.website_key_ok(cover_key)),
  -- Ξεχωριστό κάδρο του εξώφυλλου για οθόνες έως 900px.
  cover_mobile_key text check (authz.website_key_ok(cover_mobile_key)),
  cover_alt_el text check (authz.website_text_ok(cover_alt_el, 200)),
  cover_caption_el text check (authz.website_text_ok(cover_caption_el, 200)),
  brief_el text check (authz.website_text_ok(brief_el, 3000)),
  brief_en text check (authz.website_text_ok(brief_en, 3000)),
  shoot_el text check (authz.website_text_ok(shoot_el, 3000)),
  shoot_en text check (authz.website_text_ok(shoot_en, 3000)),
  -- null = τα αποτελέσματα εκκρεμούν.
  results_el text[] check (results_el is null or authz.website_list_ok(results_el, 8, 300)),
  reel_webm_key text check (authz.website_key_ok(reel_webm_key)),
  reel_mp4_key text check (authz.website_key_ok(reel_mp4_key)),
  reel_poster_key text check (authz.website_key_ok(reel_poster_key)),
  reel_alt_el text check (authz.website_text_ok(reel_alt_el, 200)),
  reel_caption text check (authz.website_text_ok(reel_caption, 60)),
  is_in_hero boolean not null default false,
  -- Η σειρά των reels στο hero (δική της, όχι του πλέγματος).
  hero_order integer,
  video_host text check (video_host in ('vimeo', 'youtube')),
  video_url text check (video_url ~ '^https://[^\s]+$' and length(video_url) <= 500),
  is_shown boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null,
  check (num_nonnulls(cover_key, cover_alt_el) in (0, 2)),
  check ((cover_caption_el is null and cover_mobile_key is null) or cover_key is not null),
  -- Η σελίδα του case study ανοίγει με εξώφυλλο.
  check (lead_el is null or cover_key is not null),
  check (not is_in_hero or (reel_mp4_key is not null and reel_poster_key is not null and reel_alt_el is not null)),
  check ((video_host is null) = (video_url is null))
);

create index website_works_client_idx on public.website_works (client_id);

create table public.website_work_sectors (
  work_id uuid not null references public.website_works (id) on delete cascade,
  sector_id uuid not null references public.website_sectors (id) on delete cascade,
  primary key (work_id, sector_id)
);

create index website_work_sectors_sector_idx on public.website_work_sectors (sector_id);

-- Gallery (μόνο εικόνες) και backstage (εικόνες ή βίντεο) ενός case study.
create table public.website_work_media (
  id uuid primary key default gen_random_uuid(),
  work_id uuid not null references public.website_works (id) on delete cascade,
  section text not null check (section in ('gallery', 'bts')),
  kind text not null check (kind in ('image', 'video')),
  key text not null check (authz.website_key_ok(key)),
  mp4_key text check (authz.website_key_ok(mp4_key)),
  poster_key text check (authz.website_key_ok(poster_key)),
  alt_el text not null check (authz.website_text_ok(alt_el, 200)),
  sort_order integer not null,
  check (section = 'bts' or kind = 'image'),
  check (kind = 'video' or (mp4_key is null and poster_key is null))
);

create index website_work_media_work_idx on public.website_work_media (work_id, section, sort_order);

-- Λογότυπο πελάτη (λευκή εκδοχή για σκούρο φόντο). Χωρίς εικόνα φαίνεται το όνομα ως κείμενο.
create table public.website_logos (
  id uuid primary key default gen_random_uuid(),
  client_name text not null check (authz.website_text_ok(client_name, 120)),
  client_id uuid references public.clients (id) on delete set null,
  image_key text check (authz.website_key_ok(image_key)),
  image_width integer check (image_width between 1 and 10000),
  image_height integer check (image_height between 1 and 10000),
  -- Το --w του CSS: πλάτος που ισορροπεί το οπτικό βάρος των λογοτύπων.
  display_width integer check (display_width between 1 and 1000),
  is_shown boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null,
  check (num_nonnulls(image_key, image_width, image_height, display_width) in (0, 4))
);

create index website_logos_client_idx on public.website_logos (client_id);

-- Κάρτα Ομάδας. Το user_id χρησιμεύει μόνο για προσυμπλήρωση· δεν δημοσιεύεται.
create table public.website_team (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.team_users (user_id) on delete set null,
  name text not null check (authz.website_text_ok(name, 80)),
  name_en text check (authz.website_text_ok(name_en, 80)),
  title_el text not null check (authz.website_text_ok(title_el, 80)),
  title_en text check (authz.website_text_ok(title_en, 80)),
  photo_key text not null check (authz.website_key_ok(photo_key)),
  -- CSS object-position που ευθυγραμμίζει τα μάτια.
  focus text check (authz.website_position_ok(focus)),
  -- Η φαρδιά κάρτα με την ομαδική φωτογραφία.
  is_wide boolean not null default false,
  is_shown boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);

create index website_team_user_idx on public.website_team (user_id);

-- Συναίνεση δημοσίευσης: ιστορικό μόνο προσθήκης. Το created_at είναι clock_timestamp(), ώστε δύο εγγραφές στην ίδια
-- συναλλαγή να έχουν σειρά.
create table public.website_consents (
  id uuid primary key default gen_random_uuid(),
  subject_kind text not null check (subject_kind in ('work', 'logo', 'team')),
  subject_id uuid not null,
  action text not null check (action in ('given', 'revoked')),
  given_on date not null,
  how text not null check (authz.website_text_ok(how, 500)),
  attachment_key text check (authz.website_consent_key_ok(attachment_key)),
  recorded_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default clock_timestamp()
);

create index website_consents_subject_idx on public.website_consents (subject_kind, subject_id, created_at desc);

alter table public.website_sectors enable row level security;
alter table public.website_sector_items enable row level security;
alter table public.website_works enable row level security;
alter table public.website_work_sectors enable row level security;
alter table public.website_work_media enable row level security;
alter table public.website_logos enable row level security;
alter table public.website_team enable row level security;
alter table public.website_consents enable row level security;

-- ───────────── Βοηθητικές ─────────────

create function authz.require_website_manage() returns void
language plpgsql stable security definer set search_path = ''
as $$
begin
  if authz.scope('website.manage') is distinct from 'all' then
    raise exception 'Δεν έχεις Δικαίωμα για αυτή την ενέργεια' using errcode = '42501';
  end if;
end;
$$;

-- Τρέχουσα Συναίνεση: η πιο πρόσφατη εγγραφή είναι «given».
create function authz.website_consent_current(p_kind text, p_id uuid) returns boolean
language plpgsql stable security definer set search_path = ''
as $$
begin
  return (
  select coalesce((
    select c.action = 'given'
      from public.website_consents c
     where c.subject_kind = p_kind and c.subject_id = p_id
     order by c.created_at desc, c.id desc
     limit 1), false));
end;
$$;

-- Φαίνεται δημόσια μια Δουλειά; (Η βάση ήδη δεν αφήνει is_shown χωρίς Συναίνεση· εδώ ξανά, για ασφάλεια.)
create function authz.website_work_public(p_id uuid) returns boolean
language plpgsql stable security definer set search_path = ''
as $$
begin
  return (
  select exists (
    select 1 from public.website_works w
     where w.id = p_id and w.is_shown and (w.is_own_production or authz.website_consent_current('work', w.id))));
end;
$$;

-- Ο πίνακας ενός είδους καταχώρισης· null για άγνωστο είδος.
create function authz.website_table(p_kind text) returns text
language sql immutable set search_path = ''
as $$
  select case p_kind
    when 'sector' then 'website_sectors'
    when 'work' then 'website_works'
    when 'logo' then 'website_logos'
    when 'team' then 'website_team'
  end;
$$;

create function authz.website_table_of(p_kind text) returns text
language plpgsql immutable set search_path = ''
as $$
declare
  v text := authz.website_table(p_kind);
begin
  if v is null then
    raise exception 'Άγνωστο είδος καταχώρισης' using errcode = 'P0001';
  end if;
  return v;
end;
$$;

-- Χρησιμοποιεί ακόμα κάποια καταχώριση αυτό το κλειδί;
create function authz.website_key_in_use(p_key text) returns boolean
language plpgsql stable security definer set search_path = ''
as $$
begin
  return (
  select exists (
      select 1 from public.website_works w
       where p_key in (w.card_image_key, w.cover_key, w.cover_mobile_key, w.reel_webm_key, w.reel_mp4_key,
                       w.reel_poster_key))
    or exists (select 1 from public.website_work_media m where p_key in (m.key, m.mp4_key, m.poster_key))
    or exists (select 1 from public.website_logos l where l.image_key = p_key)
    or exists (select 1 from public.website_team t where t.photo_key = p_key));
end;
$$;

-- Από τα κλειδιά που είχε μια καταχώριση, όσα δεν χρησιμοποιούνται πια → για σβήσιμο από τον server.
create function authz.website_unused_keys(p_keys text[]) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  return (
  select coalesce(jsonb_agg(distinct k order by k), '[]'::jsonb)
    from unnest(coalesce(p_keys, '{}')) k
   where k is not null and not authz.website_key_in_use(k));
end;
$$;

-- Τα κλειδιά μέσων μιας Δουλειάς (και των μέσων του case study της).
create function authz.website_work_keys(p_id uuid) returns text[]
language plpgsql stable security definer set search_path = ''
as $$
begin
  return (
  select coalesce((
    select array[w.card_image_key, w.cover_key, w.cover_mobile_key, w.reel_webm_key, w.reel_mp4_key, w.reel_poster_key]
      from public.website_works w where w.id = p_id), '{}')
    || coalesce((
    select array_agg(k) from public.website_work_media m, unnest(array[m.key, m.mp4_key, m.poster_key]) k
     where m.work_id = p_id), '{}'));
end;
$$;

-- Κείμενο από το jsonb: χωρίς κενά στις άκρες, κενό = null.
create function authz.website_txt(p jsonb, p_key text) returns text
language sql immutable set search_path = ''
as $$ select nullif(pg_catalog.btrim(p ->> p_key), ''); $$;

create function authz.website_required(p jsonb, p_key text, p_label text) returns text
language plpgsql immutable set search_path = ''
as $$
declare
  v text := authz.website_txt(p, p_key);
begin
  if v is null then
    raise exception 'Συμπλήρωσε: %', p_label using errcode = 'P0001';
  end if;
  return v;
end;
$$;

create function authz.website_uuid_list(p jsonb) returns uuid[]
language sql immutable set search_path = ''
as $$
  select case when p is null or jsonb_typeof(p) <> 'array' then '{}'::uuid[]
    else coalesce((select array_agg(distinct x::uuid) from jsonb_array_elements_text(p) x where x is not null), '{}') end;
$$;

-- Λίστα κειμένων· κενή λίστα = null (π.χ. αποτελέσματα που εκκρεμούν).
create function authz.website_text_list(p jsonb) returns text[]
language sql immutable set search_path = ''
as $$
  select case when p is null or jsonb_typeof(p) <> 'array' then null
    else (select array_agg(pg_catalog.btrim(e.x) order by e.o)
            from jsonb_array_elements_text(p) with ordinality as e (x, o)
           where pg_catalog.btrim(e.x) <> '') end;
$$;

create function authz.website_slug(p jsonb) returns text
language plpgsql immutable set search_path = ''
as $$
declare
  v text := lower(authz.website_required(p, 'slug', 'διεύθυνση (slug)'));
begin
  if v !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or length(v) > 80 then
    raise exception 'Η διεύθυνση (slug) έχει μόνο λατινικά πεζά, αριθμούς και παύλες, π.χ. «kafe-kentro»'
      using errcode = 'P0001';
  end if;
  return v;
end;
$$;

create function authz.website_consent_json(p_kind text, p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  return (
  select jsonb_build_object(
    'isGiven', authz.website_consent_current(p_kind, p_id),
    'history', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', c.id, 'action', c.action, 'givenOn', c.given_on, 'how', c.how,
               'hasAttachment', c.attachment_key is not null, 'createdAt', c.created_at,
               'recordedByName', (select u.name from public.team_users u where u.user_id = c.recorded_by))
             order by c.created_at desc, c.id desc)
        from public.website_consents c
       where c.subject_kind = p_kind and c.subject_id = p_id), '[]'::jsonb)));
end;
$$;

-- ───────────── Κανόνες για όλους (triggers) ─────────────

-- Πότε/ποιος, και: χωρίς τρέχουσα Συναίνεση δεν δημοσιεύεται (εκτός από δική μας παραγωγή και Τομείς).
create function authz.website_guard_row() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_kind text := case tg_table_name
    when 'website_works' then 'work' when 'website_logos' then 'logo' when 'website_team' then 'team' end;
begin
  if tg_op = 'INSERT' then
    new.created_at := now();
  elsif new.id <> old.id or new.created_at is distinct from old.created_at then
    raise exception 'Το αναγνωριστικό μιας καταχώρισης της Ιστοσελίδας δεν αλλάζει' using errcode = 'P0001';
  end if;
  new.updated_at := now();
  new.updated_by := auth.uid();
  if v_kind is not null and new.is_shown
     and not coalesce((to_jsonb(new) ->> 'is_own_production')::boolean, false)
     and not authz.website_consent_current(v_kind, new.id) then
    raise exception 'Χωρίς Συναίνεση δημοσίευσης δεν φαίνεται στην Ιστοσελίδα· κατέγραψε πρώτα τη Συναίνεση'
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger website_sectors_guard before insert or update on public.website_sectors
  for each row execute function authz.website_guard_row();
create trigger website_works_guard before insert or update on public.website_works
  for each row execute function authz.website_guard_row();
create trigger website_logos_guard before insert or update on public.website_logos
  for each row execute function authz.website_guard_row();
create trigger website_team_guard before insert or update on public.website_team
  for each row execute function authz.website_guard_row();

-- Το ιστορικό Συναινέσεων δεν αλλάζει και δεν σβήνεται.
create function authz.website_consent_append_only() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  raise exception 'Το ιστορικό Συναινέσεων δεν αλλάζει· μια ανάκληση γράφεται ως νέα εγγραφή' using errcode = 'P0001';
end;
$$;

create trigger website_consents_append_only before update or delete on public.website_consents
  for each row execute function authz.website_consent_append_only();

-- Η ανάκληση κατεβάζει αμέσως την καταχώριση (και τη δική μας παραγωγή, αν κάποιος ανακάλεσε ρητά).
create function authz.website_consent_revoked() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.action = 'revoked' then
    if new.subject_kind = 'work' then
      update public.website_works w set is_shown = false where w.id = new.subject_id and w.is_shown;
    elsif new.subject_kind = 'logo' then
      update public.website_logos l set is_shown = false where l.id = new.subject_id and l.is_shown;
    else
      update public.website_team t set is_shown = false where t.id = new.subject_id and t.is_shown;
    end if;
  end if;
  return null;
end;
$$;

create trigger website_consents_revoked after insert on public.website_consents
  for each row execute function authz.website_consent_revoked();

-- ───────────── Δημόσια ανάγνωση (anon, authenticated) ─────────────

-- { sectors: [{ slug, name, intro, graphic }],
--   works: [{ slug, clientName, industry, services, summary, isFeatured, hasStory, card: { key, alt, position } }],
--   reels: [{ slug, clientName, caption, webm, mp4, poster, alt }]   (σειρά hero_order, id),
--   logos: [{ name, image, width, height, displayWidth }],
--   team: [{ name, title, photo, focus, isWide }] }  — οι υπόλοιπες λίστες με sort_order, id.
create function public.website_home() returns jsonb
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
        from public.website_works w where authz.website_work_public(w.id)), '[]'::jsonb),
    'reels', coalesce((
      select jsonb_agg(jsonb_build_object(
               'slug', w.slug, 'clientName', w.client_name, 'caption', w.reel_caption, 'webm', w.reel_webm_key,
               'mp4', w.reel_mp4_key, 'poster', w.reel_poster_key, 'alt', w.reel_alt_el)
             order by w.hero_order nulls last, w.id)
        from public.website_works w
       where w.is_in_hero and w.reel_mp4_key is not null and authz.website_work_public(w.id)), '[]'::jsonb),
    'logos', coalesce((
      select jsonb_agg(jsonb_build_object(
               'name', l.client_name, 'image', l.image_key, 'width', l.image_width, 'height', l.image_height,
               'displayWidth', l.display_width)
             order by l.sort_order, l.id)
        from public.website_logos l
       where l.is_shown and authz.website_consent_current('logo', l.id)), '[]'::jsonb),
    'team', coalesce((
      select jsonb_agg(jsonb_build_object(
               'name', t.name, 'title', t.title_el, 'photo', t.photo_key, 'focus', t.focus, 'isWide', t.is_wide)
             order by t.sort_order, t.id)
        from public.website_team t
       where t.is_shown and authz.website_consent_current('team', t.id)), '[]'::jsonb));
$$;

-- Η σελίδα ενός case study. null όταν δεν δημοσιεύεται ή δεν έχει ιστορία.
-- next = το επόμενο δημοσιευμένο case study με sort_order, και μετά το τελευταίο το πρώτο· null αν είναι το μόνο.
create function public.website_work(p_slug text) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_work public.website_works;
  v_next jsonb;
begin
  select w.* into v_work from public.website_works w
   where w.slug = p_slug and w.lead_el is not null and authz.website_work_public(w.id);
  if not found then
    return null;
  end if;
  select jsonb_build_object('slug', n.slug, 'clientName', n.client_name) into v_next
    from public.website_works n
   where n.id <> v_work.id and n.lead_el is not null and authz.website_work_public(n.id)
   order by ((n.sort_order, n.id) > (v_work.sort_order, v_work.id)) desc, n.sort_order, n.id
   limit 1;
  return jsonb_build_object(
    'slug', v_work.slug, 'clientName', v_work.client_name, 'industry', v_work.industry_el,
    'services', v_work.services_el, 'deeds', to_jsonb(coalesce(v_work.deeds_el, '{}')),
    'summary', v_work.summary_el, 'lead', v_work.lead_el, 'description', v_work.description_el,
    'shootDate', v_work.shoot_date,
    'cover', jsonb_build_object('key', v_work.cover_key, 'mobileKey', v_work.cover_mobile_key,
                                'alt', v_work.cover_alt_el, 'caption', v_work.cover_caption_el),
    'brief', v_work.brief_el, 'shoot', v_work.shoot_el, 'results', to_jsonb(v_work.results_el),
    'gallery', coalesce((
      select jsonb_agg(jsonb_build_object('key', m.key, 'alt', m.alt_el) order by m.sort_order, m.id)
        from public.website_work_media m where m.work_id = v_work.id and m.section = 'gallery'), '[]'::jsonb),
    'bts', coalesce((
      select jsonb_agg(jsonb_build_object('kind', m.kind, 'key', m.key, 'mp4', m.mp4_key, 'poster', m.poster_key,
                                          'alt', m.alt_el)
             order by m.sort_order, m.id)
        from public.website_work_media m where m.work_id = v_work.id and m.section = 'bts'), '[]'::jsonb),
    'next', v_next);
end;
$$;

-- Οι διευθύνσεις των δημοσιευμένων case studies (static params, sitemap).
create function public.website_work_slugs() returns text[]
language sql stable security definer set search_path = ''
as $$
  select coalesce(array_agg(w.slug order by w.sort_order, w.id), '{}')
    from public.website_works w where w.lead_el is not null and authz.website_work_public(w.id);
$$;

-- ───────────── Διαχείριση: λίστα ─────────────

create function authz.website_manage_work_json(w public.website_works) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  return (
  select jsonb_build_object(
    'id', w.id, 'slug', w.slug, 'clientName', w.client_name, 'clientId', w.client_id,
    'isOwnProduction', w.is_own_production, 'isFeatured', w.is_featured, 'industryEl', w.industry_el,
    'servicesEl', w.services_el, 'deedsEl', to_jsonb(w.deeds_el), 'summaryEl', w.summary_el, 'summaryEn', w.summary_en,
    'leadEl', w.lead_el, 'leadEn', w.lead_en, 'descriptionEl', w.description_el, 'shootDate', w.shoot_date,
    'cardImageKey', w.card_image_key, 'cardImageAltEl', w.card_image_alt_el,
    'cardImagePosition', w.card_image_position, 'coverKey', w.cover_key, 'coverMobileKey', w.cover_mobile_key,
    'coverAltEl', w.cover_alt_el, 'coverCaptionEl', w.cover_caption_el, 'briefEl', w.brief_el, 'briefEn', w.brief_en,
    'shootEl', w.shoot_el, 'shootEn', w.shoot_en, 'resultsEl', to_jsonb(w.results_el),
    'reelWebmKey', w.reel_webm_key, 'reelMp4Key', w.reel_mp4_key, 'reelPosterKey', w.reel_poster_key,
    'reelAltEl', w.reel_alt_el, 'reelCaption', w.reel_caption, 'isInHero', w.is_in_hero, 'heroOrder', w.hero_order,
    'videoHost', w.video_host, 'videoUrl', w.video_url,
    'sectorIds', coalesce((select jsonb_agg(x.sector_id order by x.sector_id)
                             from public.website_work_sectors x where x.work_id = w.id), '[]'::jsonb),
    'media', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', m.id, 'section', m.section, 'kind', m.kind, 'key', m.key, 'mp4Key', m.mp4_key,
               'posterKey', m.poster_key, 'altEl', m.alt_el, 'sortOrder', m.sort_order)
             order by m.section, m.sort_order, m.id)
        from public.website_work_media m where m.work_id = w.id), '[]'::jsonb),
    'isShown', w.is_shown, 'sortOrder', w.sort_order, 'updatedAt', w.updated_at,
    'updatedByName', (select u.name from public.team_users u where u.user_id = w.updated_by),
    'consent', authz.website_consent_json('work', w.id)));
end;
$$;

-- Όλα, και τα κρυφά, με την τρέχουσα Συναίνεση και το ιστορικό της:
-- { sectors: [...], works: [... media, sectorIds, consent], logos: [... consent], team: [... consent],
--   catalogue: [{ id, kind, name }], teamUsers: [{ userId, name }] }
create function public.website_manage_list() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform authz.require_website_manage();
  return jsonb_build_object(
    'sectors', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', s.id, 'slug', s.slug, 'nameEl', s.name_el, 'nameEn', s.name_en, 'introEl', s.intro_el,
               'introEn', s.intro_en, 'graphic', s.graphic,
               'itemIds', coalesce((select jsonb_agg(i.item_id order by i.item_id)
                                      from public.website_sector_items i where i.sector_id = s.id), '[]'::jsonb),
               'isShown', s.is_shown, 'sortOrder', s.sort_order, 'updatedAt', s.updated_at,
               'updatedByName', (select u.name from public.team_users u where u.user_id = s.updated_by))
             order by s.sort_order, s.id)
        from public.website_sectors s), '[]'::jsonb),
    'works', coalesce((
      select jsonb_agg(authz.website_manage_work_json(w) order by w.sort_order, w.id)
        from public.website_works w), '[]'::jsonb),
    'logos', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', l.id, 'clientName', l.client_name, 'clientId', l.client_id, 'imageKey', l.image_key,
               'imageWidth', l.image_width, 'imageHeight', l.image_height, 'displayWidth', l.display_width,
               'isShown', l.is_shown, 'sortOrder', l.sort_order, 'updatedAt', l.updated_at,
               'updatedByName', (select u.name from public.team_users u where u.user_id = l.updated_by),
               'consent', authz.website_consent_json('logo', l.id))
             order by l.sort_order, l.id)
        from public.website_logos l), '[]'::jsonb),
    'team', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', t.id, 'userId', t.user_id, 'name', t.name, 'nameEn', t.name_en, 'titleEl', t.title_el,
               'titleEn', t.title_en, 'photoKey', t.photo_key, 'focus', t.focus, 'isWide', t.is_wide,
               'isShown', t.is_shown, 'sortOrder', t.sort_order, 'updatedAt', t.updated_at,
               'updatedByName', (select u.name from public.team_users u where u.user_id = t.updated_by),
               'consent', authz.website_consent_json('team', t.id))
             order by t.sort_order, t.id)
        from public.website_team t), '[]'::jsonb),
    'catalogue', coalesce((
      select jsonb_agg(jsonb_build_object('id', c.id, 'kind', c.kind, 'name', c.name) order by c.kind, lower(c.name), c.id)
        from public.catalogue_items c where c.retired_at is null), '[]'::jsonb),
    'teamUsers', coalesce((
      select jsonb_agg(jsonb_build_object('userId', u.user_id, 'name', u.name) order by u.name, u.user_id)
        from public.team_users u where u.is_active), '[]'::jsonb));
end;
$$;

-- ───────────── Διαχείριση: αποθήκευση ─────────────

-- { id?, slug, nameEl, nameEn, introEl, introEn, graphic, itemIds } → { id }
create function public.website_sector_save(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_id uuid;
  v_slug text;
  v_items uuid[];
  v_graphic text;
begin
  perform authz.require_website_manage();
  v_id := nullif(p ->> 'id', '')::uuid;
  v_slug := authz.website_slug(p);
  v_items := authz.website_uuid_list(p -> 'itemIds');
  v_graphic := p ->> 'graphic';
  if v_graphic is null or v_graphic not in ('motion', 'play', 'rec', 'flash', 'pattern', 'write') then
    raise exception 'Διάλεξε γραφικό για τον Τομέα' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.website_sectors s where s.slug = v_slug and s.id is distinct from v_id) then
    raise exception 'Υπάρχει ήδη Τομέας με αυτή τη διεύθυνση' using errcode = 'P0001';
  end if;
  if exists (select 1 from unnest(v_items) i where not exists (select 1 from public.catalogue_items c where c.id = i)) then
    raise exception 'Ένα Πακέτο ή μια Υπηρεσία δεν υπάρχει πια' using errcode = 'P0001';
  end if;
  if v_id is null then
    insert into public.website_sectors (slug, name_el, name_en, intro_el, intro_en, graphic, sort_order)
    values (v_slug, authz.website_required(p, 'nameEl', 'όνομα'), authz.website_txt(p, 'nameEn'),
            authz.website_required(p, 'introEl', 'εισαγωγή'), authz.website_txt(p, 'introEn'), v_graphic,
            coalesce((select max(s.sort_order) from public.website_sectors s), 0) + 1)
    returning id into v_id;
  else
    update public.website_sectors s
       set slug = v_slug, name_el = authz.website_required(p, 'nameEl', 'όνομα'), name_en = authz.website_txt(p, 'nameEn'),
           intro_el = authz.website_required(p, 'introEl', 'εισαγωγή'), intro_en = authz.website_txt(p, 'introEn'),
           graphic = v_graphic
     where s.id = v_id;
    if not found then
      raise exception 'Ο Τομέας δεν βρέθηκε' using errcode = 'P0001';
    end if;
  end if;
  delete from public.website_sector_items i where i.sector_id = v_id and not (i.item_id = any (v_items));
  insert into public.website_sector_items (sector_id, item_id)
  select v_id, i from unnest(v_items) i on conflict do nothing;
  return jsonb_build_object('id', v_id);
end;
$$;

-- { id?, slug, clientName, clientId, isOwnProduction, isFeatured, industryEl, servicesEl, deedsEl, summaryEl, summaryEn,
--   leadEl, leadEn, descriptionEl, shootDate, cardImageKey, cardImageAltEl, cardImagePosition, coverKey, coverMobileKey,
--   coverAltEl, coverCaptionEl, briefEl, briefEn, shootEl, shootEn, resultsEl, reelWebmKey, reelMp4Key, reelPosterKey,
--   reelAltEl, reelCaption, isInHero, heroOrder, videoHost, videoUrl, sectorIds } → { id, removedKeys }
-- Το is_shown δεν αλλάζει εδώ (website_set_shown). Δημοσιευμένη Δουλειά που γίνεται «όχι δική μας» χωρίς Συναίνεση
-- απορρίπτεται από τον κανόνα της βάσης.
create function public.website_work_save(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_id uuid;
  v_slug text;
  v_sectors uuid[];
  v_client uuid;
  v_old text[];
begin
  perform authz.require_website_manage();
  v_id := nullif(p ->> 'id', '')::uuid;
  v_client := nullif(p ->> 'clientId', '')::uuid;
  v_slug := authz.website_slug(p);
  v_sectors := authz.website_uuid_list(p -> 'sectorIds');
  if exists (select 1 from public.website_works w where w.slug = v_slug and w.id is distinct from v_id) then
    raise exception 'Υπάρχει ήδη Δουλειά με αυτή τη διεύθυνση' using errcode = 'P0001';
  end if;
  if exists (select 1 from unnest(v_sectors) s where not exists (select 1 from public.website_sectors x where x.id = s)) then
    raise exception 'Ένας Τομέας δεν υπάρχει πια' using errcode = 'P0001';
  end if;
  if v_client is not null and not exists (select 1 from public.clients c where c.id = v_client) then
    raise exception 'Ο Πελάτης δεν βρέθηκε' using errcode = 'P0001';
  end if;
  if v_id is null then
    insert into public.website_works (slug, client_name, industry_el, services_el, card_image_key, card_image_alt_el, sort_order)
    values (v_slug, authz.website_required(p, 'clientName', 'όνομα πελάτη'),
            authz.website_required(p, 'industryEl', 'κλάδος'), authz.website_required(p, 'servicesEl', 'υπηρεσίες'),
            authz.website_required(p, 'cardImageKey', 'εικόνα κάρτας'),
            authz.website_required(p, 'cardImageAltEl', 'περιγραφή εικόνας κάρτας'),
            coalesce((select max(w.sort_order) from public.website_works w), 0) + 1)
    returning id into v_id;
  else
    perform 1 from public.website_works w where w.id = v_id for update;
    if not found then
      raise exception 'Η Δουλειά δεν βρέθηκε' using errcode = 'P0001';
    end if;
    v_old := authz.website_work_keys(v_id);
  end if;
  update public.website_works w
     set slug = v_slug,
         client_name = authz.website_required(p, 'clientName', 'όνομα πελάτη'),
         client_id = v_client,
         is_own_production = coalesce((p ->> 'isOwnProduction')::boolean, false),
         is_featured = coalesce((p ->> 'isFeatured')::boolean, false),
         industry_el = authz.website_required(p, 'industryEl', 'κλάδος'),
         services_el = authz.website_required(p, 'servicesEl', 'υπηρεσίες'),
         deeds_el = authz.website_text_list(p -> 'deedsEl'),
         summary_el = authz.website_txt(p, 'summaryEl'), summary_en = authz.website_txt(p, 'summaryEn'),
         lead_el = authz.website_txt(p, 'leadEl'), lead_en = authz.website_txt(p, 'leadEn'),
         description_el = authz.website_txt(p, 'descriptionEl'),
         shoot_date = authz.website_txt(p, 'shootDate')::date,
         card_image_key = authz.website_required(p, 'cardImageKey', 'εικόνα κάρτας'),
         card_image_alt_el = authz.website_required(p, 'cardImageAltEl', 'περιγραφή εικόνας κάρτας'),
         card_image_position = authz.website_txt(p, 'cardImagePosition'),
         cover_key = authz.website_txt(p, 'coverKey'), cover_mobile_key = authz.website_txt(p, 'coverMobileKey'),
         cover_alt_el = authz.website_txt(p, 'coverAltEl'), cover_caption_el = authz.website_txt(p, 'coverCaptionEl'),
         brief_el = authz.website_txt(p, 'briefEl'), brief_en = authz.website_txt(p, 'briefEn'),
         shoot_el = authz.website_txt(p, 'shootEl'), shoot_en = authz.website_txt(p, 'shootEn'),
         results_el = authz.website_text_list(p -> 'resultsEl'),
         reel_webm_key = authz.website_txt(p, 'reelWebmKey'), reel_mp4_key = authz.website_txt(p, 'reelMp4Key'),
         reel_poster_key = authz.website_txt(p, 'reelPosterKey'), reel_alt_el = authz.website_txt(p, 'reelAltEl'),
         reel_caption = authz.website_txt(p, 'reelCaption'),
         is_in_hero = coalesce((p ->> 'isInHero')::boolean, false),
         hero_order = authz.website_txt(p, 'heroOrder')::integer,
         video_host = authz.website_txt(p, 'videoHost'), video_url = authz.website_txt(p, 'videoUrl')
   where w.id = v_id;
  delete from public.website_work_sectors x where x.work_id = v_id and not (x.sector_id = any (v_sectors));
  insert into public.website_work_sectors (work_id, sector_id)
  select v_id, s from unnest(v_sectors) s on conflict do nothing;
  return jsonb_build_object('id', v_id, 'removedKeys', authz.website_unused_keys(v_old));
end;
$$;

-- Τα μέσα ενός case study: η λίστα αντικαθιστά την παλιά, με τη σειρά της.
-- p_media = [{ section, kind, key, mp4Key, posterKey, altEl }] → { removedKeys }
create function public.website_work_set_media(p_work uuid, p_media jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_old text[];
begin
  perform authz.require_website_manage();
  perform 1 from public.website_works w where w.id = p_work for update;
  if not found then
    raise exception 'Η Δουλειά δεν βρέθηκε' using errcode = 'P0001';
  end if;
  if p_media is null or jsonb_typeof(p_media) <> 'array' then
    raise exception 'Τα μέσα δεν διαβάστηκαν· δοκίμασε ξανά' using errcode = 'P0001';
  end if;
  if jsonb_array_length(p_media) > 60 then
    raise exception 'Έως 60 μέσα ανά Δουλειά' using errcode = 'P0001';
  end if;
  select coalesce(array_agg(k), '{}') into v_old
    from public.website_work_media m, unnest(array[m.key, m.mp4_key, m.poster_key]) k
   where m.work_id = p_work;
  delete from public.website_work_media m where m.work_id = p_work;
  insert into public.website_work_media (work_id, section, kind, key, mp4_key, poster_key, alt_el, sort_order)
  select p_work, e.value ->> 'section', e.value ->> 'kind', authz.website_required(e.value, 'key', 'αρχείο μέσου'),
         authz.website_txt(e.value, 'mp4Key'), authz.website_txt(e.value, 'posterKey'),
         authz.website_required(e.value, 'altEl', 'περιγραφή μέσου'), e.o::integer
    from jsonb_array_elements(p_media) with ordinality as e (value, o);
  update public.website_works w set updated_at = now() where w.id = p_work;
  return jsonb_build_object('removedKeys', authz.website_unused_keys(v_old));
end;
$$;

-- { id?, clientName, clientId, imageKey, imageWidth, imageHeight, displayWidth } → { id, removedKeys }
-- Χωρίς imageKey το λογότυπο φαίνεται ως κείμενο (το όνομα) και οι διαστάσεις μένουν κενές.
create function public.website_logo_save(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_id uuid;
  v_client uuid;
  v_name text;
  v_key text;
  v_old text[];
begin
  perform authz.require_website_manage();
  v_id := nullif(p ->> 'id', '')::uuid;
  v_client := nullif(p ->> 'clientId', '')::uuid;
  v_name := authz.website_required(p, 'clientName', 'όνομα πελάτη');
  v_key := authz.website_txt(p, 'imageKey');
  if v_client is not null and not exists (select 1 from public.clients c where c.id = v_client) then
    raise exception 'Ο Πελάτης δεν βρέθηκε' using errcode = 'P0001';
  end if;
  if v_key is not null and num_nonnulls(p ->> 'imageWidth', p ->> 'imageHeight', p ->> 'displayWidth') < 3 then
    raise exception 'Το λογότυπο θέλει διαστάσεις εικόνας και πλάτος προβολής' using errcode = 'P0001';
  end if;
  if v_id is null then
    insert into public.website_logos (client_name, sort_order)
    values (v_name, coalesce((select max(l.sort_order) from public.website_logos l), 0) + 1)
    returning id into v_id;
  else
    select array[l.image_key] into v_old from public.website_logos l where l.id = v_id for update;
    if not found then
      raise exception 'Το λογότυπο δεν βρέθηκε' using errcode = 'P0001';
    end if;
  end if;
  update public.website_logos l
     set client_name = v_name, client_id = v_client, image_key = v_key,
         image_width = case when v_key is not null then (p ->> 'imageWidth')::integer end,
         image_height = case when v_key is not null then (p ->> 'imageHeight')::integer end,
         display_width = case when v_key is not null then (p ->> 'displayWidth')::integer end
   where l.id = v_id;
  return jsonb_build_object('id', v_id, 'removedKeys', authz.website_unused_keys(v_old));
end;
$$;

-- { id?, userId, name, nameEn, titleEl, titleEn, photoKey, focus, isWide } → { id, removedKeys }
create function public.website_team_save(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_id uuid;
  v_user uuid;
  v_old text[];
begin
  perform authz.require_website_manage();
  v_id := nullif(p ->> 'id', '')::uuid;
  v_user := nullif(p ->> 'userId', '')::uuid;
  if v_user is not null and not exists (select 1 from public.team_users u where u.user_id = v_user) then
    raise exception 'Ο Χρήστης δεν βρέθηκε' using errcode = 'P0001';
  end if;
  if v_id is null then
    insert into public.website_team (name, title_el, photo_key, sort_order)
    values (authz.website_required(p, 'name', 'όνομα'), authz.website_required(p, 'titleEl', 'ρόλος'),
            authz.website_required(p, 'photoKey', 'φωτογραφία'),
            coalesce((select max(t.sort_order) from public.website_team t), 0) + 1)
    returning id into v_id;
  else
    select array[t.photo_key] into v_old from public.website_team t where t.id = v_id for update;
    if not found then
      raise exception 'Η κάρτα Ομάδας δεν βρέθηκε' using errcode = 'P0001';
    end if;
  end if;
  update public.website_team t
     set user_id = v_user, name = authz.website_required(p, 'name', 'όνομα'), name_en = authz.website_txt(p, 'nameEn'),
         title_el = authz.website_required(p, 'titleEl', 'ρόλος'), title_en = authz.website_txt(p, 'titleEn'),
         photo_key = authz.website_required(p, 'photoKey', 'φωτογραφία'), focus = authz.website_txt(p, 'focus'),
         is_wide = coalesce((p ->> 'isWide')::boolean, false)
   where t.id = v_id;
  return jsonb_build_object('id', v_id, 'removedKeys', authz.website_unused_keys(v_old));
end;
$$;

-- ───────────── Διαχείριση: κοινές ενέργειες (p_kind: sector | work | logo | team) ─────────────

-- «Φαίνεται στην Ιστοσελίδα». Χωρίς τρέχουσα Συναίνεση το «ναι» απορρίπτεται από τον κανόνα της βάσης.
create function public.website_set_shown(p_kind text, p_id uuid, p_shown boolean) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_rows integer;
begin
  perform authz.require_website_manage();
  execute format('update public.%I set is_shown = $1 where id = $2', authz.website_table_of(p_kind))
    using coalesce(p_shown, false), p_id;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then
    raise exception 'Η καταχώριση δεν βρέθηκε' using errcode = 'P0001';
  end if;
end;
$$;

-- Μία θέση πάνω ή κάτω (p_direction: up | down). Στην άκρη δεν αλλάζει τίποτα.
create function public.website_reorder(p_kind text, p_id uuid, p_direction text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_table text;
  v_sort integer;
  v_other uuid;
  v_other_sort integer;
begin
  perform authz.require_website_manage();
  v_table := authz.website_table_of(p_kind);
  if p_direction is null or p_direction not in ('up', 'down') then
    raise exception 'Άγνωστη κατεύθυνση' using errcode = 'P0001';
  end if;
  execute format('select sort_order from public.%I where id = $1 for update', v_table) into v_sort using p_id;
  if v_sort is null then
    raise exception 'Η καταχώριση δεν βρέθηκε' using errcode = 'P0001';
  end if;
  if p_direction = 'up' then
    execute format('select id, sort_order from public.%I where (sort_order, id) < ($1, $2)'
                   || ' order by sort_order desc, id desc limit 1 for update', v_table)
      into v_other, v_other_sort using v_sort, p_id;
  else
    execute format('select id, sort_order from public.%I where (sort_order, id) > ($1, $2)'
                   || ' order by sort_order, id limit 1 for update', v_table)
      into v_other, v_other_sort using v_sort, p_id;
  end if;
  if v_other is null then
    return;
  end if;
  -- Ανταλλαγή θέσεων· με ίσα sort_order η σειρά ξεκαθαρίζει με ±1.
  execute format('update public.%I set sort_order = $1 where id = $2', v_table) using v_other_sort, p_id;
  execute format('update public.%I set sort_order = $1 where id = $2', v_table)
    using case when v_other_sort = v_sort then v_sort + case when p_direction = 'up' then 1 else -1 end else v_sort end,
          v_other;
end;
$$;

-- Διαγραφή: μόνο ό,τι δεν φαίνεται. Το ιστορικό Συναινέσεων μένει. → { removedKeys }
create function public.website_delete(p_kind text, p_id uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_table text;
  v_shown boolean;
  v_keys text[] := '{}';
begin
  perform authz.require_website_manage();
  v_table := authz.website_table_of(p_kind);
  execute format('select is_shown from public.%I where id = $1 for update', v_table) into v_shown using p_id;
  if v_shown is null then
    raise exception 'Η καταχώριση δεν βρέθηκε' using errcode = 'P0001';
  end if;
  if v_shown then
    raise exception 'Φαίνεται στην Ιστοσελίδα· κατέβασέ την πρώτα' using errcode = 'P0001';
  end if;
  if p_kind = 'work' then
    v_keys := authz.website_work_keys(p_id);
  elsif p_kind = 'logo' then
    select array[l.image_key] into v_keys from public.website_logos l where l.id = p_id;
  elsif p_kind = 'team' then
    select array[t.photo_key] into v_keys from public.website_team t where t.id = p_id;
  end if;
  execute format('delete from public.%I where id = $1', v_table) using p_id;
  return jsonb_build_object('removedKeys', authz.website_unused_keys(v_keys));
end;
$$;

-- ───────────── Συναίνεση δημοσίευσης ─────────────

-- Καταγραφή «δόθηκε» ή «ανακλήθηκε» (p_kind: work | logo | team), με το πότε, το πώς (υποχρεωτικό) και προαιρετικό
-- συνημμένο από το website_upload_slot('consent', …). → { id }
create function public.website_consent_record(
  p_kind text, p_id uuid, p_action text, p_given_on date, p_how text, p_attachment_key text default null
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_exists boolean;
  v_how text := nullif(btrim(coalesce(p_how, '')), '');
  v_key text := nullif(btrim(coalesce(p_attachment_key, '')), '');
  v_id uuid;
begin
  perform authz.require_website_manage();
  if p_kind is null or p_kind not in ('work', 'logo', 'team') then
    raise exception 'Η Συναίνεση αφορά Δουλειά, λογότυπο ή κάρτα Ομάδας' using errcode = 'P0001';
  end if;
  if p_action is null or p_action not in ('given', 'revoked') then
    raise exception 'Διάλεξε αν η Συναίνεση δόθηκε ή ανακλήθηκε' using errcode = 'P0001';
  end if;
  execute format('select exists (select 1 from public.%I where id = $1)', authz.website_table(p_kind))
    into v_exists using p_id;
  if not v_exists then
    raise exception 'Η καταχώριση δεν βρέθηκε' using errcode = 'P0001';
  end if;
  if p_given_on is null then
    raise exception 'Συμπλήρωσε πότε δόθηκε ή ανακλήθηκε' using errcode = 'P0001';
  end if;
  if p_given_on > (now() at time zone 'Europe/Athens')::date then
    raise exception 'Η ημερομηνία δεν μπορεί να είναι στο μέλλον' using errcode = 'P0001';
  end if;
  if v_how is null or length(v_how) > 500 then
    raise exception 'Γράψε πώς δόθηκε (π.χ. email, υπογεγραμμένο έντυπο), έως 500 χαρακτήρες' using errcode = 'P0001';
  end if;
  if v_key is not null and not authz.website_consent_key_ok(v_key) then
    raise exception 'Το συνημμένο δεν ανέβηκε σωστά· ανέβασέ το ξανά' using errcode = 'P0001';
  end if;
  if p_action = 'revoked' and not authz.website_consent_current(p_kind, p_id) then
    raise exception 'Δεν υπάρχει Συναίνεση σε ισχύ για ανάκληση' using errcode = 'P0001';
  end if;
  insert into public.website_consents (subject_kind, subject_id, action, given_on, how, attachment_key, recorded_by)
  values (p_kind, p_id, p_action, p_given_on, v_how, v_key, auth.uid())
  returning id into v_id;
  return jsonb_build_object('id', v_id);
end;
$$;

-- Το συνημμένο μιας Συναίνεσης (για signed URL από τον server). null αν δεν έχει.
create function public.website_consent_attachment(p_consent uuid) returns text
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_key text;
begin
  perform authz.require_website_manage();
  select c.attachment_key into v_key from public.website_consents c where c.id = p_consent;
  return v_key;
end;
$$;

-- ───────────── Ανέβασμα ─────────────

-- Άδεια ανεβάσματος: p_purpose image | video (bucket «site», δημόσιο) ή consent (bucket «site-consents», ιδιωτικό).
-- → { bucket, path }. Η διαδρομή είναι τυχαία και φτιάχνεται εδώ· ο server δίνει signed upload URL μόνο γι' αυτήν.
create function public.website_upload_slot(p_purpose text, p_mime text, p_size bigint) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_ext text;
  v_max bigint;
begin
  perform authz.require_website_manage();
  if p_purpose is null or p_purpose not in ('image', 'video', 'consent') then
    raise exception 'Άγνωστο είδος ανεβάσματος' using errcode = 'P0001';
  end if;
  v_ext := case
    when p_purpose in ('image', 'consent') and p_mime = 'image/jpeg' then 'jpg'
    when p_purpose in ('image', 'consent') and p_mime = 'image/png' then 'png'
    when p_purpose in ('image', 'consent') and p_mime = 'image/webp' then 'webp'
    when p_purpose = 'image' and p_mime = 'image/avif' then 'avif'
    when p_purpose = 'video' and p_mime = 'video/mp4' then 'mp4'
    when p_purpose = 'video' and p_mime = 'video/webm' then 'webm'
    when p_purpose = 'consent' and p_mime = 'application/pdf' then 'pdf'
  end;
  if v_ext is null then
    raise exception '%', case p_purpose
      when 'image' then 'Επιτρέπονται εικόνες JPG, PNG, WEBP και AVIF'
      when 'video' then 'Επιτρέπονται βίντεο MP4 και WEBM'
      else 'Επιτρέπονται PDF και εικόνες JPG, PNG, WEBP' end using errcode = 'P0001';
  end if;
  v_max := case p_purpose when 'video' then 104857600 when 'image' then 20971520 else 10485760 end;
  if p_size is null or p_size not between 1 and v_max then
    raise exception 'Το αρχείο ξεπερνά τα % MB', v_max / 1048576 using errcode = 'P0001';
  end if;
  return jsonb_build_object(
    'bucket', case when p_purpose = 'consent' then 'site-consents' else 'site' end,
    'path', case p_purpose when 'image' then 'img/' when 'video' then 'video/' else 'consent/' end
            || gen_random_uuid()::text || '.' || v_ext);
end;
$$;

-- ───────────── Δικαιώματα ─────────────

revoke all on function
  authz.website_text_ok(text, integer), authz.website_list_ok(text[], integer, integer), authz.website_key_ok(text),
  authz.website_consent_key_ok(text), authz.website_position_ok(text), authz.require_website_manage(),
  authz.website_consent_current(text, uuid), authz.website_work_public(uuid), authz.website_table(text),
  authz.website_table_of(text), authz.website_key_in_use(text), authz.website_unused_keys(text[]),
  authz.website_work_keys(uuid), authz.website_txt(jsonb, text), authz.website_required(jsonb, text, text),
  authz.website_uuid_list(jsonb), authz.website_text_list(jsonb), authz.website_slug(jsonb),
  authz.website_consent_json(text, uuid), authz.website_manage_work_json(public.website_works),
  authz.website_guard_row(), authz.website_consent_append_only(), authz.website_consent_revoked()
  from public, anon, authenticated;

revoke all on function
  public.website_home(), public.website_work(text), public.website_work_slugs(),
  public.website_manage_list(), public.website_sector_save(jsonb), public.website_work_save(jsonb),
  public.website_work_set_media(uuid, jsonb), public.website_logo_save(jsonb), public.website_team_save(jsonb),
  public.website_set_shown(text, uuid, boolean), public.website_reorder(text, uuid, text), public.website_delete(text, uuid),
  public.website_consent_record(text, uuid, text, date, text, text), public.website_consent_attachment(uuid),
  public.website_upload_slot(text, text, bigint)
  from public, anon;

grant execute on function public.website_home(), public.website_work(text), public.website_work_slugs()
  to anon, authenticated;

-- Οι έλεγχοι των στηλών (check) τρέχουν με τον ρόλο που γράφει: το service role (seed, scripts/site-seed.mjs) τους χρειάζεται.
grant execute on function
  authz.website_text_ok(text, integer), authz.website_list_ok(text[], integer, integer), authz.website_key_ok(text),
  authz.website_consent_key_ok(text), authz.website_position_ok(text)
  to service_role;

grant execute on function
  public.website_manage_list(), public.website_sector_save(jsonb), public.website_work_save(jsonb),
  public.website_work_set_media(uuid, jsonb), public.website_logo_save(jsonb), public.website_team_save(jsonb),
  public.website_set_shown(text, uuid, boolean), public.website_reorder(text, uuid, text), public.website_delete(text, uuid),
  public.website_consent_record(text, uuid, text, date, text, text), public.website_consent_attachment(uuid),
  public.website_upload_slot(text, text, bigint)
  to authenticated;

revoke all on table
  public.website_sectors, public.website_sector_items, public.website_works, public.website_work_sectors,
  public.website_work_media, public.website_logos, public.website_team, public.website_consents
  from anon, authenticated;
