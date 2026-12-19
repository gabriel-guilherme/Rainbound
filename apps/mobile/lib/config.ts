import Constants from "expo-constants";

const PRODUCTION_API_URL = "https://api.rainbound.cloud";
const DEV_API_PORT = 4000;

/*
 * Endereço da API: EXPO_PUBLIC_API_URL; sem ele, no desenvolvimento, o
 * computador que roda o Expo (o mesmo IP que o celular usa para baixar o app);
 * no app publicado, a produção.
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

/* Endereço do site, para o que o app ainda manda para lá. EXPO_PUBLIC_SITE_URL troca. */
export const SITE_URL = (process.env.EXPO_PUBLIC_SITE_URL ?? "https://rainbound.vercel.app").replace(/\/$/, "");

/* Versão do app (a "version" do app.json), mandada à API em cada pedido (core/common/appVersion.ts). */
export const APP_VERSION = Constants.expoConfig?.version ?? null;

/* Página do app na loja, para a tela de atualizar. EXPO_PUBLIC_STORE_URL; sem ela, a tela não mostra o botão. */
export const STORE_URL = process.env.EXPO_PUBLIC_STORE_URL?.trim() || null;
