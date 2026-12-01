"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Enquanto existir vídeo em `processing`, recarrega os dados do servidor
 * a cada 15s para o badge virar "Pronto" sem o usuário dar F5.
 * (Alternativa futura: Supabase Realtime na tabela `videos`.)
 */
export function AutoRefresh({ enabled, intervalMs = 15_000 }: { enabled: boolean; intervalMs?: number }) {
  const router = useRouter();

  useEffect(() => {
    if (!enabled) return;

    const id = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, intervalMs);

    return () => clearInterval(id);
  }, [enabled, intervalMs, router]);

  return null;
}
