import type { NextConfig } from "next";

/**
 * Host público do app, extraído de NEXT_PUBLIC_SITE_URL.
 *
 * Lido no BUILD: no modo standalone este arquivo é avaliado ao buildar, não ao
 * subir o container. O docker-compose.yml já passa NEXT_PUBLIC_SITE_URL como
 * build arg exatamente por isso.
 */
const siteHost = process.env.NEXT_PUBLIC_SITE_URL
  ?.replace(/^https?:\/\//, "")
  .replace(/\/.*$/, "")
  .trim();

const nextConfig: NextConfig = {
  /*
   * Gera um servidor Node autocontido em .next/standalone — a imagem Docker
   * final não precisa de node_modules nem do código-fonte.
   */
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  experimental: {
    serverActions: {
      /*
       * Atrás de um reverse proxy (Traefik, na Hostinger) o Next compara o
       * header `origin` com o `x-forwarded-host`. Quando não batem, ele recusa
       * o POST da Server Action e devolve uma página de ERRO EM HTML — o
       * cliente tenta ler JSON e mostra "Unexpected token '<'".
       *
       * Liberar o host público resolve. Sem NEXT_PUBLIC_SITE_URL no build
       * (dev local, por exemplo), fica undefined e o Next usa o padrão.
       */
      allowedOrigins: siteHost ? [siteHost] : undefined,
    },
  },
};

export default nextConfig;
