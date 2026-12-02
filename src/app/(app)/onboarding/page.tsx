import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Circle, Lightbulb } from "lucide-react";

import { Card } from "@/components/ui";
import { requireAccount } from "@/lib/account";
import { OnboardingForm } from "./onboarding-form";

export const metadata: Metadata = { title: "Configurar clone digital" };

const TIPS = [
  "Celular na horizontal ou vertical, apoiado — sem tremer.",
  "Luz na sua frente (janela ou ring light), nunca atrás.",
  "Fundo limpo e silencioso: sem TV, sem ventilador, sem música.",
  "Olhe para a lente, não para a tela, e fale como fala para um cliente.",
  "No áudio, explique algo que você domina em vez de ler — e varie a entonação.",
];

export default async function OnboardingPage() {
  const { user, profile } = await requireAccount("/onboarding");

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition hover:text-ink"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Voltar ao painel
        </Link>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Configure seu Clone Digital
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          Uma única gravação de 30 segundos e uma amostra de voz de 2 minutos. Depois disso, todo
          vídeo sai pronto sem você precisar gravar de novo.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <OnboardingForm
          userId={user.id}
          companyName={profile.company_name ?? ""}
          niche={profile.niche ?? ""}
          hasVideoAlready={Boolean(profile.base_video_url)}
        />

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <Card className="p-5">
            <p className="flex items-center gap-2 text-sm font-bold text-ink">
              <Lightbulb className="size-4 text-brand" aria-hidden />
              Como gravar bem
            </p>
            <ul className="mt-3 space-y-2.5">
              {TIPS.map((tip) => (
                <li key={tip} className="flex gap-2 text-xs leading-relaxed text-muted">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-brand" aria-hidden />
                  {tip}
                </li>
              ))}
            </ul>
          </Card>

          <Card className="p-5">
            <p className="text-sm font-bold text-ink">Status do clone</p>
            <ul className="mt-3 space-y-2.5">
              <StatusItem done={Boolean(profile.base_video_url)} label="Vídeo base enviado" />
              <StatusItem done={Boolean(profile.base_audio_url)} label="Amostra de voz enviada" />
              <StatusItem done={Boolean(profile.voice_id)} label="Voz clonada e liberada" />
            </ul>
            {!profile.voice_id && profile.base_audio_url && (
              <p className="mt-3 text-xs leading-relaxed text-muted">
                A voz está em treinamento. Assim que o n8n devolver o{" "}
                <code className="rounded bg-canvas px-1 py-0.5 text-[11px]">voice_id</code>, o
                banner do painel desaparece.
              </p>
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
}

function StatusItem({ done, label }: { done: boolean; label: string }) {
  return (
    <li className="flex items-center gap-2 text-xs">
      {done ? (
        <CheckCircle2 className="size-4 shrink-0 text-emerald-600" aria-hidden />
      ) : (
        <Circle className="size-4 shrink-0 text-slate-300" aria-hidden />
      )}
      <span className={done ? "font-medium text-ink" : "text-muted"}>{label}</span>
    </li>
  );
}

/**
 * Página por usuário: depende de cookies de sessão, então não há HTML
 * estático para pré-renderizar (Cache Components do Next 16).
 */
export const instant = false;
