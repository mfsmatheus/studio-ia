import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";

import { Card, Logo } from "@/components/ui";
import { NovaSenhaForm } from "./nova-senha-form";

export const metadata: Metadata = { title: "Definir nova senha" };

/**
 * Fim do caminho de recuperação. Só se chega aqui com sessão, criada pelo
 * /auth/confirm ao validar o token do e-mail — o proxy barra quem não tem.
 *
 * Fica fora do grupo (app) de propósito: quem está recuperando a conta não
 * precisa de cabeçalho, saldo e menu, precisa de um campo só.
 *
 * A página é estática, e pode ser: ela não mostra nada do usuário. Quem
 * decide se a pessoa entra é o proxy, e quem lê a sessão é a Server Action
 * ao salvar.
 */
export default function NovaSenhaPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-5 py-12">
      <div className="w-full max-w-[420px]">
        <Logo />

        <h1 className="mt-6 text-2xl font-bold tracking-tight text-ink">
          Defina a sua nova senha
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Depois de salvar, você já entra direto no painel — não precisa fazer login
          de novo.
        </p>

        <Card className="mt-6 p-6 sm:p-7">
          <NovaSenhaForm />
        </Card>

        <p className="mt-6 flex items-start justify-center gap-1.5 text-xs leading-relaxed text-muted">
          <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-brand" aria-hidden />
          <span>
            Link expirado?{" "}
            <Link href="/login" className="font-medium text-brand hover:underline">
              Peça outro na tela de login
            </Link>
            .
          </span>
        </p>
      </div>
    </main>
  );
}
