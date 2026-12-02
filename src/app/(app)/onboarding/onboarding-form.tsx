"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, FileAudio, FileVideo, Loader2, Upload, X } from "lucide-react";

import { Alert, Button, Card } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { saveOnboardingAction } from "./actions";

const VIDEO_MAX_BYTES = 200 * 1024 * 1024; // 200 MB
const AUDIO_MAX_BYTES = 50 * 1024 * 1024; //  50 MB (2 min em WAV passa de 20 MB)

const VIDEO_EXTENSIONS = [".mp4", ".mov", ".webm"];
const AUDIO_EXTENSIONS = [".mp3", ".wav", ".m4a", ".aac"];

type Stage = "idle" | "video" | "audio" | "saving" | "done";

function hasExtension(file: File, extensions: string[]): boolean {
  const name = file.name.toLowerCase();
  return extensions.some((extension) => name.endsWith(extension));
}

function formatSize(bytes: number): string {
  return bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/** Lê a duração sem subir o arquivo — serve para avisar antes do upload. */
function readDuration(file: File, kind: "video" | "audio"): Promise<number | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const element = document.createElement(kind);
    const done = (value: number | null) => {
      URL.revokeObjectURL(url);
      resolve(value);
    };
    element.preload = "metadata";
    element.onloadedmetadata = () =>
      done(Number.isFinite(element.duration) ? element.duration : null);
    element.onerror = () => done(null);
    element.src = url;
  });
}

export function OnboardingForm({
  userId,
  companyName,
  niche,
  hasVideoAlready,
}: {
  userId: string;
  companyName: string;
  niche: string;
  hasVideoAlready: boolean;
}) {
  const router = useRouter();
  const supabase = createClient();

  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [stage, setStage] = useState<Stage>("idle");

  const formRef = useRef<HTMLFormElement>(null);
  const busy = stage !== "idle" && stage !== "done";

  async function pickVideo(file: File | null) {
    setError(null);
    setWarning(null);
    if (!file) return setVideoFile(null);

    if (!hasExtension(file, VIDEO_EXTENSIONS)) {
      return setError("O vídeo base precisa ser MP4, MOV ou WEBM.");
    }
    if (file.size > VIDEO_MAX_BYTES) {
      return setError(`O vídeo tem ${formatSize(file.size)} — o limite é 200 MB.`);
    }

    setVideoFile(file);

    const duration = await readDuration(file, "video");
    if (duration !== null && (duration < 20 || duration > 120)) {
      setWarning(
        `Seu vídeo tem ${Math.round(duration)}s. O ideal são 30s olhando fixo para a câmera: base mais curta que a narração faz o vídeo reiniciar no meio da fala.`,
      );
    }
  }

  async function pickAudio(file: File | null) {
    setError(null);
    if (!file) return setAudioFile(null);

    if (!hasExtension(file, AUDIO_EXTENSIONS)) {
      return setError("O áudio precisa ser MP3, WAV, M4A ou AAC.");
    }
    if (file.size > AUDIO_MAX_BYTES) {
      return setError(`O áudio tem ${formatSize(file.size)} — o limite é 50 MB.`);
    }

    setAudioFile(file);

    const duration = await readDuration(file, "audio");
    if (duration !== null && duration < 90) {
      setWarning(
        `Seu áudio tem ${Math.round(duration)}s. O ideal são 2 minutos: com amostra curta a voz sai parecida, mas não igual à sua.`,
      );
    }
  }

  async function upload(file: File, slug: string): Promise<string> {
    const extension = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
    const path = `${userId}/${slug}${extension}`;

    const { error: uploadError } = await supabase.storage
      .from("avatars")
      .upload(path, file, { upsert: true, contentType: file.type || undefined });

    if (uploadError) throw new Error(uploadError.message);
    return path;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!videoFile || !audioFile) {
      return setError("Envie o vídeo base e o áudio da voz para continuar.");
    }

    const formData = new FormData(event.currentTarget);

    try {
      setStage("video");
      const videoPath = await upload(videoFile, "base-video");

      setStage("audio");
      const audioPath = await upload(audioFile, "voz");

      setStage("saving");
      const result = await saveOnboardingAction({
        videoPath,
        audioPath,
        companyName: String(formData.get("company_name") ?? ""),
        niche: String(formData.get("niche") ?? ""),
      });

      if (!result.ok) {
        setStage("idle");
        return setError(result.error);
      }

      setStage("done");

      /*
       * Só `push`. O `router.refresh()` que ficava antes daqui era redundante
       * — a Server Action já chama revalidatePath("/dashboard") — e deixava a
       * navegação pendurada: o refresh abre um round trip e o push entrava na
       * fila atrás dele, travando o botão em "Pronto! Redirecionando...".
       */
      router.push("/dashboard");
    } catch (cause) {
      setStage("idle");
      setError(cause instanceof Error ? cause.message : "Falha no envio dos arquivos.");
    }
  }

  const stageLabel: Record<Stage, string> = {
    idle: "Enviar e treinar meu clone",
    video: "Enviando o vídeo base...",
    audio: "Enviando o áudio da voz...",
    saving: "Colocando o clone na fila...",
    done: "Pronto! Redirecionando...",
  };

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="space-y-5">
      {hasVideoAlready && (
        <Alert tone="info">
          Você já tem um clone configurado. Enviar novos arquivos substitui os atuais e refaz o
          treinamento da voz.
        </Alert>
      )}

      <Card className="space-y-5 p-5 sm:p-6">
        <div>
          <h2 className="text-base font-bold tracking-tight text-ink">1. Vídeo base</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            Grave <strong className="font-semibold text-ink">30 segundos olhando para a câmera</strong>{" "}
            em um ambiente bem iluminado e silencioso. Fale naturalmente, sem cortes, sem música
            ao fundo, com o rosto centralizado e os ombros visíveis. Base mais curta que a
            narração faz o vídeo reiniciar no meio da fala — e isso aparece.
          </p>
        </div>

        <FilePicker
          id="video"
          accept="video/mp4,video/quicktime,video/webm"
          icon={<FileVideo className="size-5" aria-hidden />}
          hint="MP4, MOV ou WEBM · até 200 MB"
          file={videoFile}
          disabled={busy}
          onPick={pickVideo}
        />
      </Card>

      <Card className="space-y-5 p-5 sm:p-6">
        <div>
          <h2 className="text-base font-bold tracking-tight text-ink">2. Áudio da sua voz</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            <strong className="font-semibold text-ink">2 minutos</strong> falando no mesmo tom
            que você usa nos vídeos. Fale, não leia: texto lido tem ritmo artificial, e o clone
            aprende esse ritmo. Local silencioso, perto do microfone, sem eco.
          </p>
        </div>

        <FilePicker
          id="audio"
          accept="audio/mpeg,audio/wav,audio/mp4,audio/x-m4a,audio/aac"
          icon={<FileAudio className="size-5" aria-hidden />}
          hint="MP3, WAV, M4A ou AAC · até 25 MB"
          file={audioFile}
          disabled={busy}
          onPick={pickAudio}
        />
      </Card>

      <Card className="space-y-4 p-5 sm:p-6">
        <div>
          <h2 className="text-base font-bold tracking-tight text-ink">3. Seus dados</h2>
          <p className="mt-1 text-sm text-muted">Usados nos roteiros e na identificação da conta.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="company_name">
              Empresa ou seu nome
            </label>
            <input
              id="company_name"
              name="company_name"
              defaultValue={companyName}
              className="field"
              placeholder="Clínica Vida"
            />
          </div>
          <div>
            <label className="label" htmlFor="niche">
              Nicho
            </label>
            <input
              id="niche"
              name="niche"
              defaultValue={niche}
              className="field"
              placeholder="Saúde, Imóveis, Negócios..."
            />
          </div>
        </div>
      </Card>

      {warning && <Alert tone="warn">{warning}</Alert>}
      {error && <Alert tone="danger">{error}</Alert>}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-muted">
          Ao enviar, treinamos a sua voz e preparamos o avatar. Isso costuma levar alguns minutos —
          você recebe o aviso no painel.
        </p>
        <Button type="submit" disabled={busy || !videoFile || !audioFile} className="sm:w-auto">
          {busy ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            <Upload className="size-4" aria-hidden />
          )}
          {stageLabel[stage]}
        </Button>
      </div>
    </form>
  );
}

/* -------------------------------------------------------------------------- */

function FilePicker({
  id,
  accept,
  icon,
  hint,
  file,
  disabled,
  onPick,
}: {
  id: string;
  accept: string;
  icon: React.ReactNode;
  hint: string;
  file: File | null;
  disabled: boolean;
  onPick: (file: File | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  if (file) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-ok-soft px-4 py-3">
        <CheckCircle2 className="size-5 shrink-0 text-emerald-600" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-ink">{file.name}</p>
          <p className="text-xs text-emerald-700">{formatSize(file.size)} · pronto para enviar</p>
        </div>
        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            if (inputRef.current) inputRef.current.value = "";
            onPick(null);
          }}
          className="grid size-8 shrink-0 place-items-center rounded-lg text-emerald-700 transition hover:bg-white disabled:opacity-50"
          aria-label="Remover arquivo"
        >
          <X className="size-4" aria-hidden />
        </button>
        <input
          ref={inputRef}
          id={id}
          type="file"
          accept={accept}
          className="hidden"
          onChange={(event) => onPick(event.target.files?.[0] ?? null)}
        />
      </div>
    );
  }

  return (
    <label
      htmlFor={id}
      className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed border-line-strong bg-canvas px-5 py-8 text-center transition hover:border-brand hover:bg-brand-soft/60"
    >
      <span className="grid size-11 place-items-center rounded-xl bg-surface text-brand shadow-card">
        {icon}
      </span>
      <span className="text-sm font-semibold text-ink">Escolher arquivo</span>
      <span className="text-xs text-muted">{hint}</span>
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={accept}
        disabled={disabled}
        className="hidden"
        onChange={(event) => onPick(event.target.files?.[0] ?? null)}
      />
    </label>
  );
}
