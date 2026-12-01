"use client";

import { createBrowserClient } from "@supabase/ssr";

import { supabaseAnonKey, supabaseUrl } from "@/lib/env";
import type { Database } from "@/lib/database.types";

/**
 * Client do browser. Usado para login/cadastro e para o upload direto
 * dos arquivos do onboarding no Storage (o arquivo nunca passa pelo
 * servidor do Next, que tem limite de body pequeno em serverless).
 */
export function createClient() {
  return createBrowserClient<Database>(supabaseUrl(), supabaseAnonKey());
}
