import { create } from "zustand";
import { supabase, IS_MOCK } from "../lib/supabase";
import { REAL_BRACKET, REAL_SLOTS, GROUP_STANDINGS } from "../data/mockData";
import { normalizeTeam } from "./useMatchStore";

const STAGE_TO_KEY = {
  round_of_32: "R32",
  round_of_16: "R16",
  quarter: "QF",
  semi: "SF",
  final: "F",
};

// ============================================================
// useBracketStore — Bracket REAL del torneo + tablas de grupos.
// Es la "fuente de verdad" contra la que se comparan las predicciones.
// ============================================================
export const useBracketStore = create((set, get) => ({
  bracket: {}, // { R16:[...], QF:[...], SF:[...], F:[...] }
  realSlots: {}, // { slot_code: teamId }
  standings: {}, // { groupId: [{team,pos,...}] }
  loading: true,
  _channel: null,

  async fetchBracket() {
    if (IS_MOCK) {
      set({ bracket: REAL_BRACKET, realSlots: REAL_SLOTS, standings: GROUP_STANDINGS, loading: false });
      return;
    }

    // OJO: group_standings es una VISTA -> PostgREST no auto-embebe relaciones.
    // Por eso traemos grupos y equipos por separado y unimos en JS.
    const [slotsRes, stdRes, koRes, groupsRes, teamsRes, gtRes] = await Promise.all([
      supabase.from("bracket_slots").select("slot_code, team_id"),
      supabase.from("group_standings").select("group_id, team_id, pj, pts, dg, position"),
      supabase
        .from("matches")
        .select("id, stage, slot_code, home_score, away_score, status, home:home_team_id(*), away:away_team_id(*)")
        .not("slot_code", "is", null)
        .order("slot_code"),
      supabase.from("groups").select("id, label"),
      supabase.from("teams").select("id, short_name, flag_url"),
      supabase.from("group_teams").select("group_id, team_id"),
    ]);

    const groupLabel = new Map((groupsRes.data ?? []).map((g) => [g.id, g.label]));
    const teamInfo = new Map((teamsRes.data ?? []).map((t) => [t.id, t]));
    // Estadisticas calculadas (solo equipos que ya jugaron) indexadas por equipo.
    const stat = new Map((stdRes.data ?? []).map((r) => [r.team_id, r]));

    // realSlots: ranura -> teamId resuelto
    const realSlots = {};
    (slotsRes.data ?? []).forEach((r) => (realSlots[r.slot_code] = r.team_id));

    // standings: TODOS los equipos del grupo (stats en 0 si no jugaron) y orden vivo.
    const standings = {};
    (gtRes.data ?? []).forEach((gt) => {
      const label = groupLabel.get(gt.group_id) ?? "?";
      const t = teamInfo.get(gt.team_id);
      const s = stat.get(gt.team_id);
      (standings[label] ??= []).push({
        team: t?.short_name ?? "—",
        flag: t?.flag_url ?? null,
        pj: s?.pj ?? 0,
        pts: s?.pts ?? 0,
        dg: s?.dg ?? 0,
      });
    });
    Object.values(standings).forEach((rows) => {
      rows.sort((a, b) => b.pts - a.pts || b.dg - a.dg);
      rows.forEach((r, i) => (r.pos = i + 1));
    });

    // bracket agrupado por ronda (R32/R16/QF/SF/F) en el shape de TournamentBracket
    const bracket = {};
    (koRes.data ?? []).forEach((m) => {
      const key = STAGE_TO_KEY[m.stage];
      if (!key) return;
      const home = normalizeTeam(m.home);
      const away = normalizeTeam(m.away);
      const winnerId =
        m.status === "finished"
          ? m.home_score > m.away_score
            ? home.id
            : away.id
          : null;
      (bracket[key] ??= []).push({
        id: m.slot_code,
        home,
        away,
        homeScore: m.home_score,
        awayScore: m.away_score,
        winnerId,
      });
    });

    set({ bracket, realSlots, standings, loading: false });
  },

  /** Realtime: cuando se resuelve una ranura del bracket real, refrescar. */
  subscribeBracket() {
    if (IS_MOCK) return;
    const channel = supabase
      .channel("bracket")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "bracket_slots" },
        ({ new: row }) =>
          set((s) => ({ realSlots: { ...s.realSlots, [row.slot_code]: row.team_id } }))
      )
      .subscribe();
    set({ _channel: channel });
  },

  unsubscribe() {
    const { _channel } = get();
    if (_channel) supabase.removeChannel(_channel);
    set({ _channel: null });
  },
}));
