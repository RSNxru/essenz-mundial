import { useEffect, useState } from "react";
import { NavLink, Route, Routes, Navigate } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { IS_MOCK } from "./lib/supabase";
import { useBracketStore } from "./stores/useBracketStore";
import { usePredictionStore } from "./stores/usePredictionStore";
import MatchCenter from "./components/MatchCenter";
import GroupStandings from "./components/GroupStandings";
import TournamentBracket from "./components/TournamentBracket";
import Leaderboard from "./components/Leaderboard";
import ProdeBracket from "./components/prode/ProdeBracket";
import MakeBetModal from "./components/prode/MakeBetModal";
import { teamById } from "./data/mockData";

const TABS = [
  { to: "/", label: "Match Center", end: true },
  { to: "/torneo", label: "Torneo" },
  { to: "/prode", label: "Prode" },
];

export default function App() {
  return (
    <div className="min-h-full">
      <Header />
      <main className="max-w-5xl mx-auto px-4 py-6">
        <Routes>
          <Route path="/" element={<MatchCenter />} />
          <Route path="/torneo" element={<TorneoPage />} />
          <Route path="/prode" element={<ProdePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

function Header() {
  return (
    <header className="sticky top-0 z-40 bg-pitch-950/90 backdrop-blur border-b border-slate-800">
      <div className="max-w-5xl mx-auto px-4">
        <div className="flex items-center justify-between h-14">
          <div className="flex items-center gap-2">
            <span className="text-xl">🏆</span>
            <span className="font-black text-white tracking-tight">Essenz Mundial</span>
            {IS_MOCK && (
              <span className="ml-2 text-[10px] uppercase font-bold text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded">
                Modo demo
              </span>
            )}
          </div>
        </div>
        <nav className="flex gap-1 -mb-px">
          {TABS.map((t) => (
            <NavLink
              key={t.to}
              to={t.to}
              end={t.end}
              className={({ isActive }) =>
                `px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
                  isActive
                    ? "border-win text-white"
                    : "border-transparent text-slate-400 hover:text-slate-200"
                }`
              }
            >
              {t.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  );
}

function TorneoPage() {
  const { bracket, standings, realSlots, loading, fetchBracket, subscribeBracket, unsubscribe } = useBracketStore();

  useEffect(() => {
    fetchBracket();
    subscribeBracket();
    return () => unsubscribe();
  }, [fetchBracket, subscribeBracket, unsubscribe]);

  if (loading) return <p className="text-slate-500">Cargando torneo…</p>;
  const champion = realSlots.CHAMPION ? teamById(realSlots.CHAMPION) : null;

  return (
    <div className="space-y-10">
      <section>
        <h2 className="text-sm font-bold uppercase tracking-widest text-slate-400 mb-3">Fase de Grupos</h2>
        <GroupStandings standings={standings} />
      </section>
      <section>
        <h2 className="text-sm font-bold uppercase tracking-widest text-slate-400 mb-3">Llave de eliminatorias</h2>
        <TournamentBracket bracket={bracket} champion={champion} />
      </section>
    </div>
  );
}

function ProdePage() {
  const { standings, realSlots, fetchBracket } = useBracketStore();
  const { participants, fetchParticipants, fetchBreakdown } = usePredictionStore();
  const [selected, setSelected] = useState(null);
  const [showBet, setShowBet] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    fetchBracket();
  }, [fetchBracket]);

  useEffect(() => {
    if (!IS_MOCK) fetchParticipants();
    else if (Object.keys(realSlots).length) fetchParticipants(standings, realSlots);
  }, [realSlots, standings, fetchParticipants]);

  async function selectParticipant(p) {
    const breakdown = await fetchBreakdown(p.id);
    setSelected({ ...p, breakdown });
  }

  return (
    <div className="space-y-10">
      <section>
        <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-widest text-slate-400">Apuestas · Prode del Mundial</h2>
            <p className="text-xs text-slate-500">Registra tu apuesta y compite en el ranking contra los resultados reales.</p>
          </div>
          <button
            onClick={() => setShowBet(true)}
            className="px-5 py-2.5 rounded-xl bg-win text-emerald-950 font-bold hover:brightness-110 shadow-lg"
          >
            🎯 Hacer apuesta
          </button>
        </div>

        {toast && (
          <div className="mb-4 text-sm bg-win/10 border border-win/40 text-win rounded-xl px-4 py-2.5">{toast}</div>
        )}

        {participants.length === 0 ? (
          <div className="bg-pitch-900 border border-slate-800 rounded-2xl p-8 text-center">
            <p className="text-slate-400 mb-1">Todavía no hay apuestas registradas.</p>
            <p className="text-sm text-slate-600">Sé el primero: pulsa “Hacer apuesta”.</p>
          </div>
        ) : (
          <div className="grid lg:grid-cols-[1fr_320px] gap-6">
            <Leaderboard participants={participants} onSelect={selectParticipant} selectedId={selected?.id} />
            {selected && <ScoreBreakdown participant={selected} />}
          </div>
        )}
      </section>

      <section>
        <h2 className="text-sm font-bold uppercase tracking-widest text-slate-400 mb-1">Simulador de llave</h2>
        <p className="text-xs text-slate-500 mb-3">Practica tu bracket (los cruces reales se habilitan al cerrar los grupos).</p>
        <ProdeBracket />
      </section>

      <AnimatePresence>
        {showBet && (
          <MakeBetModal
            onClose={() => setShowBet(false)}
            onDone={(name) => {
              setShowBet(false);
              setToast(`¡Apuesta de ${name} registrada! Ya aparece en el ranking.`);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function ScoreBreakdown({ participant }) {
  const grouped = (participant.breakdown ?? []).reduce((acc, b) => {
    const key = b.slot.startsWith("GRP") ? "Grupos" : "Eliminatorias";
    (acc[key] ??= []).push(b);
    return acc;
  }, {});

  return (
    <div className="bg-pitch-900 rounded-2xl border border-slate-800 p-4 h-fit">
      <h3 className="font-bold text-white mb-1">{participant.display_name}</h3>
      <p className="text-3xl font-black text-win mb-4 tabular-nums">{participant.total_points} pts</p>
      {Object.entries(grouped).map(([section, items]) => (
        <div key={section} className="mb-4">
          <h4 className="text-[11px] uppercase tracking-wide text-slate-500 mb-1.5">{section}</h4>
          <ul className="space-y-1">
            {items.map((b) => (
              <li key={b.slot} className="flex justify-between text-sm">
                <span className="text-slate-400">{labelReason(b.slot, b.reason)}</span>
                <span className="text-win font-semibold tabular-nums">+{b.points}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
      {(participant.breakdown ?? []).length === 0 && (
        <p className="text-sm text-slate-500">Sin aciertos puntuables todavía.</p>
      )}
    </div>
  );
}

function labelReason(slot, reason) {
  if (reason === "exact_position") return `${slot.replace("GRP_", "Grupo ").replace("_", " · pos ")} exacta`;
  if (reason === "qualified") return `${slot.replace("GRP_", "Grupo ").replace("_", " · ")} clasificó`;
  const map = { CHAMPION: "Campeón", SF: "Finalista", QF: "Cuartos", R16: "Octavos" };
  const round = Object.keys(map).find((k) => slot.startsWith(k));
  return `${map[round] ?? slot} (${slot})`;
}
