import type { MetadataRoute } from "next";

import { siteUrl } from "@rainbound/core/common/siteUrl";

/*
 * robots.txt: só um pedido aos robôs educados (busca e IA, todos liberados),
 * não uma trava. Ficam de fora as áreas que exigem login (só redirecionam)
 * e as URLs com parâmetros: os filtros, a busca e a paginação do Explorar
 * fazem milhares de combinações do mesmo conteúdo. As abas do Explorar
 * (URL exata, `$`) continuam liberadas; as obras e séries estão no sitemap.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: [
        "/",
        "/explorar?aba=catalogo$",
        "/explorar?aba=rankings$",
        "/explorar?ver=series$",
        "/explorar?aba=rankings&ver=series$",
      ],
      disallow: [
        "/*?",
        "/api/",
        "/library",
        "/offline",
        "/serwist/",
        "/read/",
        "/admin",
        "/atividade/",
        "/configuracoes",
        "/notificacoes",
        "/pessoas",
        "/relatar-bug",
        "/denunciar",
        "/u/",
        "/aguardando",
        "/redefinir-senha",
        "/esqueci-senha",
      ],
    },
    sitemap: siteUrl("/sitemap.xml"),
  };
}
