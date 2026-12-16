import type { ReadingStatus } from "@rainbound/db/enums";
import { getSpineLook } from "@rainbound/core/books/spine";
import { addDays, type StreakDay } from "@rainbound/core/streak/rules";

/*
 * Exemplos da home de quem não está logado: livros, pessoas e dias
 * inventados, só para mostrar as peças do app.
 */

type SampleBook = {
  title: string;
  creator: string;
  status: ReadingStatus;
  percentage: number;
  pages: number;
};

const BOOKS: SampleBook[] = [
  { title: "Drácula", creator: "Bram Stoker", status: "WANT_TO_READ", percentage: 0, pages: 420 },
  { title: "Iracema", creator: "José de Alencar", status: "READ", percentage: 100, pages: 150 },
  { title: "O Cortiço", creator: "Aluísio Azevedo", status: "READING", percentage: 45, pages: 312 },
  { title: "O Alienista", creator: "Machado de Assis", status: "READ", percentage: 100, pages: 96 },
  { title: "Lucíola", creator: "José de Alencar", status: "WANT_TO_READ", percentage: 0, pages: 200 },
  { title: "Frankenstein", creator: "Mary Shelley", status: "READING", percentage: 71, pages: 280 },
  { title: "Senhora", creator: "José de Alencar", status: "ABANDONED", percentage: 30, pages: 240 },
  { title: "Moby Dick", creator: "Herman Melville", status: "READING", percentage: 13, pages: 620 },
  { title: "Quincas Borba", creator: "Machado de Assis", status: "READ", percentage: 100, pages: 330 },
];

export const SAMPLE_SPINES = BOOKS.map((book) => ({
  book,
  look: getSpineLook(`landing-${book.title}`, "BOOK", book.pages),
}));

export const SAMPLE_QUEUE = [
  { title: "Drácula", color: "var(--color-spine-wine)" },
  { title: "Iracema", color: "var(--color-spine-sand)" },
  { title: "O Cortiço", color: "var(--color-interaction-contrast)" },
  { title: "Senhora", color: "var(--color-spine-umber)" },
];

export const SAMPLE_TODAY = "2026-11-26";

export const SAMPLE_WEEK: StreakDay[] = Array.from({ length: 7 }, (_, index) => ({
  date: addDays(SAMPLE_TODAY, index - 6),
  seconds: index === 6 ? 14 * 60 : 25 * 60,
  met: index < 6,
}));

/* Últimos seis meses (26 semanas × 7 dias): 0 = nada, 3 = muito. */
export const SAMPLE_YEAR = Array.from({ length: 26 * 7 }, (_, index) => {
  const value = (index * 37 + (index % 11) * 13) % 10;

  return value < 3 ? 0 : value < 5 ? 1 : value < 8 ? 2 : 3;
});

export const SAMPLE_PEOPLE = [
  {
    letter: "M",
    background: "#114d4d",
    foreground: "#e0e4ce",
    text: "Marina terminou Drácula",
    when: "há 2 horas",
    likes: 4,
    comments: 2,
  },
  {
    letter: "C",
    background: "#d4a09a",
    foreground: "#27191c",
    text: "Caio começou O Cortiço",
    when: "ontem",
    likes: 1,
    comments: 0,
  },
  {
    letter: "L",
    background: "#5b4a3e",
    foreground: "#e0e4ce",
    text: "Lia chegou a 30 dias seguidos lendo",
    when: "23 de nov.",
    likes: 7,
    comments: 1,
  },
];

export const SAMPLE_CONVERSATION = {
  comment: { name: "Caio", letter: "C", background: "#d4a09a", foreground: "#27191c", text: "O final é assustador demais!", likes: 2 },
  reply: { name: "Marina", letter: "M", background: "#114d4d", foreground: "#e0e4ce", text: "@caio li de luz acesa 😅", likes: 1 },
};

export const SAMPLE_PODIUM = [
  { title: "Dom Casmurro", color: "var(--color-interaction-contrast)", rating: "4,8", readers: 31 },
  { title: "Frankenstein", color: "var(--color-spine-wine)", rating: "4,6", readers: 24 },
  { title: "Iracema", color: "var(--color-spine-umber)", rating: "4,5", readers: 18 },
];

export const SAMPLE_TRENDING = [
  { title: "Drácula", color: "var(--color-spine-wine)", note: "9 terminaram no último mês" },
  { title: "O Alienista", color: "var(--color-spine-sand)", note: "Quem leu Dom Casmurro também leu" },
];

export const SAMPLE_SEARCH = {
  Livro: {
    query: "dom casmurro",
    source: "Open Library",
    file: "dom-casmurro.pdf",
    cover: { title: "Dom Casmurro", creator: "Machado de Assis" },
    results: [
      { title: "Dom Casmurro", detail: "Machado de Assis · 256 págs.", color: "var(--color-interaction-contrast)" },
      { title: "Dom Casmurro", detail: "Machado de Assis · edição anotada", color: "var(--color-spine-umber)" },
      { title: "Memórias Póstumas de Brás Cubas", detail: "Machado de Assis · 368 págs.", color: "var(--color-spine-wine)" },
    ],
  },
  Quadrinho: {
    query: "sandman",
    source: "Metron",
    file: "sandman-01.cbz",
    cover: { title: "Sandman", creator: "Neil Gaiman" },
    results: [
      { title: "The Sandman #1", detail: "Neil Gaiman · 1989", color: "var(--color-spine-wine)" },
      { title: "The Sandman #2", detail: "Neil Gaiman · 1989", color: "var(--color-interaction-contrast)" },
      { title: "The Sandman: Overture #1", detail: "Neil Gaiman · 2013", color: "var(--color-spine-umber)" },
    ],
  },
  Mangá: {
    query: "lobo solitário",
    source: "AniList",
    file: "lobo-solitario-vol-01.cbz",
    cover: { title: "Lobo Solitário", creator: "Kazuo Koike" },
    results: [
      { title: "Lobo Solitário", detail: "Kazuo Koike, Goseki Kojima · 28 vols.", color: "var(--color-spine-umber)" },
      { title: "Lobo Solitário: Novas Histórias", detail: "Kazuo Koike · 11 vols.", color: "var(--color-spine-wine)" },
      { title: "Lady Snowblood", detail: "Kazuo Koike · 4 vols.", color: "var(--color-interaction-contrast)" },
    ],
  },
};

export const SAMPLE_PODIUM_FOLLOWING = [
  { title: "Frankenstein", color: "var(--color-spine-wine)", rating: "5,0", readers: 4 },
  { title: "O Cortiço", color: "var(--color-spine-sand)", rating: "4,7", readers: 3 },
  { title: "Dom Casmurro", color: "var(--color-interaction-contrast)", rating: "4,5", readers: 5 },
];

export const SAMPLE_CATALOG = [
  { title: "Dom Casmurro", kind: "obra", rating: 4.8, color: "var(--color-interaction-contrast)" },
  { title: "Turma da Mônica Jovem", kind: "serie", rating: 4.2, color: "var(--color-spine-umber)" },
  { title: "Frankenstein", kind: "obra", rating: 4.6, color: "var(--color-spine-wine)" },
  { title: "Iracema", kind: "obra", rating: 3.9, color: "var(--color-spine-sand)" },
  { title: "Lobo Solitário", kind: "serie", rating: 4.7, color: "var(--color-interaction)" },
  { title: "O Alienista", kind: "obra", rating: 4.4, color: "var(--color-secondary)" },
] as const;

export const SAMPLE_ALMOST = [
  { title: "Frankenstein", percentage: 92 },
  { title: "O Cortiço", percentage: 78 },
];
