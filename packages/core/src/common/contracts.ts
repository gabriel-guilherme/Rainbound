import { z } from "zod";

/*
 * Peças dos contratos da API usadas por todos: o corpo dos erros, ids na
 * URL, datas e campos de formulário. Os schemas de cada assunto validam a
 * entrada na API e a resposta no site e no app, e geram a documentação
 * OpenAPI (`.meta({ id })` vira um componente nomeado).
 */

/* Formato de todo erro da API. `issues` só em erro de validação. */
export const ApiErrorSchema = z
  .object({
    error: z.object({
      code: z.string().meta({ example: "NOT_FOUND" }),
      message: z.string().meta({ example: "Livro não encontrado." }),
      issues: z.array(z.object({ path: z.string(), message: z.string() })).optional(),
    }),
  })
  .meta({ id: "ApiError" });

export type ApiErrorBody = z.infer<typeof ApiErrorSchema>;

/* Códigos que o cliente pode tratar à parte. */
export const API_ERROR_CODES = [
  "VALIDATION",
  "UNAUTHENTICATED",
  "NOT_APPROVED",
  "FORBIDDEN",
  "NOT_FOUND",
  "CONFLICT",
  "STORAGE_LIMIT",
  "RATE_LIMITED",
  /* App abaixo da versão mínima (APP_MIN_VERSION): pedir para atualizar. */
  "APP_OUTDATED",
  "INTERNAL",
] as const;

export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

export const IdParamSchema = z.object({
  id: z.coerce
    .number()
    .int()
    .positive()
    .meta({ param: { name: "id", in: "path" }, example: 42 }),
});

/*
 * Data em JSON: a API manda texto ISO 8601 e o cliente recebe Date de novo
 * (a mesma forma do Prisma, para os componentes não mudarem).
 */
export const dateSchema = z.coerce.date();

/* Séries da estante (/v1/series) e prateleiras (/v1/shelves). */

export const FormFieldsSchema = z
  .record(z.string(), z.any())
  .meta({ id: "FormFields", description: "Campos do formulário do site (multipart), conferidos pelo core" });
