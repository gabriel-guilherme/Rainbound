import { Directory, File, Paths } from "expo-file-system";
import { useEffect, useRef, useState, type ComponentRef } from "react";
import { ActivityIndicator, Linking, View } from "react-native";
import { WebView, type WebViewMessageEvent } from "react-native-webview";
import type { ShouldStartLoadRequest } from "react-native-webview/lib/WebViewTypes";

import { locationsCacheKey } from "@rainbound/core/reading/epub/locations";

import { READER_COLORS } from "@/lib/reader/themes";
import type { ReaderEngineProps } from "@/lib/reader/types";
import { EPUB_HTML, PDF_HTML } from "@/lib/reader/web/generated";
import type { HostMessage, WebDisplay, WebEngineKind, WebMessage } from "@/lib/reader/webBridge";

/* Pedaço do arquivo mandado de cada vez quando a página não consegue ler direto (antes do base64). */
const CHUNK_BYTES = 256 * 1024;

const PAGES_DIRECTORY = new Directory(Paths.cache, "reader-web");
const LOCATIONS_DIRECTORY = new Directory(Paths.cache, "epub-locations");

function ensure(directory: Directory) {
  if (!directory.exists) directory.create({ intermediates: true, idempotent: true });
}

/* A página do motor gravada no cache, ao lado dos livros: a WebView lê os dois pela mesma pasta. */
function writePage(kind: WebEngineKind) {
  ensure(PAGES_DIRECTORY);

  const file = new File(PAGES_DIRECTORY, `${kind}.html`);

  file.writeSync(kind === "epub" ? EPUB_HTML : PDF_HTML);

  return file.uri;
}

function locationsFile(key: string) {
  ensure(LOCATIONS_DIRECTORY);

  return new File(LOCATIONS_DIRECTORY, `${key.replace(/[^a-zA-Z0-9-]+/g, "_")}.txt`);
}

function toBase64(bytes: Uint8Array) {
  let binary = "";

  for (let index = 0; index < bytes.length; index += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  }

  return btoa(binary);
}

/*
 * EPUB e PDF numa WebView (a página e o motor ficam em reader-web/, montados
 * por scripts/build-reader-web.mjs). Este lado só conversa: manda o arquivo,
 * a posição salva e as configurações, repassa os comandos do leitor e recebe
 * a página atual, o progresso e o sumário. Links para fora do livro abrem no
 * navegador do sistema.
 */
export default function WebEngine({
  kind,
  book,
  fileUri,
  locator,
  onReady,
  onPageChange,
  onProgressChange,
  onContentsChange,
  onTap,
  onActivity,
  onError,
  onAutoScrollStop,
  zoom,
  theme,
  epub,
  pages,
  strip,
  direction,
  autoScroll,
}: ReaderEngineProps & { kind: WebEngineKind }) {
  const webRef = useRef<ComponentRef<typeof WebView>>(null);
  const [pageUri] = useState(() => writePage(kind));
  const [ready, setReady] = useState(false);
  const loadedRef = useRef(false);
  const colors = READER_COLORS[theme];

  const display: WebDisplay = {
    theme,
    colors: { background: colors.page, text: colors.text, link: colors.danger },
    zoom,
    epub,
    pages,
    direction,
    strip,
    autoScroll,
  };

  const displayRef = useRef(display);
  const startRef = useRef({ locator, book, fileUri });
  const callbacksRef = useRef({ onReady, onPageChange, onProgressChange, onContentsChange, onTap, onActivity, onError, onAutoScrollStop });

  useEffect(() => {
    displayRef.current = display;
    callbacksRef.current = { onReady, onPageChange, onProgressChange, onContentsChange, onTap, onActivity, onError, onAutoScrollStop };
  });

  function send(message: HostMessage) {
    webRef.current?.injectJavaScript(`window.__rainbound && window.__rainbound.receive(${JSON.stringify(message)}); true;`);
  }

  const displayKey = JSON.stringify(display);

  /* Configurações mudaram: a página aplica (repagina mantendo o trecho). */
  useEffect(() => {
    if (loadedRef.current) send({ type: "display", display: displayRef.current });
  }, [displayKey]);

  function init() {
    if (loadedRef.current) return;

    loadedRef.current = true;

    const { locator, book, fileUri } = startRef.current;
    const key = locationsCacheKey(book.id, book.filePath ?? String(book.id));
    const cached = kind === "epub" ? locationsFile(key) : null;

    send({
      type: "init",
      engine: kind,
      fileUrl: fileUri,
      locator,
      locationsKey: key,
      locations: cached?.exists ? cached.textSync() : null,
      display: displayRef.current,
    });
  }

  async function sendFile() {
    const handle = new File(startRef.current.fileUri).open();

    try {
      const size = handle.size ?? 0;

      for (let offset = 0; offset < size; offset += CHUNK_BYTES) {
        const bytes = await handle.readBytes(CHUNK_BYTES);

        send({ type: "fileChunk", data: toBase64(bytes), done: offset + CHUNK_BYTES >= size });
      }
    } finally {
      handle.close();
    }
  }

  function handleMessage(event: WebViewMessageEvent) {
    let message: WebMessage;

    try {
      message = JSON.parse(event.nativeEvent.data) as WebMessage;
    } catch {
      return;
    }

    const callbacks = callbacksRef.current;

    switch (message.type) {
      case "ready":
        setReady(true);
        callbacks.onReady({
          previous: () => send({ type: "previous" }),
          next: () => send({ type: "next" }),
          goToPage: kind === "pdf" ? (page) => send({ type: "goToPage", page }) : undefined,
          goToChapter: kind === "epub" ? (href) => send({ type: "goToChapter", href }) : undefined,
          goToLocator: (target) => send({ type: "goToLocator", locator: target }),
        });
        break;
      case "page":
        callbacks.onPageChange(message.info);
        break;
      case "progress":
        /* Se a página precisar recarregar, reabre daqui. */
        startRef.current.locator = message.progress.locator;
        callbacks.onProgressChange(message.progress);
        callbacks.onActivity();
        break;
      case "contents":
        callbacks.onContentsChange?.(message.chapters);
        break;
      case "tap":
        callbacks.onTap();
        break;
      case "activity":
        callbacks.onActivity();
        break;
      case "error":
        callbacks.onError(message.message);
        break;
      case "needFile":
        sendFile().catch(() => callbacks.onError("Não foi possível ler o arquivo baixado."));
        break;
      case "locations":
        try {
          locationsFile(message.key).writeSync(message.value);
        } catch {
          /* Sem cache: gera de novo na próxima vez. */
        }
        break;
      case "autoScrollStop":
        callbacks.onAutoScrollStop?.();
        break;
      case "log":
        console.warn(`[leitor ${kind}]`, message.message);
        break;
    }
  }

  return (
    <View className="flex-1" style={{ backgroundColor: colors.page }}>
      <WebView
        ref={webRef}
        source={{ uri: pageUri }}
        originWhitelist={["*"]}
        allowFileAccess
        allowFileAccessFromFileURLs
        allowingReadAccessToURL={Paths.cache.uri}
        javaScriptEnabled
        scrollEnabled={kind === "pdf"}
        bounces={false}
        overScrollMode="never"
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
        textInteractionEnabled
        style={{ flex: 1, backgroundColor: colors.page, opacity: ready ? 1 : 0 }}
        onLoadEnd={init}
        onMessage={handleMessage}
        onShouldStartLoadWithRequest={(request: ShouldStartLoadRequest) => {
          /* A própria página e os quadros do livro (blob/about) carregam; links para fora vão para o navegador. */
          if (!request.isTopFrame || request.url === pageUri || request.url.startsWith("about:")) return true;
          if (/^https?:/i.test(request.url)) void Linking.openURL(request.url);

          return false;
        }}
        onContentProcessDidTerminate={() => {
          /* O iOS derrubou a página (memória): recarrega e reabre onde estava. */
          loadedRef.current = false;
          setReady(false);
          webRef.current?.reload();
        }}
      />

      {!ready && (
        <View className="absolute inset-0 items-center justify-center" style={{ backgroundColor: colors.page }}>
          <ActivityIndicator color={colors.text} />
        </View>
      )}
    </View>
  );
}
