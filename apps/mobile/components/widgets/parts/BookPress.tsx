import type { ReactNode } from "react";
import { Pressable, type StyleProp, type ViewStyle } from "react-native";

import type { SpineBook } from "@rainbound/core/books/spine";

import { useWidget } from "../widgetContext";

/*
 * Um livro dentro de um widget: tocar abre o resumo dele; segurar abre as
 * ações do widget (o mesmo que segurar o cartão).
 */
export default function BookPress({
  book,
  label,
  className,
  style,
  foreign = false,
  children,
}: {
  book: SpineBook;
  /* Livro de outra pessoa: o resumo não leva à página dele. */
  foreign?: boolean;
  /* Nome para leitores de tela (padrão: o título). */
  label?: string;
  className?: string;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const { openBook, openActions } = useWidget();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label ?? book.title}
      onPress={() => openBook(book, !foreign)}
      onLongPress={openActions}
      delayLongPress={350}
      className={className}
      style={style}
    >
      {children}
    </Pressable>
  );
}
