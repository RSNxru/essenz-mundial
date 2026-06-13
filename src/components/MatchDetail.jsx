import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useMatchStore } from "../stores/useMatchStore";

// ============================================================
// MatchDetail — "Minuto a minuto": eventos, alineaciones y stats.
// Los eventos llegan en vivo desde useMatchStore (Realtime).
// ============================================================
const TABS = ["Resumen", "Alineaciones", "Estadísticas"];

export default function MatchDetail({ match, onClose }) {
  const events = useMatchStore((s) => s.events[match.id] ?? []);
  const fetchDetail = useMatchStore((s) => s.fetchDetail);
  const [tab, setTab] = useState("Resumen");
  const [detail, setDetail] = useState({ lineups: {}, stats: {} });

  useEffect(() => {
    fetchDetail(match.id).then(setDetail);
  }, [match.id, fetchDetail]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 40, opacity: 0 }}
        transition={{ type: "spring", damping: 30, stiffness: 300 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-pitch-900 rounded-t-3xl sm:rounded-3xl border border-slate-800 overflow-hidden max-h-[90vh] flex flex-col"
      >
        {/* Cabecera marcador */}
        <div className="p-5 bg-gradient-to-b from-pitch-800 to-pitch-900">
          <div className="grid grid-cols-3 items-center">
            <TeamHead team={match.home} />
            <div className="text-center">
              <div className="text-4xl font-black text-white tabular-nums">
                {match.home_score} - {match.away_score}
              </div>
              <div className="text-xs text-live font-bold mt-1">
                {match.status === "live" ? `${match.minute}'` : match.status === "finished" ? "Final" : "—"}
              </div>
            </div>
            <TeamHead team={match.away} />
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-800">
          {TABS.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 py-3 text-sm font-semibold transition-colors relative ${
                tab === t ? "text-white" : "text-slate-500 hover:text-slate-300"
              }`}
            >
              {t}
              {tab === t && (
                <motion.div layoutId="tab-underline" className="absolute bottom-0 inset-x-3 h-0.5 bg-win" />
              )}
            </button>
          ))}
        </div>

        {/* Contenido */}
        <div className="overflow-y-auto p-4">
          {tab === "Resumen" && <Timeline events={events} match={match} />}
          {tab === "Alineaciones" && <Lineups lineups={detail.lineups} match={match} />}
          {tab === "Estadísticas" && <Stats stats={detail.stats} match={match} />}
        </div>
      </motion.div>
    </motion.div>
  );
}

function TeamHead({ team }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <img src={team.flag} alt="" className="w-12 h-12 rounded-lg object-cover ring-1 ring-slate-700" />
      <span className="text-sm font-semibold text-slate-200">{team.short}</span>
    </div>
  );
}

const EVENT_ICON = {
  goal: "⚽",
  own_goal: "🥅",
  penalty_goal: "⚽",
  yellow_card: "🟨",
  red_card: "🟥",
  second_yellow: "🟨🟥",
  substitution: "🔁",
  var: "📺",
};

function Timeline({ events, match }) {
  if (!events.length) return <Empty text="Sin eventos todavía." />;
  const sorted = [...events].sort((a, b) => b.minute - a.minute);
  return (
    <ul className="space-y-1">
      <AnimatePresence initial={false}>
        {sorted.map((ev) => {
          const isHome = ev.team === match.home.id;
          return (
            <motion.li
              key={ev.id}
              initial={{ opacity: 0, x: isHome ? -20 : 20 }}
              animate={{ opacity: 1, x: 0 }}
              className={`flex items-center gap-3 py-2 ${isHome ? "" : "flex-row-reverse text-right"}`}
            >
              <span className="text-xs font-bold text-slate-500 w-8 tabular-nums">{ev.minute}'</span>
              <span className="text-lg">{EVENT_ICON[ev.type] ?? "•"}</span>
              <span className="text-sm text-slate-200">{ev.player}</span>
            </motion.li>
          );
        })}
      </AnimatePresence>
    </ul>
  );
}

function Lineups({ lineups, match }) {
  const home = lineups[match.home.id] ?? [];
  const away = lineups[match.away.id] ?? [];
  if (!home.length && !away.length) return <Empty text="Alineaciones no disponibles." />;
  return (
    <div className="grid grid-cols-2 gap-4 text-sm">
      <ul className="space-y-1.5">
        {home.map((p, i) => (
          <li key={i} className="text-slate-300">{p}</li>
        ))}
      </ul>
      <ul className="space-y-1.5 text-right">
        {away.map((p, i) => (
          <li key={i} className="text-slate-300">{p}</li>
        ))}
      </ul>
    </div>
  );
}

function Stats({ stats, match }) {
  const h = stats[match.home.id];
  const a = stats[match.away.id];
  if (!h || !a) return <Empty text="Estadísticas no disponibles." />;
  const rows = [
    ["Posesión", h.possession, a.possession, "%"],
    ["Remates", h.shots, a.shots, ""],
    ["Al arco", h.shots_on, a.shots_on, ""],
    ["Córners", h.corners, a.corners, ""],
    ["Faltas", h.fouls, a.fouls, ""],
  ];
  return (
    <div className="space-y-4">
      {rows.map(([label, hv, av, unit]) => {
        const total = hv + av || 1;
        return (
          <div key={label}>
            <div className="flex justify-between text-sm mb-1">
              <span className="font-bold text-slate-200 tabular-nums">{hv}{unit}</span>
              <span className="text-slate-500 text-xs uppercase tracking-wide">{label}</span>
              <span className="font-bold text-slate-200 tabular-nums">{av}{unit}</span>
            </div>
            <div className="flex gap-1 h-1.5">
              <div className="bg-win rounded-l-full" style={{ width: `${(hv / total) * 100}%` }} />
              <div className="bg-slate-600 rounded-r-full" style={{ width: `${(av / total) * 100}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Empty({ text }) {
  return <p className="text-center text-slate-500 text-sm py-8">{text}</p>;
}
