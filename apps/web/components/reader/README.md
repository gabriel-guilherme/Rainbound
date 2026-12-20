# Leitor — Rainbound

## Formatos

| Formato | Motor | Locator salvo |
| --- | --- | --- |
| PDF | `react-pdf` (`PdfReader.tsx`; em rolagem, `PdfScrollReader.tsx`) | `pdf-page:<página>` |
| EPUB | `@likecoin/epub-ts` (`epub/EpubReader.tsx`) | CFI do EPUB (`epubcfi(...)`) |
| CBZ | leitor próprio com `fflate` (`ComicReader.tsx`) | `cbz-page:<página>` |
| CBZ de webtoon | rolagem vertical contínua (`WebtoonReader.tsx`) | `cbz-page:<página>` (o mesmo: trocar o tipo não perde o progresso) |
| CBR | não suportado — converter para CBZ | — |

## Arquitetura

```
Reader.tsx               junta as peças: cabeçalho, conteúdo, rodapé e modo imersivo
├── ReaderFooter         rodapé: hora | página atual | Sequência e Sessão
├── ReaderNavigation     setas laterais + arraste para o lado (lib/swipe.ts)
├── FullScreenButton     tela cheia do navegador (a partir de sm)
├── FileError            tela de erro dos motores (com "Tentar de novo")
├── ReaderLoading        aviso "Abrindo..." enquanto o motor abre o arquivo
├── ReaderBackLinks      voltar para a estante e o início (offline: livros no aparelho)
├── UnsupportedFormat    aviso de formato sem motor (CBR)
├── AutoScrollButton     play da rolagem automática, no pé das rolagens (useAutoScroll)
├── NextVolumePrompt     livro de série: na última página, sugere o próximo volume (components/series/NextVolumeCard)
├── readerTypes          tipos compartilhados (ReaderEngineProps, PageInfo...)
├── readerUtils          progresso, locators e sumário do EPUB
├── epubOptions          rótulos das opções de texto e página do EPUB (painel e Configurações → Leitor)
├── pageOptions          rótulos do layout das páginas do PDF e do CBZ (ajuste, páginas, leitura, sentido)
├── stripOptions         rótulos das rolagens (largura da tira, espaço, rolagem automática) e o espaço em px
├── engines/             motores: implementam ReaderEngineProps
│   ├── PdfReader        react-pdf: uma página ou duas lado a lado, ajuste página inteira/largura/altura
│   ├── PdfScrollReader  PDF em rolagem: páginas empilhadas com a altura reservada, só as perto da atual desenhadas
│   ├── epub/            EPUB (@likecoin/epub-ts)
│   │   ├── EpubReader        junta as peças abaixo, estado de carregando/erro
│   │   ├── useEpubBook       baixa e abre o livro uma vez (locations, sumário)
│   │   ├── useEpubRendition  desenha o livro; refeito ao trocar Páginas/Rolagem, volta ao trecho
│   │   ├── useEpubAppearance tema, texto, margens e tamanho da área na rendition montada; repagina na âncora
│   │   ├── epubTheme         tema e moldura (fonte, entrelinha, alinhamento, margens, largura da linha)
│   │   ├── epubLocations     cache das locations e posição atual (readLocation)
│   │   ├── epubUtils         tipos do epub-ts e dos hooks, teclado no iframe
│   │   └── epubSanitize      limpeza de cada seção antes de virar HTML do iframe
│   ├── ComicReader      CBZ (fflate): uma página ou duas lado a lado (capa sozinha), ajuste página inteira/largura/altura
│   └── WebtoonReader    CBZ em rolagem (webtoon e "Rolagem"): tira estreita ou tela toda, espaço entre páginas, rolagem automática (play/pausa), páginas empilhadas, rolagem vertical (barra do app: ScrollRail), página atual pela linha de leitura
├── panels/              janelas do cabeçalho
│   ├── HeaderActionWindow  moldura comum dos painéis
│   ├── NavigatorPanel   seletor de página (PDF/CBZ) ou sumário (EPUB)
│   ├── BookmarksPanel   "Marcadores" ("Onde parei" + marcadores com nome)
│   ├── ReaderSettingsWindow  botão "Configurações" ligado ao useReaderSettings; no celular abre como gaveta no pé da tela (HeaderActionWindow mobilePlacement="sheet"), com o livro visível em cima
│   ├── SettingsPanel    "Configurações" em seções numa rolagem só: Texto (tamanho, fonte, entrelinha, alinhamento) ou Visualização (zoom), Página (margens, leitura; EPUB), Tema e Rodapé (chaves em components/common/SettingSwitch)
│   ├── PageLayoutSettings  layout das páginas do PDF e do CBZ no painel (seção Página), em ícones
│   ├── StripSettings    rolagem de imagens no painel (seção Rolagem): largura, espaço e velocidade da rolagem automática
│   ├── EpubDisplaySettings  opções do EPUB no painel, em ícones, por seção (part="text": fonte, entrelinha, alinhamento; part="page": margens, leitura)
│   └── ChoiceGroup      uma opção do painel: botões de ícone lado a lado (rótulo em cima, nome de cada escolha no title)
└── hooks/
    ├── useImmersiveControls  modo imersivo do celular: botões por cima da leitura aparecem com um toque
    ├── usePageTurn       virar página empurrando (sai a atual, entra a nova; turnPage estável para o motor)
    ├── useReaderKeyboard atalhos ← → + − 0 Esc
    ├── useBookmarks      lista de marcadores e criar/renomear/apagar
    ├── useReaderProgress salvamento de progresso (só avança; debounce + ao sair/fechar)
    ├── useComicPages     baixa e descompacta o CBZ (ComicReader e WebtoonReader)
    ├── usePdfFile        baixa o PDF, configura o worker do pdf.js e lê a proporção da 1ª página (PdfReader e PdfScrollReader)
    ├── useAreaSize       tamanho da área, medido de novo só quando o redimensionamento para (motores de PDF, usePageSpread)
    ├── usePageSpread     uma ou duas páginas lado a lado, passos de dupla em dupla e a posição (ComicReader e PdfReader)
    ├── useAutoScroll     rolagem automática das rolagens: velocidade, pausa ao rolar, tocar, teclado ou no fim
    ├── useScrollPages    leitura em rolagem: página atual, volta à salva, controles e posição (WebtoonReader e PdfScrollReader)
    └── useReaderSettings zoom, tema e o que mostrar (na conta; zoom do PDF/CBZ no navegador)
```

Cada motor recebe `ReaderEngineProps` (`readerTypes.ts`) e:

1. chama `onReady(controller)` quando o arquivo carrega, entregando um
   `ReaderController` (`previous`, `next` e `goToPage` ou `goToChapter`);
2. chama `onPageChange(pageInfo)` a cada mudança de posição (atualiza a UI;
   `atStart`/`atEnd` desabilitam as setas e as viradas);
3. chama `onProgressChange(progress)` quando a posição muda de verdade
   (o `Reader` salva com debounce via `useReaderProgress`);
4. (EPUB) chama `onContentsChange(chapters)` com o sumário.

Os motores guardam esses callbacks em um ref, para que o `Reader` possa
re-renderizar sem recarregar o livro.

O rodapé e os marcadores mostram "Página X de Y · Z%" nos três formatos.
A porcentagem conta a página atual como lida (`calculateProgress`), então a
última página dá 100%. No EPUB, "página" é uma posição de ~1024 caracteres
(`book.locations`): não muda com o tamanho do texto nem com a tela, mas não
é a página exibida. Na última tela (`atEnd`), conta como a última posição.

No EPUB, a posição para onde o leitor volta ao repaginar é uma âncora
(`lastCfiRef`) que só anda quando a página mostrada deixa de contê-la: girar
a tela, entrar em tela cheia ou mudar o texto e voltar devolve a mesma
página. Do primeiro sinal de mudança de tamanho até a área assentar
(`relayoutRef`), as posições que o epub-ts informa são ignoradas (são de
telas intermediárias), e no fim a página é refeita na âncora
(`useEpubAppearance`). A trava só sai depois de esvaziar a fila do epub-ts e
esperar dois quadros: ele lê a posição num `requestAnimationFrame` depois de
cada display, e essas leituras atrasadas trocavam a âncora (cada giro
recuava uma página).

Além disso, todo motor recebe `zoom`, `theme` e `epub` (`ReaderDisplayProps`;
`epub`, a aparência do texto do EPUB, só o motor de EPUB usa):

| Motor | `zoom` | `theme` |
| --- | --- | --- |
| PDF | escala da página (50%–300%) | sépia aplica filtro no papel |
| EPUB | tamanho do texto (75%–200% de 18 px); volta ao mesmo trecho após repaginar | fundo, texto e links lidos das variáveis do tema; sobrepõe cores e fundos do CSS do livro e acerta o `color-scheme` do iframe (senão ele fica branco) |
| CBZ | ampliação com rolagem (100%–300%) | só o fundo |

**Layout das páginas do PDF e do CBZ** (`pages`, `PageLayout`; cada
formato guarda o seu na conta: `pdf*` e `comic*`, lidos por
`readPageLayout` e gravados por `pageLayoutPatch` em
`packages/core/src/preferences/rules.ts`; webtoon fica de fora e é sempre rolagem): ajuste (página inteira, largura ou altura, com o zoom por
cima), páginas na tela (uma ou "duas se couber": área de 800 px ou mais e
deitada, capa sozinha e depois pares, que avançam juntos), leitura
(Páginas no `ComicReader`/`PdfReader` ou Rolagem no
`WebtoonReader`/`PdfScrollReader`; ao trocar, o motor novo abre na página
atual) e sentido (automático pelo tipo, ou escolhido:
`getReadingDirection` recebe a escolha; muda setas, teclado, arraste e a
ordem da dupla). Seguem a conta, como as do EPUB.

**Webtoon** usa o layout do CBZ (ajuste, páginas e sentido), mas guarda a
própria leitura (`webtoonFlow`, formato `WEBTOON` em `readPageLayout`):
Rolagem por padrão, ou Páginas no `ComicReader`. **Rolagens** (`strip`,
`StripDisplay`, as mesmas para todos): nas de imagens (webtoon e CBZ no
`WebtoonReader`, PDF no `PdfScrollReader`), largura (tira de 720 px no
CBZ e 900 px no PDF, ou tela toda, com o zoom por cima), espaço entre
páginas (nenhum, pequeno, grande) e a velocidade da rolagem automática; no
EPUB em Rolagem, só a velocidade. O botão de play (`AutoScrollButton`, no
canto do leitor, não salvo) desce sozinho (`useAutoScroll`); rolar, tocar,
arrastar, o teclado ou chegar ao fim pausam.

Todos os motores aparecem com fade quando a primeira página fica pronta
(PDF: quando ela termina de ser desenhada; EPUB: quando a posição salva
abre; CBZ: `.reader-page-in`). As áreas que rolam usam a barra do app
(`ScrollRail`), também no PDF e no CBZ paginados com zoom.

**Texto e página do EPUB** (`epub`, `EpubDisplay`): fonte (Serifa, Sem
serifa; o padrão, Automático, usa a do livro), entrelinha, alinhamento (justificado com hifenização
ou à esquerda; parágrafos que o livro centraliza ou alinha à direita ficam
como estão, marcados por `markAlignedParagraphs`), margens, Páginas ou
Rolagem e, nas Páginas, duas lado a lado a partir de 800 px ou sempre uma.
Fonte, entrelinha e alinhamento passam por cima do CSS do livro. A linha
nunca passa de ~34 em (perto de 70 caracteres): em telas largas a área do
livro encolhe e fica centralizada (`computeEpubFrame`; na Rolagem, a coluna
fica no CSS do corpo). O `EpubReader` carrega o livro uma vez e refaz só a
rendition ao trocar Páginas/Rolagem (gerenciador `continuous` na rolagem),
voltando ao último trecho; o resto repagina na mesma rendition. Na Rolagem,
como no webtoon, somem as setas dos lados e o arraste para o lado (o
`ReaderNavigation` fica `vertical`); o teclado rola uma tela, sem a
animação de página, e a
área que rola (do epub-ts) troca a barra do navegador pela do app
(`ScrollRail`, a mesma das fileiras do Explorar).

## Cabeçalho

- À esquerda: voltar para a estante e página inicial (esta só a partir de
  `sm`). À direita, antes do sumário: **detalhes do livro** (`/library/<id>`).
- **Selecionar página** (PDF/CBZ): campo "Ir para" + lista de páginas.
- **Sumário** (EPUB): o TOC inteiro, com subitens indentados (partes →
  capítulos).

No EPUB, o título do cabeçalho é o do capítulo atual
(`buildTocEntries` + `findCurrentChapter` em `readerUtils.ts`; o
capítulo é calculado em `readLocation`, no `epub/epubLocations.ts`): a última
entrada do sumário que começa até a última posição visível. Seções sem
entrada própria herdam o capítulo anterior; entradas com âncora (`#id`,
vários capítulos num arquivo) só contam depois que a âncora aparece. Antes
do primeiro capítulo (capa), mostra o título do livro.
- **Configurações**: zoom (PDF/CBZ) ou tamanho do texto (EPUB), tema
  (Noite, Sépia, Claro), texto e página (EPUB) e "Mostrar no leitor"
  (relógio; cronômetro e timer; sequência). Tema, tudo do EPUB e o que mostrar seguem
  a conta (`User.preferences`, `packages/core/src/preferences/`; gravados 600 ms depois
  da última mudança). O zoom do PDF e do CBZ depende da tela e fica no
  `localStorage` do navegador. Quem ainda não tinha nada na conta leva o
  que estava no navegador na primeira abertura.
- **Tela cheia**: a partir de `sm`, tela cheia do navegador
  (`FullScreenButton`). No celular, o mesmo ícone liga o **modo imersivo**:
  cabeçalho, rodapé e setas somem e o conteúdo ocupa a tela toda
  (respeitando o entalhe/barra de gestos). Um botão discreto no canto
  superior direito, ou Esc, volta ao normal. Os botões por cima da leitura
  (sair da tela cheia e o play da rolagem automática) aparecem ao entrar e
  a cada toque na página, por 3 s; outro toque esconde antes
  (`useImmersiveControls`; no EPUB o toque vem do iframe por `onTap`).
  Arrastar, rolar e tocar em botões ou links não contam.

Teclado: ← → viram a página; + e − mudam o zoom; 0 volta a 100%. No EPUB,
o motor repassa ao `Reader` as teclas pressionadas dentro do iframe do livro.

Toque: arrastar para a esquerda avança e para a direita volta
(`attachSwipe` em `lib/swipe.ts`, também usado no carrossel do Início). PDF/CBZ registram o gesto no
`ReaderNavigation`; o EPUB registra dentro do iframe de cada seção, que não
repassa os toques. Com zoom, se a página ainda pode rolar na direção do
arraste, ela rola em vez de virar; pinça (dois dedos) e seleção de texto
são ignoradas.

**EPUB no iPhone:** o epub-ts renderiza cada seção num iframe com
`sandbox`. Sem `allow-scripts`, o WebKit (Safari e todo navegador do iOS)
não dispara os listeners que o leitor registra dentro do livro, e o
arraste/teclado não funcionam. Por isso a rendition usa
`allowScriptedContent: true`, e `epubSanitize.ts` limpa cada seção com o
**DOMPurify** (`IN_PLACE`; sem o modo XHTML, que removia `viewBox` do SVG), via `book.spine.hooks.content`,
antes de serializar. Ficam só tags e atributos seguros, mais o que o
epub-ts insere no `<head>` (`<base>` com a URL do capítulo, `<link
rel="canonical">`, `<meta name="dc.identifier">`), `<link>` das folhas de
estilo e `epub:type`; `http-equiv` e folhas XSLT saem. Se o DOMPurify não
for suportado ou falhar, o capítulo sai vazio. Com scripts liberados o
sandbox não protege mais: qualquer mudança aqui precisa manter essa limpeza.

Ao virar a página (setas, teclado ou arraste), a página empurra
(`usePageTurn`, Web Animations API): a atual sai inteira pelo lado da
leitura (140 ms, acelerando) e só então o motor troca; a nova entra pelo
outro lado (220 ms, assentando) quando o motor avisa a nova posição em
`onPageChange`. Os motores só desenham a página atual (EPUB em iframe, PDF
em canvas), por isso as duas etapas não acontecem juntas. O EPUB pede a
virada por `onTurnPage` para passar pelo mesmo caminho. Virada no meio de
outra corta a saída e troca na hora; sem mudança em 1,5 s (fim do livro),
a área volta ao lugar. Saltos pelo seletor de página/sumário não animam,
nem as rolagens, e `prefers-reduced-motion` desliga a animação.

**Mangá (direita para a esquerda):** livro do tipo `MANGA` em PDF/CBZ lê
com o início à direita (`getReadingDirection` em `readerUtils.ts`). A seta
da esquerda, a tecla ← e arrastar para a direita avançam; a página nova
entra pela esquerda e a barra do rodapé enche da direita para a esquerda.
Os motores não mudam: só o lado de cada comando (`ReaderNavigation`,
`useReaderKeyboard`, `usePageTurn`, `ReaderFooter`). Mangá em EPUB segue o
sentido declarado no próprio arquivo.

## Rodapé: hora, sequência e sessão de leitura

O rodapé tem três colunas: hora (`CurrentTime`) | página atual | botões
**Sequência** (`StreakButton`) e **Sessão** (`SessionButton`). Cada um
some pelas Configurações.

A sessão (`components/reading-session/`) é um cronômetro ou um timer
(atalhos de 15/25/45/60 min, ou clicar no número grande do timer e digitar
os minutos, de 1 a 180). O
painel abre para cima a partir do botão; no celular, como uma folha logo
acima do rodapé. Quando o timer acaba, aparece um aviso no topo
(`SessionFinishedNotice`, sem som) com "Mais 5 min" e "Fechar".

O estado fica no `localStorage` (`sessionState.ts`; cálculo e formatação
dos tempos em `sessionTime.ts`, tique de 1 s em `lib/useNow.ts`, ações no hook
`useReadingSession`), compartilhado com o
widget "Sessão" da home: começou no leitor, continua contando lá. Guarda
horários (quando começou / quando acaba), não contagens, então o tempo
segue certo com a aba fechada. Nada vai para o banco.

## Sequência de leitura

`components/reading-streak/` (regras e datas em `packages/core/src/streak/rules.ts`, banco em
`packages/core/src/streak/server/streak.ts`). O `Reader` monta um `ReadingTracker` que conta o
tempo com a página visível e em uso (algum toque, tecla, rolagem ou página
virada nos últimos 5 min) e o tempo com o cronômetro/timer da Sessão
rodando, sem contar em dobro. O layout das outras páginas também tem um
`ReadingTracker` (só a Sessão conta lá).

O tempo vai para o `localStorage` por dia (`readingTime.ts`) e é enviado
a `/api/reading-time` (`readingTimeSync.ts`) a cada minuto, ao bater a
meta e ao esconder a aba (beacon). A resposta é o resumo da sequência
(`streakStore.ts`), que atualiza o botão do rodapé (anel com "6/10 min";
com a meta batida, gota cheia com os dias) e mostra o aviso
`StreakNotice` ("Dia garantido!"). O painel do botão troca a meta diária
pelo botão "Meta" (`GoalButton` + `GoalPicker`).

## Temas

O `Reader` põe `data-reader-theme` no contêiner, e o `app/styles/reader.css` redefine
as variáveis `--color-*` do tema dentro dele. Assim cabeçalho, painéis,
rodapé e o texto do EPUB mudam juntos, sem classes por tema.

## Progresso

O progresso salvo **só avança**: voltar páginas para reler não muda o que
está salvo. A regra fica no servidor (`saveReadingProgress`, um
`updateMany` com `currentPosition < nova`) e é repetida no cliente
(`isAhead`) para nem enviar o que seria ignorado. Se o `totalPositions`
mudou (arquivo trocado), grava normalmente.

`useReaderProgress` salva com debounce de 800 ms pela Server Action
`saveBookProgress`. O que ainda não foi salvo é enviado:

- ao esconder ou fechar a aba (`visibilitychange`/`pagehide`), por
  `navigator.sendBeacon` para `POST /api/reading-progress`;
- ao sair do leitor pela navegação do app, pela Server Action.

As duas entradas validam os dados com `parseReadingProgress`
(`packages/core/src/reading/server/progress.ts`).

Sem internet (o envio falha por rede, ou `navigator.onLine` é falso), o
progresso vai para a fila offline (`lib/offline/queue.ts`) em vez de se
perder, e sobe quando a conexão volta. Livro baixado no aparelho tem a
cópia local do progresso atualizada a cada salvamento.

Quando o progresso avança, o status do livro acompanha
(`updateStatusFromProgress`, mesma regra do registro manual em
`statusChangeForProgress`): o primeiro avanço leva "Quero ler" ou
"Abandonado" para **Lendo**, e chegar a 100% leva a **Lido** (com
`startedAt`/`finishedAt`). O status nunca volta: reler um livro lido, ou
"Salvar aqui" mais para trás, não o tira de "Lido".

## Marcadores

Botão de marcador no cabeçalho (`BookmarksPanel`):

- **Onde parei** (padrão): é o `ReadingProgress`. "Ir" pula para lá;
  **Salvar aqui** grava a página atual mesmo para trás
  (`setBookProgress` → `setReadingProgress`, um upsert sem a regra de
  avançar).
- **Marcadores com nome** (modelo `Bookmark`): criados na posição atual
  (nome sugerido: página ou capítulo), com ir, editar o nome na própria
  linha (`renameBookmark`; Enter salva, Esc cancela) e apagar. Guardam o
  mesmo locator do progresso; para mudar a posição, crie outro.

Para ir até um marcador, todo motor implementa `goToLocator` no
`ReaderController`. O EPUB entrega ao Reader a posição restaurada ao
abrir (depois da restauração), para "Salvar aqui" e "Marcar" funcionarem
antes da primeira virada de página.

## Leitura offline

O `Reader` aceita `offline` (usado por `components/offline/OfflineReader.tsx`,
na página `/offline`): abre um livro baixado no aparelho
(`lib/offline/books.ts`, IndexedDB) sem nenhuma chamada ao servidor.

- `useReaderProgress`: grava a cópia local e põe na fila (`progress`, com
  `force` no "Salvar aqui"); o servidor só aplica um "Salvar aqui" offline
  se nada mais novo foi salvo depois (`updatedAt`).
- `useBookmarks`: criar, renomear e apagar mexem na cópia local e na fila;
  marcador criado offline tem id negativo até subir, e a lista se troca
  pela do servidor depois da sincronização.
- `useReaderSettings`: as mudanças valem na leitura, sem gravar na conta.
- Cabeçalho: a seta volta para `/offline`; sem "Detalhes" nem página inicial.

O arquivo vem de `fetchBookFile` (`lib/books/cache.ts`), que procura
primeiro a cópia baixada (pelo caminho de `fileUrl`, que continua o mesmo
com a URL assinada vencida) e só depois o cache e o R2.

## Detalhes

- EPUB: as *locations* (base do progresso em %) são geradas uma vez e
  guardadas no `localStorage` por arquivo. O `loadLocations` troca o
  `request` do epub-ts ao gerar: sem isso, capítulos `.htm` são lidos de
  outro jeito e a página mostrada trava e pula.
- O `Reader` guarda a URL do arquivo de quando abriu (`initialBookUrl`):
  salvar renderiza a página com outra URL assinada, e repassá-la ao motor
  recarregaria o livro na posição antiga.
- CBZ: imagens ordenadas por nome em ordem natural (2 antes de 10);
  arquivos de `__MACOSX/` e ocultos são ignorados (regras em
  `packages/core/src/books/comicFiles.ts`, compartilhadas com o upload).
- CBZ e EPUB: o arquivo baixado fica no Cache API do navegador
  (`lib/books/cache.ts`), até 8 livros / 400 MB, saindo os menos usados.
  A chave é o caminho no storage, então trocar o arquivo baixa de novo.
  O PDF não usa esse cache (o `react-pdf` carrega por partes).

## Upload de CBZ

No formulário, o CBZ pode ter até 400 MB. Antes do envio,
`lib/books/comicCompression.ts` reduz cada página a no máximo 2400 px no lado
maior e converte para WEBP (JPEG no Safari), com qualidade 0,8. Páginas
que não ficam menores mantêm o original. O resultado precisa caber em
50 MB (limite do bucket); senão o formulário pede para dividir o volume.
Valores em `packages/core/src/books/files.ts`.
