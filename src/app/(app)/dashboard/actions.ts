"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";

export type DeleteVideoResult = { ok: true } | { ok: false; error: string };

/**
 * Apaga um vídeo do histórico.
 *
 * O `eq("user_id")` é redundante com a policy `videos_delete_own` do RLS —
 * mantido de propósito: se alguém mexer nas policies, o filtro continua aqui.
 *
 * Não estorna crédito. Apagar é organizar o painel, não desfazer a geração:
 * o vídeo já consumiu processamento na ElevenLabs e no fal.ai.
 */
export async function deleteVideoAction(videoId: string): Promise<DeleteVideoResult> {
  if (!videoId) return { ok: false, error: "Vídeo não informado." };

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { ok: false, error: "Sessão expirada. Entre novamente." };

  const { error } = await supabase
    .from("videos")
    .delete()
    .eq("id", videoId)
    .eq("user_id", user.id);

  if (error) {
    return { ok: false, error: `Não foi possível apagar: ${error.message}` };
  }

  revalidatePath("/dashboard");
  return { ok: true };
}
