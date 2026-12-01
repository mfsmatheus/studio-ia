import { connection } from "next/server";
import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";

import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/database.types";

export type Account = {
  user: User;
  profile: Profile;
};

/**
 * Carrega usuário + profile para as páginas privadas.
 * Sem sessão, manda para o login (o proxy já cobre isso, mas a página
 * também garante — defesa em profundidade, e evita `profile!` espalhado).
 */
export async function requireAccount(redirectTo = "/dashboard"): Promise<Account> {
  // Mesma razão do AppLayout: nada daqui pra baixo é pré-renderizável.
  // Repetir aqui protege qualquer página que não passe pelo layout do grupo.
  await connection();

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(redirectTo)}`);
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (error) {
    throw new Error(`Falha ao carregar o perfil: ${error.message}`);
  }

  if (!profile) {
    // Acontece se a trigger handle_new_user não estiver instalada.
    throw new Error(
      "Perfil não encontrado para este usuário. Rode supabase/schema.sql (a trigger on_auth_user_created cria o profile no cadastro).",
    );
  }

  return { user, profile };
}

/** O clone só está pronto quando existem vídeo base e voz. */
export function isCloneReady(profile: Profile): boolean {
  return Boolean(profile.base_video_url) && Boolean(profile.voice_id);
}

export function displayName(profile: Profile, user: User): string {
  return profile.company_name?.trim() || user.email?.split("@")[0] || "Minha conta";
}
