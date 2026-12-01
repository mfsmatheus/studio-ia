import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

import { optionalEnv, supabaseAnonKey, supabaseUrl } from "@/lib/env";
import type { Database } from "@/lib/database.types";

/**
 * Client de servidor (Server Components, Server Actions, Route Handlers).
 * Em Next 16 `cookies()` é assíncrono, por isso esta função é async.
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(supabaseUrl(), supabaseAnonKey(), {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Components não podem escrever cookies. A renovação do
          // token acontece no proxy (src/proxy.ts), então ignorar aqui é seguro.
        }
      },
    },
  });
}

/**
 * Client administrativo (service_role): ignora RLS.
 * Só para a rota de callback do n8n. Nunca importar em código de cliente.
 */
export function createAdminClient() {
  const serviceRoleKey = optionalEnv("SUPABASE_SERVICE_ROLE_KEY");
  if (!serviceRoleKey) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY não configurada — necessária para o callback do n8n.",
    );
  }

  return createServerClient<Database>(supabaseUrl(), serviceRoleKey, {
    cookies: { getAll: () => [], setAll: () => {} },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
