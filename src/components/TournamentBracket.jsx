import { motion } from "framer-motion";

// ============================================================
// TournamentBracket — arbol de eliminatorias (Octavos -> Final)
// con lineas conectoras en SVG. Responsivo y con scroll horizontal.
// ============================================================
const ALL_ROUNDS = [
  { key: "R32", label: "Dieciseisavos" },
  { key: "R16", label: "Octavos" },
  { key: "QF", label: "Cuartos" },
  { key: "SF", label: "Semifinal" },
  { key: "F", label: "Final" },
];

export default function TournamentBracket({ bracket, champion }) {
  // Solo renderizamos las rondas que tienen partidos (R32 aparece solo en formato 2026).
  const ROUNDS = ALL_ROUNDS.filter((r) => (bracket[r.key] ?? []).length);
  if (!ROUNDS.length)
    return <p className="text-slate-500 text-sm">Las eliminatorias se definirán al cerrar la fase de grupos.</p>;

  return (
    <div className="w-full overflow-x-auto pb-2">
      <div className="flex gap-6 min-w-[940px]">
        {ROUNDS.map((round, rIdx) => (
          <div key={round.key} className="flex-1 flex flex-col">
            <h3 className="text-[11px] uppercase tracking-widest text-slate-400 mb-4 text-center">
              {round.label}
            </h3>
            <div className="flex flex-col justify-around flex-1 gap-3">
              {(bracket[round.key] ?? []).map((m, i) => (
                <motion.div
                  key={m.id}
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: rIdx * 0.12 + i * 0.04 }}
                  className="relative"
                >
                  <MatchNode match={m} />
                  {rIdx < ROUNDS.length - 1 && <Connector isTop={i % 2 === 0} />}
                </motion.div>
              ))}
            </div>
          </div>
        ))}

        {/* Columna del campeon */}
        <div className="flex flex-col justify-center w-32 shrink-0">
          <h3 className="text-[11px] uppercase tracking-widest text-amber-400 mb-4 text-center">Campeón</h3>
          <ChampionCard champion={champion} />
        </div>
      </div>
    </div>
  );
}

export function MatchNode({ match }) {
  return (
    <div className="bg-pitch-900 rounded-xl border border-slate-800 overflow-hidden shadow-lg">
      <TeamRow team={match.home} score={match.homeScore} won={match.winnerId && match.winnerId === match.home?.id} />
      <div className="h-px bg-slate-800" />
      <TeamRow team={match.away} score={match.awayScore} won={match.winnerId && match.winnerId === match.away?.id} />
    </div>
  );
}

function TeamRow({ team, score, won }) {
  return (
    <div className={`flex items-center justify-between px-3 py-2 transition-colors ${won ? "bg-win/10" : ""}`}>
      <div className="flex items-center gap-2 min-w-0">
        {team?.flag ? (
          <img src={team.flag} alt="" className="w-5 h-5 rounded-sm object-cover shrink-0" />
        ) : (
          <div className="w-5 h-5 rounded-sm bg-slate-700 shrink-0" />
        )}
        <span className={`text-sm truncate ${won ? "text-white font-semibold" : "text-slate-300"}`}>
          {team?.short ?? "—"}
        </span>
      </div>
      <span className={`text-sm tabular-nums ${won ? "text-win font-bold" : "text-slate-500"}`}>
        {score ?? "-"}
      </span>
    </div>
  );
}

function ChampionCard({ champion }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 0.6 }}
      className="bg-gradient-to-br from-amber-500/20 to-amber-700/10 rounded-2xl border border-amber-500/40 p-4 text-center"
    >
      <div className="text-3xl mb-2">🏆</div>
      {champion ? (
        <>
          <img src={champion.flag} alt="" className="w-10 h-10 rounded-lg object-cover mx-auto mb-2" />
          <div className="text-sm font-bold text-white">{champion.name}</div>
        </>
      ) : (
        <div className="text-xs text-amber-200/70">Por definir</div>
      )}
    </motion.div>
  );
}

/** Conector en L hacia la ronda siguiente. */
function Connector({ isTop }) {
  return (
    <svg
      className="absolute top-1/2 -right-6 w-6 h-[calc(100%+0.75rem)] -translate-y-1/2 pointer-events-none overflow-visible"
      aria-hidden
    >
      <line x1="0" y1="50%" x2="50%" y2="50%" stroke="#334155" strokeWidth="2" />
      <line x1="50%" y1="50%" x2="50%" y2={isTop ? "150%" : "-50%"} stroke="#334155" strokeWidth="2" />
      <line
        x1="50%"
        y1={isTop ? "150%" : "-50%"}
        x2="100%"
        y2={isTop ? "150%" : "-50%"}
        stroke="#334155"
        strokeWidth="2"
      />
    </svg>
  );
}
