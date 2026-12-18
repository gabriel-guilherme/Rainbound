/*
 * Tutoriais guiados: um por parte do app, aberto na primeira visita à
 * página dele (`matches`) e marcado como visto na conta
 * (User.preferences.seenTutorials) ao concluir ou pular. Nas
 * Configurações (aba Tutoriais) a pessoa liga de novo.
 *
 * Cada passo destaca o elemento marcado com `data-tour="<target>"` (o
 * primeiro visível). Passo sem o elemento na tela é pulado; o tutorial só
 * abre com o elemento de `requires` na página.
 * Compartilhado: servidor (preferências) e navegador (TutorialHost).
 */

export type TutorialStep = {
  target: string;
  title: string;
  text: string;
};

type TutorialDefinition = {
  id: string;
  label: string;
  description: string;
  /* Abre só com este elemento na página (ex.: o perfil do próprio dono). */
  requires: string;
  matches: (pathname: string, search: URLSearchParams) => boolean;
  steps: TutorialStep[];
};

export const TUTORIALS = [
  {
    id: "home",
    label: "Início",
    description: "O menu do topo, o livro para continuar, a sequência, os widgets e as seções.",
    requires: "home-streak",
    matches: (pathname) => pathname === "/",
    steps: [
      {
        target: "nav-library",
        title: "Sua estante",
        text: "Todos os seus livros, quadrinhos e mangás, separados em prateleiras.",
      },
      {
        target: "nav-explore",
        title: "Explorar",
        text: "O que se lê no Rainbound: o que está em alta, os rankings e as obras e séries de todo mundo.",
      },
      {
        target: "nav-add",
        title: "Adicionar",
        text: "Cadastre um livro (a busca no catálogo preenche quase tudo) ou uma série inteira de uma vez.",
      },
      {
        target: "nav-people",
        title: "Pessoas",
        text: "Encontre gente para seguir e acompanhe o que estão lendo.",
      },
      {
        target: "nav-notifications",
        title: "Notificações",
        text: "Curtidas, comentários, respostas e seguidores novos chegam aqui.",
      },
      {
        target: "nav-account",
        title: "Sua conta",
        text: "Seu perfil, os livros baixados no aparelho e as Configurações, onde dá para rever estes tutoriais.",
      },
      {
        target: "home-hero",
        title: "Continuar lendo",
        text: "O livro que você está lendo fica aqui, para voltar de onde parou.",
      },
      {
        target: "home-streak",
        title: "Sequência",
        text: "Cada dia em que você bate a meta de leitura soma na sequência. O tempo conta sozinho no leitor ou pela sessão.",
      },
      {
        target: "widgets-editor",
        title: "Seus widgets",
        text: "Escolha e arrume os widgets do Início. A arrumação vale para este aparelho.",
      },
      {
        target: "home-sections",
        title: "Seções",
        text: "Mais abaixo ficam as seções, como Pequenos pensamentos e Adicionados recentemente. Aqui você escolhe quais e em que ordem.",
      },
    ],
  },
  {
    id: "library",
    label: "Estante",
    description: "Busca, ordem, filtros, prateleiras e as formas de ver os livros.",
    requires: "library-search",
    matches: (pathname) => pathname === "/library",
    steps: [
      {
        target: "library-storage",
        title: "Espaço",
        text: "Quanto os arquivos enviados (EPUB, PDF, CBZ) ocupam do seu espaço.",
      },
      {
        target: "library-search",
        title: "Busca",
        text: "Procure pelo título ou pelo autor.",
      },
      {
        target: "library-sort",
        title: "Ordem",
        text: "Mude a ordem dos livros. A escolha fica salva para a próxima vez.",
      },
      {
        target: "library-tabs",
        title: "Partes da estante",
        text: "Todas, cada tipo (Livros, Quadrinhos, Mangás...) e as suas séries: troque aqui sem sair da estante.",
      },
      {
        target: "library-shelves-toggle",
        title: "Agrupar por prateleira",
        text: "Em Todas, mostra cada prateleira que você criou. Desligado, os livros ficam todos juntos.",
      },
      {
        target: "library-view",
        title: "Lombadas ou capas",
        text: "Veja os livros como lombadas numa estante ou como capas em grade.",
      },
      {
        target: "library-filters",
        title: "Filtros",
        text: "Filtre pelo status e esconda os volumes de série. Os filtros ficam salvos na conta.",
      },
      {
        target: "library-select",
        title: "Selecionar",
        text: "Marque vários livros (ou prateleiras) para mudar o status, colocar numa prateleira, deixar privados ou apagar de uma vez.",
      },
      {
        target: "library-shelf",
        title: "Cada prateleira",
        text: "As setas mudam a ordem das prateleiras ou minimizam uma. Clique num livro para ver os detalhes.",
      },
    ],
  },
  {
    id: "book",
    label: "Página do livro",
    description: "Capa, edição, organização e as abas Leitura, Detalhes e Notas.",
    requires: "book-tabs",
    matches: (pathname) => /^\/library\/\d+$/.test(pathname),
    steps: [
      {
        target: "book-cover",
        title: "Capa",
        text: "Clique para trocar a capa por uma imagem sua.",
      },
      {
        target: "book-header",
        title: "Título e autor",
        text: "Clique no título ou no autor para editar. Tudo nesta página salva sozinho.",
      },
      {
        target: "book-organize",
        title: "Organizar",
        text: "Série, prateleiras, livro privado (só você vê) e a cor da lombada.",
      },
      {
        target: "book-tabs",
        title: "Abas",
        text: "Leitura: progresso e o registro do que leu. Detalhes: status, nota, arquivo e datas. Notas: suas anotações, que dá para destacar no perfil.",
      },
      {
        target: "book-reading",
        title: "Leitura",
        text: "Abra o leitor ou registre as páginas lidas fora do site. A sessão marca o tempo de leitura para a sequência.",
      },
    ],
  },
  {
    id: "add-book",
    label: "Adicionar livro",
    description: "Busca no catálogo, capa e arquivo, leitura e organização.",
    requires: "add-catalog",
    matches: (pathname, search) => pathname === "/library/new" && search.get("modo") === "obra",
    steps: [
      {
        target: "add-catalog",
        title: "Buscar no catálogo",
        text: "Procure o título e escolha um resultado: capa, autor e páginas vêm preenchidos.",
      },
      {
        target: "add-cover",
        title: "Capa e arquivo",
        text: "Envie uma capa sua e, se quiser ler aqui, o arquivo (EPUB, PDF ou CBZ). Sem arquivo, você registra a leitura à mão ou guarda o link de onde lê.",
      },
      {
        target: "add-reading",
        title: "Sua leitura",
        text: "Em que pé está a leitura e a sua nota.",
      },
      {
        target: "add-organize",
        title: "Organização",
        text: "Prateleiras, série e livro privado.",
      },
    ],
  },
  {
    id: "add-series",
    label: "Adicionar série",
    description: "Cadastro de uma série com vários volumes de uma vez.",
    requires: "add-series-volumes",
    matches: (pathname, search) => pathname === "/library/new" && search.get("modo") === "serie",
    steps: [
      {
        target: "add-catalog",
        title: "Buscar a série",
        text: "Procure a série no catálogo para preencher o nome, o autor e as capas dos volumes.",
      },
      {
        target: "add-series-info",
        title: "A série",
        text: "Nome, autor, tipo e o modelo do nome de cada volume.",
      },
      {
        target: "add-series-volumes",
        title: "Seus volumes",
        text: "Quantos volumes você tem. Com mais de um, diga quais: dá para juntar faixas (1 ao 3 e 5 ao 7). Com zero, a série fica vazia.",
      },
      {
        target: "add-series-progress",
        title: "Onde você está",
        text: "Até qual volume você leu: os anteriores entram como lidos.",
      },
    ],
  },
  {
    id: "series",
    label: "Séries",
    description: "A prateleira das suas séries.",
    /* Na estante (/library?tipo=series): só ela tem o "Nova série". */
    requires: "series-new",
    matches: (pathname) => pathname === "/library",
    steps: [
      {
        target: "series-new",
        title: "Nova série",
        text: "Cadastre uma série com vários volumes de uma vez.",
      },
      {
        target: "series-card",
        title: "Cada série",
        text: "As lombadas dos volumes que você tem e a barra do quanto leu. Clique para abrir, editar e ver o que falta.",
      },
    ],
  },
  {
    id: "explore",
    label: "Explorar",
    description: "Vitrine, catálogo e rankings das obras e séries de todo mundo.",
    requires: "explore-tabs",
    matches: (pathname) => pathname === "/explorar",
    steps: [
      {
        target: "explore-tabs",
        title: "Seções",
        text: "Vitrine com as listas, o Catálogo com filtros e os Rankings.",
      },
      {
        target: "explore-view",
        title: "Obras ou séries",
        text: "Compare obras com obras ou séries inteiras com séries.",
      },
      {
        target: "explore-filters",
        title: "Tipo e busca",
        text: "Filtre por livros, quadrinhos ou mangás e procure pelo nome.",
      },
      {
        target: "explore-jump",
        title: "Ir para a lista",
        text: "Atalhos para cada lista da vitrine.",
      },
      {
        target: "explore-row",
        title: "Listas",
        text: "Arraste para o lado para ver mais. Clique numa capa para abrir a obra e pôr no seu “Quero ler”.",
      },
    ],
  },
  {
    id: "people",
    label: "Pessoas",
    description: "Atividade de quem você segue e a busca de pessoas.",
    requires: "people-tabs",
    matches: (pathname) => pathname === "/pessoas",
    steps: [
      {
        target: "people-tabs",
        title: "Atividade e busca",
        text: "A atividade mostra o que você e quem você segue andam lendo. Em Buscar, encontre pessoas pelo nome.",
      },
      {
        target: "people-feed",
        title: "Atividade",
        text: "Curta e comente: clique num item para abrir a conversa inteira.",
      },
    ],
  },
  {
    id: "profile",
    label: "Seu perfil",
    description: "O que os outros veem e como escolher os widgets do perfil.",
    requires: "profile-widgets",
    matches: (pathname) => /^\/u\/[^/]+$/.test(pathname),
    steps: [
      {
        target: "profile-header",
        title: "Seu perfil",
        text: "Nome, bio e seguidores. A bio você edita aqui; o perfil público ou privado, nas Configurações.",
      },
      {
        target: "profile-stats",
        title: "Seus números",
        text: "Livros lidos, páginas e sequência, à vista de quem visita.",
      },
      {
        target: "profile-widgets",
        title: "Widgets do perfil",
        text: "Escolha o que aparece para quem visita: estante, anotações em destaque, atividade e outros.",
      },
    ],
  },
  {
    id: "reader",
    label: "Leitor",
    description: "Sumário, marcadores, aparência do leitor e o rodapé.",
    requires: "reader-settings",
    matches: (pathname) => /^\/read\/\d+$/.test(pathname),
    steps: [
      {
        target: "reader-navigator",
        title: "Sumário e páginas",
        text: "Pule para um capítulo ou uma página.",
      },
      {
        target: "reader-bookmarks",
        title: "Marcadores",
        text: "Guarde posições com nome para voltar depois.",
      },
      {
        target: "reader-settings",
        title: "Aparência",
        text: "Tema (Noite, Sépia, Claro), tamanho do texto ou zoom e o que aparece no rodapé.",
      },
      {
        target: "reader-footer",
        title: "Rodapé",
        text: "Progresso, sessão de leitura e a sequência do dia. O progresso salva sozinho.",
      },
    ],
  },
] as const satisfies readonly TutorialDefinition[];

export type Tutorial = (typeof TUTORIALS)[number];
export type TutorialId = Tutorial["id"];

export const TUTORIAL_IDS: TutorialId[] = TUTORIALS.map((tutorial) => tutorial.id);

export function isTutorialId(value: unknown): value is TutorialId {
  return typeof value === "string" && (TUTORIAL_IDS as string[]).includes(value);
}

/* Os ids válidos, sem repetir (o que vem do banco ou do navegador). */
export function parseTutorialIds(value: unknown): TutorialId[] {
  return Array.isArray(value) ? [...new Set(value.filter(isTutorialId))] : [];
}

export function tutorialForPage(pathname: string, search: URLSearchParams): Tutorial | null {
  return TUTORIALS.find((tutorial) => tutorial.matches(pathname, search)) ?? null;
}
