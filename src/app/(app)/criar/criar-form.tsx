"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlignJustify,
  Aperture,
  Blocks,
  Clapperboard,
  Mountain,
  Loader2,
  PictureInPicture2,
  Scroll,
  Shapes,
  Sparkles,
  Sunrise,
  UserRound,
  Wand2,
  Waves,
} from "lucide-react";

import { Alert, Button, Card } from "@/components/ui";
import { cn } from "@/lib/cn";
import {
  SCRIPT_MAX_LENGTH,
  SCRIPT_SEGUNDOS,
  SCRIPT_STRUCTURES,
  buildScript,
  estimateSeconds,
  type ScriptStructureId,
} from "@/lib/scripts";
import type { VideoType } from "@/lib/database.types";
import { FORMATOS_DISPONIVEIS, custoDe, usaAcervo, usaAnimacao } from "@/lib/formatos";
import {
  VOCABULARIOS,
  VOCABULARIO_PADRAO,
  type VocabularioId,
} from "@/lib/broll/vocabulario";
import { CENARIOS, CENARIO_PADRAO, type CenarioId } from "@/lib/motion/cenarios";
import { LOOKS, LOOK_PADRAO, type LookId } from "@/lib/motion/looks";
import { generateVideoAction } from "./actions";

/*
 * O ícone mora aqui, não no cenário: cenarios.ts é lido pelo renderizador,
 * que roda no servidor, e não pode depender de uma biblioteca de ícones de
 * componente.
 */
const ICONES_CENARIO: Record<CenarioId, typeof Sunrise> = {
  horizonte: Sunrise,
  malha: Sparkles,
  ondas: Waves,
  pautado: AlignJustify,
  vinheta: Aperture,
  formas: Shapes,
  concreto: Blocks,
  ardosia: Mountain,
  amassado: Scroll,
};

const ICONES: Record<VideoType, typeof UserRound> = {
  clone: UserRound,
  broll: Clapperboard,
  motion: Wand2,
  palco: PictureInPicture2,
};

export function CriarForm({
  credits,
  cloneReady,
  voiceReady,
  niche,
}: {
  credits: number;
  cloneReady: boolean;
  voiceReady: boolean;
  niche: string | null;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const [videoType, setVideoType] = useState<VideoType>(
    cloneReady && credits >= custoDe("clone")! ? "clone" : "broll",
  );
  const [topic, setTopic] = useState("");
  const [structureId, setStructureId] = useState<ScriptStructureId | null>(null);
  const [script, setScript] = useState("");
  const [lookId, setLookId] = useState<LookId>(LOOK_PADRAO);
  const [cenarioId, setCenarioId] = useState<CenarioId>(CENARIO_PADRAO);
  const [vocabularioId, setVocabularioId] =
    useState<VocabularioId>(VOCABULARIO_PADRAO);
  const [error, setError] = useState<string | null>(null);

  const custo = custoDe(videoType) ?? 1;
  const semSaldo = credits < custo;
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
    if (semSaldo) return setError(`Este formato custa ${custo} créditos e você tem ${credits}.`);

    const structureLabel = SCRIPT_STRUCTURES.find((s) => s.id === structureId)?.label;

    startTransition(async () => {
      const result = await generateVideoAction({
        videoType,
        topic,
        script,
        structureLabel,
        look: lookId,
        cenario: cenarioId,
        vocabulario: vocabularioId,
      });

      if (!result.ok) {
        setError(result.error);
        return;
      }

      router.refresh();
      router.push("/dashboard");
    });
  }

  const disabled = pending || semSaldo || blockedByClone || !voiceReady;

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* 1. Formato ---------------------------------------------------------- */}
      <Card className="space-y-4 p-5 sm:p-6">
        <div>
          <h2 className="text-base font-bold tracking-tight text-ink">1. Formato do vídeo</h2>
          <p className="mt-1 text-sm text-muted">
            Você tem <strong className="text-ink">{credits}</strong>{" "}
            {credits === 1 ? "crédito" : "créditos"}. Cada formato consome um tanto diferente.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {FORMATOS_DISPONIVEIS.map((formato) => {
            const value = formato.id;
            const Icon = ICONES[value];
            const selected = videoType === value;
            const cabem = Math.floor(credits / formato.cost);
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
                <p className="mt-3 text-sm font-bold text-ink">{formato.name}</p>
                <p className="mt-1 text-xs leading-relaxed text-muted">{formato.description}</p>
                <p className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-semibold">
                  <span className={selected ? "text-brand-strong" : "text-muted"}>
                    {formato.cost} {formato.cost === 1 ? "crédito" : "créditos"}
                  </span>
                  <span className="text-muted">·</span>
                  <span className={cabem > 0 ? "text-emerald-600" : "text-red-600"}>
                    dá para {cabem}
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

        {/*
          Só quem desenha tem look: a animação e o palco. Para clone e
          b-roll o quadro é a imagem filmada, e não haveria o que pintar.
        */}
        {usaAnimacao(videoType) && (
          <div className="border-t border-line pt-4">
            <p className="label mb-2">Visual do vídeo</p>
            <div className="flex flex-wrap gap-2">
              {LOOKS.map((look) => (
                <button
                  key={look.id}
                  type="button"
                  title={look.hint}
                  onClick={() => setLookId(look.id)}
                  aria-pressed={lookId === look.id}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition",
                    lookId === look.id
                      ? "border-brand bg-brand text-white"
                      : "border-line bg-surface text-ink-soft hover:border-brand hover:text-brand",
                  )}
                >
                  {/*
                    A bolinha é o fundo do look com um anel do destaque —
                    as duas cores que o vídeo realmente usa. Um quadradinho
                    de uma cor só não diria como o vídeo fica.
                  */}
                  <span
                    aria-hidden
                    className="size-3.5 shrink-0 rounded-full"
                    style={{
                      background: look.cores.fundo,
                      boxShadow: `inset 0 0 0 2px ${look.cores.destaque}`,
                    }}
                  />
                  {look.label}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              {LOOKS.find((look) => look.id === lookId)?.hint}
            </p>

            {/*
              Segundo eixo. O look dá as cores, o cenário dá a cena — e é o
              cenário que faz dois vídeos parecerem diferentes de verdade,
              não a cor. Qualquer um dos seis funciona com qualquer paleta,
              então não há combinação proibida.
            */}
            <p className="label mt-5 mb-2">Fundo</p>
            <div className="flex flex-wrap gap-2">
              {CENARIOS.map((cenario) => {
                const Icone = ICONES_CENARIO[cenario.id];
                return (
                  <button
                    key={cenario.id}
                    type="button"
                    title={cenario.hint}
                    onClick={() => setCenarioId(cenario.id)}
                    aria-pressed={cenarioId === cenario.id}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition",
                      cenarioId === cenario.id
                        ? "border-brand bg-brand text-white"
                        : "border-line bg-surface text-ink-soft hover:border-brand hover:text-brand",
                    )}
                  >
                    <Icone className="size-3.5 shrink-0" aria-hidden />
                    {cenario.label}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              {CENARIOS.find((cenario) => cenario.id === cenarioId)?.hint}
            </p>
          </div>
        )}

        {/*
          O b-roll não pinta nada, mas escolhe o que filmar — e essa
          escolha era a parte aleatória do formato. Quando a frase não
          nomeia nada filmável, e metade não nomeia, a cena precisa de um
          assunto vindo de algum lugar. Antes vinha do que estivesse
          popular no acervo. Agora vem daqui.

          Lista fechada, igual aos looks, e pelo mesmo motivo: campo
          livre aceitaria "consultoria tributária", que o acervo não
          indexa, e o vídeo voltaria a sortear. Cada opção carrega seis
          conceitos já testados no acervo (ver vocabulario.ts).
        */}
        {usaAcervo(videoType) && (
          <div className="border-t border-line pt-4">
            <p className="label mb-2">O que deve aparecer nas imagens</p>
            <div className="flex flex-wrap gap-2">
              {VOCABULARIOS.map((vocabulario) => (
                <button
                  key={vocabulario.id}
                  type="button"
                  title={vocabulario.exemplo}
                  onClick={() => setVocabularioId(vocabulario.id)}
                  aria-pressed={vocabularioId === vocabulario.id}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-xs font-semibold transition",
                    vocabularioId === vocabulario.id
                      ? "border-brand bg-brand text-white"
                      : "border-line bg-surface text-ink-soft hover:border-brand hover:text-brand",
                  )}
                >
                  {vocabulario.nome}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              {VOCABULARIOS.find((v) => v.id === vocabularioId)?.exemplo}
            </p>
          </div>
        )}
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
            <p className="mt-1 text-sm text-muted">
              O melhor fica entre {SCRIPT_SEGUNDOS.min} e {SCRIPT_SEGUNDOS.max} segundos. Máximo de{" "}
              {SCRIPT_MAX_LENGTH} caracteres.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold">
            <span className={remaining < 0 ? "text-red-600" : "text-muted"}>
              {script.length}/{SCRIPT_MAX_LENGTH}
            </span>
            {script.trim().length > 0 && (
              <span
                className={cn(
                  "rounded-full px-2 py-0.5",
                  /* Amarelo so PASSANDO da faixa. Antes era `> 30`, de
                     quando o roteiro inteiro mirava 25s: com as
                     estruturas de 30 a 45s todo roteiro gerado nascia
                     com aviso, que e o mesmo que aviso nenhum. */
                  seconds > SCRIPT_SEGUNDOS.max
                    ? "bg-warn-soft text-amber-800"
                    : "bg-brand-soft text-brand-strong",
                )}
              >
                ~{seconds}s falados
              </span>
            )}
          </div>
        </div>

        <textarea
          value={script}
          onChange={(event) => {
            setScript(event.target.value.slice(0, SCRIPT_MAX_LENGTH));
            /*
             * Mexer no roteiro apaga o erro.
             *
             * Sem isto, a mensagem de "o roteiro passa de N caracteres"
             * ficava na tela DEPOIS de a pessoa ter encurtado o texto —
             * o contador dizia 623/750 e logo abaixo um erro vermelho
             * dizia que passava de 750. Todos os outros caminhos que
             * mudam o formulario ja limpavam o erro; so o campo que
             * causa este erro em particular nao limpava.
             */
            if (error) setError(null);
          }}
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
      {semSaldo && (
        <Alert tone="warn">
          Este formato custa {custo} {custo === 1 ? "crédito" : "créditos"} e você tem {credits}.
          Faça upgrade ou recarregue para continuar gerando.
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
