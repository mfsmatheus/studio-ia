"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Clapperboard,
  Loader2,
  Sparkles,
  UserRound,
  Wand2,
} from "lucide-react";

import { Alert, Button, Card } from "@/components/ui";
import { cn } from "@/lib/cn";
import {
  SCRIPT_MAX_LENGTH,
  SCRIPT_STRUCTURES,
  buildScript,
  estimateSeconds,
  type ScriptStructureId,
} from "@/lib/scripts";
import type { VideoType } from "@/lib/database.types";
import { generateVideoAction } from "./actions";

const FORMATS: Array<{
  value: VideoType;
  title: string;
  description: string;
  cost: string;
  icon: typeof UserRound;
}> = [
  {
    value: "clone",
    title: "Meu Clone Falando",
    description: "Você aparece na tela falando o roteiro, com o seu rosto e a sua voz.",
    cost: "1 crédito de Clone",
    icon: UserRound,
  },
  {
    value: "broll",
    title: "Vídeo Dinâmico + Minha Voz",
    description: "Imagens e cortes dinâmicos narrados pela sua voz clonada.",
    cost: "1 crédito de B-Roll",
    icon: Clapperboard,
  },
];

export function CriarForm({
  creditsClone,
  creditsBroll,
  cloneReady,
  voiceReady,
  niche,
}: {
  creditsClone: number;
  creditsBroll: number;
  cloneReady: boolean;
  voiceReady: boolean;
  niche: string | null;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const [videoType, setVideoType] = useState<VideoType>(
    creditsClone > 0 && cloneReady ? "clone" : "broll",
  );
  const [topic, setTopic] = useState("");
  const [structureId, setStructureId] = useState<ScriptStructureId | null>(null);
  const [script, setScript] = useState("");
  const [error, setError] = useState<string | null>(null);

  const credits = videoType === "clone" ? creditsClone : creditsBroll;
  const blockedByClone = videoType === "clone" && !cloneReady;
  const remaining = SCRIPT_MAX_LENGTH - script.length;
  const seconds = estimateSeconds(script);

  function applyStructure(id: ScriptStructureId) {
    setStructureId(id);
    setScript(buildScript(id, topic));
    setError(null);
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (!script.trim()) return setError("Escreva ou gere um roteiro antes de continuar.");
    if (script.length > SCRIPT_MAX_LENGTH) {
      return setError(`O roteiro passa de ${SCRIPT_MAX_LENGTH} caracteres.`);
    }
    if (credits <= 0) return setError("Você não tem créditos desse formato.");

    const structureLabel = SCRIPT_STRUCTURES.find((s) => s.id === structureId)?.label;

    startTransition(async () => {
      const result = await generateVideoAction({
        videoType,
        topic,
        script,
        structureLabel,
      });

      if (!result.ok) {
        setError(result.error);
        return;
      }

      router.refresh();
      router.push("/dashboard");
    });
  }

  const disabled = pending || credits <= 0 || blockedByClone || !voiceReady;

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* 1. Formato ---------------------------------------------------------- */}
      <Card className="space-y-4 p-5 sm:p-6">
        <div>
          <h2 className="text-base font-bold tracking-tight text-ink">1. Formato do vídeo</h2>
          <p className="mt-1 text-sm text-muted">Cada geração consome 1 crédito do formato escolhido.</p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {FORMATS.map(({ value, title, description, cost, icon: Icon }) => {
            const selected = videoType === value;
            const available = value === "clone" ? creditsClone : creditsBroll;
            const needsSetup = value === "clone" && !cloneReady;

            return (
              <button
                key={value}
                type="button"
                onClick={() => {
                  setVideoType(value);
                  setError(null);
                }}
                aria-pressed={selected}
                className={cn(
                  "rounded-xl border p-4 text-left transition",
                  selected
                    ? "border-brand bg-brand-soft ring-1 ring-brand"
                    : "border-line bg-surface hover:border-line-strong hover:bg-canvas",
                )}
              >
                <span
                  className={cn(
                    "grid size-9 place-items-center rounded-lg",
                    selected ? "bg-brand text-white" : "bg-canvas text-brand",
                  )}
                >
                  <Icon className="size-4.5" aria-hidden />
                </span>
                <p className="mt-3 text-sm font-bold text-ink">{title}</p>
                <p className="mt-1 text-xs leading-relaxed text-muted">{description}</p>
                <p className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-semibold">
                  <span className={selected ? "text-brand-strong" : "text-muted"}>{cost}</span>
                  <span className="text-muted">·</span>
                  <span className={available > 0 ? "text-emerald-600" : "text-red-600"}>
                    {available} {available === 1 ? "disponível" : "disponíveis"}
                  </span>
                  {needsSetup && (
                    <>
                      <span className="text-muted">·</span>
                      <span className="text-amber-700">precisa do vídeo base</span>
                    </>
                  )}
                </p>
              </button>
            );
          })}
        </div>
      </Card>

      {/* 2. Tema + estrutura ------------------------------------------------ */}
      <Card className="space-y-4 p-5 sm:p-6">
        <div>
          <h2 className="text-base font-bold tracking-tight text-ink">2. Tema ou serviço</h2>
          <p className="mt-1 text-sm text-muted">
            O que esse vídeo precisa vender, explicar ou agendar.
          </p>
        </div>

        <input
          value={topic}
          onChange={(event) => setTopic(event.target.value)}
          maxLength={120}
          className="field"
          placeholder={
            niche
              ? `Ex.: avaliação inicial em ${niche.toLowerCase()}`
              : "Ex.: implante dentário, revisão de contrato, consultoria tributária"
          }
        />

        <div>
          <p className="label mb-2">Estruturas de roteiro</p>
          <div className="flex flex-wrap gap-2">
            {SCRIPT_STRUCTURES.map((structure) => (
              <button
                key={structure.id}
                type="button"
                title={structure.hint}
                onClick={() => applyStructure(structure.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition",
                  structureId === structure.id
                    ? "border-brand bg-brand text-white"
                    : "border-line bg-surface text-ink-soft hover:border-brand hover:text-brand",
                )}
              >
                <Wand2 className="size-3.5" aria-hidden />
                {structure.label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted">
            {structureId
              ? SCRIPT_STRUCTURES.find((s) => s.id === structureId)?.hint
              : "Escolha uma estrutura para preencher o roteiro — depois edite como quiser."}
          </p>
        </div>
      </Card>

      {/* 3. Roteiro --------------------------------------------------------- */}
      <Card className="space-y-3 p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-base font-bold tracking-tight text-ink">3. Roteiro</h2>
            <p className="mt-1 text-sm text-muted">Máximo de {SCRIPT_MAX_LENGTH} caracteres (~25s).</p>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold">
            <span className={remaining < 0 ? "text-red-600" : "text-muted"}>
              {script.length}/{SCRIPT_MAX_LENGTH}
            </span>
            {script.trim().length > 0 && (
              <span
                className={cn(
                  "rounded-full px-2 py-0.5",
                  seconds > 30 ? "bg-warn-soft text-amber-800" : "bg-brand-soft text-brand-strong",
                )}
              >
                ~{seconds}s falados
              </span>
            )}
          </div>
        </div>

        <textarea
          value={script}
          onChange={(event) => setScript(event.target.value.slice(0, SCRIPT_MAX_LENGTH))}
          rows={6}
          maxLength={SCRIPT_MAX_LENGTH}
          className="field resize-y leading-relaxed"
          placeholder="Escreva como você fala. Frases curtas, uma ideia por frase, e uma chamada clara no final."
        />

        {structureId && (
          <button
            type="button"
            onClick={() => applyStructure(structureId)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand transition hover:text-brand-strong"
          >
            <Sparkles className="size-3.5" aria-hidden />
            Gerar de novo com o tema atual
          </button>
        )}
      </Card>

      {/* Avisos e envio ----------------------------------------------------- */}
      {!voiceReady && (
        <Alert tone="warn">
          Sua voz ainda não foi liberada pelo treinamento. Conclua o onboarding — a geração fica
          disponível assim que o <code>voice_id</code> chegar.
        </Alert>
      )}
      {blockedByClone && voiceReady && (
        <Alert tone="warn">
          Para vídeos de clone é preciso enviar o vídeo base de 30 segundos no onboarding.
        </Alert>
      )}
      {credits <= 0 && (
        <Alert tone="warn">
          Sem créditos de {videoType === "clone" ? "Clone" : "B-Roll"} neste plano. Faça upgrade
          para continuar gerando.
        </Alert>
      )}
      {error && <Alert tone="danger">{error}</Alert>}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-muted">
          O vídeo entra na fila como <strong>Renderizando...</strong> e aparece pronto no painel.
        </p>
        <Button type="submit" disabled={disabled}>
          {pending ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            <Sparkles className="size-4" aria-hidden />
          )}
          {pending ? "Enviando para a fila..." : "Gerar Vídeo"}
        </Button>
      </div>
    </form>
  );
}
