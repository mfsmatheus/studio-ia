/**
 * Leitura centralizada das variáveis de ambiente.
 * Falhar aqui, com nome da variável, é melhor que um 500 opaco no deploy.
 *
 * ┌─────────────────────────────────────────────────────────────────────────┐
 * │ REGRA: variável NEXT_PUBLIC_ exige acesso LITERAL.                      │
 * │                                                                          │
 * │ O Next troca `process.env.NEXT_PUBLIC_X` pelo valor durante o build,     │
 * │ mas só reconhece a forma literal. Com chave computada                   │
 * │ (`process.env[nome]`) a substituição não acontece, e no navegador       │
 * │ `process.env` simplesmente não existe — a variável chega `undefined`.   │
 * │                                                                          │
 * │ No servidor os dois jeitos funcionam, porque lá é Node de verdade. Por  │
 * │ isso um bug desses passa em tudo que roda no servidor e só aparece na   │
 * │ primeira tela que usa o cliente de browser do Supabase.                 │
 * └─────────────────────────────────────────────────────────────────────────┘
 */

/** Só para variáveis de SERVIDOR (lidas em runtime no Node). */
export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Variável de ambiente ausente: ${name}. Confira o .env.local (ou as Environment Variables do deploy).`,
    );
  }
  return value;
}

/** Idem: só para variáveis de servidor. */
export function optionalEnv(name: string): string | undefined {
  const value = process.env[name];
  return value && value.length > 0 ? value : undefined;
}

/* -------------------------------------------------------------------------- */
/*  Variáveis públicas — acesso literal, obrigatoriamente                      */
/* -------------------------------------------------------------------------- */

function requirePublic(value: string | undefined, name: string): string {
  if (!value) {
    throw new Error(
      `Variável de ambiente ausente: ${name}. Ela precisa existir no BUILD, não só na execução.`,
    );
  }
  return value;
}

export function supabaseUrl(): string {
  return requirePublic(process.env.NEXT_PUBLIC_SUPABASE_URL, "NEXT_PUBLIC_SUPABASE_URL");
}

export function supabaseAnonKey(): string {
  return requirePublic(
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  );
}

export function siteUrl(): string {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL;
  if (fromEnv) return fromEnv;

  // VERCEL_URL é de servidor, então o acesso dinâmico aqui é seguro.
  const vercel = optionalEnv("VERCEL_URL");
  return vercel ? `https://${vercel}` : "http://localhost:3000";
}
