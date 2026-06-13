import { motion, AnimatePresence } from "framer-motion";
import { POINTS } from "../lib/scoring";

// ============================================================
// Leaderboard — ranking en tiempo real (compara bracket real vs predicho).
// El reordenamiento usa layout animations de Framer Motion.
// ============================================================
export default function Leaderboard({ participants, onSelect, selectedId }) {
  const max = participants[0]?.total_points || 1;

  return (
    <div className="space-y-2">
      <AnimatePresence>
        {participants.map((p) => (
          <motion.button
            layout
            key={p.id}
            onClick={() => onSelect?.(p)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ type: "spring", stiffness: 400, damping: 32 }}
            className={`w-full text-left flex items-center gap-3 p-3 rounded-xl border transition-colors ${
              selectedId === p.id
                ? "bg-win/10 border-win/40"
                : "bg-pitch-900 border-slate-800 hover:border-slate-700"
            }`}
          >
            <RankBadge rank={p.rank} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between mb-1">
                <span className="font-semibold text-slate-100 truncate">{p.display_name}</span>
                <span className="font-black text-white tabular-nums">{p.total_points}</span>
              </div>
              <div className="h-1.5 bg-pitch-950 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-win to-emerald-400"
                  initial={{ width: 0 }}
                  animate={{ width: `${(p.total_points / max) * 100}%` }}
                  transition={{ type: "spring", stiffness: 120, damping: 20 }}
                />
              </div>
            </div>
          </motion.button>
        ))}
      </AnimatePresence>

      <p className="text-[11px] text-slate-600 pt-2 leading-relaxed">
        Puntaje: posición exacta de grupo {POINTS.group_exact} · clasificado {POINTS.group_qualified} ·
        Octavos {POINTS.R16} · Cuartos {POINTS.QF} · Semis {POINTS.SF} · Final {POINTS.F} · Campeón {POINTS.CHAMPION}
      </p>
    </div>
  );
}

function RankBadge({ rank }) {
  const styles = {
    1: "bg-amber-400 text-amber-950",
    2: "bg-slate-300 text-slate-800",
    3: "bg-orange-700 text-orange-100",
  };
  return (
    <span
      className={`w-8 h-8 rounded-lg flex items-center justify-center font-black text-sm shrink-0 ${
        styles[rank] ?? "bg-pitch-800 text-slate-400"
      }`}
    >
      {rank}
    </span>
  );
}
