import { Clapperboard, Download, Play, UserRound } from "lucide-react";

import { DeleteVideoButton } from "@/components/delete-video-button";
import { StatusBadge } from "@/components/status-badge";
import { Card } from "@/components/ui";
import type { Video } from "@/lib/database.types";

const DATE_FORMAT = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

export function VideoCard({ video }: { video: Video }) {
  const isClone = video.video_type === "clone";

  return (
    <Card className="flex flex-col overflow-hidden">
      {/* Área 9:16 — o formato em que o vídeo é entregue */}
      <div className="relative aspect-[9/16] w-full bg-slate-100">
        {video.status === "completed" && video.final_video_url ? (
          <video
            src={video.final_video_url}
            controls
            playsInline
            preload="metadata"
            className="size-full bg-black object-contain"
          />
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-3 px-6 text-center">
            {video.status === "processing" ? (
              <>
                <span className="grid size-12 place-items-center rounded-full bg-white shadow-card">
                  <Play className="size-5 animate-pulse-soft text-brand" aria-hidden />
                </span>
                <p className="text-xs font-medium leading-relaxed text-muted">
                  Renderizando o seu vídeo.
                  <br />
                  Isso leva alguns minutos.
                </p>
              </>
            ) : (
              /* `line-clamp` e `break-words` são cinto de segurança, não
                  enfeite: `error_message` já chegou aqui com 600 caracteres
                  de JSON da Cloudflare, sem um espaço onde quebrar, e o texto
                  saiu pelos dois lados do card. A origem está tapada em
                  src/lib/supabase/guardar-video.ts, mas as linhas que
                  falharam antes continuam no banco. */
              <p className="line-clamp-6 break-words text-xs font-medium leading-relaxed text-muted">
                {video.error_message ?? "A geração falhou. O crédito foi devolvido ao seu saldo."}
              </p>
            )}
          </div>
        )}

        <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1.5 rounded-full bg-ink/80 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
          {isClone ? (
            <UserRound className="size-3" aria-hidden />
          ) : (
            <Clapperboard className="size-3" aria-hidden />
          )}
          {isClone ? "Clone" : "B-Roll"}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-ink">
            {video.title}
          </h3>
          <StatusBadge status={video.status} />
        </div>

        <p className="line-clamp-3 flex-1 text-xs leading-relaxed text-muted">{video.script}</p>

        <div className="flex items-center justify-between gap-2 border-t border-line pt-3">
          <span className="min-w-0 truncate text-[11px] text-muted">
            {DATE_FORMAT.format(new Date(video.created_at))}
            {video.category ? ` · ${video.category}` : ""}
          </span>

          <DeleteVideoButton videoId={video.id} title={video.title} />

          {video.status === "completed" && video.final_video_url && (
            <a
              href={video.final_video_url}
              download
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-xs font-semibold text-ink transition hover:border-line-strong hover:bg-canvas"
            >
              <Download className="size-3.5" aria-hidden />
              Baixar
            </a>
          )}
        </div>
      </div>
    </Card>
  );
}
