import { Image } from "expo-image";
import type { ReactNode } from "react";
import { Text, View } from "react-native";

import { getSpineLookForBook, type SpineBook } from "@rainbound/core/books/spine";

import { resolveColor } from "@/lib/colors";

/*
 * A capa de um livro, na proporção de capa (7:10): widgets, seções, a
 * estante em capas e a gaveta do livro. Sem imagem, com o livro (`book`),
 * a capa provisória da estante: a cor da lombada com o título; sem ele, o
 * fundo escuro (a capa padrão do site é um arquivo dele). `children` vai
 * por cima (selos de status, marca da seleção).
 */
export default function Cover({
  uri,
  width,
  muted = false,
  book,
  children,
}: {
  uri: string | null;
  width: number;
  muted?: boolean;
  book?: SpineBook;
  children?: ReactNode;
}) {
  const height = Math.round((width * 10) / 7);
  const look = book && !uri ? getSpineLookForBook(book) : null;

  return (
    <View
      className={`justify-end ${look ? "" : "bg-darkest"}`}
      style={{ width, height, opacity: muted ? 0.6 : 1, padding: width > 60 ? 8 : 4, backgroundColor: look ? resolveColor(look.background) : undefined }}
    >
      {uri ? (
        <Image source={uri} contentFit="cover" transition={150} style={{ position: "absolute", inset: 0 }} accessibilityIgnoresInvertColors />
      ) : (
        look &&
        book && (
          <Text numberOfLines={3} className="font-display uppercase leading-none" style={{ color: resolveColor(look.foreground), fontSize: width > 100 ? 18 : width > 60 ? 14 : 9 }}>
            {book.title}
          </Text>
        )
      )}
      {children}
    </View>
  );
}
