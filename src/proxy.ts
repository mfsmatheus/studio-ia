import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Proxy (o antigo `middleware.ts` — renomeado no Next 16).
 *
 * Duas funções:
 *  1. renovar o token do Supabase em toda navegação e reescrever os cookies;
 *  2. barrar rotas privadas para quem não está logado.
 */

/*
 * "/nova-senha" entra aqui porque o link de recuperação cria sessão antes de
 * chegar nela: sem sessão, a pessoa abriu a URL na mão ou o link expirou, e
 * o lugar dela é a tela de login pedindo outro.
 */
const PRIVATE_PREFIXES = [
  "/dashboard",
  "/onboarding",
  "/criar",
  "/planos",
  "/nova-senha",
];

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Sem credenciais não há sessão para validar: segue o fluxo e deixa a
  // própria página mostrar o erro de configuração.
  if (!url || !anonKey) return response;

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  const isPrivate = PRIVATE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  if (!user && isPrivate) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (user && pathname === "/login") {
    const dashboardUrl = request.nextUrl.clone();
    dashboardUrl.pathname = "/dashboard";
    dashboardUrl.search = "";
    return NextResponse.redirect(dashboardUrl);
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Tudo, menos assets estáticos e imagens — assim o token é renovado
     * em navegação de verdade e não a cada arquivo servido.
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|mp4|webm|mp3|wav|ico)$).*)",
  ],
};
