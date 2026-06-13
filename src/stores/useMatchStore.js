import { create } from "zustand";
import { supabase, IS_MOCK } from "../lib/supabase";
import { TODAY_MATCHES, MATCH_EVENTS, LINEUPS, MATCH_STATS } from "../data/mockData";

/** Adapta una fila de `matches` (con joins) al shape que esperan los componentes. */
export function normalizeTeam(t) {
  if (!t) return { id: null, short: "—", name: "Por definir", flag: null };
  return { id: t.id, short: t.short_name, name: t.name, flag: t.flag_url };
}
export function normalizeMatch(m) {
  return {
    ...m,
    groupLabel: m.group?.label ?? null,
    home: normalizeTeam(m.home),
    away: normalizeTeam(m.away),
  };
}

// ============================================================
// useMatchStore — Match Center en vivo.
// Centraliza la carga de partidos y las suscripciones Realtime.
// ============================================================
export const useMatchStore = create((set, get) => ({
  matches: [],
  events: {}, // { [matchId]: [evento, ...] }
  loading: true,
  _channel: null,
  _mockTimer: null,

  /** Carga los partidos relevantes (en vivo + ventana del dia actual). */
  async fetchMatches() {
    if (IS_MOCK) {
      set({ matches: TODAY_MATCHES, events: MATCH_EVENTS, loading: false });
      return;
    }
    // Ventana amplia: ultimos resultados (5 dias) + proximos partidos + lo que este en vivo.
    const from = new Date(Date.now() - 120 * 3600e3).toISOString();
    const to = new Date(Date.now() + 48 * 3600e3).toISOString();
    const { data, error } = await supabase
      .from("matches")
      .select("*, group:group_id(label), home:home_team_id(*), away:away_team_id(*)")
      .or(`and(kickoff_at.gte.${from},kickoff_at.lte.${to}),status.eq.live,status.eq.halftime`)
      .order("kickoff_at", { ascending: true });
    if (error) console.error(error);
    set({ matches: (data ?? []).map(normalizeMatch), loading: false });
  },

  /** Suscripcion Realtime a cambios de marcador/minuto y nuevos eventos. */
  subscribeLive() {
    if (IS_MOCK) {
      // Simulacion: cada 4s avanza el minuto y de vez en cuando mete un gol.
      const timer = setInterval(() => get()._simulateTick(), 4000);
      set({ _mockTimer: timer });
      return;
    }

    const channel = supabase
      .channel("match-center")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "matches" },
        ({ new: row }) =>
          set((s) => ({
            matches: s.matches.map((m) => (m.id === row.id ? { ...m, ...row } : m)),
          }))
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "match_events" },
        ({ new: ev }) =>
          set((s) => ({
            events: { ...s.events, [ev.match_id]: [...(s.events[ev.match_id] ?? []), ev] },
          }))
      )
      .subscribe();

    set({ _channel: channel });
  },

  unsubscribe() {
    const { _channel, _mockTimer } = get();
    if (_channel) supabase.removeChannel(_channel);
    if (_mockTimer) clearInterval(_mockTimer);
    set({ _channel: null, _mockTimer: null });
  },

  /** Detalle bajo demanda: lineups + stats (mock o Supabase). */
  async fetchDetail(matchId) {
    if (IS_MOCK) {
      return { lineups: LINEUPS[matchId] ?? {}, stats: MATCH_STATS[matchId] ?? {} };
    }
    const [lineups, stats] = await Promise.all([
      supabase.from("match_lineups").select("*").eq("match_id", matchId),
      supabase.from("match_stats").select("*").eq("match_id", matchId),
    ]);
    return { lineups: lineups.data ?? [], stats: stats.data ?? [] };
  },

  // --- Simulacion interna (solo MODO MOCK) ---
  _simulateTick() {
    set((s) => {
      const matches = s.matches.map((m) => {
        if (m.status !== "live") return m;
        const minute = Math.min(m.minute + 1, 90);
        // ~12% de probabilidad de gol por tick a un equipo al azar
        const scored = Math.random() < 0.12;
        if (scored) {
          const homeScored = Math.random() < 0.5;
          return {
            ...m,
            minute,
            home_score: m.home_score + (homeScored ? 1 : 0),
            away_score: m.away_score + (homeScored ? 0 : 1),
          };
        }
        return { ...m, minute };
      });
      return { matches };
    });
  },
}));
