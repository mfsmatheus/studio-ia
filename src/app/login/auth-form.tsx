"use client";

import { useActionState, useState } from "react";
import { Loader2, Lock, Mail } from "lucide-react";

import { Alert, Button } from "@/components/ui";
import { signInAction, signUpAction, type AuthState } from "./actions";

const EMPTY: AuthState = {};

export function AuthForm({ next }: { next: string }) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [signInState, signIn, signingIn] = useActionState(signInAction, EMPTY);
  const [signUpState, signUp, signingUp] = useActionState(signUpAction, EMPTY);

  const isSignUp = mode === "signup";
  const state = isSignUp ? signUpState : signInState;
  const pending = isSignUp ? signingUp : signingIn;

  return (
    <div>
      {/* Alternador login / cadastro */}
      <div className="mb-6 grid grid-cols-2 gap-1 rounded-xl border border-line bg-canvas p-1">
        {(
          [
            ["signin", "Entrar"],
            ["signup", "Criar conta"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setMode(value)}
            aria-pressed={mode === value}
            className={
              mode === value
                ? "rounded-lg bg-surface px-3 py-2 text-sm font-semibold text-ink shadow-card"
                : "rounded-lg px-3 py-2 text-sm font-medium text-muted hover:text-ink"
            }
          >
            {label}
          </button>
        ))}
      </div>

      <form
        key={mode}
        action={isSignUp ? signUp : signIn}
        className="space-y-4"
        noValidate
      >
        <input type="hidden" name="next" value={next} />

        {isSignUp && (
          <>
            <div>
              <label className="label" htmlFor="company_name">
                Empresa ou seu nome
              </label>
              <input
                id="company_name"
                name="company_name"
                type="text"
                required
                autoComplete="organization"
                placeholder="Clínica Vida, Dr. Marcos, Imobiliária Norte..."
                className="field"
              />
            </div>

            <div>
              <label className="label" htmlFor="niche">
                Nicho <span className="font-normal text-muted">(opcional)</span>
              </label>
              <input
                id="niche"
                name="niche"
                type="text"
                list="niches"
                placeholder="Saúde, Imóveis, Negócios, Advocacia..."
                className="field"
              />
              <datalist id="niches">
                <option value="Saúde" />
                <option value="Imóveis" />
                <option value="Negócios" />
                <option value="Advocacia" />
                <option value="Estética" />
                <option value="Educação" />
                <option value="Fitness" />
                <option value="Finanças" />
              </datalist>
            </div>
          </>
        )}

        <div>
          <label className="label" htmlFor="email">
            E-mail
          </label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
              aria-hidden
            />
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="voce@empresa.com"
              className="field pl-10"
            />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="password">
            Senha
          </label>
          <div className="relative">
            <Lock
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
              aria-hidden
            />
            <input
              id="password"
              name="password"
              type="password"
              required
              minLength={isSignUp ? 8 : undefined}
              autoComplete={isSignUp ? "new-password" : "current-password"}
              placeholder={isSignUp ? "Mínimo de 8 caracteres" : "••••••••"}
              className="field pl-10"
            />
          </div>
        </div>

        {state.error && <Alert tone="danger">{state.error}</Alert>}
        {state.notice && <Alert tone="ok">{state.notice}</Alert>}

        <Button type="submit" disabled={pending} className="w-full">
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {isSignUp ? "Criar minha conta" : "Entrar"}
        </Button>

        <p className="text-center text-xs leading-relaxed text-muted">
          {isSignUp
            ? "No plano gratuito você começa com 6 créditos: um vídeo com você na tela e dois com cenas reais."
            : "Esqueceu a senha? A recuperação por e-mail ainda não está disponível."}
        </p>
      </form>
    </div>
  );
}
