import { AlertTriangle, CheckCircle2, Loader2 } from "lucide-react";

import type { VideoStatus } from "@/lib/database.types";

const STYLES: Record<VideoStatus, { label: string; className: string }> = {
  processing: {
    label: "Renderizando...",
    className: "border-amber-200 bg-warn-soft text-amber-800",
  },
  completed: {
    label: "Pronto",
    className: "border-emerald-200 bg-ok-soft text-emerald-700",
  },
  failed: {
    label: "Erro",
    className: "border-red-200 bg-danger-soft text-red-700",
  },
};

export function StatusBadge({ status }: { status: VideoStatus }) {
  const { label, className } = STYLES[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${className}`}
    >
      {status === "processing" && <Loader2 className="size-3.5 animate-spin" aria-hidden />}
      {status === "completed" && <CheckCircle2 className="size-3.5" aria-hidden />}
      {status === "failed" && <AlertTriangle className="size-3.5" aria-hidden />}
      {label}
    </span>
  );
}
