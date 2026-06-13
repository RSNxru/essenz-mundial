-- ============================================================
-- ESSENZ MUNDIAL — Esquema completo
-- Partidos, eventos, bracket real, predicciones y motor de puntajes.
-- ============================================================

-- ---------- ENUMS ----------
create type match_stage as enum ('group','round_of_16','quarter','semi','third_place','final');
create type match_status as enum ('scheduled','live','halftime','finished','postponed');
create type event_type as enum ('goal','own_goal','penalty_goal','yellow_card','red_card','second_yellow','substitution','var');

-- ---------- CATALOGO ----------
create table tournaments (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  season int not null,
  starts_at timestamptz not null,
  api_ext_id text,
  created_at timestamptz default now()
);

create table teams (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  short_name text not null,
  flag_url text,
  api_ext_id text unique
);

create table groups (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid references tournaments on delete cascade,
  label text not null
);

create table group_teams (
  group_id uuid references groups on delete cascade,
  team_id uuid references teams,
  primary key (group_id, team_id)
);

-- ---------- PARTIDOS ----------
create table matches (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid references tournaments on delete cascade,
  stage match_stage not null,
  group_id uuid references groups,
  slot_code text,                       -- 'R16_1','QF_2','SF_1','CHAMPION' (null en grupos)
  home_team_id uuid references teams,
  away_team_id uuid references teams,
  home_score smallint default 0,
  away_score smallint default 0,
  status match_status default 'scheduled',
  minute smallint default 0,
  kickoff_at timestamptz not null,
  api_ext_id text unique,
  updated_at timestamptz default now()
);
create index on matches (tournament_id, status, kickoff_at);

create table match_events (
  id uuid primary key default gen_random_uuid(),
  match_id uuid references matches on delete cascade,
  team_id uuid references teams,
  player_name text,
  type event_type not null,
  minute smallint not null,
  extra_min smallint default 0,
  detail jsonb default '{}',
  api_ext_id text unique,               -- idempotencia del cron
  created_at timestamptz default now()
);
create index on match_events (match_id, minute);

create table match_lineups (
  match_id uuid references matches on delete cascade,
  team_id uuid references teams,
  player_name text,
  number smallint,
  position text,
  is_starter boolean default true,
  primary key (match_id, team_id, player_name)
);

create table match_stats (
  match_id uuid references matches on delete cascade,
  team_id uuid references teams,
  possession smallint, shots smallint, shots_on smallint, corners smallint, fouls smallint,
  primary key (match_id, team_id)
);

-- ---------- BRACKET REAL ----------
create table bracket_slots (
  tournament_id uuid references tournaments on delete cascade,
  slot_code text not null,              -- 'R16_1'..'CHAMPION', 'GRP_A_1'..
  team_id uuid references teams,
  resolved_at timestamptz,
  primary key (tournament_id, slot_code)
);

-- ---------- PREDICCIONES ----------
create table predictions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade,
  tournament_id uuid references tournaments on delete cascade,
  display_name text,
  locked_at timestamptz,
  total_points int default 0,
  updated_at timestamptz default now(),
  unique (user_id, tournament_id)
);

create table prediction_group_picks (
  prediction_id uuid references predictions on delete cascade,
  group_id uuid references groups,
  team_id uuid references teams,
  predicted_position smallint not null check (predicted_position between 1 and 4),
  primary key (prediction_id, group_id, predicted_position)
);

create table prediction_knockout_picks (
  prediction_id uuid references predictions on delete cascade,
  slot_code text not null,              -- mismo vocabulario que bracket_slots
  team_id uuid references teams not null,
  primary key (prediction_id, slot_code)
);

create table prediction_scores (
  prediction_id uuid references predictions on delete cascade,
  slot_code text not null,
  points int not null,
  reason text,
  scored_at timestamptz default now(),
  primary key (prediction_id, slot_code)
);

-- ============================================================
-- VISTA: tabla de posiciones de grupos calculada desde matches
-- ============================================================
create or replace view group_standings as
with played as (
  select m.group_id, m.home_team_id as team_id, m.home_score gf, m.away_score ga,
         case when m.home_score > m.away_score then 3 when m.home_score = m.away_score then 1 else 0 end pts
  from matches m where m.stage='group' and m.status='finished'
  union all
  select m.group_id, m.away_team_id, m.away_score, m.home_score,
         case when m.away_score > m.home_score then 3 when m.away_score = m.home_score then 1 else 0 end
  from matches m where m.stage='group' and m.status='finished'
)
select
  group_id, team_id,
  count(*) pj,
  sum(pts) pts,
  sum(gf-ga) dg,
  sum(gf) gf,
  row_number() over (
    partition by group_id
    order by sum(pts) desc, sum(gf-ga) desc, sum(gf) desc
  ) as position
from played
group by group_id, team_id;

-- ============================================================
-- MOTOR DE PUNTAJES
--  Grupos: posicion exacta 3 | clasificado (top-2) 1
--  Eliminatorias (ganador del nodo): R16 2 | QF 4 | SF 6 | CHAMPION 15
-- ============================================================
create or replace function calculate_prediction_score(p_prediction_id uuid)
returns void language plpgsql as $$
declare v_tournament uuid; v_total int := 0;
begin
  select tournament_id into v_tournament from predictions where id = p_prediction_id;
  delete from prediction_scores where prediction_id = p_prediction_id;

  -- Fase de grupos
  insert into prediction_scores (prediction_id, slot_code, points, reason)
  select p_prediction_id,
         'GRP_' || g.label || '_' || pg.predicted_position,
         case when std.position = pg.predicted_position then 3
              when pg.predicted_position <= 2 and std.position <= 2 then 1
              else 0 end,
         case when std.position = pg.predicted_position then 'exact_position'
              when pg.predicted_position <= 2 and std.position <= 2 then 'qualified'
              else 'miss' end
  from prediction_group_picks pg
  join groups g on g.id = pg.group_id
  join group_standings std on std.group_id = pg.group_id and std.team_id = pg.team_id
  where pg.prediction_id = p_prediction_id;

  -- Eliminatorias
  insert into prediction_scores (prediction_id, slot_code, points, reason)
  select p_prediction_id, pk.slot_code,
         case
           when bs.team_id is null or bs.team_id <> pk.team_id then 0
           when pk.slot_code = 'CHAMPION'   then 15
           when pk.slot_code like 'SF_%'    then 6
           when pk.slot_code like 'QF_%'    then 4
           when pk.slot_code like 'R16_%'   then 2
           else 0 end,
         case when bs.team_id = pk.team_id then 'hit_' || pk.slot_code else 'miss' end
  from prediction_knockout_picks pk
  left join bracket_slots bs on bs.tournament_id = v_tournament and bs.slot_code = pk.slot_code
  where pk.prediction_id = p_prediction_id;

  select coalesce(sum(points),0) into v_total from prediction_scores where prediction_id = p_prediction_id;
  update predictions set total_points = v_total, updated_at = now() where id = p_prediction_id;
end; $$;

-- ============================================================
-- TRIGGER: al cerrar un partido eliminatorio, resolver la ranura
-- real y recalcular a los participantes del torneo.
-- ============================================================
create or replace function on_match_finished()
returns trigger language plpgsql as $$
declare v_winner uuid;
begin
  if new.status = 'finished' and (old.status is distinct from 'finished')
     and new.slot_code is not null then
    v_winner := case when new.home_score > new.away_score
                     then new.home_team_id else new.away_team_id end;

    insert into bracket_slots (tournament_id, slot_code, team_id, resolved_at)
    values (new.tournament_id, new.slot_code, v_winner, now())
    on conflict (tournament_id, slot_code)
    do update set team_id = excluded.team_id, resolved_at = excluded.resolved_at;

    -- En torneos grandes, encolar via pg_cron en lugar de recalcular inline.
    perform calculate_prediction_score(id)
    from predictions where tournament_id = new.tournament_id;
  end if;
  return new;
end; $$;

create trigger trg_match_finished
after update on matches
for each row execute function on_match_finished();

-- ============================================================
-- REALTIME + RLS
-- ============================================================
alter publication supabase_realtime add table matches, match_events, bracket_slots, predictions;

alter table predictions enable row level security;
alter table prediction_group_picks enable row level security;
alter table prediction_knockout_picks enable row level security;

-- Lectura publica del ranking
create policy "ranking visible" on predictions for select using (true);
-- Cada quien edita su propia prediccion (y solo antes del lock)
create policy "own prediction write" on predictions for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own ko picks" on prediction_knockout_picks for all
  using (exists (select 1 from predictions p where p.id = prediction_id and p.user_id = auth.uid()
                 and p.locked_at is null))
  with check (exists (select 1 from predictions p where p.id = prediction_id and p.user_id = auth.uid()
                 and p.locked_at is null));
create policy "own group picks" on prediction_group_picks for all
  using (exists (select 1 from predictions p where p.id = prediction_id and p.user_id = auth.uid()
                 and p.locked_at is null))
  with check (exists (select 1 from predictions p where p.id = prediction_id and p.user_id = auth.uid()
                 and p.locked_at is null));
