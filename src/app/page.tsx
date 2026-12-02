import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CalendarClock,
  Check,
  Clapperboard,
  Clock3,
  Mic,
  Smartphone,
  Sparkles,
  UserRound,
  Wand2,
  Zap,
} from "lucide-react";

import { ButtonLink, Card, Logo } from "@/components/ui";
import { PLANS, formatBRL } from "@/lib/billing";

export const metadata: Metadata = {
  title: "Studio IA — vídeos com o seu clone digital",
  description:
    "Grave 30 segundos uma vez e gere vídeos verticais com o seu rosto e a sua voz. Planos a partir de R$ 97/mês.",
};

/* -------------------------------------------------------------------------- */

const PROBLEMS = [
  "Você sabe o que falar, mas montar luz, câmera e áudio consome a manhã inteira.",
  "Grava, não gosta, regrava. Quando o vídeo fica pronto, a pauta já passou.",
  "Editor cobra por vídeo, e um calendário de posts vira uma conta que não fecha.",
];

const BENEFITS = [
  {
    icon: UserRound,
    title: "Seu clone digital",
    body: "Uma gravação de 30 segundos vira um avatar que fala qualquer roteiro, com o seu rosto e o seu jeito.",
  },
  {
    icon: Mic,
    title: "Sua voz, sem regravar",
    body: "2 minutos de amostra e a narração sai no seu timbre, não numa voz genérica de robô.",
  },
  {
    icon: Wand2,
    title: "Roteiro que já vende",
    body: "Cinco estruturas testadas — objeção, autoridade, convite, oferta e mito vs. verdade — preenchidas com o seu tema.",
  },
  {
    icon: Clapperboard,
    title: "B-Roll dinâmico",
    body: "Quando você não quer aparecer, o vídeo sai com cortes e imagens narrados pela sua voz.",
  },
  {
    icon: Smartphone,
    title: "Pronto para o feed",
    body: "Formato 9:16, sem marca d água, pronto para Reels, TikTok e Shorts. É só baixar e postar.",
  },
  {
    icon: Clock3,
    title: "Minutos, não dias",
    body: "Escreve o tema, escolhe a estrutura, clica em gerar. O vídeo aparece pronto no painel.",
  },
];

const STEPS = [
  {
    number: "01",
    title: "Configure seu clone, uma vez só",
    body: "Grave 30 segundos olhando para a câmera e mande 2 minutos da sua voz. Depois disso você nunca mais precisa montar estúdio.",
    icon: Sparkles,
  },
  {
    number: "02",
    title: "Diga o tema e escolha a estrutura",
    body: "Digite o serviço que quer vender e toque em uma das cinco estruturas. O roteiro aparece escrito, pronto para você ajustar.",
    icon: Wand2,
  },
  {
    number: "03",
    title: "Clique em gerar e baixe",
    body: "O vídeo entra na fila e volta pronto no painel, em 9:16. Baixe e publique — ou gere o próximo enquanto esse renderiza.",
    icon: Zap,
  },
];

const FAQ = [
  {
    question: "Preciso saber editar vídeo?",
    answer:
      "Não. Você escreve ou escolhe o roteiro e clica em gerar. O corte, a renderização e o formato vertical são automáticos.",
  },
  {
    question: "O clone fica parecido comigo mesmo?",
    answer:
      "Fica melhor quanto melhor for a gravação base: 30 segundos, luz na sua frente, ambiente silencioso e o rosto centralizado. Para a voz, 2 minutos falando naturalmente — amostra curta deixa o clone parecido, mas não igual. O onboarding avisa quando algo está fora dessa faixa.",
  },
  {
    question: "Dá para testar antes de assinar?",
    answer:
      "Sim. A conta gratuita já vem com 1 vídeo de Clone e 2 vídeos B-Roll, sem cartão de crédito.",
  },
  {
    question: "Como eu pago?",
    answer:
      "Pix ou cartão de crédito, processados pelo Asaas. A assinatura é mensal e você pode comprar pacotes avulsos de créditos quando precisar de mais volume no mês.",
  },
  {
    question: "E se eu precisar de mais vídeos do que o plano dá?",
    answer:
      "Dentro do painel existe a tela de recarga: você compra um pacote avulso de créditos e ele soma ao seu saldo na hora da confirmação do pagamento.",
  },
];

/* -------------------------------------------------------------------------- */

export default function LandingPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />

      <main className="flex-1">
        <Hero />
        <Problems />
        <Benefits />
        <HowItWorks />
        <Pricing />
        <Faq />
        <FinalCta />
      </main>

      <SiteFooter />
    </div>
  );
}

/* -------------------------------------------------------------------------- */

function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas/85 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <Logo />

        <nav className="hidden items-center gap-7 md:flex">
          <a href="#beneficios" className="text-sm font-medium text-ink-soft transition hover:text-ink">
            Benefícios
          </a>
          <a href="#como-funciona" className="text-sm font-medium text-ink-soft transition hover:text-ink">
            Como funciona
          </a>
          <a href="#planos" className="text-sm font-medium text-ink-soft transition hover:text-ink">
            Planos
          </a>
          <a href="#faq" className="text-sm font-medium text-ink-soft transition hover:text-ink">
            Dúvidas
          </a>
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/login"
            className="hidden rounded-xl px-3 py-2 text-sm font-semibold text-ink-soft transition hover:bg-surface hover:text-ink sm:inline-flex"
          >
            Entrar
          </Link>
          <ButtonLink href="/login" className="text-[13px] sm:text-sm">
            Criar conta grátis
          </ButtonLink>
        </div>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden px-4 pb-16 pt-14 sm:px-6 sm:pb-24 sm:pt-20">
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-0 size-[680px] -translate-x-1/2 -translate-y-1/3 rounded-full bg-brand/10 blur-3xl"
      />

      <div className="relative mx-auto max-w-3xl text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-100 bg-brand-soft px-3 py-1.5 text-xs font-semibold text-brand-strong">
          <Sparkles className="size-3.5" aria-hidden />
          Clone digital + voz clonada, em português
        </span>

        <h1 className="mt-6 text-balance text-4xl font-bold leading-[1.08] tracking-tight text-ink sm:text-6xl">
          Um dia de gravação virou um clique.
        </h1>

        <p className="mx-auto mt-5 max-w-xl text-pretty text-base leading-relaxed text-ink-soft sm:text-lg">
          Grave 30 segundos uma única vez. Depois disso, todo vídeo vertical sai com o seu rosto e a
          sua voz — sem estúdio, sem editor, sem esperar três dias.
        </p>

        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <ButtonLink href="/login" className="w-full px-6 py-3 text-base sm:w-auto">
            Criar conta grátis
            <ArrowRight className="size-4" aria-hidden />
          </ButtonLink>
          <ButtonLink
            href="#planos"
            variant="secondary"
            className="w-full px-6 py-3 text-base sm:w-auto"
          >
            Ver planos
          </ButtonLink>
        </div>

        <p className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5">
            <Check className="size-3.5 text-emerald-600" aria-hidden />
            1 Clone + 2 B-Rolls grátis
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Check className="size-3.5 text-emerald-600" aria-hidden />
            Sem cartão para testar
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Check className="size-3.5 text-emerald-600" aria-hidden />
            Pix ou cartão
          </span>
        </p>
      </div>

      {/* Mock do painel — vertical, como o produto entrega */}
      <div className="relative mx-auto mt-14 max-w-4xl">
        <Card className="overflow-hidden p-3 shadow-float sm:p-4">
          <div className="flex items-center gap-1.5 px-1.5 pb-3">
            <span className="size-2.5 rounded-full bg-red-300" />
            <span className="size-2.5 rounded-full bg-amber-300" />
            <span className="size-2.5 rounded-full bg-emerald-300" />
            <span className="ml-2 text-[11px] font-medium text-muted">Painel · Studio IA</span>
          </div>

          <div className="grid gap-3 rounded-xl bg-canvas p-3 sm:grid-cols-4 sm:p-4">
            {[
              { label: "Quebra de Objeção", status: "Pronto", tone: "ok" as const },
              { label: "Dica de Autoridade", status: "Pronto", tone: "ok" as const },
              { label: "Convite para avaliação", status: "Renderizando...", tone: "warn" as const },
              { label: "Mito vs. Verdade", status: "Pronto", tone: "ok" as const },
            ].map((item) => (
              <div key={item.label} className="overflow-hidden rounded-lg border border-line bg-surface">
                <div className="aspect-[9/16] bg-gradient-to-br from-slate-100 via-slate-50 to-indigo-50" />
                <div className="space-y-1.5 p-2.5">
                  <p className="truncate text-[11px] font-semibold text-ink">{item.label}</p>
                  <span
                    className={
                      item.tone === "ok"
                        ? "inline-block rounded-full bg-ok-soft px-2 py-0.5 text-[10px] font-semibold text-emerald-700"
                        : "inline-block rounded-full bg-warn-soft px-2 py-0.5 text-[10px] font-semibold text-amber-800"
                    }
                  >
                    {item.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </section>
  );
}

function Problems() {
  return (
    <section className="border-y border-line bg-surface px-4 py-16 sm:px-6 sm:py-20">
      <div className="mx-auto max-w-5xl">
        <h2 className="max-w-2xl text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Não é falta de assunto. É o custo de gravar.
        </h2>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {PROBLEMS.map((problem) => (
            <div key={problem} className="rounded-xl border border-line bg-canvas p-5">
              <p className="text-sm leading-relaxed text-ink-soft">{problem}</p>
            </div>
          ))}
        </div>

        <p className="mt-8 max-w-2xl text-base leading-relaxed text-ink">
          O Studio IA corta essa etapa inteira. Você continua sendo o rosto e a voz do conteúdo —
          só não precisa mais montar o set toda vez que tem algo a dizer.
        </p>
      </div>
    </section>
  );
}

function Benefits() {
  return (
    <section id="beneficios" className="scroll-mt-20 px-4 py-16 sm:px-6 sm:py-24">
      <div className="mx-auto max-w-6xl">
        <div className="max-w-2xl">
          <span className="text-xs font-bold uppercase tracking-widest text-brand">Benefícios</span>
          <h2 className="mt-3 text-2xl font-bold tracking-tight text-ink sm:text-4xl">
            Tudo que você faria em um dia de produção, em uma tela.
          </h2>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {BENEFITS.map(({ icon: Icon, title, body }) => (
            <Card key={title} className="p-6 transition hover:shadow-float">
              <span className="grid size-11 place-items-center rounded-xl bg-brand-soft text-brand">
                <Icon className="size-5" aria-hidden />
              </span>
              <h3 className="mt-4 text-base font-bold text-ink">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{body}</p>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  return (
    <section
      id="como-funciona"
      className="scroll-mt-20 border-y border-line bg-surface px-4 py-16 sm:px-6 sm:py-24"
    >
      <div className="mx-auto max-w-6xl">
        <div className="max-w-2xl">
          <span className="text-xs font-bold uppercase tracking-widest text-brand">
            Como funciona
          </span>
          <h2 className="mt-3 text-2xl font-bold tracking-tight text-ink sm:text-4xl">
            Três passos. O primeiro você faz uma vez na vida.
          </h2>
        </div>

        <div className="mt-10 grid gap-5 lg:grid-cols-3">
          {STEPS.map(({ number, title, body, icon: Icon }) => (
            <div key={number} className="relative rounded-2xl border border-line bg-canvas p-6">
              <span className="text-5xl font-bold tracking-tight text-line-strong">{number}</span>
              <span className="absolute right-6 top-6 grid size-10 place-items-center rounded-xl bg-brand text-white">
                <Icon className="size-4.5" aria-hidden />
              </span>
              <h3 className="mt-4 text-base font-bold text-ink">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Pricing() {
  return (
    <section id="planos" className="scroll-mt-20 px-4 py-16 sm:px-6 sm:py-24">
      <div className="mx-auto max-w-6xl">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-bold uppercase tracking-widest text-brand">Planos</span>
          <h2 className="mt-3 text-2xl font-bold tracking-tight text-ink sm:text-4xl">
            Escolha pelo volume que você publica.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-ink-soft">
            Todo plano inclui clone digital, voz clonada e download em 9:16. Sem fidelidade — você
            cancela quando quiser.
          </p>
        </div>

        <div className="mt-12 grid items-start gap-5 lg:grid-cols-3">
          {PLANS.map((plan) => (
            <div
              key={plan.id}
              className={
                plan.highlight
                  ? "relative rounded-2xl border-2 border-brand bg-surface p-6 shadow-float lg:-mt-4 lg:pb-8"
                  : "relative rounded-2xl border border-line bg-surface p-6 shadow-card"
              }
            >
              {plan.highlight && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-brand px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                  Mais escolhido
                </span>
              )}

              <h3 className="text-lg font-bold tracking-tight text-ink">{plan.name}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted">{plan.tagline}</p>

              <p className="mt-5 flex items-baseline gap-1.5">
                <span className="text-4xl font-bold tracking-tight text-ink">
                  {formatBRL(plan.priceCents)}
                </span>
                <span className="text-sm font-medium text-muted">/mês</span>
              </p>

              <p className="mt-2 text-xs font-semibold text-brand-strong">
                {plan.credits.clone} Clones + {plan.credits.broll} B-Rolls por mês
              </p>

              <ButtonLink
                href="/login"
                variant={plan.highlight ? "primary" : "secondary"}
                className="mt-6 w-full"
              >
                Começar com o {plan.name}
              </ButtonLink>

              <ul className="mt-6 space-y-3 border-t border-line pt-6">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex gap-2.5 text-sm leading-relaxed text-ink-soft">
                    <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden />
                    {feature}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mx-auto mt-10 flex max-w-2xl flex-col items-center gap-3 rounded-2xl border border-line bg-surface p-6 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-ok-soft px-3 py-1 text-xs font-semibold text-emerald-700">
            <BadgeCheck className="size-3.5" aria-hidden />
            Comece sem pagar
          </span>
          <p className="text-sm leading-relaxed text-ink-soft">
            A conta gratuita já vem com <strong className="text-ink">1 vídeo de Clone</strong> e{" "}
            <strong className="text-ink">2 vídeos B-Roll</strong>. Teste com o seu rosto e a sua voz
            antes de escolher um plano — e, se precisar de mais volume em um mês específico, compre
            um pacote avulso dentro do painel.
          </p>
          <ButtonLink href="/login" className="mt-1">
            Criar conta grátis
            <ArrowRight className="size-4" aria-hidden />
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}

function Faq() {
  return (
    <section id="faq" className="scroll-mt-20 border-t border-line bg-surface px-4 py-16 sm:px-6 sm:py-24">
      <div className="mx-auto max-w-3xl">
        <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Dúvidas comuns</h2>

        <div className="mt-8 divide-y divide-line border-y border-line">
          {FAQ.map(({ question, answer }) => (
            <details key={question} className="group py-5">
              <summary className="flex cursor-pointer items-center justify-between gap-4 text-left text-base font-semibold text-ink marker:content-['']">
                {question}
                <span className="grid size-7 shrink-0 place-items-center rounded-lg border border-line text-muted transition group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section className="px-4 py-16 sm:px-6 sm:py-24">
      <div className="relative mx-auto max-w-5xl overflow-hidden rounded-3xl bg-brand px-6 py-14 text-center text-white sm:px-12">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-white/10 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-28 -left-20 size-80 rounded-full bg-indigo-300/20 blur-3xl"
        />

        <h2 className="relative text-balance text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
          O próximo vídeo pode estar pronto antes do seu café.
        </h2>
        <p className="relative mx-auto mt-4 max-w-xl text-pretty text-base leading-relaxed text-indigo-100">
          Crie a conta, grave os 30 segundos e veja o seu clone falando o primeiro roteiro ainda
          hoje.
        </p>

        <ButtonLink
          href="/login"
          variant="secondary"
          className="relative mt-8 border-transparent bg-white px-6 py-3 text-base text-brand hover:bg-indigo-50 hover:text-brand-strong"
        >
          Criar conta grátis
          <ArrowRight className="size-4" aria-hidden />
        </ButtonLink>

        <p className="relative mt-4 inline-flex items-center gap-1.5 text-xs text-indigo-200">
          <CalendarClock className="size-3.5" aria-hidden />
          Leva 2 minutos para configurar
        </p>
      </div>
    </section>
  );
}

function SiteFooter() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <Logo />
        <p className="text-xs leading-relaxed text-muted">
          Pagamentos processados pelo Asaas · Seus arquivos ficam em armazenamento privado
        </p>
        <Link href="/login" className="text-xs font-semibold text-brand hover:text-brand-strong">
          Entrar na conta
        </Link>
      </div>
    </footer>
  );
}
