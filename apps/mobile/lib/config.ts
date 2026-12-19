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
