import type { Metadata } from "next";
import { Clock3, Mic, Sparkles, Wand2 } from "lucide-react";

import { Alert, Card, Logo } from "@/components/ui";
import { AuthForm } from "./auth-form";

export const metadata: Metadata = { title: "Entrar" };

/*
 * Os erros que o /auth/confirm manda para cá. Sem isso a pessoa clica num
 * link vencido, cai no login e não vê explicação nenhuma.
 */
const ERROS: Record<string, string> = {
  "link-invalido":
    "Esse link está incompleto. Peça outro abaixo e abra direto do e-mail.",
  "link-expirado":
    "Esse link já foi usado ou passou de uma hora. Peça outro abaixo.",
};

const HIGHLIGHTS = [
  {
    icon: Wand2,
    title: "Seu clone digital",
    body: "Grave 30 segundos uma vez e gere quantos vídeos quiser falando por você.",
  },
  {
    icon: Mic,
    title: "Sua voz, sem gravar de novo",
    body: "2 minutos de amostra e a narração sai no seu timbre, em qualquer roteiro.",
  },
  {
    icon: Clock3,
    title: "Pronto em minutos",
    body: "Escolha a estrutura, ajuste o roteiro e receba o vídeo vertical renderizado.",
  },
];

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const rawNext = params?.next;
  const next = typeof rawNext === "string" && rawNext.startsWith("/") ? rawNext : "/dashboard";

  const rawErro = params?.erro;
  const erro = typeof rawErro === "string" ? ERROS[rawErro] : undefined;

  return (
    <main className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      {/* Painel de marca — some no mobile, onde o formulário é o que importa */}
      <section className="relative hidden flex-col justify-between overflow-hidden bg-brand p-12 text-white lg:flex">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-white/10 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-32 -left-20 size-96 rounded-full bg-indigo-300/20 blur-3xl"
        />

        <span className="relative inline-flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-lg bg-white text-sm font-bold text-brand">
            S
          </span>
          <span className="text-[15px] font-bold tracking-tight">Studio IA</span>
        </span>

        <div className="relative max-w-md">
          <h1 className="text-4xl font-bold leading-[1.1] tracking-tight">
            Um dia de gravação virou um clique.
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-indigo-100">
            Vídeos verticais com o seu clone digital ou com cenas reais narradas pela
            sua voz — na sua autoridade, no seu nicho, na velocidade que o feed exige.
          </p>

          <ul className="mt-10 space-y-5">
            {HIGHLIGHTS.map(({ icon: Icon, title, body }) => (
              <li key={title} className="flex gap-3.5">
                <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-lg bg-white/15">
                  <Icon className="size-4.5" aria-hidden />
                </span>
                <div>
                  <p className="text-sm font-semibold">{title}</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-indigo-100">{body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-indigo-200">
          Seu vídeo e seu áudio ficam em armazenamento privado, acessíveis só por você.
        </p>
      </section>

      {/* Formulário */}
      <section className="flex items-center justify-center px-5 py-12 sm:px-8">
        <div className="w-full max-w-[420px]">
          <div className="mb-8 lg:hidden">
            <Logo />
            <h1 className="mt-6 text-2xl font-bold tracking-tight text-ink">
              Vídeos com o seu clone digital
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Entre para gerar vídeos verticais em minutos, sem montar estúdio.
            </p>
          </div>

          {erro && (
            <div className="mb-4">
              <Alert tone="warn">{erro}</Alert>
            </div>
          )}

          <Card className="p-6 sm:p-7">
            <AuthForm next={next} />
          </Card>

          <p className="mt-6 flex items-center justify-center gap-1.5 text-xs text-muted">
            <Sparkles className="size-3.5 text-brand" aria-hidden />
            Plano gratuito: 6 créditos, sem cartão
          </p>
        </div>
      </section>
    </main>
  );
}

/**
 * Página por usuário: depende de cookies de sessão, então não há HTML
 * estático para pré-renderizar (Cache Components do Next 16).
 */
export const instant = false;
