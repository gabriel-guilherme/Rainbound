import { Switch, Text, View } from "react-native";

import { typeLabel } from "@rainbound/core/books/labels";

import palette from "@/theme/palette";

const dateFormat = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", year: "numeric" });

function formatDate(value: string | Date | null | undefined) {
  return value ? dateFormat.format(new Date(value)) : "—";
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row justify-between gap-4 border-b border-contrast/10 py-3">
      <Text className="font-sans text-sm text-contrast/75">{label}</Text>
      <Text className="flex-1 text-right font-sans-medium text-sm text-contrast">{value}</Text>
    </View>
  );
}

/*
 * Aba Detalhes: os dados do livro e a privacidade (livro privado: só você
 * vê). Editar os campos continua no site por enquanto.
 */
export default function BookDetails({
  book,
  shelfNames,
  onPrivacy,
}: {
  book: {
    type: keyof typeof typeLabel;
    format: string | null;
    pageCount: number | null;
    createdAt: string | Date;
    startedAt: string | Date | null;
    finishedAt: string | Date | null;
    isPrivate: boolean;
  };
  shelfNames: string[];
  onPrivacy: (isPrivate: boolean) => void;
}) {
  return (
    <View>
      <Row label="Tipo" value={typeLabel[book.type]} />
      <Row label="Formato" value={book.format ?? "Sem arquivo"} />
      <Row label="Páginas" value={book.pageCount ? String(book.pageCount) : "—"} />
      <Row label="Na estante desde" value={formatDate(book.createdAt)} />
      <Row label="Começou" value={formatDate(book.startedAt)} />
      <Row label="Terminou" value={formatDate(book.finishedAt)} />
      <Row label="Prateleiras" value={shelfNames.length > 0 ? shelfNames.join(", ") : "—"} />
      <View className="flex-row items-center justify-between gap-4 py-3">
        <View className="flex-1 gap-0.5">
          <Text className="font-sans-medium text-sm text-contrast">Livro privado</Text>
          <Text className="font-sans text-xs text-contrast/70">Só você vê: fora do perfil, da atividade e do Explorar.</Text>
        </View>
        <Switch
          accessibilityLabel="Livro privado"
          value={book.isPrivate}
          onValueChange={onPrivacy}
          trackColor={{ true: palette.interaction, false: `${palette.contrast}33` }}
          thumbColor={palette.contrast}
        />
      </View>
    </View>
  );
}
