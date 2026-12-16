-- Números do Explorar já calculados: uma linha por item (obra ou série
-- compartilhada), com leitores, notas, "em alta" etc. dos livros públicos
-- de contas aprovadas. As listas de todo mundo leem daqui (lib/works/lists.ts)
-- em vez de agregar todos os livros a cada visita; lib/works/stats.ts atualiza
-- (REFRESH ... CONCURRENTLY).
--
-- Mesma lógica de lib/works/sql.ts: mudou lá (COMPLETED, TRENDING_DAYS = 30,
-- RANKING_MIN_RATERS = 3, VISIBLE), recriar a view numa migration nova.
--
-- kind 'work': cada obra (volumes de série inclusive), como no modo "obras";
-- kind 'series': cada série inteira (uma pessoa conta uma vez), como no modo
-- "series". O modo "misto" (Catálogo) são as obras soltas mais as séries.
--
-- Nota ponderada: a média geral da fórmula é a do conjunto comparado, como
-- na consulta ao vivo: por modo (weighted), por modo e tipo (weighted_type)
-- e o mesmo no misto (weighted_misto, weighted_misto_type; null fora dele).

CREATE MATERIALIZED VIEW "explore_item_stats" AS
WITH per_user AS (
  SELECT 'work'::text AS kind, w.id, b."userId",
    AVG(b.rating) AS rating,
    MAX(b."finishedAt") AS finished,
    MIN(b."createdAt") AS added,
    BOOL_OR(b.status = 'WANT_TO_READ') AS wants,
    BOOL_OR(b.status = 'READING') AS reads,
    MAX(b."updatedAt") FILTER (WHERE b.status = 'READING') AS reading_at,
    COUNT(DISTINCT w.id) FILTER (WHERE b.status = 'READ') AS read_count,
    MAX(w."volumeNumber") FILTER (WHERE b.status = 'READ') AS read_max
  FROM "Book" b
  JOIN "Work" w ON w.id = b."workId"
  JOIN "User" u ON u.id = b."userId"
  WHERE b."isPrivate" = false AND u.status = 'APPROVED'
  GROUP BY 1, 2, 3
  UNION ALL
  SELECT 'series'::text, w."seriesId", b."userId",
    AVG(b.rating),
    MAX(b."finishedAt"),
    MIN(b."createdAt"),
    BOOL_OR(b.status = 'WANT_TO_READ'),
    BOOL_OR(b.status = 'READING'),
    MAX(b."updatedAt") FILTER (WHERE b.status = 'READING'),
    COUNT(DISTINCT w.id) FILTER (WHERE b.status = 'READ'),
    MAX(w."volumeNumber") FILTER (WHERE b.status = 'READ')
  FROM "Book" b
  JOIN "Work" w ON w.id = b."workId"
  JOIN "User" u ON u.id = b."userId"
  WHERE b."isPrivate" = false AND u.status = 'APPROVED' AND w."seriesId" IS NOT NULL
  GROUP BY 1, 2, 3
),
series_target AS (
  SELECT ws.id, ws."totalVolumes" AS total,
    (SELECT MAX(v."volumeNumber") FROM "Work" v WHERE v."seriesId" = ws.id) AS last_volume
  FROM "WorkSeries" ws
),
stats AS (
  SELECT p.kind, p.id,
    COUNT(*)::int AS readers,
    AVG(p.rating)::float AS average,
    COUNT(p.rating)::int AS raters,
    COUNT(*) FILTER (WHERE p.finished >= now() - interval '30 days' AND (
      p.kind = 'work'
      OR (st.total IS NOT NULL AND p.read_count >= st.total)
      OR (st.total IS NULL AND p.read_max >= st.last_volume)
    ))::int AS trending,
    COUNT(*) FILTER (WHERE p.wants)::int AS wanting,
    COUNT(*) FILTER (WHERE p.reads)::int AS reading,
    MAX(p.reading_at) AS reading_at,
    MIN(p.added) AS arrived
  FROM per_user p
  LEFT JOIN series_target st ON p.kind = 'series' AND st.id = p.id
  GROUP BY p.kind, p.id
),
items AS (
  SELECT s.*,
    COALESCE(wk.title, ws.name) AS title,
    COALESCE(wk.creator, ws.creator) AS creator,
    COALESCE(wk.type, ws.type) AS type,
    COALESCE(wk."coverUrl", ws."coverUrl", (
      SELECT v."coverUrl" FROM "Work" v
      WHERE v."seriesId" = ws.id AND v."coverUrl" IS NOT NULL
      ORDER BY v."volumeNumber" LIMIT 1
    )) AS "coverUrl",
    ws."totalVolumes",
    wk."seriesId",
    COALESCE(wk."matchKey", ws."matchKey") AS "matchKey",
    (s.kind = 'series' OR wk."seriesId" IS NULL) AS in_misto
  FROM stats s
  LEFT JOIN "Work" wk ON s.kind = 'work' AND wk.id = s.id
  LEFT JOIN "WorkSeries" ws ON s.kind = 'series' AND ws.id = s.id
),
means AS (
  SELECT i.*,
    COALESCE(SUM(average * raters) OVER (PARTITION BY kind)
      / NULLIF(SUM(raters) OVER (PARTITION BY kind), 0), 0)::float AS mean,
    COALESCE(SUM(average * raters) OVER (PARTITION BY kind, type)
      / NULLIF(SUM(raters) OVER (PARTITION BY kind, type), 0), 0)::float AS mean_type,
    COALESCE(SUM(average * raters) FILTER (WHERE in_misto) OVER ()
      / NULLIF(SUM(raters) FILTER (WHERE in_misto) OVER (), 0), 0)::float AS mean_misto,
    COALESCE(SUM(average * raters) FILTER (WHERE in_misto) OVER (PARTITION BY type)
      / NULLIF(SUM(raters) FILTER (WHERE in_misto) OVER (PARTITION BY type), 0), 0)::float AS mean_misto_type
  FROM items i
)
SELECT kind, id, readers, average, raters, trending, wanting, reading, reading_at, arrived,
  title, creator, type, "coverUrl", "totalVolumes", "seriesId", "matchKey", in_misto,
  (raters::float / (raters + 3)) * COALESCE(average, 0) + (3::float / (raters + 3)) * mean AS weighted,
  (raters::float / (raters + 3)) * COALESCE(average, 0) + (3::float / (raters + 3)) * mean_type AS weighted_type,
  CASE WHEN in_misto THEN
    (raters::float / (raters + 3)) * COALESCE(average, 0) + (3::float / (raters + 3)) * mean_misto
  END AS weighted_misto,
  CASE WHEN in_misto THEN
    (raters::float / (raters + 3)) * COALESCE(average, 0) + (3::float / (raters + 3)) * mean_misto_type
  END AS weighted_misto_type,
  now() AS refreshed_at
FROM means;

-- Único: exigido pelo REFRESH ... CONCURRENTLY.
CREATE UNIQUE INDEX "explore_item_stats_key" ON "explore_item_stats" (kind, id);

-- Uma por ordem das listas: o banco lê as primeiras linhas e para.
CREATE INDEX "explore_item_stats_trending" ON "explore_item_stats" (kind, trending DESC) WHERE trending > 0;
CREATE INDEX "explore_item_stats_wanting" ON "explore_item_stats" (kind, wanting DESC) WHERE wanting > 0;
CREATE INDEX "explore_item_stats_weighted" ON "explore_item_stats" (kind, weighted DESC) WHERE raters > 0;
CREATE INDEX "explore_item_stats_arrived" ON "explore_item_stats" (kind, arrived DESC);
CREATE INDEX "explore_item_stats_readers" ON "explore_item_stats" (kind, readers DESC);
CREATE INDEX "explore_item_stats_title" ON "explore_item_stats" (title);
