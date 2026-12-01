import type { Metadata } from "next";
import { ArrowRight, Clapperboard, Sparkles, UserRound, Video, Wand2 } from "lucide-react";

import { AutoRefresh } from "@/components/auto-refresh";
import { Alert, ButtonLink, Card } from "@/components/ui";
import { VideoCard } from "@/components/video-card";
import { displayName, isCloneReady, requireAccount } from "@/lib/account";
import { createClient } from "@/lib/supabase/server";
import type { Video as VideoRow } from "@/lib/database.types";

export const metadata: Metadata = { title: "Painel" };

export default async function DashboardPage() {
  const { user, profile } = await requireAccount();
  const supabase = await createClient();

  const { data: videos, error } = await supabase
    .from("videos")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(24);

  const list: VideoRow[] = videos ?? [];
  const hasProcessing = list.some((video) => video.status === "processing");
  const cloneReady = isCloneReady(profile);
  const noCredits = profile.credits_clone <= 0 && profile.credits_broll <= 0;

  return (
    <div className="space-y-6">
      <AutoRefresh enabled={hasProcessing} />

      {/* Saudação */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted">Bem-vindo de volta,</p>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {displayName(profile, user)}
          </h1>
          {profile.niche && (
            <p className="mt-1 text-sm text-muted">
              Nicho: <span className="font-medium text-ink-soft">{profile.niche}</span> · Plano{" "}
              <span className="font-medium capitalize text-ink-soft">{profile.plan_tier}</span>
            </p>
          )}
        </div>

        <ButtonLink href="/criar" className="sm:hidden">
          <Video className="size-4" aria-hidden />
          Criar vídeo
        </ButtonLink>
      </div>

      {/* Banner de onboarding */}
      {!cloneReady && <CloneSetupBanner hasVideo={Boolean(profile.base_video_url)} hasVoice={Boolean(profile.voice_id)} />}

      {/* Créditos */}
      <div className="grid gap-4 sm:grid-cols-2">
        <CreditCard
          icon={<UserRound className="size-4" aria-hidden />}
          value={profile.credits_clone}
          singular="vídeo de Clone"
          plural="vídeos de Clone"
          description="Você aparece falando o roteiro, no seu rosto e na sua voz."
        />
        <CreditCard
          icon={<Clapperboard className="size-4" aria-hidden />}
          value={profile.credits_broll}
          singular="vídeo B-Roll"
          plural="vídeos B-Roll"
          description="Imagens dinâmicas narradas pela sua voz clonada."
        />
      </div>

      {noCredits && (
        <Alert tone="warn">
          Seus créditos acabaram. Para continuar gerando vídeos, faça upgrade do plano{" "}
          <strong>{profile.plan_tier}</strong> — fale com o suporte.
        </Alert>
      )}

      {/* Vídeos */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold tracking-tight text-ink">Vídeos recentes</h2>
          {list.length > 0 && (
            <span className="text-xs text-muted">
              {list.length} {list.length === 1 ? "vídeo" : "vídeos"}
            </span>
          )}
        </div>

        {error && (
          <Alert tone="danger">
            Não foi possível carregar seus vídeos: {error.message}
          </Alert>
        )}

        {!error && list.length === 0 ? (
          <EmptyState cloneReady={cloneReady} />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {list.map((video) => (
              <VideoCard key={video.id} video={video} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

/* -------------------------------------------------------------------------- */

function CloneSetupBanner({ hasVideo, hasVoice }: { hasVideo: boolean; hasVoice: boolean }) {
  const pending = !hasVideo && !hasVoice
    ? "Faltam o vídeo base e a amostra de voz."
    : !hasVideo
      ? "Falta o vídeo base de 15 segundos."
      : "Sua voz ainda está sendo processada ou falta a amostra de áudio.";

  return (
    <div className="relative overflow-hidden rounded-2xl bg-brand p-5 text-white shadow-float sm:p-6">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-white/10 blur-2xl"
      />
      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-4">
          <span className="hidden size-11 shrink-0 place-items-center rounded-xl bg-white/15 sm:grid">
            <Wand2 className="size-5" aria-hidden />
          </span>
          <div>
            <p className="flex items-center gap-2 text-base font-bold tracking-tight">
              <Sparkles className="size-4 sm:hidden" aria-hidden />
              Configure seu Clone Digital
            </p>
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-indigo-100">
              {pending} Leva 2 minutos e libera a geração de vídeos com o seu rosto e a sua voz.
            </p>
          </div>
        </div>

        <ButtonLink
          href="/onboarding"
          variant="secondary"
          className="shrink-0 border-transparent bg-white text-brand hover:bg-indigo-50 hover:text-brand-strong"
        >
          Configurar agora
          <ArrowRight className="size-4" aria-hidden />
        </ButtonLink>
      </div>
    </div>
  );
}

function CreditCard({
  icon,
  value,
  singular,
  plural,
  description,
}: {
  icon: React.ReactNode;
  value: number;
  singular: string;
  plural: string;
  description: string;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-brand-soft px-2 py-1 text-xs font-semibold text-brand-strong">
            {icon}
            Saldo
          </span>
          <p className="mt-3 text-3xl font-bold tabular-nums tracking-tight text-ink">
            {value}{" "}
            <span className="text-sm font-semibold text-muted">
              {value === 1 ? singular : plural}
            </span>
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">{description}</p>
        </div>
      </div>
    </Card>
  );
}

function EmptyState({ cloneReady }: { cloneReady: boolean }) {
  return (
    <Card className="flex flex-col items-center gap-4 px-6 py-14 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-brand-soft">
        <Video className="size-6 text-brand" aria-hidden />
      </span>
      <div>
        <p className="text-base font-semibold text-ink">Nenhum vídeo por aqui ainda</p>
        <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-muted">
          {cloneReady
            ? "Escolha um formato, ajuste o roteiro e o primeiro vídeo fica pronto em minutos."
            : "Configure o clone digital uma vez e depois gere quantos vídeos seu plano permitir."}
        </p>
      </div>
      <ButtonLink href={cloneReady ? "/criar" : "/onboarding"}>
        {cloneReady ? "Criar meu primeiro vídeo" : "Configurar meu clone"}
        <ArrowRight className="size-4" aria-hidden />
      </ButtonLink>
    </Card>
  );
}

/**
 * Página por usuário: depende de cookies de sessão, então não há HTML
 * estático para pré-renderizar (Cache Components do Next 16).
 */
export const instant = false;
