import Constants from "expo-constants";

const PRODUCTION_API_URL = "https://api.rainbound.cloud";
const DEV_API_PORT = 4000;

/*
 * Endereço da API. Com EXPO_PUBLIC_API_URL (apps/mobile/.env), vale ele.
 * Sem ele, no desenvolvimento usa o computador que roda o Expo (o mesmo IP
 * da rede que o celular já usa para baixar o app, na porta da API); no app
 * publicado, a API de produção.
 */
function resolveApiUrl() {
  const configured = process.env.EXPO_PUBLIC_API_URL;

  if (configured) return configured.replace(/\/$/, "");

  if (__DEV__) {
    const host = Constants.expoConfig?.hostUri?.split(":")[0];

    if (host) return `http://${host}:${DEV_API_PORT}`;
  }

  return PRODUCTION_API_URL;
}

export const API_URL = resolveApiUrl();

/*
 * Endereço do site, para o que o app ainda manda para lá (cadastrar
 * livros). EXPO_PUBLIC_SITE_URL troca; sem ele, o site atual.
 */
export const SITE_URL = (process.env.EXPO_PUBLIC_SITE_URL ?? "https://rainbound.vercel.app").replace(/\/$/, "");
