import { useDraggable, useDroppable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";

// ============================================================
// Chip de equipo arrastrable (un competidor dentro de un nodo).
// id = `${slot}:${teamId}` para saber de que ranura proviene.
// ============================================================
export function DraggableTeam({ slot, team, isWinner, picked, onPick, compareState }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `${slot}:${team?.id}`,
    data: { slot, teamId: team?.id },
    disabled: !team,
  });

  // compareState: 'hit' | 'miss' | null (modo comparacion vs bracket real)
  const compareCls =
    compareState === "hit"
      ? "ring-2 ring-win"
      : compareState === "miss"
      ? "ring-2 ring-live/70"
      : "";

  return (
    <button
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      onClick={() => team && onPick?.(slot, team.id)}
      style={{ transform: CSS.Translate.toString(transform), opacity: isDragging ? 0.4 : 1 }}
      className={`flex items-center gap-2 px-2.5 py-1.5 w-full rounded-lg cursor-grab active:cursor-grabbing transition-colors
        ${picked ? "bg-win/15" : "hover:bg-pitch-800"} ${compareCls}`}
    >
      {team ? (
        <>
          <img src={team.flag} alt="" className="w-5 h-5 rounded-sm object-cover shrink-0" />
          <span className={`text-sm truncate ${picked ? "text-white font-semibold" : "text-slate-300"}`}>
            {team.short}
          </span>
          {isWinner && picked && <span className="ml-auto text-[10px] text-win font-bold">▲</span>}
        </>
      ) : (
        <span className="text-sm text-slate-600 italic">Por definir</span>
      )}
    </button>
  );
}

// ============================================================
// Zona donde se suelta al ganador del nodo (droppable = slot).
// ============================================================
export function WinnerSlot({ slot, children, active }) {
  const { setNodeRef, isOver } = useDroppable({ id: slot });
  return (
    <div
      ref={setNodeRef}
      className={`rounded-xl border transition-colors ${
        isOver ? "border-win bg-win/10" : active ? "border-slate-700" : "border-slate-800"
      } bg-pitch-900 overflow-hidden`}
    >
      {children}
    </div>
  );
}
