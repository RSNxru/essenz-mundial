import { motion } from "framer-motion";
import { teamById } from "../data/mockData";

// ============================================================
// GroupStandings — tablas de Fase de Grupos.
// Top-2 resaltados (zona de clasificacion).
// ============================================================
export default function GroupStandings({ standings }) {
  return (
    <div className="grid sm:grid-cols-2 gap-4">
      {Object.entries(standings).map(([groupId, rows], gi) => (
        <motion.div
          key={groupId}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: gi * 0.05 }}
          className="bg-pitch-900 rounded-2xl border border-slate-800 overflow-hidden"
        >
          <div className="px-4 py-2.5 bg-pitch-800 text-sm font-bold text-white">Grupo {groupId}</div>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[11px] uppercase tracking-wide text-slate-500">
                <th className="text-left font-medium px-4 py-2">Equipo</th>
                <th className="font-medium px-1">PJ</th>
                <th className="font-medium px-1">DG</th>
                <th className="font-medium px-3">Pts</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                // Datos reales traen flag en la fila; el mock lo resuelve por codigo.
                const flagSrc = r.flag ?? teamById(r.team)?.flag;
                const qualifies = r.pos <= 2;
                return (
                  <tr key={r.team} className="border-t border-slate-800/60">
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <span className={`w-1 h-5 rounded-full ${qualifies ? "bg-win" : "bg-transparent"}`} />
                        <span className="text-xs text-slate-500 w-3">{r.pos}</span>
                        <img src={flagSrc} alt="" className="w-5 h-5 rounded object-cover" />
                        <span className={qualifies ? "text-white font-medium" : "text-slate-300"}>
                          {r.team}
                        </span>
                      </div>
                    </td>
                    <td className="text-center text-slate-400 tabular-nums">{r.pj}</td>
                    <td className="text-center text-slate-400 tabular-nums">{r.dg > 0 ? `+${r.dg}` : r.dg}</td>
                    <td className="text-center px-3 font-bold text-white tabular-nums">{r.pts}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </motion.div>
      ))}
    </div>
  );
}
