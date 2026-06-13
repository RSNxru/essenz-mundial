// ============================================================
// DATOS MOCK — espejo fiel del esquema PostgreSQL.
// Permiten correr toda la app sin Supabase configurado.
// ============================================================

const flag = (code) => `https://flagcdn.com/w80/${code}.png`;

export const TEAMS = {
  ARG: { id: "ARG", short: "ARG", name: "Argentina", flag: flag("ar") },
  FRA: { id: "FRA", short: "FRA", name: "Francia", flag: flag("fr") },
  BRA: { id: "BRA", short: "BRA", name: "Brasil", flag: flag("br") },
  ESP: { id: "ESP", short: "ESP", name: "España", flag: flag("es") },
  ENG: { id: "ENG", short: "ENG", name: "Inglaterra", flag: flag("gb-eng") },
  POR: { id: "POR", short: "POR", name: "Portugal", flag: flag("pt") },
  NED: { id: "NED", short: "NED", name: "Países Bajos", flag: flag("nl") },
  GER: { id: "GER", short: "GER", name: "Alemania", flag: flag("de") },
  CRO: { id: "CRO", short: "CRO", name: "Croacia", flag: flag("hr") },
  URU: { id: "URU", short: "URU", name: "Uruguay", flag: flag("uy") },
  BEL: { id: "BEL", short: "BEL", name: "Bélgica", flag: flag("be") },
  MAR: { id: "MAR", short: "MAR", name: "Marruecos", flag: flag("ma") },
  USA: { id: "USA", short: "USA", name: "Estados Unidos", flag: flag("us") },
  MEX: { id: "MEX", short: "MEX", name: "México", flag: flag("mx") },
  JPN: { id: "JPN", short: "JPN", name: "Japón", flag: flag("jp") },
  COL: { id: "COL", short: "COL", name: "Colombia", flag: flag("co") },
};

export const GROUPS = [
  { id: "A", label: "A", teams: ["ARG", "MEX", "POL", "KSA"].slice(0, 0).length ? [] : ["ARG", "MEX", "NED", "JPN"] },
  { id: "B", label: "B", teams: ["FRA", "USA", "CRO", "MAR"] },
  { id: "C", label: "C", teams: ["BRA", "POR", "URU", "COL"] },
  { id: "D", label: "D", teams: ["ESP", "ENG", "GER", "BEL"] },
];

// Tabla de posiciones REAL (vista group_standings)
export const GROUP_STANDINGS = {
  A: [
    { team: "ARG", pos: 1, pj: 3, pts: 9, dg: 6 },
    { team: "NED", pos: 2, pj: 3, pts: 6, dg: 2 },
    { team: "JPN", pos: 3, pj: 3, pts: 3, dg: -2 },
    { team: "MEX", pos: 4, pj: 3, pts: 0, dg: -6 },
  ],
  B: [
    { team: "FRA", pos: 1, pj: 3, pts: 7, dg: 4 },
    { team: "CRO", pos: 2, pj: 3, pts: 5, dg: 1 },
    { team: "MAR", pos: 3, pj: 3, pts: 4, dg: 0 },
    { team: "USA", pos: 4, pj: 3, pts: 1, dg: -5 },
  ],
  C: [
    { team: "BRA", pos: 1, pj: 3, pts: 7, dg: 5 },
    { team: "POR", pos: 2, pj: 3, pts: 6, dg: 3 },
    { team: "URU", pos: 3, pj: 3, pts: 4, dg: -1 },
    { team: "COL", pos: 4, pj: 3, pts: 0, dg: -7 },
  ],
  D: [
    { team: "ESP", pos: 1, pj: 3, pts: 9, dg: 7 },
    { team: "ENG", pos: 2, pj: 3, pts: 6, dg: 2 },
    { team: "GER", pos: 3, pj: 3, pts: 3, dg: -3 },
    { team: "BEL", pos: 4, pj: 3, pts: 0, dg: -6 },
  ],
};

// Partidos del dia (Match Center)
export const TODAY_MATCHES = [
  {
    id: "m1",
    groupLabel: "A",
    stage: "group",
    home: TEAMS.ARG,
    away: TEAMS.NED,
    home_score: 2,
    away_score: 1,
    status: "live",
    minute: 67,
    kickoff_at: "2026-06-13T18:00:00Z",
  },
  {
    id: "m2",
    groupLabel: "C",
    stage: "group",
    home: TEAMS.BRA,
    away: TEAMS.POR,
    home_score: 1,
    away_score: 1,
    status: "live",
    minute: 54,
    kickoff_at: "2026-06-13T18:00:00Z",
  },
  {
    id: "m3",
    groupLabel: "D",
    stage: "group",
    home: TEAMS.ESP,
    away: TEAMS.ENG,
    home_score: 0,
    away_score: 0,
    status: "halftime",
    minute: 45,
    kickoff_at: "2026-06-13T18:00:00Z",
  },
  {
    id: "m4",
    groupLabel: "B",
    stage: "group",
    home: TEAMS.FRA,
    away: TEAMS.CRO,
    home_score: 3,
    away_score: 0,
    status: "finished",
    minute: 90,
    kickoff_at: "2026-06-13T15:00:00Z",
  },
  {
    id: "m5",
    groupLabel: "B",
    stage: "group",
    home: TEAMS.MAR,
    away: TEAMS.USA,
    home_score: 0,
    away_score: 0,
    status: "scheduled",
    minute: 0,
    kickoff_at: "2026-06-13T21:00:00Z",
  },
];

// Eventos del partido (minuto a minuto) para m1
export const MATCH_EVENTS = {
  m1: [
    { id: "e1", type: "goal", team: "ARG", player: "L. Messi", minute: 12 },
    { id: "e2", type: "yellow_card", team: "NED", player: "V. van Dijk", minute: 28 },
    { id: "e3", type: "goal", team: "NED", player: "C. Gakpo", minute: 41 },
    { id: "e4", type: "goal", team: "ARG", player: "J. Álvarez", minute: 63 },
  ],
};

export const LINEUPS = {
  m1: {
    ARG: ["E. Martínez", "N. Molina", "C. Romero", "L. Martínez", "N. Tagliafico", "R. De Paul", "E. Fernández", "A. Mac Allister", "L. Messi", "J. Álvarez", "Á. Di María"],
    NED: ["B. Verbruggen", "D. Dumfries", "V. van Dijk", "S. de Vrij", "N. Aké", "F. de Jong", "T. Reijnders", "X. Simons", "C. Gakpo", "M. Depay", "D. Malen"],
  },
};

export const MATCH_STATS = {
  m1: {
    ARG: { possession: 58, shots: 11, shots_on: 6, corners: 5, fouls: 9 },
    NED: { possession: 42, shots: 7, shots_on: 3, corners: 3, fouls: 12 },
  },
};

// ============================================================
// BRACKET REAL (bracket_slots resueltos por slot_code)
// ============================================================
export const REAL_BRACKET = {
  R16: [
    { id: "R16_1", home: TEAMS.ARG, away: TEAMS.CRO, homeScore: 2, awayScore: 0, winnerId: "ARG" },
    { id: "R16_2", home: TEAMS.ESP, away: TEAMS.JPN, homeScore: 3, awayScore: 1, winnerId: "ESP" },
    { id: "R16_3", home: TEAMS.FRA, away: TEAMS.NED, homeScore: 1, awayScore: 1, winnerId: "FRA" },
    { id: "R16_4", home: TEAMS.BRA, away: TEAMS.GER, homeScore: 2, awayScore: 1, winnerId: "BRA" },
    { id: "R16_5", home: TEAMS.ENG, away: TEAMS.URU, homeScore: 2, awayScore: 0, winnerId: "ENG" },
    { id: "R16_6", home: TEAMS.POR, away: TEAMS.BEL, homeScore: 1, awayScore: 0, winnerId: "POR" },
    { id: "R16_7", home: TEAMS.MAR, away: TEAMS.USA, homeScore: 2, awayScore: 1, winnerId: "MAR" },
    { id: "R16_8", home: TEAMS.COL, away: TEAMS.MEX, homeScore: 0, awayScore: 1, winnerId: "MEX" },
  ],
  QF: [
    { id: "QF_1", home: TEAMS.ARG, away: TEAMS.ESP, homeScore: 1, awayScore: 0, winnerId: "ARG" },
    { id: "QF_2", home: TEAMS.FRA, away: TEAMS.BRA, homeScore: 2, awayScore: 2, winnerId: "BRA" },
    { id: "QF_3", home: TEAMS.ENG, away: TEAMS.POR, homeScore: 1, awayScore: 2, winnerId: "POR" },
    { id: "QF_4", home: TEAMS.MAR, away: TEAMS.MEX, homeScore: 1, awayScore: 0, winnerId: "MAR" },
  ],
  SF: [
    { id: "SF_1", home: TEAMS.ARG, away: TEAMS.BRA, homeScore: 2, awayScore: 1, winnerId: "ARG" },
    { id: "SF_2", home: TEAMS.POR, away: TEAMS.MAR, homeScore: 1, awayScore: 0, winnerId: "POR" },
  ],
  F: [
    { id: "F", home: TEAMS.ARG, away: TEAMS.POR, homeScore: null, awayScore: null, winnerId: null },
  ],
};

// Resolucion plana del bracket real por slot_code (lo que da el ganador de cada ranura)
export const REAL_SLOTS = {
  R16_1: "ARG", R16_2: "ESP", R16_3: "FRA", R16_4: "BRA",
  R16_5: "ENG", R16_6: "POR", R16_7: "MAR", R16_8: "MEX",
  QF_1: "ARG", QF_2: "BRA", QF_3: "POR", QF_4: "MAR",
  SF_1: "ARG", SF_2: "POR", // los dos finalistas YA definidos
  CHAMPION: null, // la final aun no se juega
};

// Participantes del Prode con su bracket predicho
export const MOCK_PREDICTIONS = [
  {
    id: "p1",
    display_name: "Jesús Ríos",
    total_points: 0, // se calcula en cliente para el demo
    groupPicks: {
      A: ["ARG", "NED", "JPN", "MEX"],
      B: ["FRA", "CRO", "MAR", "USA"],
      C: ["BRA", "POR", "URU", "COL"],
      D: ["ESP", "ENG", "GER", "BEL"],
    },
    knockoutPicks: {
      R16_1: "ARG", R16_2: "ESP", R16_3: "FRA", R16_4: "BRA",
      R16_5: "ENG", R16_6: "POR", R16_7: "MAR", R16_8: "MEX",
      QF_1: "ARG", QF_2: "FRA", QF_3: "POR", QF_4: "MAR",
      SF_1: "ARG", SF_2: "POR",
      CHAMPION: "ARG",
    },
  },
  {
    id: "p2",
    display_name: "Ana Gómez",
    total_points: 0,
    groupPicks: {
      A: ["NED", "ARG", "MEX", "JPN"],
      B: ["FRA", "MAR", "CRO", "USA"],
      C: ["POR", "BRA", "URU", "COL"],
      D: ["ESP", "GER", "ENG", "BEL"],
    },
    knockoutPicks: {
      R16_1: "ARG", R16_2: "ESP", R16_3: "FRA", R16_4: "GER",
      R16_5: "ENG", R16_6: "POR", R16_7: "MAR", R16_8: "COL",
      QF_1: "ESP", QF_2: "FRA", QF_3: "POR", QF_4: "MAR",
      SF_1: "ESP", SF_2: "POR",
      CHAMPION: "POR",
    },
  },
  {
    id: "p3",
    display_name: "Carlos Núñez",
    total_points: 0,
    groupPicks: {
      A: ["ARG", "NED", "JPN", "MEX"],
      B: ["CRO", "FRA", "MAR", "USA"],
      C: ["BRA", "URU", "POR", "COL"],
      D: ["ENG", "ESP", "GER", "BEL"],
    },
    knockoutPicks: {
      R16_1: "ARG", R16_2: "ESP", R16_3: "FRA", R16_4: "BRA",
      R16_5: "ENG", R16_6: "POR", R16_7: "MAR", R16_8: "MEX",
      QF_1: "ARG", QF_2: "BRA", QF_3: "ENG", QF_4: "MAR",
      SF_1: "ARG", SF_2: "MAR",
      CHAMPION: "BRA",
    },
  },
];

// Estructura del arbol: que slots alimentan cada ranura (para el Prode editable)
export const BRACKET_STRUCTURE = {
  rounds: [
    { key: "R16", label: "Octavos", slots: ["R16_1", "R16_2", "R16_3", "R16_4", "R16_5", "R16_6", "R16_7", "R16_8"] },
    { key: "QF", label: "Cuartos", slots: ["QF_1", "QF_2", "QF_3", "QF_4"] },
    { key: "SF", label: "Semifinal", slots: ["SF_1", "SF_2"] },
    { key: "CHAMPION", label: "Final", slots: ["CHAMPION"] },
  ],
  // que ranuras de la ronda previa alimentan cada partido siguiente (ganador -> avanza)
  feeders: {
    QF_1: ["R16_1", "R16_2"],
    QF_2: ["R16_3", "R16_4"],
    QF_3: ["R16_5", "R16_6"],
    QF_4: ["R16_7", "R16_8"],
    SF_1: ["QF_1", "QF_2"],
    SF_2: ["QF_3", "QF_4"],
    CHAMPION: ["SF_1", "SF_2"],
  },
  // matchups iniciales de Octavos (home/away por slot) — punto de partida del Prode
  r16Seed: {
    R16_1: ["ARG", "CRO"], R16_2: ["ESP", "JPN"],
    R16_3: ["FRA", "NED"], R16_4: ["BRA", "GER"],
    R16_5: ["ENG", "URU"], R16_6: ["POR", "BEL"],
    R16_7: ["MAR", "USA"], R16_8: ["COL", "MEX"],
  },
};

export const teamById = (id) => TEAMS[id] ?? null;
