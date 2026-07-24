import { createFileRoute } from "@tanstack/react-router";

import { PaginaLegal } from "./politica-de-privacidade";

export const Route = createFileRoute("/termos-de-uso")({
  component: TermosDeUso,
});

function TermosDeUso() {
  return (
    <PaginaLegal titulo="Termos de Uso">
      <p>
        Ao usar o <b>Marca Aí</b>, você concorda com estes Termos. Leia com atenção.
      </p>
      <h2>1. O serviço</h2>
      <p>
        O Marca Aí é um assistente de organização financeira pessoal que funciona via WhatsApp e painel
        web. Ele registra lançamentos informados por você, envia lembretes e gera relatórios.
      </p>
      <h2>2. O que o Marca Aí NÃO é</h2>
      <ul>
        <li>Não é instituição financeira e não movimenta dinheiro.</li>
        <li>Não é consultoria de investimentos: as dicas são educacionais e genéricas.</li>
        <li>Não substitui contador, advogado ou consultor financeiro profissional.</li>
      </ul>
      <h2>3. Assinatura e cancelamento</h2>
      <ul>
        <li>Plano único de R$ 19,90/mês, cobrado via Kiwify.</li>
        <li>Teste grátis de 7 dias a partir do cadastro; cancelando dentro do prazo, nada é cobrado.</li>
        <li>Você pode cancelar a qualquer momento na página de planos, sem fidelidade.</li>
        <li>Após o cancelamento, o acesso permanece até o fim do período já pago.</li>
      </ul>
      <h2>4. Responsabilidades do usuário</h2>
      <ul>
        <li>Manter seus dados de acesso em sigilo.</li>
        <li>Informar lançamentos verdadeiros — os relatórios refletem o que você registra.</li>
        <li>Não usar o serviço para atividades ilegais.</li>
      </ul>
      <h2>5. Limitação de responsabilidade</h2>
      <p>
        O Marca Aí é fornecido “como está”. A interpretação por IA pode ocasionalmente errar uma
        categoria ou valor — confira seus lançamentos no painel. Não nos responsabilizamos por decisões
        financeiras tomadas com base nos relatórios.
      </p>
      <h2>6. Alterações</h2>
      <p>
        Podemos atualizar estes Termos. Mudanças relevantes serão avisadas pelo próprio WhatsApp ou
        e-mail com antecedência razoável.
      </p>
    </PaginaLegal>
  );
}
