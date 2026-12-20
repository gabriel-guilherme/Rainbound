import { Redirect } from "expo-router";

import LoadingScreen from "@/components/common/LoadingScreen";
import { useMe } from "@/lib/session";

/* Entrada: leva para as abas, para a espera (conta não aprovada) ou para o login. */
export default function Index() {
  const { data: me, isPending } = useMe();

  if (isPending) return <LoadingScreen />;
  if (!me) return <Redirect href="/login" />;
  if (me.status !== "APPROVED") return <Redirect href="/aguardando" />;

  return <Redirect href="/(app)" />;
}
