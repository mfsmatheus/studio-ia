import { connection } from "next/server";

import { AppHeader } from "@/components/app-header";
import { displayName, requireAccount } from "@/lib/account";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  /*
   * Tudo aqui dentro é por usuário e nada pode ser pré-renderizado.
   * `connection()` declara isso antes de qualquer leitura: sem ele, o
   * cliente do Supabase chama Date.now() durante o prerender e o Next 16
   * (Cache Components) derruba o build com "unstable value Date.now()".
   */
  await connection();

  const { user, profile } = await requireAccount();

  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader
        name={displayName(profile, user)}
        email={user.email ?? ""}
        profile={profile}
      />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
        {children}
      </main>
      <footer className="border-t border-line bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-5 text-xs text-muted sm:px-6">
          Studio IA · seus arquivos ficam em armazenamento privado
        </div>
      </footer>
    </div>
  );
}
