// ============================================================
// Edge Function: sync-matches
// Cron que consulta la API deportiva externa, actualiza marcadores/minuto,
// inserta eventos (idempotente via api_ext_id) y deja que los TRIGGERS
// de PostgreSQL recalculen los puntajes del Prode automaticamente.
//
// Deploy:   supabase functions deploy sync-matches
// Schedule: supabase functions schedule create sync-matches --cron "*/1 * * * *"
//           (o pg_cron -> net.http_post). Secrets via: supabase secrets set ...
// ============================================================
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const API_URL = Deno.env.get("SPORTS_API_URL")!;
const API_KEY = Deno.env.get("SPORTS_API_KEY")!;

const db = createClient(SUPABASE_URL, SERVICE_ROLE, { auth: { persistSession: false } });

// Mapea el tipo de evento de la API externa a nuestro enum.
const EVENT_MAP: Record<string, string> = {
  GOAL: "goal",
  OWN_GOAL: "own_goal",
  PENALTY: "penalty_goal",
  YELLOW_CARD: "yellow_card",
  RED_CARD: "red_card",
  SECOND_YELLOW: "second_yellow",
  SUBSTITUTION: "substitution",
  VAR: "var",
};

async function fetchLiveMatches() {
  const res = await fetch(`${API_URL}/matches?status=LIVE,IN_PLAY,PAUSED,FINISHED`, {
    headers: { "X-Auth-Token": API_KEY },
  });
  if (!res.ok) throw new Error(`API ${res.status}: ${await res.text()}`);
  const json = await res.json();
  return json.matches ?? [];
}

function mapStatus(apiStatus: string): string {
  switch (apiStatus) {
    case "IN_PLAY": return "live";
    case "PAUSED": return "halftime";
    case "FINISHED": return "finished";
    case "SCHEDULED":
    case "TIMED": return "scheduled";
    default: return "scheduled";
  }
}

Deno.serve(async () => {
  const started = Date.now();
  try {
    const apiMatches = await fetchLiveMatches();
    let updated = 0, eventsInserted = 0;

    for (const am of apiMatches) {
      // 1) Resolver nuestro match por api_ext_id
      const { data: match } = await db
        .from("matches")
        .select("id, home_team_id, away_team_id, status")
        .eq("api_ext_id", String(am.id))
        .single();
      if (!match) continue;

      // 2) Actualizar marcador / minuto / estado.
      //    El UPDATE a 'finished' dispara on_match_finished() -> bracket + puntajes.
      const { error: upErr } = await db
        .from("matches")
        .update({
          home_score: am.score?.fullTime?.home ?? 0,
          away_score: am.score?.fullTime?.away ?? 0,
          minute: am.minute ?? 0,
          status: mapStatus(am.status),
          updated_at: new Date().toISOString(),
        })
        .eq("id", match.id);
      if (!upErr) updated++;

      // 3) Insertar eventos nuevos de forma idempotente (api_ext_id unico).
      const apiEvents = [...(am.goals ?? []), ...(am.bookings ?? []), ...(am.substitutions ?? [])];
      if (apiEvents.length) {
        const rows = apiEvents.map((ev: any) => ({
          api_ext_id: String(ev.id),
          match_id: match.id,
          team_id: ev.team?.id === am.homeTeam?.id ? match.home_team_id : match.away_team_id,
          player_name: ev.player?.name ?? ev.scorer?.name ?? null,
          type: EVENT_MAP[ev.type] ?? "goal",
          minute: ev.minute ?? 0,
          extra_min: ev.injuryTime ?? 0,
          detail: { assist: ev.assist?.name ?? null, raw_type: ev.type },
        }));
        // upsert con onConflict en api_ext_id -> no duplica si el cron reprocesa.
        const { error: evErr, count } = await db
          .from("match_events")
          .upsert(rows, { onConflict: "api_ext_id", ignoreDuplicates: true, count: "exact" });
        if (!evErr) eventsInserted += count ?? 0;
      }
    }

    return Response.json({
      ok: true,
      processed: apiMatches.length,
      updated,
      eventsInserted,
      ms: Date.now() - started,
    });
  } catch (err) {
    console.error("sync-matches failed:", err);
    return Response.json({ ok: false, error: String(err) }, { status: 500 });
  }
});
