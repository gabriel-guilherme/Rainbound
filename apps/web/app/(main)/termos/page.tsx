import type { Metadata } from "next";
import Link from "next/link";

import LegalPage from "@/components/legal/LegalPage";
import { DATA_SOURCES, LEGAL_CONTACT_EMAIL, LEGAL_CONTROLLER, MINIMUM_AGE } from "@rainbound/core/legal/info";

export const metadata: Metadata = { title: "Termos de Uso — Rainbound" };

/*
 * Termos de Uso. Texto revisado só tecnicamente: passar por um advogado
 * antes de cobrar (PENDENCIAS.md, questões legais). Mudança relevante:
 * trocar LEGAL_VERSION em core/legal/info.ts.
 */
export default function TermsPage() {
  return (
    <LegalPage eyebrow="Rainbound" title="Termos de Uso" current="/termos">
      <p>
        Estes termos valem entre você e {LEGAL_CONTROLLER}, responsável pelo Rainbound. Ao criar uma conta,
        você confirma que leu e aceita estes termos e a{" "}
        <Link href="/privacidade">Política de Privacidade</Link>.
      </p>

      <h2>1. O que é o Rainbound</h2>
      <p>
        Uma estante pessoal: você cadastra os livros, quadrinhos, mangás e webtoons que lê, guarda notas e o
        progresso, lê no navegador os arquivos que enviar e, se quiser, mostra sua leitura num perfil público.
        O Rainbound <strong>não vende, empresta nem distribui obras</strong>: os arquivos são seus e só você
        tem acesso a eles.
      </p>

      <h2>2. Quem pode usar</h2>
      <ul>
        <li>
          Só pessoas com <strong>{MINIMUM_AGE} anos ou mais</strong>. Se soubermos de uma conta de alguém mais
          novo, ela será excluída.
        </li>
        <li>O cadastro passa por aprovação manual; um pedido pode ser recusado.</li>
        <li>
          Uma conta por pessoa, com dados verdadeiros. Você cuida da sua senha e responde pelo que for feito
          com a sua conta.
        </li>
      </ul>

      <h2>3. Seus arquivos e direitos autorais</h2>
      <p>
        Envie <strong>apenas arquivos que você tem o direito de guardar</strong>: obras em domínio público,
        compras sem proteção que permitam cópia pessoal, obras suas ou com licença que permita. É proibido
        enviar cópias não autorizadas (como scans de mangás e quadrinhos tirados de sites de pirataria),
        respeitando a Lei de Direitos Autorais (Lei 9.610/1998).
      </p>
      <ul>
        <li>Os arquivos ficam privados: só a sua conta abre, por links temporários. Nunca são compartilhados com outras pessoas.</li>
        <li>Cada conta tem um limite de espaço para arquivos.</li>
        <li>
          Ao receber uma denúncia fundamentada, podemos remover o arquivo ou o conteúdo e avisar você. Quem
          insistir em enviar conteúdo sem autorização terá a conta suspensa ou encerrada.
        </li>
      </ul>

      <h2>4. O que fica visível para outras pessoas</h2>
      <p>
        Seu perfil começa <strong>público</strong>: nome, nome de usuário, avatar, apresentação, os widgets
        que você escolher e a sua atividade (livros começados e terminados, notas dadas). Comentários e
        curtidas aparecem para quem vê a atividade. Títulos e notas dos seus livros entram nos números do
        Explorar. Você pode deixar o perfil privado (os outros veem só o cabeçalho) e marcar livros como
        privados (ficam fora de tudo isso) nas Configurações e na página de cada livro.
      </p>

      <h2>5. Conduta</h2>
      <p>Não é permitido usar o Rainbound para:</p>
      <ul>
        <li>publicar conteúdo ilegal, discurso de ódio, assédio, ameaças ou conteúdo sexual envolvendo menores;</li>
        <li>expor dados pessoais de outras pessoas ou se passar por alguém;</li>
        <li>enviar spam, automatizar contas ou acessos, ou tentar burlar limites e a segurança do serviço;</li>
        <li>violar direitos autorais, de marca ou de imagem de terceiros.</li>
      </ul>

      <h2>6. Denúncias e remoção de conteúdo</h2>
      <p>
        Qualquer pessoa pode denunciar conteúdo pelo <Link href="/denunciar">formulário de denúncia</Link> ou
        pelo e-mail {LEGAL_CONTACT_EMAIL}. Cada denúncia é analisada; o conteúdo que violar estes termos ou a
        lei é removido, e a conta responsável pode ser suspensa ou encerrada, principalmente em caso de
        reincidência.
      </p>

      <h2>7. O serviço</h2>
      <ul>
        <li>
          O Rainbound é oferecido como está, sem garantia de funcionamento contínuo. Guarde cópias dos seus
          arquivos: o Rainbound não substitui um backup.
        </li>
        <li>
          Recursos podem mudar. Se o serviço for encerrado, avisaremos com pelo menos 30 dias de antecedência,
          para você baixar seus dados.
        </li>
        <li>
          Informações e capas vindas da busca do cadastro ({DATA_SOURCES.map((source) => source.name).join(", ")})
          pertencem aos seus titulares e servem só para identificar as obras.
        </li>
        <li>
          O código do Rainbound é aberto, sob a licença AGPL-3.0; o conteúdo das contas continua de cada pessoa.
        </li>
      </ul>

      <h2>8. Encerramento da conta</h2>
      <p>
        Você pode baixar seus dados e excluir a conta quando quiser, em Configurações → Seus dados. Podemos
        suspender ou encerrar contas que violem estes termos ou a lei.
      </p>

      <h2>9. Mudanças nestes termos</h2>
      <p>
        Quando estes termos mudarem de forma relevante, avisaremos no site e pediremos um novo aceite. A data
        da versão atual fica no topo desta página.
      </p>

      <h2>10. Lei aplicável e contato</h2>
      <p>
        Valem as leis do Brasil, inclusive o Código de Defesa do Consumidor e o Marco Civil da Internet. Fica
        eleito o foro do seu domicílio. Dúvidas: {LEGAL_CONTACT_EMAIL}.
      </p>
    </LegalPage>
  );
}
