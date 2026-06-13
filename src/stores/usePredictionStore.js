import { create } from "zustand";
import { supabase, IS_MOCK } from "../lib/supabase";
import { MOCK_PREDICTIONS, BRACKET_STRUCTURE } from "../data/mockData";
import { rankPredictions } from "../lib/scoring";

// ============================================================
// usePredictionStore — Prode privado.
// Maneja: el bracket editable del usuario actual + el ranking de participantes.
// ============================================================
export const usePredictionStore = create((set, get) => ({
  participants: [],
  // Bracket que el usuario actual esta armando (slot_code -> teamId)
  myPicks: { ...MOCK_PREDICTIONS[0].knockoutPicks },
  myGroupPicks: structuredClone(MOCK_PREDICTIONS[0].groupPicks),
  locked: false,
  loading: true,
  tournamentId: null,
  betData: null, // { groups:[{id,label,teams:[...]}], allTeams:[...] }
  _channel: null,

  async fetchParticipants(realStandings, realSlots) {
    if (IS_MOCK) {
      set({ participants: rankPredictions(MOCK_PREDICTIONS, realStandings, realSlots), loading: false });
      return;
    }
    // En produccion el total ya viene calculado por los triggers SQL.
    const { data } = await supabase
      .from("predictions")
      .select("id, display_name, total_points")
      .order("total_points", { ascending: false });
    set({
      participants: (data ?? []).map((p, i) => ({ ...p, rank: i + 1 })),
      loading: false,
    });
  },

  /** Carga grupos + equipos para el formulario de apuesta. */
  async fetchBetData() {
    if (get().betData) return get().betData;
    if (IS_MOCK) {
      const { GROUPS, TEAMS } = await import("../data/mockData");
      const groups = GROUPS.map((g) => ({
        id: g.id,
        label: g.label,
        teams: g.teams.map((id) => ({ id, short: TEAMS[id]?.short, flag: TEAMS[id]?.flag, name: TEAMS[id]?.name })),
      }));
      const allTeams = Object.values(TEAMS);
      const data = { groups, allTeams };
      set({ betData: data });
      return data;
    }
    const [tourRes, groupsRes, gtRes, teamsRes] = await Promise.all([
      supabase.from("tournaments").select("id").limit(1).single(),
      supabase.from("groups").select("id, label").order("label"),
      supabase.from("group_teams").select("group_id, team_id"),
      supabase.from("teams").select("id, short_name, flag_url, name").order("name"),
    ]);
    const teamMap = new Map(
      (teamsRes.data ?? []).map((t) => [t.id, { id: t.id, short: t.short_name, flag: t.flag_url, name: t.name }])
    );
    const gt = gtRes.data ?? [];
    const groups = (groupsRes.data ?? []).map((g) => ({
      id: g.id,
      label: g.label,
      teams: gt.filter((x) => x.group_id === g.id).map((x) => teamMap.get(x.team_id)).filter(Boolean),
    }));
    const data = { groups, allTeams: [...teamMap.values()] };
    set({ betData: data, tournamentId: tourRes.data?.id ?? null });
    return data;
  },

  /** Guarda una apuesta: nombre + orden por grupo (1-4) + campeon. */
  async submitBet({ name, groupOrders, champion }) {
    if (IS_MOCK) {
      // En demo: agrega localmente al ranking sin persistir.
      set((s) => ({
        participants: [
          ...s.participants,
          { id: `local-${Date.now()}`, display_name: name, total_points: 0, rank: s.participants.length + 1, breakdown: [] },
        ],
      }));
      return { ok: true };
    }
    const tournamentId = get().tournamentId;
    const { data: pred, error } = await supabase
      .from("predictions")
      .insert({ display_name: name, tournament_id: tournamentId })
      .select("id")
      .single();
    if (error) return { ok: false, error: error.message };

    const gpRows = [];
    for (const [groupId, order] of Object.entries(groupOrders)) {
      order.forEach((teamId, i) =>
        gpRows.push({ prediction_id: pred.id, group_id: groupId, team_id: teamId, predicted_position: i + 1 })
      );
    }
    if (gpRows.length) await supabase.from("prediction_group_picks").insert(gpRows);
    if (champion)
      await supabase.from("prediction_knockout_picks").insert({ prediction_id: pred.id, slot_code: "CHAMPION", team_id: champion });

    // Calcula su puntaje inicial contra los resultados ya cargados.
    await supabase.rpc("calculate_prediction_score", { p_prediction_id: pred.id });
    await get().fetchParticipants();
    return { ok: true, id: pred.id };
  },

  /** Desglose de puntos de un participante (para el panel lateral). */
  async fetchBreakdown(predictionId) {
    if (IS_MOCK) return get().participants.find((p) => p.id === predictionId)?.breakdown ?? [];
    const { data } = await supabase
      .from("prediction_scores")
      .select("slot_code, points, reason")
      .eq("prediction_id", predictionId)
      .gt("points", 0);
    return (data ?? []).map((r) => ({ slot: r.slot_code, points: r.points, reason: r.reason }));
  },

  /** Recalcula el ranking en cliente (MODO MOCK) tras cambios. */
  recomputeRanking(realStandings, realSlots) {
    if (!IS_MOCK) return;
    set({ participants: rankPredictions(MOCK_PREDICTIONS, realStandings, realSlots) });
  },

  /** Realtime: el leaderboard se mueve cuando cambian los total_points. */
  subscribeRanking() {
    if (IS_MOCK) return;
    const channel = supabase
      .channel("leaderboard")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "predictions" },
        ({ new: row }) =>
          set((s) => ({
            participants: s.participants
              .map((p) => (p.id === row.id ? { ...p, total_points: row.total_points } : p))
              .sort((a, b) => b.total_points - a.total_points)
              .map((p, i) => ({ ...p, rank: i + 1 })),
          }))
      )
      .subscribe();
    set({ _channel: channel });
  },

  unsubscribe() {
    const { _channel } = get();
    if (_channel) supabase.removeChannel(_channel);
    set({ _channel: null });
  },

  // --- Edicion del bracket del usuario (drag-and-drop / seleccion) ---

  /** Asigna un equipo a una ranura y limpia rondas posteriores incoherentes. */
  setPick(slotCode, teamId) {
    set((s) => {
      const myPicks = { ...s.myPicks, [slotCode]: teamId };
      get()._cascadeClear(myPicks, slotCode);
      return { myPicks };
    });
    get()._persist();
  },

  setGroupOrder(groupId, orderedTeamIds) {
    set((s) => ({ myGroupPicks: { ...s.myGroupPicks, [groupId]: orderedTeamIds } }));
    get()._persist();
  },

  /** Si cambia un equipo en una ronda, invalida los slots que dependian de el. */
  _cascadeClear(picks, changedSlot) {
    const { feeders } = BRACKET_STRUCTURE;
    // Encuentra slots cuyo feeder incluye changedSlot y borralos en cascada.
    const dependents = Object.entries(feeders)
      .filter(([, feed]) => feed.includes(changedSlot))
      .map(([slot]) => slot);
    for (const dep of dependents) {
      if (picks[dep]) {
        delete picks[dep];
        get()._cascadeClearMutate(picks, dep);
      }
    }
  },
  _cascadeClearMutate(picks, slot) {
    const { feeders } = BRACKET_STRUCTURE;
    const dependents = Object.entries(feeders)
      .filter(([, feed]) => feed.includes(slot))
      .map(([s]) => s);
    for (const dep of dependents) {
      if (picks[dep]) {
        delete picks[dep];
        get()._cascadeClearMutate(picks, dep);
      }
    }
  },

  /** Persistencia: upsert por slot en prediction_knockout_picks. */
  async _persist() {
    if (IS_MOCK || get().locked) return;
    const { myPicks } = get();
    const { data: pred } = await supabase
      .from("predictions")
      .select("id")
      .eq("user_id", (await supabase.auth.getUser()).data.user?.id)
      .single();
    if (!pred) return;

    const rows = Object.entries(myPicks).map(([slot_code, team_id]) => ({
      prediction_id: pred.id,
      slot_code,
      team_id,
    }));
    await supabase.from("prediction_knockout_picks").upsert(rows, {
      onConflict: "prediction_id,slot_code",
    });
  },
}));
