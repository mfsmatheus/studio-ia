import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { isCloneReady, requireAccount } from "@/lib/account";
import { CriarForm } from "./criar-form";

export const metadata: Metadata = { title: "Criar vídeo" };

export default async function CriarPage() {
  const { profile } = await requireAccount("/criar");

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition hover:text-ink"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Voltar ao painel
        </Link>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Criar vídeo
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Formato, tema e roteiro. Em minutos o vídeo vertical aparece pronto no seu painel.
        </p>
      </div>

      <CriarForm
        creditsClone={profile.credits_clone}
        creditsBroll={profile.credits_broll}
        cloneReady={isCloneReady(profile)}
        voiceReady={Boolean(profile.voice_id)}
        niche={profile.niche}
      />
    </div>
  );
}

/**
 * Página por usuário: depende de cookies de sessão, então não há HTML
 * estático para pré-renderizar (Cache Components do Next 16).
 */
export const instant = false;
