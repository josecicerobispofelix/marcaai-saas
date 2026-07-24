import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { BadgeCheck, Check, ExternalLink } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { obterContexto } from "@/lib/api/perfil.functions";
import { PLANO, checkoutUrl, statusAcesso } from "@/lib/planos";

export const Route = createFileRoute("/_authenticated/planos/")({
  component: Planos,
});

function Planos() {
  const { data: contexto } = useQuery({
    queryKey: ["contexto"],
    queryFn: () => obterContexto(),
  });

  const acesso = contexto ? statusAcesso(contexto.profile, contexto.assinatura) : null;

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="font-display text-2xl font-bold">Planos</h1>

      {/* Status atual */}
      <Card>
        <CardHeader>
          <CardTitle>Seu acesso</CardTitle>
        </CardHeader>
        <CardContent>
          {!acesso ? (
            <p className="text-sm text-muted-foreground">Carregando…</p>
          ) : acesso.tipo === "ativa" ? (
            <div className="flex items-center gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4">
              <BadgeCheck className="h-6 w-6 text-primary" />
              <div>
                <p className="text-sm font-semibold">Assinatura ativa 🎉</p>
                <p className="text-xs text-muted-foreground">
                  {acesso.validaAte
                    ? `Renovação em ${new Date(acesso.validaAte).toLocaleDateString("pt-BR")}`
                    : "Renovação automática mensal via Kiwify"}
                </p>
              </div>
            </div>
          ) : acesso.tipo === "trial" ? (
            <div className="rounded-xl border border-warning/40 bg-warning/10 p-4">
              <p className="text-sm font-semibold">
                Teste grátis — {acesso.diasRestantes}{" "}
                {acesso.diasRestantes === 1 ? "dia restante" : "dias restantes"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Assine agora e não perca o embalo quando o teste acabar.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-4">
              <p className="text-sm font-semibold">Acesso expirado</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Seus dados continuam guardados. Assine pra voltar de onde parou.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Plano único */}
      <Card className="border-primary/40">
        <CardContent className="p-8 text-center">
          <p className="font-display text-lg font-bold">Plano Marca Aí</p>
          <p className="mt-2 font-display text-4xl font-extrabold text-primary">
            {PLANO.precoFormatado}
            <span className="text-base font-medium text-muted-foreground">/mês</span>
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {PLANO.trialDias} dias grátis · cancele quando quiser · sem fidelidade
          </p>

          <ul className="mx-auto mt-6 max-w-xs space-y-2 text-left text-sm text-muted-foreground">
            {[
              "Registro ilimitado por texto e áudio no WhatsApp",
              "Categorias automáticas por IA",
              "Contas fixas com lembrete de vencimento",
              "Painel com gráficos e lucro real",
              "Meta mensal + resumo semanal automático",
              "Relatório mensal em PDF",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                {item}
              </li>
            ))}
          </ul>

          {acesso?.tipo !== "ativa" && (
            <Button size="lg" asChild className="mt-7 w-full">
              <a href={checkoutUrl()}>Assinar por {PLANO.precoFormatado}/mês</a>
            </Button>
          )}
          <p className="mt-3 text-xs text-muted-foreground">
            Importante: use na Kiwify o mesmo e-mail da sua conta aqui (
            {contexto?.profile?.email ?? "seu e-mail"}) — a ativação é automática.
          </p>
        </CardContent>
      </Card>

      {/* Cancelamento */}
      <Card>
        <CardHeader>
          <CardTitle>Quer cancelar?</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          <p>
            Sem drama e sem letra miúda: o cancelamento é feito pela Kiwify, no e-mail de confirmação
            da compra (botão “gerenciar assinatura”). Cancelou, o acesso segue até o fim do período já
            pago — e seus dados ficam guardados por 30 dias se quiser voltar.
          </p>
          <a
            href="https://dashboard.kiwify.com.br/"
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-flex items-center gap-1 text-primary hover:underline"
          >
            Abrir portal da Kiwify <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </CardContent>
      </Card>
    </div>
  );
}
