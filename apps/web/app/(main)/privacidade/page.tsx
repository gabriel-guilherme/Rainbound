import type { Metadata } from "next";
import Link from "next/link";

import LegalPage from "@/components/legal/LegalPage";
import {
  ACCESS_LOG_RETENTION_DAYS,
  DATA_SOURCES,
  LEGAL_CONTACT_EMAIL,
  LEGAL_CONTROLLER,
  MINIMUM_AGE,
} from "@rainbound/core/legal/info";

export const metadata: Metadata = { title: "Política de Privacidade — Rainbound" };

/*
 * Política de Privacidade (LGPD). Dado novo guardado sobre a pessoa,
 * fornecedor novo ou cookie novo: atualizar aqui (e a exportação em
 * core/account/server/account.ts). Mudança relevante: trocar LEGAL_VERSION.
 */
export default function PrivacyPage() {
  const accessLogMonths = Math.round(ACCESS_LOG_RETENTION_DAYS / 30.5);

  return (
    <LegalPage eyebrow="Rainbound" title="Política de Privacidade" current="/privacidade">
      <p>
        Esta política explica quais dados o Rainbound guarda, para quê, com quem compartilha e como você
        controla tudo isso, conforme a Lei Geral de Proteção de Dados (Lei 13.709/2018).
      </p>

      <h2>1. Quem é o responsável</h2>
      <p>
        O controlador dos dados é {LEGAL_CONTROLLER}, que também atua como encarregado (contato para
        assuntos de dados pessoais): <strong>{LEGAL_CONTACT_EMAIL}</strong>.
      </p>

      <h2>2. Dados que guardamos</h2>
      <ul>
        <li><strong>Conta:</strong> e-mail, nome de usuário, nome de exibição e a senha (só cifrada, nunca em texto).</li>
        <li><strong>Perfil:</strong> avatar, apresentação, se o perfil é público e a arrumação dos widgets.</li>
        <li>
          <strong>Estante:</strong> livros cadastrados, arquivos e capas enviados, notas, marcadores, progresso,
          avaliações, prateleiras e séries.
        </li>
        <li><strong>Leitura:</strong> tempo lido por dia, meta diária e o fuso horário do aparelho.</li>
        <li><strong>Social:</strong> quem você segue, curtidas, comentários e notificações.</li>
        <li><strong>Preferências:</strong> tema do site e configurações do leitor e da estante.</li>
        <li>
          <strong>Dados técnicos:</strong> endereço IP e navegador de cada sessão e dos registros de acesso (cada
          login, o primeiro acesso de cada dia e cada troca de endereço IP), e tentativas de login, para o limite
          de tentativas.
        </li>
        <li>
          <strong>Denúncias:</strong> nome, e-mail, endereço IP e o conteúdo de quem envia uma denúncia.
        </li>
      </ul>

      <h2>3. Para que usamos e com qual base legal</h2>
      <ul>
        <li>
          <strong>Prestar o serviço</strong> (execução do contrato, art. 7º, V): conta, estante, leitor,
          sequência de leitura, perfil, recursos sociais e e-mails da conta (confirmar o e-mail, redefinir senha,
          trocar e-mail, aviso de aprovação).
        </li>
        <li>
          <strong>Cumprir a lei</strong> (obrigação legal, art. 7º, II): guardar os registros de acesso por{" "}
          {accessLogMonths} meses, como exige o Marco Civil da Internet (art. 15).
        </li>
        <li>
          <strong>Segurança e prevenção de abusos</strong> (legítimo interesse, art. 7º, IX): limite de
          tentativas de login, análise de denúncias e remoção de conteúdo irregular.
        </li>
        <li>
          <strong>Defesa em processos</strong> (exercício regular de direitos, art. 7º, VI): denúncias e
          registros ligados a elas.
        </li>
      </ul>
      <p>Não usamos seus dados para publicidade, não vendemos dados e não há rastreadores de terceiros.</p>

      <h2>4. O que fica público</h2>
      <p>
        Com o perfil público, qualquer pessoa vê seu nome, nome de usuário, avatar, apresentação, os widgets
        do perfil e a sua atividade, com comentários e curtidas. Títulos e notas entram nos números do
        Explorar. Livros marcados como privados ficam de fora de tudo isso; com o perfil privado, os outros
        veem só o cabeçalho. <strong>Arquivos de livros nunca são públicos.</strong>
      </p>

      <h2>5. Com quem compartilhamos</h2>
      <p>Só com os fornecedores que fazem o Rainbound funcionar, cada um para a sua parte:</p>
      <ul>
        <li><strong>Vercel</strong> (EUA): hospedagem do site.</li>
        <li><strong>Supabase</strong> (EUA, com o banco em São Paulo): banco de dados.</li>
        <li><strong>Cloudflare R2</strong> (EUA): armazenamento dos arquivos dos livros.</li>
        <li><strong>Cloudinary</strong> (EUA): armazenamento das capas enviadas.</li>
        <li><strong>Brevo</strong> (França): envio dos e-mails da conta.</li>
      </ul>
      <p>
        A busca do cadastro consulta {DATA_SOURCES.map((source) => source.name).join(", ")} a partir do
        nosso servidor, só com o texto buscado, sem identificar você. Dados só são entregues a autoridades
        mediante ordem judicial ou requisição prevista em lei.
      </p>

      <h2>6. Transferência internacional</h2>
      <p>
        Parte desses fornecedores guarda ou processa dados fora do Brasil. A transferência se apoia nas
        cláusulas contratuais de proteção de dados de cada fornecedor (LGPD, art. 33, e Resolução CD/ANPD
        nº 19/2024).
      </p>

      <h2>7. Por quanto tempo</h2>
      <ul>
        <li>Os dados da conta ficam enquanto ela existir.</li>
        <li>
          Ao excluir a conta, tudo é apagado do banco, junto com os arquivos e as capas enviadas. Cópias de
          segurança do banco de dados podem levar alguns dias para expirar.
        </li>
        <li>
          Os registros de acesso ficam {accessLogMonths} meses, mesmo depois da exclusão da conta, por
          obrigação legal, e são apagados em seguida.
        </li>
        <li>Notificações lidas são apagadas depois de 90 dias.</li>
        <li>Denúncias ficam pelo tempo necessário para resolvê-las e para a defesa em eventual processo.</li>
      </ul>

      <h2>8. Cookies e armazenamento no navegador</h2>
      <p>
        Só usamos o necessário para o site funcionar e lembrar suas escolhas, por isso não há aviso de
        cookies:
      </p>
      <ul>
        <li><strong>Sessão</strong> (Better Auth): mantém você conectado.</li>
        <li><strong>rainbound-tz</strong>: fuso horário do aparelho, para a sequência de leitura.</li>
        <li><strong>rainbound-theme</strong>: tema do site, para abrir sem piscar.</li>
        <li><strong>rainbound-access</strong>: o dia e um resumo do endereço IP já registrados, para não repetir o registro de acesso.</li>
        <li><strong>rainbound-dashboard</strong> e <strong>rainbound-home-sections</strong>: arrumação da página inicial neste aparelho.</li>
        <li>
          <strong>Armazenamento local:</strong> tempo de leitura ainda não enviado, sessão de leitura (cronômetro),
          zoom do leitor e uma cópia dos livros abertos, para abrirem mais rápido.
        </li>
      </ul>

      <h2>9. Seus direitos</h2>
      <p>Pela LGPD (art. 18), você pode:</p>
      <ul>
        <li>
          <strong>acessar e levar seus dados</strong>: Configurações → Seus dados → baixar tudo, num arquivo
          JSON;
        </li>
        <li><strong>corrigir</strong>: pelas Configurações e pela página de cada livro;</li>
        <li><strong>excluir</strong>: Configurações → Seus dados → excluir a conta;</li>
        <li>
          saber com quem compartilhamos, pedir informações, se opor a um tratamento ou fazer qualquer outro
          pedido pelo e-mail {LEGAL_CONTACT_EMAIL} (resposta em até 15 dias);
        </li>
        <li>reclamar à Autoridade Nacional de Proteção de Dados (ANPD).</li>
      </ul>

      <h2>10. Segurança</h2>
      <p>
        Conexão sempre cifrada (HTTPS), senhas guardadas só cifradas, arquivos privados abertos por links
        temporários e limite de tentativas de login. Em caso de incidente de segurança com risco a você,
        avisaremos você e a ANPD.
      </p>

      <h2>11. Crianças e adolescentes</h2>
      <p>
        O Rainbound é só para maiores de {MINIMUM_AGE} anos. Se soubermos de uma conta de alguém mais novo,
        ela será excluída.
      </p>

      <h2>12. Mudanças</h2>
      <p>
        Mudanças relevantes nesta política serão avisadas no site, com pedido de novo aceite. Veja também os{" "}
        <Link href="/termos">Termos de Uso</Link>.
      </p>
    </LegalPage>
  );
}
