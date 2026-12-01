/**
 * Leitura centralizada das variáveis de ambiente.
 * Falhar aqui, com nome da variável, é melhor que um 500 opaco no deploy.
 */

export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Variável de ambiente ausente: ${name}. Confira o .env.local (ou as Environment Variables do deploy).`,
    );
  }
  return value;
}

export function optionalEnv(name: string): string | undefined {
  const value = process.env[name];
  return value && value.length > 0 ? value : undefined;
}

export const supabaseUrl = () => requireEnv("NEXT_PUBLIC_SUPABASE_URL");
export const supabaseAnonKey = () => requireEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY");

export function siteUrl(): string {
  return (
    optionalEnv("NEXT_PUBLIC_SITE_URL") ??
    (optionalEnv("VERCEL_URL") ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000")
  );
}
