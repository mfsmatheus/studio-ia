"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { siteUrl } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export type AuthState = {
  error?: string;
  notice?: string;
};

/** Só aceita caminhos internos — evita open redirect via ?next=. */
function safeNext(value: FormDataEntryValue | null): string {
  const raw = typeof value === "string" ? value : "";
  return raw.startsWith("/") && !raw.startsWith("//") ? raw : "/dashboard";
}

function readCredentials(formData: FormData) {
  return {
    email: String(formData.get("email") ?? "").trim().toLowerCase(),
    password: String(formData.get("password") ?? ""),
  };
}

/* -------------------------------------------------------------------------- */
/*  Login                                                                      */
/* -------------------------------------------------------------------------- */

export async function signInAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const { email, password } = readCredentials(formData);
  const next = safeNext(formData.get("next"));

  if (!email || !password) {
    return { error: "Informe e-mail e senha." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return {
      error:
        error.code === "invalid_credentials"
          ? "E-mail ou senha incorretos."
          : error.code === "email_not_confirmed"
            ? "Confirme seu e-mail antes de entrar."
            : error.message,
    };
  }

  revalidatePath("/", "layout");
  redirect(next);
}

/* -------------------------------------------------------------------------- */
/*  Cadastro                                                                   */
/* -------------------------------------------------------------------------- */

export async function signUpAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const { email, password } = readCredentials(formData);
  const companyName = String(formData.get("company_name") ?? "").trim();
  const niche = String(formData.get("niche") ?? "").trim();

  if (!companyName) return { error: "Informe o nome da empresa ou o seu nome." };
  if (!email) return { error: "Informe um e-mail válido." };
  if (password.length < 8) {
    return { error: "A senha precisa de pelo menos 8 caracteres." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      // Lido pela trigger handle_new_user para preencher o profile.
      data: { company_name: companyName, niche: niche || null },
      emailRedirectTo: `${siteUrl()}/auth/confirm`,
    },
  });

  if (error) {
    return {
      error:
        error.code === "user_already_exists"
          ? "Esse e-mail já tem conta. Faça login."
          : error.message,
    };
  }

  // Com "Confirm email" ligado no Supabase, não vem sessão: o usuário
  // precisa clicar no link do e-mail antes de entrar.
  if (!data.session) {
    return {
      notice: `Conta criada. Enviamos um link de confirmação para ${email}.`,
    };
  }

  revalidatePath("/", "layout");
  redirect("/onboarding");
}

/* -------------------------------------------------------------------------- */
/*  Recuperação de senha                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Passo 1: manda o e-mail com o link.
 *
 * A resposta é sempre a mesma, com ou sem conta nesse e-mail. Dizer "esse
 * e-mail não existe" entregaria para qualquer um a lista de quem tem conta
 * aqui — e o Supabase já responde sucesso nos dois casos, de propósito.
 */
export async function requestPasswordResetAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();

  if (!email) return { error: "Informe o e-mail da sua conta." };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    // O link cai no /auth/confirm, que troca o token por sessão e só então
    // manda para a tela da senha nova.
    redirectTo: `${siteUrl()}/auth/confirm?next=/nova-senha`,
  });

  if (error) {
    return {
      error:
        error.code === "over_email_send_rate_limit"
          ? "Muitos pedidos seguidos. Espere alguns minutos e tente de novo."
          : "Não consegui enviar o e-mail agora. Tente em alguns minutos.",
    };
  }

  return {
    notice: `Se existir uma conta em ${email}, o link de redefinição acabou de sair. Ele vale por uma hora.`,
  };
}

/**
 * Passo 2: grava a senha nova.
 *
 * Só roda com sessão — que o link de recuperação criou ao passar pelo
 * /auth/confirm. Sem ela, o link expirou ou alguém abriu a URL direto.
 */
export async function updatePasswordAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const password = String(formData.get("password") ?? "");
  const confirmacao = String(formData.get("password_confirm") ?? "");

  if (password.length < 8) {
    return { error: "A senha precisa de pelo menos 8 caracteres." };
  }
  if (password !== confirmacao) {
    return { error: "As duas senhas não são iguais." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "O link expirou. Peça um novo na tela de login." };
  }

  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    return {
      error:
        error.code === "same_password"
          ? "Essa já é a sua senha atual. Escolha outra."
          : error.message,
    };
  }

  revalidatePath("/", "layout");
  redirect("/dashboard");
}

/* -------------------------------------------------------------------------- */
/*  Logout                                                                     */
/* -------------------------------------------------------------------------- */

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login");
}
