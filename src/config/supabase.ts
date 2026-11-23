import { createClient, SupabaseClient } from '@supabase/supabase-js';

export const SUPABASE_CONFIG = {
  url: import.meta.env.VITE_SUPABASE_URL || "https://tu-proyecto.supabase.co",
  anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || "tu-anon-key-publica-de-supabase",
  arcaEdgeFunctionName: "arca-facturar"
};

export const isSupabaseConfigured =
  Boolean(SUPABASE_CONFIG.url) &&
  SUPABASE_CONFIG.url.startsWith("https://") &&
  !SUPABASE_CONFIG.url.includes("tu-proyecto.supabase.co") &&
  Boolean(SUPABASE_CONFIG.anonKey) &&
  !SUPABASE_CONFIG.anonKey.includes("tu-anon-key");

export let supabaseClient: SupabaseClient | null = null;

if (isSupabaseConfigured) {
  try {
    const cleanUrl = SUPABASE_CONFIG.url.trim().replace(/\/+$/, "");
    supabaseClient = createClient(cleanUrl, SUPABASE_CONFIG.anonKey.trim());
  } catch (e) {
    console.warn("Error inicializando cliente de Supabase, operando en modo local:", e);
  }
}
