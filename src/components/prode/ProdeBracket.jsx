import { useState } from "react";
import { DndContext, DragOverlay, PointerSensor, useSensor, useSensors, closestCenter } from "@dnd-kit/core";
import { motion } from "framer-motion";
import { usePredictionStore } from "../../stores/usePredictionStore";
import { useBracketStore } from "../../stores/useBracketStore";
import { BRACKET_STRUCTURE, teamById } from "../../data/mockData";
import { resolveCompetitors, bracketProgress } from "../../lib/bracketResolver";
import { DraggableTeam, WinnerSlot } from "./DraggableTeam";

// ============================================================
// ProdeBracket — el usuario arma su llave: arrastra (o hace clic en)
// el equipo que avanza en cada cruce, de Octavos a Campeon.
// Con modo "Comparar" contra el bracket real del torneo.
// ============================================================
const ROUNDS = BRACKET_STRUCTURE.rounds;

export default function ProdeBracket() {
  const myPicks = usePredictionStore((s) => s.myPicks);
  const setPick = usePredictionStore((s) => s.setPick);
  const realSlots = useBracketStore((s) => s.realSlots);

  const [compare, setCompare] = useState(false);
  const [dragTeam, setDragTeam] = useState(null);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));
  const competitors = resolveCompetitors(myPicks);
  const { done, total } = bracketProgress(myPicks);

  function onDragStart({ active }) {
    setDragTeam(teamById(active.data.current?.teamId));
  }
  function onDragEnd({ active, over }) {
    setDragTeam(null);
    if (!over) return;
    const { slot, teamId } = active.data.current ?? {};
    // Solo se acepta si el chip pertenece a los competidores de ese slot.
    if (over.id === slot && teamId) setPick(slot, teamId);
  }

  function compareState(slot, teamId) {
    if (!compare || !teamId) return null;
    const real = realSlots[slot];
    if (!real) return null; // ronda real no resuelta
    if (myPicks[slot] !== teamId) return null; // solo evaluamos el elegido
    return real === teamId ? "hit" : "miss";
  }

  return (
    <div>
      {/* Barra de control */}
      <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="text-sm text-slate-400">
            Progreso: <span className="text-white font-bold">{done}/{total}</span> cruces
          </div>
          <div className="w-32 h-1.5 bg-pitch-900 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-win"
              animate={{ width: `${(done / total) * 100}%` }}
              transition={{ type: "spring", stiffness: 120, damping: 20 }}
            />
          </div>
        </div>
        <button
          onClick={() => setCompare((c) => !c)}
          className={`text-sm font-semibold px-4 py-2 rounded-lg transition-colors ${
            compare ? "bg-win text-emerald-950" : "bg-pitch-800 text-slate-300 hover:bg-pitch-700"
          }`}
        >
          {compare ? "Ocultar resultado real" : "Comparar con el real"}
        </button>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
      >
        <div className="w-full overflow-x-auto pb-2">
          <div className="flex gap-6 min-w-[920px]">
            {ROUNDS.map((round) => (
              <div key={round.key} className="flex-1 flex flex-col">
                <h3 className="text-[11px] uppercase tracking-widest text-slate-400 mb-4 text-center">
                  {round.label}
                </h3>
                <div className="flex flex-col justify-around flex-1 gap-3">
                  {round.slots.map((slot) => {
                    const pair = competitors[slot] ?? [null, null];
                    const winner = myPicks[slot];
                    return (
                      <WinnerSlot key={slot} slot={slot} active={!!winner}>
                        <div className="divide-y divide-slate-800">
                          {pair.map((team, i) => (
                            <DraggableTeam
                              key={`${slot}-${i}-${team?.id ?? "x"}`}
                              slot={slot}
                              team={team}
                              picked={winner === team?.id}
                              isWinner
                              onPick={setPick}
                              compareState={compareState(slot, team?.id)}
                            />
                          ))}
                        </div>
                        {round.key === "CHAMPION" && winner && (
                          <div className="bg-amber-500/10 px-2.5 py-1.5 text-center text-xs font-bold text-amber-300">
                            🏆 Tu campeón: {teamById(winner)?.name}
                          </div>
                        )}
                      </WinnerSlot>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        <DragOverlay>
          {dragTeam && (
            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-win text-emerald-950 shadow-2xl">
              <img src={dragTeam.flag} alt="" className="w-5 h-5 rounded-sm object-cover" />
              <span className="text-sm font-bold">{dragTeam.short}</span>
            </div>
          )}
        </DragOverlay>
      </DndContext>

      <p className="text-[11px] text-slate-600 mt-3">
        Arrastra el equipo que avanza hacia su ranura ganadora, o haz clic sobre él. Cambiar un cruce
        reinicia automáticamente las rondas que dependían de ese resultado.
      </p>
    </div>
  );
}
