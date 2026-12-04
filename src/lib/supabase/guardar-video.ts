import "server-only";

import type { createAdminClient } from "@/lib/supabase/server";

type Admin = ReturnType<typeof createAdminClient>;

/**
 * Erro cuja mensagem já está escrita para o usuário ler no card.
 *
 * O resto vira uma linha genérica: `error_message` aparece na tela, e
 * despejar ali o corpo cru de uma falha de rede não ajuda ninguém. O
 * detalhe técnico vai para o log do servidor, que é onde se lê.
 */
export class FalhaVisivel extends Error {
  readonly detalhe: string;

  constructor(mensagem: string, detalhe: string) {
    super(mensagem);
    this.name = "FalhaVisivel";
    this.detalhe = detalhe;
  }
}

/*
 * O Storage do Supabase fica atrás da Cloudflare, e a Cloudflare devolve
 * 5xx por conta própria quando o origin dela tropeça — `unknown_origin_error`,
 * com `retry_after: 60` no corpo. Foi o que derrubou o vídeo de 04/12: o
 * filme tinha renderizado inteiro, vários minutos de Chrome e ffmpeg, e
 * morreu no upload por causa de um soluço de um minuto.
 *
 * Por isso insistir, e insistir LONGE: 5s, 20s e 60s cobrem a janela que
 * a própria Cloudflare pede. Oitenta e cinco segundos no pior caso são
 * nada perto de reconstruir o render, e o caminho do motion não tem
 * ninguém esperando do outro lado — a rota já respondeu ao n8n.
 */
/** Um ano: o card lista vídeos antigos e o link não pode morrer antes deles. */
const VALIDADE_URL_SEGUNDOS = 60 * 60 * 24 * 365;

const ESPERA_LONGA = [5_000, 20_000, 60_000];
/* Onde o n8n está pendurado no HTTP esperando a resposta, a espera tem
 * que caber no timeout dele. Duas tentativas rápidas e acabou. */
export const ESPERA_CURTA = [2_000, 6_000];

/**
 * Vale repetir? 5xx e timeout são soluço; 4xx é problema nosso e repetir
 * só gasta tempo para ouvir a mesma recusa (o 403 de bucket, por exemplo).
 */
function passageiro(erro: unknown): boolean {
  if (!erro || typeof erro !== "object") return false;
  const status = Number((erro as { status?: unknown }).status);
  // Sem status é falha de rede: o pedido não chegou a ser respondido.
  if (!Number.isFinite(status)) return true;
  return status >= 500 || status === 408 || status === 429;
}

function mensagem(erro: unknown): string {
  if (erro && typeof erro === "object" && "message" in erro) {
    return String((erro as { message: unknown }).message);
  }
  return String(erro);
}

async function insistir<T>(
  espera: number[],
  tarefa: () => Promise<{ data: T | null; error: unknown }>,
): Promise<{ data: T | null; error: unknown }> {
  let ultimo: { data: T | null; error: unknown } = { data: null, error: null };

  for (let i = 0; i <= espera.length; i++) {
    if (i > 0) await new Promise((pronto) => setTimeout(pronto, espera[i - 1]));

    ultimo = await tarefa();
    if (!ultimo.error && ultimo.data) return ultimo;
    if (!passageiro(ultimo.error)) return ultimo;
  }

  return ultimo;
}

/**
 * Sobe o MP4 e devolve a URL assinada, insistindo quando o Storage
 * tropeça. Lança `FalhaVisivel` — a mensagem pode ir direto para a tela.
 */
export async function guardarVideo(
  supabase: Admin,
  caminho: string,
  mp4: Buffer,
  espera: number[] = ESPERA_LONGA,
): Promise<string> {
  const subida = await insistir(espera, () =>
    supabase.storage.from("avatars").upload(caminho, mp4, {
      contentType: "video/mp4",
      upsert: true,
    }),
  );

  if (subida.error) {
    throw new FalhaVisivel(
      passageiro(subida.error)
        ? "O armazenamento não respondeu na hora de guardar o vídeo. O crédito voltou para o seu saldo — tente de novo em alguns minutos."
        : "Não consegui guardar o vídeo. O crédito voltou para o seu saldo.",
      `upload ${caminho}: ${mensagem(subida.error)}`,
    );
  }

  const assinatura = await insistir(espera, () =>
    supabase.storage.from("avatars").createSignedUrl(caminho, VALIDADE_URL_SEGUNDOS),
  );

  if (assinatura.error || !assinatura.data) {
    throw new FalhaVisivel(
      "O vídeo foi guardado, mas não consegui liberar o link. O crédito voltou para o seu saldo — tente de novo.",
      `signedUrl ${caminho}: ${mensagem(assinatura.error)}`,
    );
  }

  return assinatura.data.signedUrl;
}
