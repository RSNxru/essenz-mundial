import { BRACKET_STRUCTURE, teamById } from "../data/mockData";

// ============================================================
// Resuelve, para cada slot del bracket, sus dos competidores
// a partir de los picks del usuario (ganador de cada nodo).
// ============================================================
export function resolveCompetitors(picks) {
  const { r16Seed, feeders } = BRACKET_STRUCTURE;
  const competitors = {};

  // Octavos: matchup fijo de arranque.
  for (const [slot, pair] of Object.entries(r16Seed)) {
    competitors[slot] = pair.map(teamById);
  }

  // Rondas siguientes: cada competidor es el ganador (pick) del feeder.
  for (const [slot, feed] of Object.entries(feeders)) {
    competitors[slot] = feed.map((f) => teamById(picks[f]) ?? null);
  }

  return competitors;
}

/** Progreso de la prediccion: cuantos slots ya tienen ganador elegido. */
export function bracketProgress(picks) {
  const all = [
    ...BRACKET_STRUCTURE.rounds.flatMap((r) => r.slots),
  ];
  const done = all.filter((s) => picks[s]).length;
  return { done, total: all.length };
}
