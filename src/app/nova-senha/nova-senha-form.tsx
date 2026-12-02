"use client";

import { useActionState } from "react";
import { Loader2, Lock } from "lucide-react";

import { Alert, Button } from "@/components/ui";
import { updatePasswordAction, type AuthState } from "@/app/login/actions";

const EMPTY: AuthState = {};

export function NovaSenhaForm() {
  const [state, submit, pending] = useActionState(updatePasswordAction, EMPTY);

  return (
    <form action={submit} className="space-y-4" noValidate>
      <div>
        <label className="label" htmlFor="password">
          Senha nova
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
            minLength={8}
            autoComplete="new-password"
            placeholder="Mínimo de 8 caracteres"
            className="field pl-10"
          />
        </div>
      </div>

      <div>
        <label className="label" htmlFor="password_confirm">
          Repita a senha
        </label>
        <div className="relative">
          <Lock
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
            aria-hidden
          />
          <input
            id="password_confirm"
            name="password_confirm"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            placeholder="A mesma senha de novo"
            className="field pl-10"
          />
        </div>
      </div>

      {state.error && <Alert tone="danger">{state.error}</Alert>}

      <Button type="submit" disabled={pending} className="w-full">
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
        Salvar e entrar
      </Button>
    </form>
  );
}
