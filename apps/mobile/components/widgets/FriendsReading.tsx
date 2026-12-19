import { router } from "expo-router";
import { ScrollView, Text, View } from "react-native";

import type { loadFriendsReadingData } from "@rainbound/core/widgets/friends";

import Avatar from "@/components/common/Avatar";
import { useWidgetData, type WidgetData } from "@/lib/widgets/data";

import BookPress from "./parts/BookPress";
import Cover from "@/components/books/Cover";
import SpineGroups from "./parts/SpineGroups";
import type { WidgetProps } from "./types";
import WidgetCard from "./WidgetCard";
import WidgetState from "./WidgetState";

type Person = WidgetData<typeof loadFriendsReadingData>["people"][number];

/*
 * "Quem você segue lendo": o que cada pessoa seguida está lendo agora, de
 * quem mexeu por último. Só perfis públicos e livros não privados. Capas
 * ao lado do avatar, ou as lombadas de cada pessoa (`look`). Tocar num
 * livro abre o resumo (só as informações, o livro é da outra pessoa).
 */
export default function FriendsReading({ variant, look }: WidgetProps) {
  const query = useWidgetData<typeof loadFriendsReadingData>("friends", variant, look);

  return (
    <WidgetCard title="Quem você segue lendo" action={{ label: "Pessoas", onPress: () => router.push("/pessoas") }}>
      {!query.data ? (
        <WidgetState query={query} />
      ) : query.data.people.length === 0 ? (
        <Text className="font-sans text-sm text-contrast/70">Ninguém que você segue está lendo algo agora (ou os perfis são privados).</Text>
      ) : look === "spine" ? (
        <SpineGroups
          foreign
          layout={variant === "wide" ? "row" : "stack"}
          groups={query.data.people.map((person) => ({ key: person.id, label: person.name, detail: `@${person.username}`, books: person.books }))}
        />
      ) : variant === "wide" ? (
        <ScrollView horizontal nestedScrollEnabled showsHorizontalScrollIndicator={false} contentContainerClassName="gap-3">
          {query.data.people.map((person) => (
            <PersonCard key={person.id} person={person} wide />
          ))}
        </ScrollView>
      ) : (
        <View className="gap-2">
          {query.data.people.map((person) => (
            <PersonCard key={person.id} person={person} />
          ))}
        </View>
      )}
    </WidgetCard>
  );
}

function PersonCard({ person, wide = false }: { person: Person; wide?: boolean }) {
  return (
    <View className={`gap-2.5 bg-darkest/40 p-3 ${wide ? "w-64" : ""}`}>
      <View accessible className="flex-row items-center gap-2.5">
        <Avatar avatar={person.avatar} size={32} />
        <View className="min-w-0 flex-1">
          <Text numberOfLines={1} className="font-sans-medium text-sm text-contrast">
            {person.name}
          </Text>
          <Text numberOfLines={1} className="font-sans text-xs text-contrast/60">
            @{person.username}
          </Text>
        </View>
      </View>

      <View className="gap-1.5">
        {person.books.map((book) => (
          <BookPress key={book.id} book={book} foreign label={`${book.title}, ${Math.round(book.percentage)}%`} className="flex-row items-center gap-2.5">
            <Cover uri={book.coverUrl} width={28} />
            <View className="min-w-0 flex-1">
              <Text numberOfLines={1} className="font-sans text-sm text-contrast">
                {book.title}
              </Text>
              <View className="mt-1 h-0.5 bg-contrast/15">
                <View className="h-full bg-danger" style={{ width: `${Math.round(book.percentage)}%` }} />
              </View>
            </View>
          </BookPress>
        ))}
      </View>
    </View>
  );
}
