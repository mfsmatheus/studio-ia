import { NextResponse, type NextRequest } from "next/server";

import { optionalEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/server";

/**
 * Callback do n8n quando a renderização termina.
 *
 * POST /api/webhooks/video-ready
 * Header: x-webhook-secret: <N8N_CALLBACK_SECRET>
 * Body:   { video_id, status: 'completed' | 'failed',
 *           final_video_url?, error_message? }
 */
export async function POST(request: NextRequest) {
  const secret = optionalEnv("N8N_CALLBACK_SECRET");

  if (secret && request.headers.get("x-webhook-secret") !== secret) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "json inválido" }, { status: 400 });
  }

  const videoId = typeof body.video_id === "string" ? body.video_id : null;
  const status = body.status === "completed" || body.status === "failed" ? body.status : null;

  if (!videoId || !status) {
    return NextResponse.json(
      { error: "video_id e status ('completed' | 'failed') são obrigatórios" },
      { status: 400 },
    );
  }

  const finalVideoUrl =
    typeof body.final_video_url === "string" ? body.final_video_url : null;

  if (status === "completed" && !finalVideoUrl) {
    return NextResponse.json(
      { error: "final_video_url é obrigatório quando status = completed" },
      { status: 400 },
    );
  }

  const supabase = createAdminClient();

  /*
   * Falha devolve o crédito. Antes isto era um update direto de status, e
   * o usuário pagava por um vídeo que o n8n não entregou. A função faz as
   * duas coisas numa transação e é idempotente — só age sobre vídeo ainda
   * em 'processing' —, então um callback repetido não estorna duas vezes.
   *
   * fail_video_job_admin, e não fail_video_job: a original tira o dono de
   * auth.uid(), que é nulo aqui, onde quem fala é a chave de serviço.
   */
  if (status === "failed") {
    const { error: erroEstorno } = await supabase.rpc("fail_video_job_admin", {
      p_video_id: videoId,
      p_reason: typeof body.error_message === "string" ? body.error_message : null,
    });

    if (erroEstorno) {
      return NextResponse.json({ error: erroEstorno.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, video_id: videoId, status });
  }

  const { data, error } = await supabase
    .from("videos")
    .update({
      status,
      final_video_url: finalVideoUrl,
      error_message: null,
    })
    .eq("id", videoId)
    .select("id, user_id, status")
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: "vídeo não encontrado" }, { status: 404 });
  }

  return NextResponse.json({ ok: true, video: data });
}
