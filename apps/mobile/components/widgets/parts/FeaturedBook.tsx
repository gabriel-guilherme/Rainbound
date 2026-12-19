import type { ReactNode } from "react";
import { Text, View } from "react-native";

import type { SpineBook } from "@rainbound/core/books/spine";

import { creatorsLabel } from "@/lib/widgets/bookItem";

import BookPress from "./BookPress";
import Cover from "@/components/books/Cover";
import FeaturedHeading from "./FeaturedHeading";

/*
 * Livro em destaque com capa grande (versão capa lado a lado dos widgets
 * de livros): a chamada, o título, o autor e o que vier embaixo.
 */
export default function FeaturedBook({
  book,
  eyebrow,
  muted = false,
  children,
}: {
  book: SpineBook;
  /* Chamada acima do título (ex.: "Que tal este?"). */
  eyebrow: string;
  muted?: boolean;
  children?: ReactNode;
}) {
  return (
    <View className="flex-row gap-4">
      <BookPress book={book} label={`${eyebrow}: ${book.title}`} style={{ boxShadow: "0 5px 0 rgba(0,0,0,0.45)" }}>
        <Cover uri={book.coverUrl} width={88} muted={muted} />
      </BookPress>

      <View className="min-w-0 flex-1 gap-1.5">
        <FeaturedHeading eyebrow={eyebrow} title={book.title} subtitle={creatorsLabel(book.creator)} />
        {children}
      </View>
    </View>
  );
}
