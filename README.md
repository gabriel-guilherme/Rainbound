<h1 align="center">Rainbound</h1>

<p align="center">
  <strong>Sua estante, seu leitor e seus dias de leitura num lugar tranquilo.</strong>
</p>

<p align="center">
  Organize livros, quadrinhos e mangás, leia direto no navegador, mantenha uma sequência diária de leitura<br>
  e veja o que todo mundo está lendo.
</p>

<p align="center">
  <a href="https://rainbound.vercel.app"><strong>App no ar</strong></a>
  &nbsp;·&nbsp;
  <a href="docs/TECHNICAL.md"><strong>Documentação técnica</strong></a>
  &nbsp;·&nbsp;
  <a href="https://www.figma.com/design/kVktZSQ9hyPnLbTLgkpAA4/Rainbound?node-id=77-667&t=mSs14KiP1G4yguAA-1"><strong>Protótipo no Figma</strong></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js_16-000000?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js 16">
  <img src="https://img.shields.io/badge/React_19-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Tailwind_CSS_4-0F172A?style=flat-square&logo=tailwindcss&logoColor=38BDF8" alt="Tailwind CSS 4">
  <img src="https://img.shields.io/badge/Prisma_7-2D3748?style=flat-square&logo=prisma&logoColor=white" alt="Prisma 7">
  <img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL">
</p>

<p align="center">
  <img src="docs/images/hero.png" alt="Início do Rainbound: a janela de chuva, a sequência de leitura e os widgets" width="100%">
</p>

## O que é o Rainbound?

O Rainbound é um app de leitura full stack que eu desenhei e construí do zero. Começou como uma lista de livros e virou um lugar para **guardar** a sua biblioteca, **ler**, **criar o hábito** e **compartilhar** com quem lê junto com você.

O acesso é por convite: qualquer pessoa pode pedir, e cada conta é aprovada à mão.

---

## Funcionalidades

### 📚 Uma estante com cara de estante

Cada livro ganha uma **lombada** com cor e largura próprias e uma fita que conta o status: quero ler, lendo, lido ou abandonado. Prefere capas? É só trocar com um toque.

- **Prateleiras** suas, com nome e cor (um livro pode estar em várias)
- **Séries** com volumes, e mangás e webtoons acompanhados **por capítulo**, com aviso quando sai capítulo novo
- Livros lidos fora do app (no papel, no Kindle), com as páginas registradas à mão e o link de onde você lê
- Até 200 MB por arquivo, com o espaço da conta sempre à vista

<p align="center"><img src="docs/images/shelf.png" alt="Estante em lombadas com as fitas de status" width="100%"></p>

### 🔎 Cadastre um livro em segundos

Digite o título e escolha um resultado: **Open Library** para livros, **AniList** para mangás e **Metron** para quadrinhos. Título, autores, páginas e capa já vêm preenchidos.

- Junte o arquivo e, se não houver capa, **a primeira página vira a capa** (PDF, EPUB, CBZ e CBR)
- Vários autores por obra
- Uma série inteira de volumes cadastrada de uma vez e completada um por um

<p align="center"><img src="docs/images/add-book.png" alt="Cadastro de livro pela busca nos catálogos" width="100%"></p>

### 📖 Leia direto no navegador

EPUB, PDF e quadrinhos (CBZ e CBR) abrem no navegador, sem instalar nada. Onde você parou acompanha você do computador para o celular.

- Temas Noite, Sépia e Claro, e tamanho do texto ajustável
- Marcadores com nome
- Relógio, cronômetro e timer no rodapé
- Quando um volume de série acaba, o próximo está a um toque

<p align="center"><img src="docs/images/reader.png" alt="O leitor no navegador" width="100%"></p>

### 💧 Um pouco por dia, todo dia

Escolha uma meta de minutos. Cada dia em que você chega nela soma uma gota na **sequência**, e o ano inteiro fica desenhado, dia a dia. O tempo vem do leitor ou do cronômetro da **sessão de leitura**, então livro de papel também conta.

<p align="center"><img src="docs/images/streak.png" alt="Sequência de leitura com a semana e o ano" width="100%"></p>

### 🧩 Um Início do seu jeito

O Início é montado com os **widgets** que você escolhe e organiza em abas: o que está lendo, a fila, o cronômetro da sessão, o ano em números, os livros quase terminados e mais. Widgets de livros podem mostrar capas ou lombadas.

- Uma arrumação para cada aparelho
- Temas do site: Escuro, Meia-noite, Claro ou Automático

<p align="center"><img src="docs/images/home.png" alt="Editor de widgets do Início" width="100%"></p>

### 🌍 Explore o que todo mundo está lendo

O mesmo livro cadastrado por pessoas diferentes vira **uma obra só**. O Explorar mostra as mais bem avaliadas, o que está em alta no mês e "quem leu também leu", por obra ou por série inteira.

- Rankings de todo mundo ou só de quem você segue
- Catálogo com filtros: obras ou séries, nota mínima e ordem
- "Quero ler" em um toque, inclusive séries

<p align="center"><img src="docs/images/explore.png" alt="Vitrine e rankings do Explorar" width="100%"></p>

### 💬 Leia junto, sem pressa

Siga quem lê com você e acompanhe o que essa pessoa começou e terminou. **Curta, comente e responda** nas atividades: cada uma tem a própria página com a conversa inteira, e as notificações levam direto a ela.

- Perfil com a estante e os widgets que você escolher
- Perfil privado, ou livros escondidos um a um
- Seus dados para baixar quando quiser

<p align="center"><img src="docs/images/social.png" alt="Página de uma atividade com curtidas, comentários e respostas" width="100%"></p>

### 📱 Feito para o celular também

<p align="center">
  <img src="docs/images/mobile-shelf.png" alt="Estante no celular" width="30%">
  &nbsp;
  <img src="docs/images/mobile-reader.png" alt="Leitor no celular" width="30%">
  &nbsp;
  <img src="docs/images/mobile-explore.png" alt="Explorar no celular" width="30%">
</p>

- **Instale como app** no celular ou no computador, direto do navegador
- **Leia sem internet**: baixe o livro no aparelho, e o progresso e os marcadores sobem quando a conexão voltar

---

## Por dentro

Algumas decisões técnicas de que me orgulho (detalhes na [documentação técnica](docs/TECHNICAL.md)):

- **Os arquivos nunca passam pelo servidor.** O navegador envia os livros direto ao Cloudflare R2 por URLs pré-assinadas; as Server Actions só conferem o envio. Os quadrinhos são comprimidos no navegador antes, e o CBR vira CBZ com o UnRAR em WebAssembly.
- **Um catálogo compartilhado a partir das estantes de todo mundo.** Os livros são ligados a obras compartilhadas pelo id do catálogo, pelo volume da série ou por uma chave normalizada de título e autor, e os rankings comparam igual com igual sem ninguém precisar digitar a mesma coisa.
- **Rankings calculados em SQL**, com média ponderada bayesiana, para uma única nota cinco não ir para o topo.
- **Privacidade em toda consulta**: livros e perfis privados nunca aparecem no Explorar, na atividade ou para outra pessoa.
- **Sequência no seu fuso horário**, contada pelo tempo real de leitura no leitor ou na sessão.
- **Server Components e Server Actions** no app inteiro, com autenticação (Better Auth) e conferência de aprovação em toda página e action.

## Tecnologias

| Área | Ferramentas |
| --- | --- |
| App | Next.js 16 (App Router, Server Components, Server Actions), React 19, TypeScript |
| Estilo | Tailwind CSS 4, Motion, ícones Lucide |
| Dados | PostgreSQL 16, Prisma 7 (Supabase em produção) |
| Autenticação | Better Auth, com aprovação manual das contas |
| Arquivos | Cloudflare R2 (livros), Cloudinary (capas) |
| Leitura | react-pdf, epub-ts, fflate, node-unrar-js |
| E-mail | Brevo |
| Infraestrutura | Docker Compose (local), Vercel (produção) |

## Rodando localmente

Você precisa do Docker e de um `.env` feito a partir do `.env.example`.

```bash
docker compose up --build
```

O app abre em `http://localhost:3000`. Comandos do banco, variáveis de ambiente e deploy estão na [documentação técnica](docs/TECHNICAL.md#running-locally).

## Licença

O Rainbound é distribuído sob a [GNU Affero General Public License v3.0](LICENSE) (AGPL-3.0). Você pode usar, estudar, modificar e compartilhar o código; se colocar uma versão modificada no ar para outras pessoas, precisa disponibilizar o código dela, sob a mesma licença.

Código de terceiros segue a própria licença, como a versão em WebAssembly do UnRAR usada para abrir arquivos CBR ([aviso](public/vendor/unrar/NOTICE.md)).
