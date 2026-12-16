/*
 * Endereço do site (BETTER_AUTH_URL, o mesmo do login), sem a barra do
 * fim: links dos e-mails, robots.txt, sitemap e o `metadataBase`.
 */
export const SITE_URL = (process.env.BETTER_AUTH_URL || "http://localhost:3000").replace(/\/$/, "");

export function siteUrl(path = "/") {
  return `${SITE_URL}${path}`;
}
