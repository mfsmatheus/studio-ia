import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";

import { createClient } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/env";

/**
 * Destino dos links que o Supabase manda por e-mail.
 *
 * Troca o token_hash por uma sessão e segue para onde o link pedir:
 * confirmação de cadastro cai no onboarding, recuperação de senha cai na
 * tela da senha nova. O `type=recovery` tem destino próprio mesmo sem
 * `next`, porque o template de e-mail do Supabase pode ser editado no
 * painel e sair sem o parâmetro.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const padrao = type === "recovery" ? "/nova-senha" : "/onboarding";
  const next = searchParams.get("next") ?? padrao;

  /*
   * A base vem do ambiente, não de `request.nextUrl.origin`: atrás do proxy
   * do servidor a requisição chega no endereço interno do container, e o
   * redirecionamento sairia para `https://0.0.0.0:3000` — o link do e-mail
   * morreria ali.
   */
  const base = siteUrl();

  if (!tokenHash || !type) {
    return NextResponse.redirect(`${base}/login?erro=link-invalido`);
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });

  if (error) {
    return NextResponse.redirect(`${base}/login?erro=link-expirado`);
  }

  // `//evil.com` também começa com "/": sem a segunda checagem o link do
  // e-mail viraria um redirecionamento aberto para fora do site.
  const destino = next.startsWith("/") && !next.startsWith("//") ? next : padrao;

  return NextResponse.redirect(`${base}${destino}`);
}
