import { NextResponse, type NextRequest } from "next/server";

import { optionalEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/server";

/**
 * Callback do n8n quando a clonagem de voz termina.
 *
 * POST /api/webhooks/clone-ready
 * Header: x-webhook-secret: <N8N_CALLBACK_SECRET>
 * Body:   { user_id, voice_id, base_video_url? }
 *
 * É este callback que faz o banner "Configure seu Clone Digital" desaparecer.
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

  const userId = typeof body.user_id === "string" ? body.user_id : null;
  const voiceId = typeof body.voice_id === "string" ? body.voice_id : null;

  if (!userId || !voiceId) {
    return NextResponse.json(
      { error: "user_id e voice_id são obrigatórios" },
      { status: 400 },
    );
  }

  const baseVideoUrl =
    typeof body.base_video_url === "string" && body.base_video_url.length > 0
      ? body.base_video_url
      : null;

  const patch = {
    voice_id: voiceId,
    ...(baseVideoUrl ? { base_video_url: baseVideoUrl } : {}),
  };

  const supabase = createAdminClient();

  const { data, error } = await supabase
    .from("profiles")
    .update(patch)
    .eq("id", userId)
    .select("id, voice_id")
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: "perfil não encontrado" }, { status: 404 });
  }

  return NextResponse.json({ ok: true, profile: data });
}
