import "./env";

import { serve } from "@hono/node-server";

import { createApp } from "./app";
import { env } from "./env";

const app = createApp();

const server = serve({ fetch: app.fetch, port: env.port }, (info) => {
  console.log(`API do Rainbound em http://localhost:${info.port} (OpenAPI: /v1/openapi.json)`);
});

/* Docker/VPS: encerra com calma (termina as respostas em andamento). */
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
  });
}
