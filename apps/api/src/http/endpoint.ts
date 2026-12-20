import { createRoute, type OpenAPIHono } from "@hono/zod-openapi";
import type { Context, MiddlewareHandler } from "hono";
import { z } from "zod";

import type { Me } from "@rainbound/core/auth/contracts";
import { ApiErrorSchema } from "@rainbound/core/common/contracts";

import { optionalAnyUser, optionalUser, requireAdmin, requireApprovedUser, requireUser } from "./session";
import { env } from "../env";
import type { AppEnv } from "./types";

/*
 * Declaração de um endpoint em poucas linhas: acesso, entrada (validada pelo
 * schema do contrato), resposta e o handler, que só chama o core. Gera a
 * rota do Hono com a documentação OpenAPI.
 *
 * Acesso:
 * - public: qualquer um (sem sessão).
 * - viewer: qualquer um; `user` é a pessoa se a conta estiver aprovada, senão null
 *   (o Explorar, aberto a visitantes).
 * - optional: qualquer um; `user` é a pessoa da sessão, de qualquer status.
 * - user: com sessão, qualquer status.
 * - approved: conta aprovada (o padrão).
 * - admin: conta aprovada e admin.
 */

type Access = "public" | "viewer" | "optional" | "user" | "approved" | "admin";

type AnySchema = z.ZodType;
type Out<S> = S extends AnySchema ? z.output<S> : undefined;

type UserFor<A extends Access> = A extends "public" | "viewer" | "optional" ? Me | null : Me;

type HandlerArgs<A extends Access, P, Q, B> = {
  user: UserFor<A>;
  params: Out<P>;
  query: Out<Q>;
  body: Out<B>;
  /* Multipart: o FormData inteiro (arquivos e campos repetidos), além do `body` validado. */
  formData: FormData | null;
  c: Context<AppEnv>;
};

/* Com schema de resposta, o handler precisa devolver algo que caiba nele (conferido na compilação). */
type Returned<R> = R extends AnySchema ? z.input<R> : unknown;

type EndpointDef<A extends Access, P, Q, B, R> = {
  method: "get" | "post" | "patch" | "put" | "delete";
  path: string;
  tags: string[];
  summary: string;
  description?: string;
  access?: A;
  params?: P;
  query?: Q;
  body?: B;
  multipart?: boolean;
  response?: R;
  status?: 200 | 201;
  handler: (args: HandlerArgs<A, P, Q, B>) => Promise<Returned<R>> | Returned<R>;
};

const ACCESS_MIDDLEWARE: Record<Access, MiddlewareHandler<AppEnv> | null> = {
  public: null,
  viewer: optionalUser,
  optional: optionalAnyUser,
  user: requireUser,
  approved: requireApprovedUser,
  admin: requireAdmin,
};

const isOpen = (access: Access) => access === "public" || access === "viewer" || access === "optional";

const errorJson = (description: string) => ({
  content: { "application/json": { schema: ApiErrorSchema } },
  description,
});

const OkSchema = z.object({ ok: z.literal(true) }).meta({ id: "Ok" });

/*
 * JSON da resposta. Contagens do SQL cru chegam como bigint (vira número);
 * Map e Set não têm JSON e virariam {} em silêncio: é erro de quem montou.
 */
function toJson(data: unknown) {
  return JSON.stringify(data, (_key, value) => {
    if (typeof value === "bigint") return Number(value);
    if (value instanceof Map || value instanceof Set) {
      throw new Error("Resposta da API com Map/Set: converta para objeto ou lista no core.");
    }

    return value;
  });
}

/*
 * Em desenvolvimento, confere a resposta com o schema documentado (depois
 * de passar pelo JSON, como o cliente recebe). Diferença só vai para o log:
 * é sinal de que o schema ou o core mudou sem o outro.
 */
function checkResponse(schema: AnySchema, body: unknown, route: string) {
  const parsed = schema.safeParse(JSON.parse(toJson(body)));

  if (!parsed.success) {
    console.warn(
      `[api] Resposta de ${route} fora do schema:`,
      parsed.error.issues.slice(0, 5).map((issue) => `${issue.path.join(".") || "(raiz)"}: ${issue.message}`),
    );
  }
}

export function sendJson(c: Context, data: unknown, status: 200 | 201 = 200) {
  return c.body(toJson(data), status, { "content-type": "application/json; charset=utf-8" });
}

export function endpoint<
  A extends Access = "approved",
  P = undefined,
  Q = undefined,
  B = undefined,
  R extends AnySchema | undefined = undefined,
>(router: OpenAPIHono<AppEnv>, def: EndpointDef<A, P, Q, B, R>) {
  const access: Access = def.access ?? "approved";
  const middleware = ACCESS_MIDDLEWARE[access];
  const status = def.status ?? 200;
  const bodyType = def.multipart ? "multipart/form-data" : "application/json";

  const route = createRoute({
    method: def.method,
    path: def.path,
    tags: def.tags,
    summary: def.summary,
    description: def.description,
    ...(isOpen(access) ? {} : { security: [{ cookieAuth: [] }, { bearerAuth: [] }] }),
    ...(middleware ? { middleware: [middleware] } : {}),
    request: {
      ...(def.params ? { params: def.params as never } : {}),
      ...(def.query ? { query: def.query as never } : {}),
      ...(def.body ? { body: { content: { [bodyType]: { schema: def.body as never } }, required: true } } : {}),
    },
    responses: {
      [status]: {
        content: { "application/json": { schema: def.response ?? OkSchema } },
        description:
          def.response instanceof z.ZodUnknown
            ? "Sucesso. Formato próprio da tela do site, ainda sem schema: o tipo é o retorno da função do core."
            : "Sucesso",
      },
      400: errorJson("Dados inválidos ou recusados pela regra"),
      ...(isOpen(access)
        ? {}
        : { 401: errorJson("Sem sessão"), 403: errorJson("Sem permissão") }),
      ...(def.params ? { 404: errorJson("Não encontrado (ou não é seu)") } : {}),
    },
  });

  router.openapi(route, (async (c: Context<AppEnv>) => {
    const valid = (target: string) => (c.req.valid as unknown as (target: string) => unknown).call(c.req, target);
    const formData = def.multipart ? await c.req.formData() : null;
    const result = await def.handler({
      user: (c.get("user") ?? null) as UserFor<A>,
      params: (def.params ? valid("param") : undefined) as Out<P>,
      query: (def.query ? valid("query") : undefined) as Out<Q>,
      body: (def.body ? valid(def.multipart ? "form" : "json") : undefined) as Out<B>,
      formData,
      c,
    });

    const body = result === undefined ? { ok: true } : result;

    if (!env.isProduction && def.response) checkResponse(def.response, body, `${def.method.toUpperCase()} ${def.path}`);

    return sendJson(c, body, status);
  }) as never);
}
