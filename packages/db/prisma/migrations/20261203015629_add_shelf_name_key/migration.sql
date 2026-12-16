-- Nome normalizado das prateleiras (Explorar, "Por prateleira"): adiciona a
-- coluna, preenche as prateleiras que já existem com a mesma regra de
-- normalizeText (lib/works/keys.ts: minúsculas, sem acento, só letras e
-- números separados por espaço) e a torna obrigatória. Daqui em diante o
-- app grava o valor ao criar ou renomear (parseShelfInput).
ALTER TABLE "Shelf" ADD COLUMN "nameKey" TEXT;

UPDATE "Shelf"
SET "nameKey" = btrim(regexp_replace(
  lower(translate("name",
    'ÁÀÂÃÄÅáàâãäåÉÈÊËéèêëÍÌÎÏíìîïÓÒÔÕÖóòôõöÚÙÛÜúùûüÇçÑñÝýÿ',
    'AAAAAAaaaaaaEEEEeeeeIIIIiiiiOOOOOoooooUUUUuuuuCcNnYyy')),
  '[^a-z0-9]+', ' ', 'g'));

ALTER TABLE "Shelf" ALTER COLUMN "nameKey" SET NOT NULL;

-- CreateIndex
CREATE INDEX "Shelf_nameKey_idx" ON "Shelf"("nameKey");
