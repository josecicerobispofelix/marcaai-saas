import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Printer } from "lucide-react";
import { useState } from "react";

import { MesSelector } from "@/components/MesSelector";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { listarContasFixas } from "@/lib/api/contas.functions";
import { listarLancamentos } from "@/lib/api/lancamentos.functions";
import { mesAtual, nomeDoMes } from "@/lib/moeda";
import { formatarBRL } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/relatorios/")({
  component: Relatorios,
});

function Relatorios() {
  const [mes, setMes] = useState(mesAtual());

  const { data: lancamentos = [] } = useQuery({
    queryKey: ["lancamentos", mes],
    queryFn: () => listarLancamentos({ data: { mes } }),
  });
  const { data: contas = [] } = useQuery({
    queryKey: ["contas", mes],
    queryFn: () => listarContasFixas({ data: { mes } }),
  });

  const ganhos = lancamentos.filter((l) => l.tipo === "ganho");
  const despesas = lancamentos.filter((l) => l.tipo === "despesa");
  const totalGanhos = ganhos.reduce((s, l) => s + Number(l.valor), 0);
  const totalDespesas = despesas.reduce((s, l) => s + Number(l.valor), 0);

  function porCategoria(itens: typeof lancamentos) {
    const mapa = new Map<string, { total: number; qtd: number }>();
    for (const l of itens) {
      const atual = mapa.get(l.categoria) ?? { total: 0, qtd: 0 };
      mapa.set(l.categoria, { total: atual.total + Number(l.valor), qtd: atual.qtd + 1 });
    }
    return [...mapa.entries()].sort((a, b) => b[1].total - a[1].total);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <h1 className="font-display text-2xl font-bold">Relatórios</h1>
        <div className="flex items-center gap-2">
          <MesSelector mes={mes} onChange={setMes} />
          <Button onClick={() => window.print()}>
            <Printer /> Imprimir / PDF
          </Button>
        </div>
      </div>

      {/* Cabeçalho do relatório (aparece na impressão) */}
      <div className="hidden print:block">
        <h1 className="font-display text-xl font-bold">Marca Aí — Relatório mensal</h1>
        <p className="text-sm capitalize text-muted-foreground">{nomeDoMes(mes)}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Resumo do mês — <span className="capitalize">{nomeDoMes(mes)}</span></CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-primary/10 p-4">
              <p className="text-xs text-muted-foreground">Entradas</p>
              <p className="mt-1 font-display font-bold text-primary">{formatarBRL(totalGanhos)}</p>
            </div>
            <div className="rounded-xl bg-destructive/10 p-4">
              <p className="text-xs text-muted-foreground">Saídas</p>
              <p className="mt-1 font-display font-bold text-destructive">
                {formatarBRL(totalDespesas)}
              </p>
            </div>
            <div className="rounded-xl bg-secondary p-4">
              <p className="text-xs text-muted-foreground">Lucro real</p>
              <p
                className={
                  "mt-1 font-display font-bold " +
                  (totalGanhos - totalDespesas >= 0 ? "text-primary" : "text-destructive")
                }
              >
                {formatarBRL(totalGanhos - totalDespesas)}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 print:grid-cols-2">
        <TabelaCategorias titulo="Ganhos por categoria" linhas={porCategoria(ganhos)} total={totalGanhos} />
        <TabelaCategorias titulo="Despesas por categoria" linhas={porCategoria(despesas)} total={totalDespesas} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Contas fixas do mês</CardTitle>
        </CardHeader>
        <CardContent>
          {contas.filter((c) => c.ativa).length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhuma conta fixa cadastrada.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted-foreground">
                  <th className="pb-2">Conta</th>
                  <th className="pb-2">Vencimento</th>
                  <th className="pb-2 text-right">Valor</th>
                  <th className="pb-2 text-right">Status</th>
                </tr>
              </thead>
              <tbody>
                {contas
                  .filter((c) => c.ativa)
                  .map((c) => (
                    <tr key={c.id} className="border-b border-border/50">
                      <td className="py-2">{c.nome}</td>
                      <td className="py-2">dia {c.dia_vencimento}</td>
                      <td className="py-2 text-right">{formatarBRL(Number(c.valor))}</td>
                      <td className="py-2 text-right">
                        {c.pagaNoMes ? (
                          <span className="text-primary">paga ✅</span>
                        ) : (
                          <span className="text-warning">pendente</span>
                        )}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground print:mt-8">
        Gerado pelo Marca Aí · marcai.appsrapidos.com.br
      </p>
    </div>
  );
}

function TabelaCategorias({
  titulo,
  linhas,
  total,
}: {
  titulo: string;
  linhas: [string, { total: number; qtd: number }][];
  total: number;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{titulo}</CardTitle>
      </CardHeader>
      <CardContent>
        {linhas.length === 0 ? (
          <p className="text-sm text-muted-foreground">Sem registros nesse mês.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs text-muted-foreground">
                <th className="pb-2">Categoria</th>
                <th className="pb-2 text-right">Qtd</th>
                <th className="pb-2 text-right">Total</th>
                <th className="pb-2 text-right">%</th>
              </tr>
            </thead>
            <tbody>
              {linhas.map(([categoria, info]) => (
                <tr key={categoria} className="border-b border-border/50">
                  <td className="py-2 capitalize">{categoria}</td>
                  <td className="py-2 text-right">{info.qtd}</td>
                  <td className="py-2 text-right">{formatarBRL(info.total)}</td>
                  <td className="py-2 text-right">
                    {total > 0 ? `${((info.total / total) * 100).toFixed(0)}%` : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </CardContent>
    </Card>
  );
}
