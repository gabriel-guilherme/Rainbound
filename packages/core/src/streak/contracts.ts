import { z } from "zod";

/*
 * Contratos da API da sequência: resumo, dias, meta e tempo de leitura.
 */

export const StreakDaySchema = z
  .object({ date: z.string(), seconds: z.number(), met: z.boolean() })
  .meta({ id: "StreakDay" });

export const StreakSummarySchema = z
  .object({
    today: z.string().meta({ description: "AAAA-MM-DD no fuso usado" }),
    todaySeconds: z.number(),
    goalMinutes: z.number(),
    metToday: z.boolean(),
    current: z.number().int(),
    best: z.number().int(),
    week: z.array(StreakDaySchema),
    generatedAt: z.number(),
  })
  .meta({ id: "StreakSummary" });

export const DailyGoalSchema = z.object({ minutes: z.number().int() }).meta({ id: "DailyGoal" });

export const ReadingTimeSchema = z
  .object({ timeZone: z.string(), entries: z.array(z.unknown()) })
  .meta({ id: "ReadingTime" });
