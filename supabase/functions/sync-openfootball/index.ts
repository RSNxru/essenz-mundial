// sync-openfootball — fuente de datos REAL del Mundial 2026, gratis y sin API key.
// Lee el dataset publico openfootball (raw GitHub), hace seed+sync idempotente:
// equipos (con bandera), 12 grupos, 104 partidos con resultado/estado y eventos de gol.
// Las tablas de posiciones las calcula sola la vista group_standings desde los finalizados.
// El UPDATE a 'finished' dispara on_match_finished() -> bracket_slots + puntajes del Prode.
import { createClient } from "jsr:@supabase/supabase-js@2";

const SB_URL = Deno.env.get("SUPABASE_URL")!;
const SB_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const SRC = "https://raw.githubusercontent.com/openfootball/worldcup.json/master/2026/worldcup.json";
const db = createClient(SB_URL, SB_KEY, { auth: { persistSession: false } });

// 48 selecciones reales -> [ISO flagcdn, codigo corto]. Lo que no este aqui es placeholder de llave.
const T: Record<string, [string, string]> = {
  "Algeria":["dz","ALG"],"Argentina":["ar","ARG"],"Australia":["au","AUS"],"Austria":["at","AUT"],
  "Belgium":["be","BEL"],"Bosnia & Herzegovina":["ba","BIH"],"Brazil":["br","BRA"],"Canada":["ca","CAN"],
  "Cape Verde":["cv","CPV"],"Colombia":["co","COL"],"Croatia":["hr","CRO"],"Curaçao":["cw","CUW"],
  "Czech Republic":["cz","CZE"],"DR Congo":["cd","COD"],"Ecuador":["ec","ECU"],"Egypt":["eg","EGY"],
  "England":["gb-eng","ENG"],"France":["fr","FRA"],"Germany":["de","GER"],"Ghana":["gh","GHA"],
  "Haiti":["ht","HAI"],"Iran":["ir","IRN"],"Iraq":["iq","IRQ"],"Ivory Coast":["ci","CIV"],
  "Japan":["jp","JPN"],"Jordan":["jo","JOR"],"Mexico":["mx","MEX"],"Morocco":["ma","MAR"],
  "Netherlands":["nl","NED"],"New Zealand":["nz","NZL"],"Norway":["no","NOR"],"Panama":["pa","PAN"],
  "Paraguay":["py","PAR"],"Portugal":["pt","POR"],"Qatar":["qa","QAT"],"Saudi Arabia":["sa","KSA"],
  "Scotland":["gb-sct","SCO"],"Senegal":["sn","SEN"],"South Africa":["za","RSA"],"South Korea":["kr","KOR"],
  "Spain":["es","ESP"],"Sweden":["se","SWE"],"Switzerland":["ch","SUI"],"Tunisia":["tn","TUN"],
  "Turkey":["tr","TUR"],"USA":["us","USA"],"Uruguay":["uy","URU"],"Uzbekistan":["uz","UZB"],
};
const isReal = (n: string) => !!T[n];

const ROUND_MAP: Record<string, [string, string | null]> = {
  "Round of 32":["round_of_32","R32"], "Round of 16":["round_of_16","R16"],
  "Quarter-final":["quarter","QF"], "Semi-final":["semi","SF"],
  "Match for third place":["third_place","TP"], "Final":["final","CHAMPION"],
};
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function kickoff(date: string, time?: string): string {
  if (!time) return `${date}T12:00:00Z`;
  const hm = (time.match(/(\d{1,2}:\d{2})/)?.[1]) ?? "12:00";
  const off = time.match(/UTC([+-]\d{1,2})/);
  const tzStr = off ? (off[1].startsWith("-") ? `-${String(Math.abs(+off[1])).padStart(2,"0")}:00` : `+${String(+off[1]).padStart(2,"0")}:00`) : "Z";
  return `${date}T${hm.padStart(5,"0")}:00${tzStr}`;
}
const minuteOf = (m: any) => parseInt(String(m).match(/\d+/)?.[0] ?? "0", 10);

Deno.serve(async () => {
  const t0 = Date.now();
  try {
    const data = await (await fetch(SRC)).json();
    const matches = data.matches ?? [];

    const { data: tour } = await db.from("tournaments")
      .upsert({ name: "FIFA World Cup 2026", season: 2026, starts_at: "2026-06-11T00:00:00Z", api_ext_id: "openfootball-2026" },
        { onConflict: "api_ext_id" }).select("id").single();
    const tid = tour!.id;

    const names = new Set<string>();
    for (const m of matches) { if (isReal(m.team1)) names.add(m.team1); if (isReal(m.team2)) names.add(m.team2); }
    const teamRows = [...names].map((n) => ({ name: n, short_name: T[n][1], flag_url: `https://flagcdn.com/w80/${T[n][0]}.png`, api_ext_id: `of-${slug(n)}` }));
    if (teamRows.length) await db.from("teams").upsert(teamRows, { onConflict: "api_ext_id" });
    const { data: allTeams } = await db.from("teams").select("id, api_ext_id");
    const teamId = (n: string) => allTeams!.find((t: any) => t.api_ext_id === `of-${slug(n)}`)?.id ?? null;

    const groupLabels = [...new Set(matches.filter((m: any) => m.group).map((m: any) => m.group.replace(/group\s*/i, "").trim()))];
    const groupRows = groupLabels.map((label) => ({ tournament_id: tid, label }));
    if (groupRows.length) await db.from("groups").upsert(groupRows, { onConflict: "tournament_id,label" });
    const { data: groupsDb } = await db.from("groups").select("id, label").eq("tournament_id", tid);
    const groupId = (label: string) => groupsDb!.find((g: any) => g.label === label)?.id ?? null;

    const gtSet = new Map<string, any>();
    for (const m of matches) {
      if (!m.group) continue;
      const gl = m.group.replace(/group\s*/i, "").trim();
      for (const n of [m.team1, m.team2]) if (isReal(n)) gtSet.set(`${gl}-${n}`, { group_id: groupId(gl), team_id: teamId(n) });
    }
    const gtRows = [...gtSet.values()].filter((r) => r.group_id && r.team_id);
    if (gtRows.length) await db.from("group_teams").upsert(gtRows, { onConflict: "group_id,team_id" });

    const counters: Record<string, number> = {};
    const matchRows = matches.map((m: any) => {
      const isGroup = !!m.group;
      let stage = "group", slot_code: string | null = null, api_ext_id: string;
      if (isGroup) {
        api_ext_id = `of-grp-${slug(m.team1)}-${slug(m.team2)}-${m.date}`;
      } else {
        const [st, prefix] = ROUND_MAP[m.round] ?? ["group", null];
        stage = st;
        if (prefix === "CHAMPION") slot_code = "CHAMPION";
        else if (prefix === "TP") slot_code = "TP";
        else if (prefix) { counters[prefix] = (counters[prefix] ?? 0) + 1; slot_code = `${prefix}_${counters[prefix]}`; }
        api_ext_id = `of-ko-${slot_code}`;
      }
      const played = m.score && Array.isArray(m.score.ft);
      const gl = isGroup ? m.group.replace(/group\s*/i, "").trim() : null;
      return {
        tournament_id: tid, stage, group_id: gl ? groupId(gl) : null, slot_code,
        home_team_id: isReal(m.team1) ? teamId(m.team1) : null,
        away_team_id: isReal(m.team2) ? teamId(m.team2) : null,
        home_score: played ? m.score.ft[0] : 0, away_score: played ? m.score.ft[1] : 0,
        status: played ? "finished" : "scheduled", minute: played ? 90 : 0,
        kickoff_at: kickoff(m.date, m.time), api_ext_id,
      };
    });
    if (matchRows.length) await db.from("matches").upsert(matchRows, { onConflict: "api_ext_id" });
    const { data: matchesDb } = await db.from("matches").select("id, api_ext_id, home_team_id, away_team_id").eq("tournament_id", tid);
    const matchByExt = new Map(matchesDb!.map((x: any) => [x.api_ext_id, x]));

    const evRows: any[] = [];
    for (const m of matches) {
      const isGroup = !!m.group;
      let ext: string;
      if (isGroup) ext = `of-grp-${slug(m.team1)}-${slug(m.team2)}-${m.date}`;
      else { const [, prefix] = ROUND_MAP[m.round] ?? ["", null]; const sc = prefix === "CHAMPION" ? "CHAMPION" : null; ext = `of-ko-${sc}`; }
      const mm = matchByExt.get(ext);
      if (!mm) continue;
      (m.goals1 ?? []).forEach((g: any, i: number) => evRows.push({ api_ext_id: `${ext}-g1-${i}`, match_id: mm.id, team_id: mm.home_team_id, player_name: g.name, type: "goal", minute: minuteOf(g.minute) }));
      (m.goals2 ?? []).forEach((g: any, i: number) => evRows.push({ api_ext_id: `${ext}-g2-${i}`, match_id: mm.id, team_id: mm.away_team_id, player_name: g.name, type: "goal", minute: minuteOf(g.minute) }));
    }
    if (evRows.length) await db.from("match_events").upsert(evRows, { onConflict: "api_ext_id", ignoreDuplicates: true });

    return Response.json({ ok: true, teams: teamRows.length, groups: groupRows.length, matches: matchRows.length, goals: evRows.length, ms: Date.now() - t0 });
  } catch (err) {
    console.error(err);
    return Response.json({ ok: false, error: String(err) }, { status: 500 });
  }
});
