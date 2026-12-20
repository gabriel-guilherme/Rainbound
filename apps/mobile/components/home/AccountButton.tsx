import { router } from "expo-router";
import { Pressable } from "react-native";

import Avatar from "@/components/common/Avatar";
import { useAccount } from "@/lib/home/queries";

/* O avatar no topo do Início: leva à aba Conta. */
export default function AccountButton({ size = 34 }: { size?: number }) {
  const { data } = useAccount();

  if (!data) return null;

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Conta de ${data.name}`} onPress={() => router.push("/conta")} className="h-11 w-11 items-center justify-center">
      <Avatar avatar={data.avatar} size={size} />
    </Pressable>
  );
}
