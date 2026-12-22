-- PITWALL : intersaison, pronostics de saison, votes, direct, sauvegarde en ligne, rappels, audience, anti-triche.
-- À exécuter dans Supabase > SQL Editor > New query > Run, APRÈS toutes les autres migrations.
-- Le fichier peut être relancé sans risque : il ne supprime aucune donnée de jeu.

-- ---------- 1. Championnat d'hiver : points de la semaine (10 meilleures courses, 250 au maximum) ----------
create table if not exists public.winter_scores (
  user_id uuid not null references public.profiles (id) on delete cascade,
  week date not null,                                   -- lundi de la semaine (heure de Paris)
  points int not null check (points between 0 and 250),
  updated_at timestamptz not null default now(),
  primary key (user_id, week)
);
create index if not exists winter_scores_week on public.winter_scores (week, points desc);
alter table public.winter_scores enable row level security;
drop policy if exists "voir le championnat d'hiver" on public.winter_scores;
create policy "voir le championnat d'hiver" on public.winter_scores for select to authenticated using (true);
create or replace function public.submit_winter(p_week date, p_points int)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not exists (select 1 from profiles where id = auth.uid()) then raise exception 'Crée d''abord ton profil joueur'; end if;
  if p_week <> date_trunc('week', now() at time zone 'Europe/Paris')::date then raise exception 'Cette étape est terminée'; end if;
  if p_points not between 0 and 250 then raise exception 'Score invalide'; end if;
  insert into winter_scores (user_id, week, points) values (auth.uid(), p_week, p_points)
    on conflict (user_id, week) do update set points = greatest(winter_scores.points, excluded.points), updated_at = now();
end $$;

-- ---------- 2. Pronostics de saison : verrouillés au départ du premier Grand Prix ----------
create table if not exists public.season_locks (season int primary key, lock_at timestamptz not null);
insert into public.season_locks values (2027, '2027-03-14 15:00+00') on conflict (season) do nothing;
alter table public.season_locks enable row level security;
drop policy if exists "voir les verrous" on public.season_locks;
create policy "voir les verrous" on public.season_locks for select to authenticated using (true);
create table if not exists public.season_picks (
  user_id uuid not null references public.profiles (id) on delete cascade,
  season int not null references public.season_locks (season),
  answers jsonb not null check (jsonb_typeof(answers) = 'object' and pg_column_size(answers) <= 2000),
  updated_at timestamptz not null default now(),
  primary key (user_id, season)
);
create or replace function public.season_open(s int) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from season_locks where season = s and now() < lock_at); $$;
alter table public.season_picks enable row level security;
drop policy if exists "voir les pronos de saison" on public.season_picks;
create policy "voir les pronos de saison" on public.season_picks for select to authenticated using (user_id = auth.uid() or not public.season_open(season));
drop policy if exists "saisir ses pronos de saison" on public.season_picks;
create policy "saisir ses pronos de saison" on public.season_picks for insert to authenticated with check (user_id = auth.uid() and public.season_open(season));
drop policy if exists "modifier ses pronos de saison" on public.season_picks;
create policy "modifier ses pronos de saison" on public.season_picks for update to authenticated
  using (user_id = auth.uid() and public.season_open(season)) with check (user_id = auth.uid() and public.season_open(season));

-- ---------- 3. Vote de la plus belle livrée (une voix par joueur, modifiable) ----------
create table if not exists public.livery_votes (
  user_id uuid not null references public.profiles (id) on delete cascade,
  season int not null check (season between 2027 and 2100),
  team text not null check (team ~ '^[a-z_]{2,24}$'),
  primary key (user_id, season)
);
alter table public.livery_votes enable row level security;
drop policy if exists "gérer son vote" on public.livery_votes;
create policy "gérer son vote" on public.livery_votes for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create or replace function public.livery_board(s int) returns table (team text, votes bigint)
language sql stable security definer set search_path = public as $$
  select team, count(*) from livery_votes where season = s group by team order by 2 desc, 1; $$;

-- ---------- 4. Essais hivernaux : le plus rapide de chaque journée (fermeture à 7 h UTC) ----------
create table if not exists public.test_picks (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  driver text not null check (driver ~ '^[a-z_]{2,40}$'),
  primary key (user_id, day)
);
create or replace function public.test_open(d date) returns boolean language sql stable as $$
  select now() < (d::timestamp at time zone 'UTC') + interval '7 hours'; $$;
alter table public.test_picks enable row level security;
drop policy if exists "voir les pronos d'essais" on public.test_picks;
create policy "voir les pronos d'essais" on public.test_picks for select to authenticated using (user_id = auth.uid() or not public.test_open(day));
drop policy if exists "saisir ses pronos d'essais" on public.test_picks;
create policy "saisir ses pronos d'essais" on public.test_picks for insert to authenticated with check (user_id = auth.uid() and public.test_open(day));
drop policy if exists "modifier ses pronos d'essais" on public.test_picks;
create policy "modifier ses pronos d'essais" on public.test_picks for update to authenticated
  using (user_id = auth.uid() and public.test_open(day)) with check (user_id = auth.uid() and public.test_open(day));

-- ---------- 5. Direct : réactions pendant la course ----------
create table if not exists public.live_reactions (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  gp text not null check (gp ~ '^\d{4}-\d{1,2}$'),
  kind text not null check (kind in ('bravo', 'fou', 'aie', 'rage', 'rire', 'pit')),
  created_at timestamptz not null default now()
);
create index if not exists live_reactions_gp on public.live_reactions (gp, created_at desc);
create or replace function public.live_reaction_guard() returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.created_at := now();
  if exists (select 1 from live_reactions where user_id = new.user_id and created_at > now() - interval '3 seconds') then raise exception 'Doucement ! Une réaction toutes les 3 secondes'; end if;
  delete from live_reactions where created_at < now() - interval '2 days';
  return new;
end $$;
drop trigger if exists live_reaction_guard on public.live_reactions;
create trigger live_reaction_guard before insert on public.live_reactions for each row execute function public.live_reaction_guard();
alter table public.live_reactions enable row level security;
drop policy if exists "voir les réactions" on public.live_reactions;
create policy "voir les réactions" on public.live_reactions for select to authenticated using (true);
drop policy if exists "réagir" on public.live_reactions;
create policy "réagir" on public.live_reactions for insert to authenticated with check (user_id = auth.uid());

-- ---------- 6. Sauvegarde en ligne : accessible uniquement avec le code secret du joueur ----------
create table if not exists public.player_saves (
  code_hash text primary key,                           -- le code lui-même n'est jamais enregistré
  user_id uuid not null unique references auth.users (id) on delete cascade,
  data text not null check (length(data) <= 1500000),
  updated_at timestamptz not null default now()
);
alter table public.player_saves enable row level security;   -- aucune règle : tout passe par les fonctions
create or replace function public.save_hash(p_code text) returns text language plpgsql immutable as $$
begin
  if p_code !~ '^[A-HJ-NP-Z2-9]{20}$' then raise exception 'Code de sauvegarde invalide'; end if;
  return encode(sha256(convert_to('pitwall:' || p_code, 'UTF8')), 'hex');
end $$;
-- p_base : date de la version connue de l'appareil. Une version plus récente en ligne n'est jamais écrasée sans p_force.
create or replace function public.save_put(p_code text, p_data text, p_base timestamptz default null, p_force boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare h text := public.save_hash(p_code); r player_saves;
begin
  if auth.uid() is null then raise exception 'Connexion requise'; end if;
  select * into r from player_saves where code_hash = h for update;
  if found then
    if not p_force and (p_base is null or r.updated_at > p_base) then return jsonb_build_object('conflict', true, 'updated_at', r.updated_at); end if;
    update player_saves set data = p_data, updated_at = clock_timestamp() where code_hash = h returning * into r;
  else
    delete from player_saves where user_id = auth.uid();
    insert into player_saves (code_hash, user_id, data) values (h, auth.uid(), p_data) returning * into r;
  end if;
  return jsonb_build_object('conflict', false, 'updated_at', r.updated_at);
end $$;
create or replace function public.save_get(p_code text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r player_saves; name text;
begin
  if auth.uid() is null then raise exception 'Connexion requise'; end if;
  select * into r from player_saves where code_hash = public.save_hash(p_code);
  if not found then raise exception 'Aucune sauvegarde avec ce code'; end if;
  select username into name from profiles where id = r.user_id;
  return jsonb_build_object('data', r.data, 'updated_at', r.updated_at, 'username', name, 'mine', r.user_id = auth.uid());
end $$;

-- Déplacement du profil (pseudo, amis, ligues, grilles) vers le nouvel appareil : les liens suivent l'identifiant.
do $$ declare c record; begin
  for c in select conrelid::regclass as t, conname, pg_get_constraintdef(oid) as def from pg_constraint
    where contype = 'f' and confrelid = 'public.profiles'::regclass and confupdtype = 'a' loop
    execute format('alter table %s drop constraint %I', c.t, c.conname);
    execute format('alter table %s add constraint %I %s on update cascade', c.t, c.conname, c.def);
  end loop;
end $$;
-- Les garde-fous des pronostics laissent passer ce déplacement (et lui seul : il arrive par une cascade).
drop trigger if exists grille_pick_guard on public.grille_picks;
create trigger grille_pick_guard before insert or update on public.grille_picks for each row when (pg_trigger_depth() = 0) execute function public.grille_pick_guard();
drop trigger if exists podium_pick_guard on public.podium_picks;
create trigger podium_pick_guard before insert or update on public.podium_picks for each row when (pg_trigger_depth() = 0) execute function public.podium_pick_guard();
create or replace function public.save_move_profile(p_code text, p_replace boolean default false)
returns text language plpgsql security definer set search_path = public as $$
declare r player_saves; me uuid := auth.uid(); name text;
begin
  if me is null then raise exception 'Connexion requise'; end if;
  select * into r from player_saves where code_hash = public.save_hash(p_code) for update;
  if not found then raise exception 'Aucune sauvegarde avec ce code'; end if;
  select username into name from profiles where id = r.user_id;
  if name is null or r.user_id = me then return name; end if;
  if exists (select 1 from profiles where id = me) then
    if not p_replace then raise exception 'PROFIL_EXISTANT'; end if;
    delete from profiles where id = me;
  end if;
  delete from player_saves where user_id = me;
  update profiles set id = me where id = r.user_id;
  update player_saves set user_id = me where code_hash = r.code_hash;
  return name;
end $$;

-- ---------- 7. Rappels (notifications) : chaque appareil n'accède qu'à son propre abonnement ----------
create table if not exists public.push_subs (
  endpoint text primary key check (endpoint ~ '^https://' and length(endpoint) <= 1000),
  user_id uuid not null references public.profiles (id) on delete cascade on update cascade,
  p256dh text not null check (length(p256dh) <= 200),
  auth text not null check (length(auth) <= 100),
  prefs jsonb not null default '{}'::jsonb check (pg_column_size(prefs) <= 500),
  sent jsonb not null default '{}'::jsonb,              -- derniers envois (évite les doublons)
  updated_at timestamptz not null default now()
);
create index if not exists push_subs_user on public.push_subs (user_id);
alter table public.push_subs enable row level security;
drop policy if exists "gérer ses rappels" on public.push_subs;
create policy "gérer ses rappels" on public.push_subs for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
-- série de jours au quiz, pour le rappel du soir
alter table public.profiles add column if not exists quiz_streak int not null default 0, add column if not exists quiz_day date;

-- ---------- 8. Audience anonyme : un identifiant aléatoire haché par navigateur, une ligne par jour et par rubrique ----------
create table if not exists public.visits (
  day date not null default (now() at time zone 'Europe/Paris')::date,
  browser text not null,
  section text not null,
  primary key (day, browser, section)
);
alter table public.visits enable row level security;    -- lisible seulement depuis l'éditeur SQL
create or replace function public.note_visit(p_browser text, p_section text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_browser !~ '^[a-z0-9]{16,40}$' or p_section !~ '^[a-z-]{1,24}$' then return; end if;
  insert into visits (browser, section) values (left(encode(sha256(convert_to(p_browser, 'UTF8')), 'hex'), 32), p_section) on conflict do nothing;
  delete from visits where day < current_date - 395;
end $$;
-- À lire dans l'éditeur SQL : select * from public.audience;
drop view if exists public.audience;
create view public.audience with (security_invoker = true) as
  with j as (select distinct day, browser from public.visits), f as (select browser, min(day) as first from j group by browser)
  select j.day as jour, count(*) as visiteurs, count(*) filter (where f.first = j.day) as nouveaux,
    count(*) filter (where f.first < j.day) as de_retour
  from j join f using (browser) group by j.day order by j.day desc;
revoke all on public.audience from anon, authenticated;

-- ---------- 9. Anti-triche ----------
-- Classement manager : les LP ne montent pas plus vite que ce qui est possible en jouant sans arrêt.
alter table public.profiles add column if not exists lp_checked timestamptz not null default now();
create or replace function public.profile_lp_guard() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then new.lp := least(new.lp, 5000); new.lp_checked := now(); return new; end if;
  new.lp_checked := old.lp_checked;
  if new.lp > old.lp then
    new.lp := least(new.lp, old.lp + 360 + (360 * least(720, extract(epoch from now() - old.lp_checked) / 3600))::int);
    new.lp_checked := now();
  end if;
  return new;
end $$;
drop trigger if exists profile_lp_guard on public.profiles;
create trigger profile_lp_guard before insert or update on public.profiles for each row execute function public.profile_lp_guard();
-- GP Hebdo : un chrono impossible est masqué par le contrôle automatique (scripts/rappels.mjs).
alter table public.weekly_times add column if not exists flagged boolean not null default false;
drop policy if exists "voir les chronos" on public.weekly_times;
create policy "voir les chronos" on public.weekly_times for select to authenticated using (not flagged or user_id = auth.uid());

-- ---------- Droits ----------
revoke execute on function public.submit_winter(date, int), public.livery_board(int), public.save_put(text, text, timestamptz, boolean), public.save_get(text), public.save_move_profile(text, boolean), public.note_visit(text, text) from public;
grant execute on function public.submit_winter(date, int), public.livery_board(int), public.save_put(text, text, timestamptz, boolean), public.save_get(text), public.save_move_profile(text, boolean) to authenticated;
grant execute on function public.note_visit(text, text) to anon, authenticated;
grant execute on function public.season_open(int), public.test_open(date) to authenticated;
