import { useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { useMatchStore } from "../stores/useMatchStore";
import LiveMatchCard from "./LiveMatchCard";
import MatchDetail from "./MatchDetail";

// ============================================================
// MatchCenter — feed de partidos del dia (entrada del modulo en vivo).
// ============================================================
export default function MatchCenter() {
  const { matches, loading, fetchMatches, subscribeLive, unsubscribe } = useMatchStore();
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    fetchMatches();
    subscribeLive();
    return () => unsubscribe();
  }, [fetchMatches, subscribeLive, unsubscribe]);

  const live = matches.filter((m) => m.status === "live" || m.status === "halftime");
  const upcoming = matches.filter((m) => m.status === "scheduled" || m.status === "postponed");
  // Resultados: finalizados, mas recientes primero.
  const finished = matches
    .filter((m) => m.status === "finished")
    .sort((a, b) => new Date(b.kickoff_at) - new Date(a.kickoff_at));

  if (loading) return <p className="text-slate-500">Cargando partidos…</p>;

  if (!matches.length)
    return <p className="text-slate-500">No hay partidos en esta ventana de fechas.</p>;

  return (
    <div className="space-y-8">
      {live.length > 0 && (
        <Section title="En vivo" accent>
          {live.map((m) => (
            <LiveMatchCard key={m.id} match={m} onClick={() => setSelected(m)} />
          ))}
        </Section>
      )}

      {upcoming.length > 0 && (
        <Section title="Próximos partidos">
          {upcoming.map((m) => (
            <LiveMatchCard key={m.id} match={m} onClick={() => setSelected(m)} />
          ))}
        </Section>
      )}

      {finished.length > 0 && (
        <Section title="Resultados">
          {finished.map((m) => (
            <LiveMatchCard key={m.id} match={m} onClick={() => setSelected(m)} />
          ))}
        </Section>
      )}

      <AnimatePresence>
        {selected && (
          <MatchDetail
            match={matches.find((m) => m.id === selected.id) ?? selected}
            onClose={() => setSelected(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function Section({ title, accent, children }) {
  return (
    <section>
      <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-slate-400 mb-3">
        {accent && <span className="w-2 h-2 rounded-full bg-live animate-[pulse-live_1.2s_infinite]" />}
        {title}
      </h2>
      <div className="grid sm:grid-cols-2 gap-3">{children}</div>
    </section>
  );
}
