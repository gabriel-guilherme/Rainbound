import type { MetadataRoute } from "next";

import { siteUrl } from "@rainbound/core/common/siteUrl";
import type { listExploreItemKeys } from "@rainbound/core/works/server/lists";

import { apiRequest } from "@/lib/api/server";
import { seriesHref, workHref } from "@rainbound/core/works/rules";

/*
 * sitemap.xml: as páginas abertas a visitantes (início, Explorar e suas
 * abas, termos) e cada obra e série do Explorar, lidas da view dos números
 * (só as que alguém tem como livro público). Montado a cada pedido, não no
 * build: o build não depende do banco e obras novas entram sozinhas. Os
 * robôs pedem isto raramente. O Google aceita até 50 mil URLs por arquivo;
 * passando disso, dividir com generateSitemaps.
 */
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const items = await apiRequest<Awaited<ReturnType<typeof listExploreItemKeys>>>("/v1/explore/sitemap");

  return [
    { url: siteUrl("/"), changeFrequency: "weekly", priority: 1 },
    { url: siteUrl("/explorar"), changeFrequency: "daily", priority: 0.9 },
    { url: siteUrl("/explorar?ver=series"), changeFrequency: "daily", priority: 0.8 },
    { url: siteUrl("/explorar?aba=rankings"), changeFrequency: "daily", priority: 0.8 },
    { url: siteUrl("/explorar?aba=catalogo"), changeFrequency: "daily", priority: 0.7 },
    { url: siteUrl("/termos"), changeFrequency: "yearly", priority: 0.2 },
    { url: siteUrl("/privacidade"), changeFrequency: "yearly", priority: 0.2 },
    ...items.map((item) => ({
      url: siteUrl(item.kind === "series" ? seriesHref(item.id) : workHref(item.id)),
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
}
