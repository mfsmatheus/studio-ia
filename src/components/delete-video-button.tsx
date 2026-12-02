"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Trash2, X } from "lucide-react";

import { deleteVideoAction } from "@/app/(app)/dashboard/actions";

/**
 * Lixeira no card do vídeo, com confirmação em dois toques.
 *
 * Sem `window.confirm`: ele some em alguns navegadores embutidos (Instagram,
 * WhatsApp), que é de onde boa parte do público vai abrir o painel.
 */
export function DeleteVideoButton({ videoId, title }: { videoId: string; title: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function remove() {
    setError(null);
    startTransition(async () => {
      const result = await deleteVideoAction(videoId);
      if (!result.ok) {
        setConfirming(false);
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  if (error) {
    return (
      <span className="text-[11px] font-medium text-red-600" title={error}>
        Falhou ao apagar
      </span>
    );
  }

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        aria-label={`Apagar o vídeo ${title}`}
        title="Apagar do histórico"
        className="grid size-7 shrink-0 place-items-center rounded-lg text-muted transition hover:bg-danger-soft hover:text-red-600"
      >
        <Trash2 className="size-3.5" aria-hidden />
      </button>
    );
  }

  return (
    <span className="inline-flex items-center gap-1">
      <span className="text-[11px] font-medium text-muted">Apagar?</span>
      <button
        type="button"
        onClick={remove}
        disabled={pending}
        aria-label="Confirmar exclusão"
        className="grid size-7 place-items-center rounded-lg bg-danger-soft text-red-600 transition hover:bg-red-100 disabled:opacity-50"
      >
        {pending ? (
          <Loader2 className="size-3.5 animate-spin" aria-hidden />
        ) : (
          <Check className="size-3.5" aria-hidden />
        )}
      </button>
      <button
        type="button"
        onClick={() => setConfirming(false)}
        disabled={pending}
        aria-label="Cancelar"
        className="grid size-7 place-items-center rounded-lg text-muted transition hover:bg-canvas hover:text-ink disabled:opacity-50"
      >
        <X className="size-3.5" aria-hidden />
      </button>
    </span>
  );
}
