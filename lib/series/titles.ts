import { formatVolumeNumber, MAX_VOLUMES_PER_BATCH, parseVolumeNumber } from "./rules";

/*
 * Título de cada volume no cadastro em lote (compartilhado): o padrão
 * montado com peças ("{série}, vol. {n}") e o nome próprio de cada volume.
 */

export const DEFAULT_TITLE_PATTERN = "{série}, vol. {n}";
export const TITLE_PATTERN_MAX = 160;
/* Peça do padrão com o nome próprio de cada volume, escrito no cadastro em lote. */
export const WORK_NAME_TOKEN = "{obra}";
export const VOLUME_NAME_MAX = 200;

export function patternUsesWorkName(pattern: string) {
  return pattern.includes(WORK_NAME_TOKEN);
}

/* Nome próprio de um volume ("A Queda"), sem chaves: "{n}" no nome não vira o número. */
export function parseVolumeName(value: unknown): string {
  if (typeof value !== "string") return "";

  return value.replace(/[{}]/g, "").trim().replace(/\s+/g, " ").slice(0, VOLUME_NAME_MAX);
}

/*
 * Nomes por volume vindos do cadastro em lote (JSON {"3": "A Queda"});
 * os vazios ficam de fora.
 */
export function parseVolumeNames(value: unknown): Map<number, string> {
  const names = new Map<number, string>();

  try {
    const raw: unknown = JSON.parse(String(value ?? "{}"));

    if (raw && typeof raw === "object") {
      for (const [key, text] of Object.entries(raw).slice(0, MAX_VOLUMES_PER_BATCH)) {
        const volume = parseVolumeNumber(key);
        const name = parseVolumeName(text);

        if (volume !== null && name) names.set(volume, name);
      }
    }
  } catch {
    /* JSON inválido: os volumes ficam sem nome próprio. */
  }

  return names;
}

/*
 * Nomes que valem no cadastro (número → nome): só com a peça no padrão e
 * só os dos volumes escolhidos, sem os vazios.
 */
export function namesForVolumes(pattern: string, names: Record<string, string>, volumes: number[]) {
  if (!patternUsesWorkName(pattern)) return {};

  return Object.fromEntries(
    volumes.flatMap((volume) => {
      const name = names[String(volume)]?.trim();
      return name ? [[String(volume), name]] : [];
    }),
  ) as Record<string, string>;
}

const SEPARATORS = /[,:;–—-]/;

/*
 * Tira a peça do nome da obra do padrão (volume sem nome) com a
 * pontuação que ficaria solta: "{série}: {obra}" → "{série}";
 * "{obra} ({série} #{n})" → "{série} #{n}"; entre duas pontuações, fica
 * uma ("{série} - {obra} - {n}" → "{série} - {n}"). Mexe só no padrão,
 * antes de pôr o nome da série: um nome como ".hack" fica intacto.
 */
function withoutWorkPiece(pattern: string) {
  const cleaned = pattern
    .replace(/(\s*[,:;–—-]?\s*)\{obra\}(\s*[,:;–—-]?\s*)/g, (_, before: string, after: string) =>
      SEPARATORS.test(before) && SEPARATORS.test(after) ? ` ${before.trim()} ` : " ",
    )
    .replace(/\(\s*\)|\[\s*\]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^[,:;–—-]\s*|\s*[,:;–—-]$/g, "");

  /* "({série} #{n})" sozinho perde os parênteses, que só separavam do nome. */
  const wrapped = cleaned.match(/^\((.*)\)$/) ?? cleaned.match(/^\[(.*)\]$/);

  return (wrapped ? wrapped[1] : cleaned).trim();
}

/* Título de um volume pelo padrão: "{série}, vol. {n}" → "Mar de Cinzas, vol. 3". */
export function volumeTitle(pattern: string, seriesName: string, volume: number, workName = "") {
  const name = parseVolumeName(workName);
  const base = pattern.trim() || DEFAULT_TITLE_PATTERN;
  const shaped = name || !patternUsesWorkName(base) ? base : withoutWorkPiece(base);

  const title = shaped
    .replaceAll("{série}", seriesName)
    .replaceAll("{serie}", seriesName)
    .replaceAll("{n}", formatVolumeNumber(volume))
    /* Por último: o nome da obra é texto da pessoa e não deve ser lido como peça. */
    .replaceAll(WORK_NAME_TOKEN, name)
    .trim();

  return title || seriesName;
}

/*
 * Troca o nome da série no título de um volume ao renomear a série: a
 * primeira vez que aparece como palavra inteira, em qualquer lugar do
 * título ("A Queda (Mar de Cinzas #1)"), sem pegar pedaço de palavra
 * ("It" não muda "Italiano"). Sem o nome, o título fica como está.
 */
export function renameSeriesInTitle(title: string, oldName: string, newName: string) {
  if (!oldName) return title;

  const lowerTitle = title.toLocaleLowerCase("pt-BR");
  const lowerName = oldName.toLocaleLowerCase("pt-BR");
  const isWordChar = (char: string | undefined) => char !== undefined && /[\p{L}\p{N}]/u.test(char);

  for (let index = lowerTitle.indexOf(lowerName); index >= 0; index = lowerTitle.indexOf(lowerName, index + 1)) {
    const end = index + oldName.length;

    if (!isWordChar(title[index - 1]) && !isWordChar(title[end])) {
      return title.slice(0, index) + newName + title.slice(end);
    }
  }

  return title;
}
