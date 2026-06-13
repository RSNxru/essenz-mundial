// ============================================================
// MOTOR DE PUNTAJES (cliente) — espejo de calculate_prediction_score() en SQL.
// Se usa para el demo en MODO MOCK; en produccion la verdad vive en PostgreSQL.
// ============================================================

// Cada slot guarda el equipo que GANA ese nodo y avanza.
// R16 -> pasa a cuartos | QF -> a semis | SF -> finalista | CHAMPION -> campeon.
export const POINTS = {
  group_exact: 3, // posicion exacta en el grupo
  group_qualified: 1, // clasifico (top-2) pero en otra posicion
  R16: 2,
  QF: 4,
  SF: 6, // acertar un finalista
  CHAMPION: 15, // acertar al campeon
};

function knockoutPoints(slotCode) {
  if (slotCode === "CHAMPION") return POINTS.CHAMPION;
  if (slotCode.startsWith("SF")) return POINTS.SF;
  if (slotCode.startsWith("QF")) return POINTS.QF;
  if (slotCode.startsWith("R16")) return POINTS.R16;
  return 0;
}

/**
 * Calcula el desglose de puntos de una prediccion.
 * @returns { total, breakdown: [{ slot, points, reason }] }
 */
export function scorePrediction(prediction, realStandings, realSlots) {
  const breakdown = [];

  // ---- 1. FASE DE GRUPOS ----
  for (const [groupId, picks] of Object.entries(prediction.groupPicks ?? {})) {
    const standings = realStandings[groupId];
    if (!standings) continue;

    picks.forEach((teamId, idx) => {
      const predictedPos = idx + 1;
      const real = standings.find((s) => s.team === teamId);
      if (!real) return;

      if (real.pos === predictedPos) {
        breakdown.push({ slot: `GRP_${groupId}_${predictedPos}`, points: POINTS.group_exact, reason: "exact_position" });
      } else if (predictedPos <= 2 && real.pos <= 2) {
        breakdown.push({ slot: `GRP_${groupId}_${predictedPos}`, points: POINTS.group_qualified, reason: "qualified" });
      }
    });
  }

  // ---- 2. ELIMINATORIAS ----
  for (const [slotCode, teamId] of Object.entries(prediction.knockoutPicks ?? {})) {
    const realTeam = realSlots[slotCode];
    if (!realTeam) continue; // ronda aun no resuelta
    if (realTeam === teamId) {
      breakdown.push({ slot: slotCode, points: knockoutPoints(slotCode), reason: `hit_${slotCode}` });
    }
  }

  const total = breakdown.reduce((sum, b) => sum + b.points, 0);
  return { total, breakdown };
}

/** Ordena participantes por puntos y asigna ranking. */
export function rankPredictions(predictions, realStandings, realSlots) {
  return predictions
    .map((p) => {
      const { total, breakdown } = scorePrediction(p, realStandings, realSlots);
      return { ...p, total_points: total, breakdown };
    })
    .sort((a, b) => b.total_points - a.total_points)
    .map((p, i) => ({ ...p, rank: i + 1 }));
}
