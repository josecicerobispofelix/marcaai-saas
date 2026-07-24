import { Link, createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/politica-de-privacidade")({
  component: PoliticaPrivacidade,
});

function PoliticaPrivacidade() {
  return (
    <PaginaLegal titulo="Política de Privacidade">
      <p>
        Esta Política descreve como o <b>Marca Aí</b> coleta, usa e protege seus dados pessoais, em
        conformidade com a Lei Geral de Proteção de Dados (LGPD — Lei nº 13.709/2018).
      </p>
      <h2>1. Dados que coletamos</h2>
      <ul>
        <li>Dados de cadastro: nome, e-mail e número de WhatsApp.</li>
        <li>Dados financeiros informados por você: ganhos, despesas, contas fixas e metas.</li>
        <li>Mensagens trocadas com o assistente no WhatsApp, usadas apenas para registrar e responder.</li>
        <li>Dados de pagamento processados pela Kiwify (não armazenamos dados de cartão).</li>
      </ul>
      <h2>2. Como usamos seus dados</h2>
      <ul>
        <li>Para registrar e organizar seus lançamentos financeiros.</li>
        <li>Para enviar lembretes de vencimento e resumos que você configurou.</li>
        <li>Para gerar gráficos e relatórios no seu painel.</li>
        <li>Para dar suporte e melhorar o serviço.</li>
      </ul>
      <h2>3. Compartilhamento</h2>
      <p>
        Não vendemos seus dados. Compartilhamos apenas com os provedores necessários para o serviço
        funcionar: Supabase (banco de dados), Kiwify (pagamentos), provedores de IA (interpretação das
        mensagens) e a infraestrutura de WhatsApp. Todos sob contrato e apenas o mínimo necessário.
      </p>
      <h2>4. Segurança</h2>
      <p>
        Seus dados ficam em banco PostgreSQL com criptografia em trânsito e em repouso e isolamento por
        usuário (Row Level Security): cada pessoa só acessa os próprios lançamentos.
      </p>
      <h2>5. Seus direitos</h2>
      <p>
        Você pode solicitar acesso, correção ou exclusão dos seus dados a qualquer momento pelo e-mail
        de suporte. Ao cancelar a conta, seus dados são excluídos definitivamente em até 30 dias.
      </p>
      <h2>6. Contato</h2>
      <p>Dúvidas sobre esta política? Fale com a gente pelo e-mail de suporte informado na compra.</p>
    </PaginaLegal>
  );
}

export function PaginaLegal({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-2xl px-4 py-16">
        <Link to="/" className="mb-8 flex items-center gap-2.5">
          <img src="/logo.svg" alt="Marca Aí" className="h-8 w-8" />
          <span className="font-display font-bold text-foreground">
            marca <span className="text-primary">aí</span>
          </span>
        </Link>
        <h1 className="font-display text-3xl font-bold text-foreground">{titulo}</h1>
        <div className="prose-legal mt-8 space-y-4 text-sm leading-relaxed text-muted-foreground [&_h2]:mt-8 [&_h2]:font-display [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-foreground [&_li]:ml-5 [&_li]:list-disc">
          {children}
        </div>
      </div>
    </div>
  );
}
