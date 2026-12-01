import Link from "next/link";
import {
  Clapperboard,
  LayoutDashboard,
  LogOut,
  Rocket,
  Sparkles,
  UserRound,
  Video,
} from "lucide-react";

import { signOutAction } from "@/app/login/actions";
import { ButtonLink, Logo } from "@/components/ui";
import type { Profile } from "@/lib/database.types";

export function AppHeader({
  name,
  email,
  profile,
}: {
  name: string;
  email: string;
  profile: Profile;
}) {
  const outOfCredits = profile.credits_clone <= 0 && profile.credits_broll <= 0;

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-surface/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/dashboard" className="shrink-0">
          <Logo />
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          {/* Saldo — clicar leva para a tela de planos e recarga */}
          <Link
            href="/planos"
            title="Ver planos e comprar créditos"
            className="flex items-center gap-1.5 rounded-lg transition hover:opacity-80 sm:gap-2"
          >
            <CreditPill
              icon={<UserRound className="size-3.5" aria-hidden />}
              value={profile.credits_clone}
              label="Clone"
              plural="vídeos de Clone"
              singular="vídeo de Clone"
            />
            <CreditPill
              icon={<Clapperboard className="size-3.5" aria-hidden />}
              value={profile.credits_broll}
              label="B-Roll"
              plural="vídeos B-Roll"
              singular="vídeo B-Roll"
            />
          </Link>

          <ButtonLink
            href="/planos"
            variant={outOfCredits ? "primary" : "secondary"}
            className="hidden lg:inline-flex"
          >
            {outOfCredits ? (
              <Sparkles className="size-4" aria-hidden />
            ) : (
              <Rocket className="size-4" aria-hidden />
            )}
            {outOfCredits ? "Comprar créditos" : "Fazer Upgrade"}
          </ButtonLink>

          <ButtonLink href="/criar" className="hidden sm:inline-flex">
            <Video className="size-4" aria-hidden />
            Criar vídeo
          </ButtonLink>

          <div className="hidden items-center gap-2 border-l border-line pl-3 xl:flex">
            <div className="text-right leading-tight">
              <p className="max-w-[160px] truncate text-sm font-semibold text-ink">{name}</p>
              <p className="max-w-[160px] truncate text-xs text-muted">{email}</p>
            </div>
          </div>

          <form action={signOutAction}>
            <button
              type="submit"
              title="Sair"
              aria-label="Sair da conta"
              className="grid size-9 place-items-center rounded-lg text-muted transition hover:bg-canvas hover:text-ink"
            >
              <LogOut className="size-4" aria-hidden />
            </button>
          </form>
        </div>
      </div>

      {/* Navegação — no mobile fica abaixo do saldo */}
      <nav className="mx-auto flex max-w-6xl gap-1 px-4 pb-2 lg:hidden">
        <NavLink href="/dashboard" icon={<LayoutDashboard className="size-4" aria-hidden />}>
          Painel
        </NavLink>
        <NavLink href="/criar" icon={<Video className="size-4" aria-hidden />}>
          Criar vídeo
        </NavLink>
        <NavLink href="/planos" icon={<Rocket className="size-4" aria-hidden />}>
          Planos
        </NavLink>
      </nav>
    </header>
  );
}

function CreditPill({
  icon,
  value,
  label,
  singular,
  plural,
}: {
  icon: React.ReactNode;
  value: number;
  label: string;
  singular: string;
  plural: string;
}) {
  const empty = value <= 0;

  return (
    <span
      title={`${value} ${value === 1 ? singular : plural}`}
      className={
        empty
          ? "inline-flex items-center gap-1.5 rounded-lg border border-line bg-canvas px-2.5 py-1.5 text-xs font-semibold text-muted"
          : "inline-flex items-center gap-1.5 rounded-lg border border-indigo-100 bg-brand-soft px-2.5 py-1.5 text-xs font-semibold text-brand-strong"
      }
    >
      {icon}
      <span className="tabular-nums">{value}</span>
      <span className="hidden sm:inline">{label}</span>
    </span>
  );
}

function NavLink({
  href,
  icon,
  children,
}: {
  href: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-ink-soft transition hover:bg-canvas hover:text-ink"
    >
      {icon}
      {children}
    </Link>
  );
}
