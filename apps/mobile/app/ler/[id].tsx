import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Linking, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { readUrlLabel } from "@rainbound/core/books/readUrl";
import { parseUserPreferences } from "@rainbound/core/preferences/rules";

import Button from "@/components/common/Button";
import Reader from "@/components/reader/Reader";
import { ApiError } from "@/lib/api";
import { getBookFile, type DownloadProgress } from "@/lib/reader/bookFile";
import { useReaderView } from "@/lib/reader/queries";
import { SCREEN_STATUS_BAR } from "@/lib/statusBar";
import { setSummary } from "@/lib/streak/store";
import palette from "@/theme/palette";

/* Formatos que o leitor do app abre (CBR só no site: o Hermes não tem WebAssembly para descompactar RAR). */
const SUPPORTED = new Set(["EPUB", "PDF", "CBZ"]);

function formatMegabytes(bytes: number) {
  return `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} MB`;
}

/*
 * Tela do leitor: pede à API o livro, a posição salva e a URL do arquivo,
 * baixa o arquivo para o aparelho (ou usa o já baixado) e abre o leitor.
 * Livro sem arquivo, ou em CBR, mostra o porquê e o que dá para fazer.
 */
export default function ReadScreen() {
  const { id: rawId } = useLocalSearchParams<{ id: string }>();
  const id = Number(rawId);
  const view = useReaderView(id);
  const [file, setFile] = useState<{ uri: string } | null>(null);
  const [download, setDownload] = useState<DownloadProgress | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const data = view.data;
  const book = data?.book;
  const supported = Boolean(book?.format && book.filePath && SUPPORTED.has(book.format));
  const preferences = useMemo(() => (data ? parseUserPreferences(data.preferences).reader : null), [data]);

  useEffect(() => {
    if (data) setSummary(data.streak);
  }, [data]);

  useEffect(() => {
    if (!data || !book || !supported) return;

    const controller = new AbortController();

    getBookFile({ id: book.id, filePath: book.filePath }, data.url, setDownload, controller.signal)
      .then((downloaded) => setFile({ uri: downloaded.uri }))
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          console.warn("[leitor] download:", error);
          setFileError("Não foi possível baixar o arquivo. Verifique a conexão.");
        }
      });

    return () => controller.abort();
  }, [data, book, supported, attempt]);

  if (view.isError) {
    const missing = view.error instanceof ApiError && view.error.status === 404;

    return (
      <Message title={missing ? "Livro não encontrado" : "Não foi possível abrir"} detail={missing ? undefined : "Verifique a conexão e tente de novo."}>
        {!missing && <Button label="Tentar de novo" onPress={() => void view.refetch()} />}
        <Button label="Voltar" variant="ghost" onPress={() => router.back()} />
      </Message>
    );
  }

  if (!data || !book) return <Loading label="Abrindo o livro..." />;

  if (!supported) {
    const isCbr = book.format === "CBR";

    return (
      <Message
        title={isCbr ? "CBR só no site" : "Livro sem arquivo"}
        detail={isCbr ? "O app ainda não abre CBR. Leia no site ou envie o arquivo em CBZ." : book.readUrl ? "Este livro é lido em outro lugar." : "Envie o arquivo pelo site para ler aqui."}
      >
        {book.readUrl && <Button label={`Ler em ${readUrlLabel(book.readUrl)}`} onPress={() => void Linking.openURL(book.readUrl!)} />}
        <Button label="Página do livro" variant="ghost" onPress={() => router.replace(`/livro/${book.id}`)} />
      </Message>
    );
  }

  if (fileError) {
    return (
      <Message title="Não foi possível baixar" detail={fileError}>
        <Button
          label="Tentar de novo"
          onPress={() => {
            setFileError(null);
            setDownload(null);
            setAttempt((value) => value + 1);
            /* A URL assinada vale 1 hora: pede outra. */
            void view.refetch();
          }}
        />
        <Button label="Voltar" variant="ghost" onPress={() => router.back()} />
      </Message>
    );
  }

  if (!file) {
    const label = download && download.total > 0 ? `Baixando ${Math.round((download.written / download.total) * 100)}% de ${formatMegabytes(download.total)}` : "Baixando o livro...";

    return <Loading label={label} />;
  }

  return (
    <>
      {/*
        Sem o arrastar da borda para voltar: no leitor, arrastar vira a página.
        Sem a barra do celular (hora e bateria; o rodapé tem o relógio), só no
        app próprio do iPhone: o Expo Go não deixa (lib/statusBar.ts).
      */}
      <Stack.Screen options={{ gestureEnabled: false, animation: "fade", statusBarHidden: SCREEN_STATUS_BAR, statusBarAnimation: "fade" }} />
      <Reader
        book={{ id: book.id, filePath: book.filePath }}
        fileUri={file.uri}
        title={book.title}
        format={book.format!}
        type={book.type}
        savedProgress={book.progress?.locator ? { currentPosition: book.progress.currentPosition, totalPositions: book.progress.totalPositions ?? 0, percentage: book.progress.percentage, locator: book.progress.locator } : null}
        bookmarks={book.bookmarks}
        preferences={preferences}
        nextVolume={data.nextVolume}
      />
    </>
  );
}

function Loading({ label }: { label: string }) {
  return (
    <View className="flex-1 items-center justify-center gap-4 bg-darkest">
      <ActivityIndicator color={palette.contrast} />
      <Text className="font-sans text-sm text-contrast/70">{label}</Text>
    </View>
  );
}

function Message({ title, detail, children }: { title: string; detail?: string; children: React.ReactNode }) {
  return (
    <SafeAreaView className="flex-1 items-center justify-center gap-4 bg-page px-6">
      <Text className="text-center font-display text-2xl uppercase text-contrast">{title}</Text>
      {detail && <Text className="text-center font-sans text-base text-contrast/75">{detail}</Text>}
      <View className="w-full gap-3">{children}</View>
    </SafeAreaView>
  );
}
