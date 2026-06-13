# 🏆 Essenz Mundial — Match Center & Prode

Plataforma del Mundial 2026 al estilo OneFootball / SofaScore: resultados en vivo, bracket
interactivo y un Prode privado con scoring automático en tiempo real.

**Stack:** React (Vite) · Tailwind CSS · Framer Motion · Zustand · Supabase (PostgreSQL, Realtime, Edge Functions).

## Arranque rápido (modo demo, sin backend)

```bash
npm install
npm run dev
```

Sin variables de Supabase, la app corre en **MODO DEMO** con datos mock y una simulación
de partidos en vivo (el marcador avanza solo). Abre http://localhost:5180.

## Datos reales del Mundial 2026 (en producción)

La app está conectada a un proyecto **Supabase real** (`ltetwgljuwxgmmmtjzob`) que se
alimenta del dataset público **openfootball/worldcup.json** — datos reales del Mundial 2026
(48 equipos, 12 grupos, 104 partidos, goleadores), **gratis y sin API key ni cuota**.

- Edge Function **`sync-openfootball`** (en `supabase/functions/`): hace seed+sync idempotente
  desde openfootball. Programada con `pg_cron` cada 30 min (sin límite de cuota).
- Las **tablas de posiciones** las calcula sola la vista `group_standings` desde los partidos
  finalizados; el trigger `on_match_finished` resuelve el bracket y recalcula los puntajes del Prode.

> **Nota de live:** openfootball es post-partido (no minuto a minuto en vivo). Si más adelante
> quieres marcadores *en vivo* segundo a segundo, basta cambiar la Edge Function a una API con
> plan de pago (p. ej. **API-Football**, league `id=1`, season `2026`) — el resto no cambia.
> El esquema y `sync-matches.ts` para API-Football quedan incluidos como referencia.

Para apuntar a tu propio Supabase: aplica `supabase/migrations/`, copia `.env.example` a `.env`
con tu URL + anon key, despliega las funciones de `supabase/functions/` e invoca `sync-openfootball`.

## Arquitectura

```
openfootball JSON ──(Edge Function cron /30min)──► UPSERT teams/groups/matches/goles
                                              │
                    ┌─────────────────────────┴───────────────┐
                    ▼                                          ▼
          vista group_standings ─► Tablas             trigger on_match_finished
          (posiciones en vivo)                                 │
                                            resuelve bracket_slots + calcula puntajes
                                                              │
                                  Supabase Realtime ─► Match Center / Leaderboard
```

### Estructura

| Ruta | Contenido |
|---|---|
| `src/stores/` | **Zustand**: `useMatchStore` (live), `useBracketStore` (real), `usePredictionStore` (Prode + ranking) |
| `src/components/LiveMatchCard.jsx` | Tarjeta en vivo con animación de marcador (Framer Motion) |
| `src/components/MatchDetail.jsx` | Minuto a minuto: eventos, alineaciones, stats |
| `src/components/TournamentBracket.jsx` | Árbol de eliminatorias con conectores SVG |
| `src/components/prode/` | Bracket **drag-and-drop** (dnd-kit) + comparación vs real |
| `src/lib/scoring.js` | Motor de puntajes (espejo de la función SQL) |
| `supabase/migrations/0001_init.sql` | Esquema + vista de posiciones + función + triggers + RLS |
| `supabase/functions/sync-matches/` | Edge Function (cron) idempotente |

## Sistema de puntos

| Acierto | Puntos |
|---|---|
| Posición exacta en grupo | 3 |
| Clasificado (top-2) en otra posición | 1 |
| Ganador de Octavos | 2 |
| Ganador de Cuartos | 4 |
| Finalista (ganador de Semis) | 6 |
| Campeón | 15 |
