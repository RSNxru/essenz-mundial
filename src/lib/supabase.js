import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY;

/**
 * Si no hay credenciales, la app corre en MODO MOCK (sin backend).
 * Esto permite ver toda la UI y la simulacion en vivo sin Supabase.
 */
export const IS_MOCK = !url || !anon;

export const supabase = IS_MOCK
  ? null
  : createClient(url, anon, {
      realtime: { params: { eventsPerSecond: 10 } },
    });
