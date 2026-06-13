import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  closestCenter,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  arrayMove,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { usePredictionStore } from "../../stores/usePredictionStore";

// ============================================================
// MakeBetModal — "Hacer apuesta": nombre + orden 1-4 por grupo (drag) + campeon.
// Persiste en Supabase y se puntua contra los resultados reales.
// ============================================================
export default function MakeBetModal({ onClose, onDone }) {
  const fetchBetData = usePredictionStore((s) => s.fetchBetData);
  const submitBet = usePredictionStore((s) => s.submitBet);

  const [data, setData] = useState(null);
  const [name, setName] = useState("");
  const [orders, setOrders] = useState({}); // { groupId: [teamId,...] }
  const [champion, setChampion] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchBetData().then((d) => {
      setData(d);
      const init = {};
      d.groups.forEach((g) => (init[g.id] = g.teams.map((t) => t.id)));
      setOrders(init);
    });
  }, [fetchBetData]);

  const teamById = (id) => data?.allTeams.find((t) => t.id === id);

  async function handleSubmit() {
    setError("");
    if (!name.trim()) return setError("Pon tu nombre para registrar la apuesta.");
    if (!champion) return setError("Elige a tu campeón.");
    setSaving(true);
    const res = await submitBet({ name: name.trim(), groupOrders: orders, champion });
    setSaving(false);
    if (!res.ok) return setError(res.error ?? "No se pudo guardar.");
    onDone?.(name.trim());
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-start sm:items-center justify-center p-0 sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 30, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl bg-pitch-900 sm:rounded-3xl border border-slate-800 my-0 sm:my-8 flex flex-col max-h-screen sm:max-h-[90vh]"
      >
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between sticky top-0 bg-pitch-900 z-10">
          <div>
            <h2 className="text-lg font-black text-white">🎯 Hacer apuesta</h2>
            <p className="text-xs text-slate-500">Ordena cada grupo y elige al campeón. Se compara con los resultados reales.</p>
          </div>
          <button onClick={onClose} className="text-slate-500 hover:text-white text-xl px-2">✕</button>
        </div>

        {!data ? (
          <p className="p-8 text-center text-slate-500">Cargando equipos…</p>
        ) : (
          <div className="overflow-y-auto p-5 space-y-6">
            {/* Nombre */}
            <div>
              <label className="block text-sm font-semibold text-slate-300 mb-1.5">Tu nombre</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Jesús Ríos"
                className="w-full bg-pitch-950 border border-slate-700 rounded-xl px-4 py-2.5 text-white placeholder:text-slate-600 focus:border-win outline-none"
              />
            </div>

            {/* Orden por grupo */}
            <div>
              <h3 className="text-sm font-semibold text-slate-300 mb-2">
                Orden de cada grupo <span className="text-slate-500 font-normal">— arrastra para reordenar (1º arriba)</span>
              </h3>
              <div className="grid sm:grid-cols-2 gap-3">
                {data.groups.map((g) => (
                  <GroupOrder
                    key={g.id}
                    group={g}
                    order={orders[g.id] ?? []}
                    teamById={teamById}
                    onReorder={(newOrder) => setOrders((o) => ({ ...o, [g.id]: newOrder }))}
                  />
                ))}
              </div>
            </div>

            {/* Campeon */}
            <div>
              <label className="block text-sm font-semibold text-slate-300 mb-1.5">🏆 Tu campeón</label>
              <select
                value={champion}
                onChange={(e) => setChampion(e.target.value)}
                className="w-full bg-pitch-950 border border-slate-700 rounded-xl px-4 py-2.5 text-white focus:border-win outline-none"
              >
                <option value="">Selecciona al campeón…</option>
                {[...data.allTeams]
                  .sort((a, b) => (a.name ?? "").localeCompare(b.name ?? ""))
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name ?? t.short}
                    </option>
                  ))}
              </select>
            </div>

            {error && <p className="text-sm text-live">{error}</p>}
          </div>
        )}

        {/* Footer */}
        <div className="p-5 border-t border-slate-800 flex justify-end gap-2 sticky bottom-0 bg-pitch-900">
          <button onClick={onClose} className="px-4 py-2.5 rounded-xl text-slate-300 hover:bg-pitch-800 font-semibold">
            Cancelar
          </button>
          <button
            onClick={handleSubmit}
            disabled={saving || !data}
            className="px-5 py-2.5 rounded-xl bg-win text-emerald-950 font-bold hover:brightness-110 disabled:opacity-50"
          >
            {saving ? "Guardando…" : "Registrar apuesta"}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

function GroupOrder({ group, order, teamById, onReorder }) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  function onDragEnd({ active, over }) {
    if (!over || active.id === over.id) return;
    const oldI = order.indexOf(active.id);
    const newI = order.indexOf(over.id);
    onReorder(arrayMove(order, oldI, newI));
  }

  return (
    <div className="bg-pitch-950 rounded-xl border border-slate-800 overflow-hidden">
      <div className="px-3 py-2 bg-pitch-800 text-xs font-bold text-white">Grupo {group.label}</div>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={order} strategy={verticalListSortingStrategy}>
          <ul>
            {order.map((teamId, i) => (
              <SortableTeam key={teamId} id={teamId} position={i + 1} team={teamById(teamId)} />
            ))}
          </ul>
        </SortableContext>
      </DndContext>
    </div>
  );
}

function SortableTeam({ id, position, team }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const qualifies = position <= 2;
  return (
    <li
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 }}
      className={`flex items-center gap-2 px-3 py-2 border-t border-slate-800/60 cursor-grab active:cursor-grabbing ${
        qualifies ? "bg-win/5" : ""
      }`}
    >
      <span className={`w-4 text-xs font-bold ${qualifies ? "text-win" : "text-slate-500"}`}>{position}</span>
      {team?.flag && <img src={team.flag} alt="" className="w-5 h-5 rounded-sm object-cover" />}
      <span className="text-sm text-slate-200">{team?.short ?? team?.name}</span>
      <span className="ml-auto text-slate-600 text-xs">⠿</span>
    </li>
  );
}
