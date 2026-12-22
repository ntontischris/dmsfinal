-- Ιστοσελίδα Qα #290: κλειστοί πίνακες, Διαχείριση με website.manage, Συναίνεση δημοσίευσης, δημόσια ανάγνωση.
-- Φανταστικά δεδομένα· όλα ζουν μέσα στη συναλλαγή.
begin;
select plan(73);

-- ───────────── Χρήστες ─────────────
-- a1 Διαχείριση (έχει website.manage) · a2 Πωλήσεις (δεν έχει)
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'admin@example.com'),
  ('00000000-0000-0000-0000-0000000000a2', 'sales@example.com');
insert into public.team_users (user_id, name, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'Μαρία Παπαδοπούλου', 'admin@example.com'),
  ('00000000-0000-0000-0000-0000000000a2', 'Νίκος Γεωργίου', 'sales@example.com');
insert into public.team_user_roles (user_id, role_id)
select u.id::uuid, r.id
  from (values
    ('00000000-0000-0000-0000-0000000000a1', 'Διαχείριση'),
    ('00000000-0000-0000-0000-0000000000a2', 'Πωλήσεις')
  ) as u (id, role_name)
  join public.roles r on r.name = u.role_name and r.kind = 'team';

insert into public.clients (id, name, afm, contact_name, contact_email, manager_id) values
  ('00000000-0000-0000-0000-0000000000c1', 'Παράδειγμα Α.Ε.', '123456789', 'Ελένη Νικολάου', 'a@example.com',
   '00000000-0000-0000-0000-0000000000a2');

insert into public.catalogue_items (id, kind, name, unit) values
  ('00000000-0000-0000-0000-0000000000e1', 'service', 'Reel δείγμα', 'ανά reel');

create function public.t_as(p_last text) returns void
language plpgsql
as $$
begin
  perform set_config('request.jwt.claims',
    format('{"sub":"00000000-0000-0000-0000-0000000000%s","role":"authenticated"}', p_last), true);
end;
$$;

-- Κλειδί εικόνας/βίντεο όπως τα δίνει το website_upload_slot.
create function public.t_key(p_n integer, p_ext text default 'jpg') returns text
language sql
as $$
  select case when p_ext in ('mp4', 'webm') then 'video/' else 'img/' end
         || '00000000-0000-4000-8000-' || lpad(p_n::text, 12, '0') || '.' || p_ext;
$$;

create function public.t_id(p_key text) returns uuid
language sql
as $$ select current_setting('t.' || p_key)::uuid; $$;

-- Νέα Δουλειά· κρατά το id στο t.<slug>. p_story: με case study (εξώφυλλο, εισαγωγή).
create function public.t_work(p_slug text, p_n integer, p_own boolean, p_story boolean) returns void
language plpgsql
as $$
begin
  perform set_config('t.' || p_slug, public.website_work_save(jsonb_build_object(
    'slug', p_slug, 'clientName', 'Πελάτης ' || p_slug, 'industryEl', 'Εστίαση', 'servicesEl', 'Reels',
    'clientId', case when p_own then null else '00000000-0000-0000-0000-0000000000c1' end,
    'isOwnProduction', p_own,
    'cardImageKey', public.t_key(p_n), 'cardImageAltEl', 'Εικόνα κάρτας',
    'leadEl', case when p_story then 'Η ιστορία της δουλειάς.' end,
    'coverKey', case when p_story then public.t_key(p_n + 100) end,
    'coverAltEl', case when p_story then 'Εξώφυλλο' end))->>'id', true);
end;
$$;

-- ───────────── Κλείδωμα ─────────────
select is((select b.public from storage.buckets b where b.id = 'site'), true, 'Το bucket «site» είναι δημόσιο');
select is((select b.public from storage.buckets b where b.id = 'site-consents'), false,
  'Τα συνημμένα Συναίνεσης σε ιδιωτικό bucket');
select is_empty(
  $$ select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relname like 'website\_%' and c.relkind = 'r' and not c.relrowsecurity $$,
  'Κάθε πίνακας της Ιστοσελίδας έχει RLS');
select is(
  (select count(*)::int from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relname like 'website\_%' and c.relkind = 'r'
      and (has_table_privilege('anon', c.oid, 'select') or has_table_privilege('authenticated', c.oid, 'select')
           or has_table_privilege('authenticated', c.oid, 'insert') or has_table_privilege('authenticated', c.oid, 'update'))),
  0, 'Ούτε ο ανώνυμος ούτε ο authenticated αγγίζουν τους πίνακες');
select is(
  (select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'authz' and p.proname like 'website\_%'
      and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute'))),
  0, 'Καμία authz.website_* δεν εκτελείται από anon ή authenticated');
select is(
  (select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname like 'website\_%'
      and (not p.prosecdef or not ('search_path=""' = any (coalesce(p.proconfig, '{}'))))),
  0, 'Τα public.website_*: security definer, search_path κενό');
select is(
  (select array_agg(p.proname::text order by p.proname) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname like 'website\_%' and has_function_privilege('anon', p.oid, 'execute')),
  array['website_home', 'website_work', 'website_work_slugs'],
  'Ο ανώνυμος καλεί μόνο τη δημόσια ανάγνωση');

set local role anon;
select throws_ok($$ select count(*) from public.website_works $$, '42501', null, 'Ο ανώνυμος δεν διαβάζει τις Δουλειές');
select throws_ok($$ select public.website_manage_list() $$, '42501', null, 'Ο ανώνυμος δεν βλέπει τη Διαχείριση');
select throws_ok($$ select public.website_upload_slot('image', 'image/jpeg', 100) $$, '42501', null,
  'Ο ανώνυμος δεν ανεβάζει');
select is(public.website_home(),
  '{"sectors": [], "works": [], "reels": [], "logos": [], "team": []}'::jsonb, 'Άδεια αρχική χωρίς περιεχόμενο');
select is(public.website_work('kanena'), null, 'Άγνωστη Δουλειά: null');
reset role;

set local role authenticated;
select public.t_as('a2');
select throws_ok($$ select count(*) from public.website_consents $$, '42501', null,
  'Χρήστης ομάδας δεν διαβάζει τις Συναινέσεις');
select throws_ok($$ select public.website_manage_list() $$, '42501', null, 'Χωρίς website.manage: όχι λίστα');
select throws_ok($$ select public.website_sector_save('{"slug":"x","nameEl":"Χ","introEl":"Χ","graphic":"motion"}') $$,
  '42501', null, 'Χωρίς website.manage: όχι Τομέας');
select throws_ok($$ select public.website_upload_slot('image', 'image/jpeg', 100) $$, '42501', null,
  'Χωρίς website.manage: όχι ανέβασμα');

-- ───────────── Τομείς ─────────────
select public.t_as('a1');
select set_config('t.s1', public.website_sector_save(jsonb_build_object(
  'slug', 'social-media', 'nameEl', 'Social media', 'introEl', 'Περιεχόμενο κάθε μήνα.', 'graphic', 'motion',
  'itemIds', jsonb_build_array('00000000-0000-0000-0000-0000000000e1')))->>'id', true);
select throws_ok($$ select public.website_sector_save('{"slug":"social-media","nameEl":"Άλλο","introEl":"Χ","graphic":"play"}') $$,
  'P0001', 'Υπάρχει ήδη Τομέας με αυτή τη διεύθυνση', 'Η διεύθυνση του Τομέα είναι μοναδική');
select throws_ok($$ select public.website_sector_save('{"slug":"events","nameEl":"Events","introEl":"Χ","graphic":"butter"}') $$,
  'P0001', 'Διάλεξε γραφικό για τον Τομέα', 'Μόνο τα έξι γραφικά');
select throws_ok($$ select public.website_sector_save('{"slug":"Κακό slug","nameEl":"Χ","introEl":"Χ","graphic":"rec"}') $$,
  'P0001', null, 'Το slug έχει μόνο λατινικά πεζά');
select is(jsonb_array_length(public.website_home()->'sectors'), 0, 'Κρυφός Τομέας δεν φαίνεται');
select lives_ok($$ select public.website_set_shown('sector', public.t_id('s1'), true) $$, 'Ο Τομέας φαίνεται χωρίς Συναίνεση');
select is(public.website_home()->'sectors',
  '[{"slug": "social-media", "name": "Social media", "intro": "Περιεχόμενο κάθε μήνα.", "graphic": "motion"}]'::jsonb,
  'Ο Τομέας στην αρχική, ακριβώς με αυτά τα πεδία');

-- ───────────── Δουλειές και Συναίνεση ─────────────
select public.t_work('alfa', 1, false, true);
select public.t_work('vita', 2, false, true);
select public.t_work('gama', 3, true, true);
select public.t_work('delta', 4, false, false);

-- Η Συναίνεση είναι προαιρετική (20261220100000): η Δουλειά πελάτη δημοσιεύεται και χωρίς αυτήν.
select lives_ok($$ select public.website_set_shown('work', public.t_id('alfa'), true) $$,
  'Δουλειά πελάτη δημοσιεύεται και χωρίς Συναίνεση');
select public.website_set_shown('work', public.t_id('alfa'), false);
reset role;
select lives_ok($$ update public.website_works set is_shown = false where slug = 'alfa' $$,
  'Απευθείας εγγραφή στη βάση χωρίς κανόνα Συναίνεσης');
set local role authenticated;
select public.t_as('a1');

select throws_ok($$ select public.website_consent_record('work', public.t_id('alfa'), 'given', '2026-01-15', '  ') $$,
  'P0001', null, 'Το «πώς δόθηκε» είναι υποχρεωτικό');
select throws_ok($$ select public.website_consent_record('work', public.t_id('alfa'), 'given', null, 'Email') $$,
  'P0001', 'Συμπλήρωσε πότε δόθηκε ή ανακλήθηκε', 'Το «πότε» είναι υποχρεωτικό');
select throws_ok($$ select public.website_consent_record('work', public.t_id('alfa'), 'revoked', '2026-01-15', 'Email') $$,
  'P0001', 'Δεν υπάρχει Συναίνεση σε ισχύ για ανάκληση', 'Δεν ανακαλείται ό,τι δεν δόθηκε');
select throws_ok($$ select public.website_consent_record('work', public.t_id('alfa'), 'given', '2026-01-15', 'Email', 'img/x.jpg') $$,
  'P0001', null, 'Το συνημμένο έρχεται μόνο από το ιδιωτικό bucket');
select lives_ok($$ select public.website_consent_record('work', public.t_id('alfa'), 'given', '2026-01-15',
  'Email από τον πελάτη', 'consent/00000000-0000-4000-8000-000000000001.pdf') $$, 'Καταγραφή Συναίνεσης με συνημμένο');
select lives_ok($$ select public.website_set_shown('work', public.t_id('alfa'), true) $$, 'Με Συναίνεση η Δουλειά δημοσιεύεται');
select lives_ok($$ select public.website_set_shown('work', public.t_id('gama'), true) $$,
  'Δική μας παραγωγή δημοσιεύεται χωρίς Συναίνεση');
select lives_ok($$ select public.website_consent_record('work', public.t_id('delta'), 'given', '2026-01-10', 'Τηλεφωνικά') $$,
  'Συναίνεση και για τη Δουλειά χωρίς ιστορία');
select lives_ok($$ select public.website_set_shown('work', public.t_id('delta'), true) $$, 'Και αυτή δημοσιεύεται');

select is(
  (select array_agg(w->>'slug' order by o) from jsonb_array_elements(public.website_home()->'works') with ordinality as x (w, o)),
  array['alfa', 'gama', 'delta'], 'Η αρχική δείχνει μόνο τις δημοσιευμένες, με τη σειρά τους');
select is(public.website_home()->'works'->0,
  jsonb_build_object('slug', 'alfa', 'clientName', 'Πελάτης alfa', 'industry', 'Εστίαση', 'services', 'Reels',
    'summary', null, 'isFeatured', false, 'hasStory', true,
    'card', jsonb_build_object('key', public.t_key(1), 'alt', 'Εικόνα κάρτας', 'position', null)),
  'Η κάρτα Δουλειάς ακριβώς με αυτά τα πεδία');
select is(public.website_home()->'works'->2->'hasStory', 'false'::jsonb, 'Χωρίς εισαγωγή δεν έχει σελίδα');
select is(public.website_work('vita'), null, 'Μη δημοσιευμένη Δουλειά: null');
select is(public.website_work('delta'), null, 'Δουλειά χωρίς ιστορία: null');
select is(public.website_work_slugs(), array['alfa', 'gama'], 'Οι διευθύνσεις των case studies');

select is(
  (select array_agg(k order by k) from jsonb_object_keys(public.website_work('alfa')) k),
  array['brief', 'bts', 'clientName', 'cover', 'deeds', 'description', 'gallery', 'industry', 'lead', 'next', 'results',
        'services', 'shoot', 'shootDate', 'slug', 'summary'],
  'Η σελίδα case study έχει ακριβώς αυτά τα πεδία');
select ok(
  position('00000000-0000-0000-0000-0000000000c1' in public.website_home()::text) = 0
  and position('00000000-0000-0000-0000-0000000000c1' in public.website_work('alfa')::text) = 0
  and position('Email' in public.website_work('alfa')::text) = 0
  and position('consent/' in public.website_home()::text) = 0,
  'Ούτε Πελάτης του CRM ούτε Συναίνεση στη δημόσια ανάγνωση');
select is(public.website_work('alfa')->'next', '{"slug": "gama", "clientName": "Πελάτης gama"}'::jsonb,
  'Επόμενο case study με τη σειρά');
select is(public.website_work('gama')->'next', '{"slug": "alfa", "clientName": "Πελάτης alfa"}'::jsonb,
  'Μετά το τελευταίο έρχεται το πρώτο');
select is(public.website_work('alfa')->'deeds', '[]'::jsonb, 'Χωρίς «Τι κάναμε»: άδεια λίστα');

-- Μέσα του case study: gallery μόνο εικόνες, backstage και βίντεο.
select throws_ok(format($$ select public.website_work_set_media(%L, %L) $$, public.t_id('alfa'),
  jsonb_build_array(jsonb_build_object('section', 'gallery', 'kind', 'video', 'key', public.t_key(7, 'webm'), 'altEl', 'Βίντεο'))),
  '23514', null, 'Η gallery δέχεται μόνο εικόνες');
select lives_ok(format($$ select public.website_work_set_media(%L, %L) $$, public.t_id('alfa'),
  jsonb_build_array(
    jsonb_build_object('section', 'gallery', 'kind', 'image', 'key', public.t_key(5), 'altEl', 'Πιάτο'),
    jsonb_build_object('section', 'bts', 'kind', 'video', 'key', public.t_key(6, 'webm'),
                       'mp4Key', public.t_key(6, 'mp4'), 'posterKey', public.t_key(8), 'altEl', 'Backstage'))),
  'Μέσα του case study');
select is(public.website_work('alfa')->'bts',
  jsonb_build_array(jsonb_build_object('kind', 'video', 'key', public.t_key(6, 'webm'), 'mp4', public.t_key(6, 'mp4'),
    'poster', public.t_key(8), 'alt', 'Backstage')), 'Το backstage στη σελίδα');

-- Reels του hero: δική τους σειρά (hero_order).
select lives_ok(format($$ select public.website_work_save(%L) $$, jsonb_build_object(
  'id', public.t_id('alfa'), 'slug', 'alfa', 'clientName', 'Πελάτης alfa', 'industryEl', 'Εστίαση', 'servicesEl', 'Reels',
  'clientId', '00000000-0000-0000-0000-0000000000c1', 'cardImageKey', public.t_key(1), 'cardImageAltEl', 'Εικόνα κάρτας',
  'leadEl', 'Η ιστορία της δουλειάς.', 'coverKey', public.t_key(101), 'coverAltEl', 'Εξώφυλλο',
  'coverMobileKey', public.t_key(102), 'deedsEl', jsonb_build_array('Reels', 'Vlogs'),
  'isInHero', true, 'heroOrder', 2, 'reelMp4Key', public.t_key(9, 'mp4'), 'reelPosterKey', public.t_key(10),
  'reelAltEl', 'Reel', 'reelCaption', 'Backstage')), 'Η Δουλειά μπαίνει στο hero');
select lives_ok(format($$ select public.website_work_save(%L) $$, jsonb_build_object(
  'id', public.t_id('gama'), 'slug', 'gama', 'clientName', 'Πελάτης gama', 'industryEl', 'Εστίαση', 'servicesEl', 'Reels',
  'isOwnProduction', true, 'cardImageKey', public.t_key(3), 'cardImageAltEl', 'Εικόνα κάρτας',
  'leadEl', 'Η ιστορία της δουλειάς.', 'coverKey', public.t_key(103), 'coverAltEl', 'Εξώφυλλο',
  'isInHero', true, 'heroOrder', 1, 'reelMp4Key', public.t_key(11, 'mp4'), 'reelPosterKey', public.t_key(12),
  'reelAltEl', 'Reel')), 'Και η δεύτερη');
select is(
  (select array_agg(r->>'slug' order by o) from jsonb_array_elements(public.website_home()->'reels') with ordinality as x (r, o)),
  array['gama', 'alfa'], 'Τα reels με τη σειρά του hero, όχι του πλέγματος');
select is(public.website_work('alfa')->'cover'->>'mobileKey', public.t_key(102), 'Το κάδρο του εξώφυλλου για κινητό');
select is(public.website_work('alfa')->'deeds', '["Reels", "Vlogs"]'::jsonb, 'Το «Τι κάναμε» ως λίστα');

-- Ανάκληση: κατεβαίνει αμέσως.
select lives_ok($$ select public.website_consent_record('work', public.t_id('alfa'), 'revoked', '2026-02-01', 'Ζήτησε να κατέβει') $$,
  'Ανάκληση Συναίνεσης');
select is(public.website_work('alfa'), null, 'Μετά την ανάκληση η σελίδα κλείνει');
select is(public.website_work('gama')->'next', 'null'::jsonb, 'Μόνο ένα case study: κανένα επόμενο');
select is(
  (select (w->>'isShown')::boolean from jsonb_array_elements(public.website_manage_list()->'works') w where w->>'slug' = 'alfa'),
  false, 'Η Διαχείριση τη βλέπει κρυφή');
select is(
  (select jsonb_array_length(w->'consent'->'history') from jsonb_array_elements(public.website_manage_list()->'works') w
    where w->>'slug' = 'alfa'),
  2, 'Το ιστορικό κρατά και τις δύο εγγραφές');
reset role;
select throws_ok($$ update public.website_consents set how = 'άλλο' $$, 'P0001', null, 'Το ιστορικό δεν αλλάζει');
select throws_ok($$ delete from public.website_consents $$, 'P0001', null, 'Το ιστορικό δεν σβήνεται');
set local role authenticated;
select public.t_as('a1');

-- ───────────── Λογότυπα και Ομάδα ─────────────
select throws_ok(format($$ select public.website_logo_save(%L) $$,
  jsonb_build_object('clientName', 'Παράδειγμα Α.Ε.', 'imageKey', public.t_key(20, 'png'))),
  'P0001', 'Το λογότυπο θέλει διαστάσεις εικόνας και πλάτος προβολής', 'Λογότυπο με εικόνα θέλει διαστάσεις');
select set_config('t.l1', public.website_logo_save(jsonb_build_object('clientName', 'Παράδειγμα Α.Ε.',
  'imageKey', public.t_key(20, 'png'), 'imageWidth', 400, 'imageHeight', 120, 'displayWidth', 140))->>'id', true);
select set_config('t.l2', public.website_logo_save('{"clientName": "Καφέ Δείγμα"}')->>'id', true);
select lives_ok($$ select public.website_set_shown('logo', public.t_id('l1'), true) $$,
  'Λογότυπο δημοσιεύεται και χωρίς Συναίνεση');
select public.website_consent_record('logo', public.t_id('l1'), 'given', '2026-01-15', 'Email');
select public.website_consent_record('logo', public.t_id('l2'), 'given', '2026-01-15', 'Email');
select public.website_set_shown('logo', public.t_id('l1'), true);
select public.website_set_shown('logo', public.t_id('l2'), true);
select is(public.website_home()->'logos', jsonb_build_array(
  jsonb_build_object('name', 'Παράδειγμα Α.Ε.', 'image', public.t_key(20, 'png'), 'width', 400, 'height', 120,
                     'displayWidth', 140),
  jsonb_build_object('name', 'Καφέ Δείγμα', 'image', null, 'width', null, 'height', null, 'displayWidth', null)),
  'Τα λογότυπα στην αρχική, και ένα μόνο με όνομα');

select set_config('t.p1', public.website_team_save(jsonb_build_object('userId', '00000000-0000-0000-0000-0000000000a1',
  'name', 'Μαρία Παπαδοπούλου', 'titleEl', 'Παραγωγή', 'photoKey', public.t_key(30), 'focus', '50% 30%'))->>'id', true);
select lives_ok($$ select public.website_set_shown('team', public.t_id('p1'), true) $$,
  'Κάρτα Ομάδας δημοσιεύεται και χωρίς Συναίνεση');
select public.website_consent_record('team', public.t_id('p1'), 'given', '2026-01-15', 'Υπογεγραμμένο έντυπο');
select public.website_set_shown('team', public.t_id('p1'), true);
select is(public.website_home()->'team', jsonb_build_array(jsonb_build_object('name', 'Μαρία Παπαδοπούλου',
  'title', 'Παραγωγή', 'photo', public.t_key(30), 'focus', '50% 30%', 'isWide', false)),
  'Η Ομάδα στην αρχική χωρίς τον Χρήστη');
select lives_ok($$ select public.website_consent_record('team', public.t_id('p1'), 'revoked', '2026-02-01', 'Έφυγε') $$,
  'Ανάκληση στην Ομάδα');
select is(jsonb_array_length(public.website_home()->'team'), 0, 'Η κάρτα κατέβηκε');

-- ───────────── Σειρά, διαγραφή, ανέβασμα ─────────────
select public.website_reorder('logo', public.t_id('l2'), 'up');
select is(public.website_home()->'logos'->0->>'name', 'Καφέ Δείγμα', 'Η σειρά αλλάζει μία θέση');
select throws_ok($$ select public.website_delete('logo', public.t_id('l1')) $$, 'P0001',
  'Φαίνεται στην Ιστοσελίδα· κατέβασέ την πρώτα', 'Ό,τι φαίνεται δεν διαγράφεται');
select is(public.website_delete('work', public.t_id('vita'))->'removedKeys', jsonb_build_array(public.t_key(2)),
  'Σβήνονται μόνο τα αρχεία που δεν χρησιμοποιεί άλλη καταχώριση');
select ok(public.website_upload_slot('image', 'image/png', 1000)->>'path'
  ~ '^img/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.png$', 'Τυχαία διαδρομή εικόνας');
select is(public.website_upload_slot('consent', 'application/pdf', 1000)->>'bucket', 'site-consents',
  'Τα συνημμένα Συναίνεσης πάνε στο ιδιωτικό bucket');
select throws_ok($$ select public.website_upload_slot('image', 'image/svg+xml', 1000) $$, 'P0001', null,
  'Μόνο επιτρεπόμενοι τύποι');

-- Το service role γράφει απευθείας (seed): οι έλεγχοι των στηλών πρέπει να τρέχουν και γι' αυτόν.
select ok(has_function_privilege('service_role', 'authz.website_text_ok(text, integer)', 'execute')
      and has_function_privilege('service_role', 'authz.website_key_ok(text)', 'execute'),
  'Το service role τρέχει τους ελέγχους των στηλών');

select * from finish();
rollback;
