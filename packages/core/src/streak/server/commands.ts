import { RuleError } from "../../common/errors";
import { isValidTimeZone, MAX_DAILY_GOAL_MIN, MIN_DAILY_GOAL_MIN } from "../rules";
import { getStreakSummary, parseReadingTimeEntries, recordReadingTime, rememberTimeZone, setDailyGoal } from "./streak";

/*
 * Casos de uso da sequência de leitura: meta diária e o tempo lido que o
 * leitor e a Sessão enviam a cada minuto (e ao fechar a aba).
 */

/* Meta diária (painel do leitor e widget da home): devolve a sequência atualizada. */
export async function updateDailyGoal(userId: string, minutes: number, timeZone: string) {
  if (!Number.isInteger(minutes) || minutes < MIN_DAILY_GOAL_MIN || minutes > MAX_DAILY_GOAL_MIN) {
    return { error: `Use de ${MIN_DAILY_GOAL_MIN} a ${MAX_DAILY_GOAL_MIN} minutos.` };
  }

  await setDailyGoal(userId, minutes, timeZone);

  return { summary: await getStreakSummary(userId, timeZone) };
}

/* Tempo lido por dia (no fuso do aparelho): grava, lembra o fuso e devolve a sequência. */
export async function recordReadingTimeEntries(userId: string, timeZone: unknown, entries: unknown) {
  if (!isValidTimeZone(timeZone)) throw new RuleError("Fuso inválido.");

  const parsed = parseReadingTimeEntries(entries, timeZone);

  if (!parsed) throw new RuleError("Tempo de leitura inválido.");

  await Promise.all([recordReadingTime(userId, parsed), rememberTimeZone(userId, timeZone)]);

  return getStreakSummary(userId, timeZone);
}
