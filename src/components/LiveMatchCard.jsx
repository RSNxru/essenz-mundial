import { motion, AnimatePresence } from "framer-motion";

// ============================================================
// LiveMatchCard — tarjeta estilo OneFootball.
// Las actualizaciones llegan via useMatchStore (Supabase Realtime);
// aqui solo animamos el cambio de marcador con Framer Motion.
// ============================================================
export default function LiveMatchCard({ match, onClick }) {
  const isLive = match.status === "live" || match.status === "halftime";
  const isFinished = match.status === "finished";

  return (
    <motion.button
      layout
      onClick={onClick}
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.99 }}
      className="w-full text-left bg-pitch-900 rounded-2xl border border-slate-800 p-4 shadow-xl hover:border-slate-700 transition-colors"
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-[11px] uppercase tracking-wider text-slate-500">
          {match.stage === "group" ? `Grupo ${match.groupLabel}` : match.stage}
        </span>
        <StatusBadge match={match} isLive={isLive} isFinished={isFinished} />
      </div>

      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <TeamSide team={match.home} align="end" leading={match.home_score > match.away_score && isFinished} />

        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-pitch-950">
          <AnimatedScore value={match.home_score} live={isLive} />
          <span className="text-slate-600">:</span>
          <AnimatedScore value={match.away_score} live={isLive} />
        </div>

        <TeamSide team={match.away} align="start" leading={match.away_score > match.home_score && isFinished} />
      </div>
    </motion.button>
  );
}

function StatusBadge({ match, isLive, isFinished }) {
  if (isLive) {
    return (
      <span className="flex items-center gap-1.5 text-xs font-bold text-live">
        <motion.span
          className="w-2 h-2 rounded-full bg-live"
          animate={{ opacity: [1, 0.25, 1] }}
          transition={{ repeat: Infinity, duration: 1.2 }}
        />
        {match.status === "halftime" ? "ENT" : `${match.minute}'`}
      </span>
    );
  }
  return (
    <span className="text-xs text-slate-500">
      {isFinished
        ? "Finalizado"
        : new Date(match.kickoff_at).toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" })}
    </span>
  );
}

function TeamSide({ team, align, leading }) {
  return (
    <div className={`flex items-center gap-2 min-w-0 ${align === "end" ? "flex-row-reverse text-right" : ""}`}>
      <img src={team.flag} alt="" className="w-8 h-8 rounded object-cover ring-1 ring-slate-700 shrink-0" />
      <span className={`text-sm truncate ${leading ? "text-white font-bold" : "text-slate-200 font-medium"}`}>
        {team.short}
      </span>
    </div>
  );
}

/** Marcador con animacion "pop" cada vez que cambia su valor. */
function AnimatedScore({ value, live }) {
  return (
    <div className="relative w-6 h-8 overflow-hidden flex items-center justify-center">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={{ y: -26, opacity: 0, scale: 0.5 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 26, opacity: 0, scale: 0.5 }}
          transition={{ type: "spring", stiffness: 520, damping: 26 }}
          className={`absolute text-2xl font-extrabold tabular-nums ${live ? "text-white" : "text-slate-200"}`}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </div>
  );
}
