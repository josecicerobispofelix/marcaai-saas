import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { AlarmClock, ArrowDownRight, ArrowUpRight, Target, TrendingUp } from "lucide-react";
import { useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { MesSelector } from "@/components/MesSelector";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { listarContasFixas } from "@/lib/api/contas.functions";
import { listarLancamentos } from "@/lib/api/lancamentos.functions";
import { obterMeta } from "@/lib/api/metas.functions";
import { corCategoria } from "@/lib/categorias";
import { formatarBRL } from "@/lib/utils";
import { mesAtual } from "@/lib/moeda";

export const Route = createFileRoute("/_authenticated/dashboard/")({
  component: Dashboard,
});

function Dashboard() {
  const [mes, setMes] = useState(mesAtual());

  const { data: lancamentos = [] } = useQuery({
    queryKey: ["lancamentos", mes],
    queryFn: () => listarLancamentos({ data: { mes } }),
  });
  const { data: contas = [] } = useQuery({
    queryKey: ["contas", mes],
    queryFn: () => listarContasFixas({ data: { mes } }),
  });
  const { data: meta } = useQuery({
    queryKey: ["meta", mes],
    queryFn: () => obterMeta({ data: { mes } }),
  });

  const ganhos = lancamentos.filter((l) => l.tipo === "ganho");
  const despesas = lancamentos.filter((l) => l.tipo === "despesa");
  const totalGanhos = ganhos.reduce((s, l) => s + Number(l.valor), 0);
  const totalDespesas = despesas.reduce((s, l) => s + Number(l.valor), 0);
  const lucroReal = totalGanhos - totalDespesas;

  const contasPendentes = contas.filter((c) => c.ativa && !c.pagaNoMes);
  const progressoMeta = meta ? Math.min(100, (totalGanhos / Number(meta.valor)) * 100) : null;

  // evolução semanal: semanas do mês (dias 1-7, 8-14, 15-21, 22-28, 29+)
  const semanas = [0, 0, 0, 0, 0].map((_, i) => ({
    nome: `Sem ${i + 1}`,
    ganhos: 0,
    despesas: 0,
  }));
  for (const l of lancamentos) {
    const dia = Number(l.data.slice(8, 10));
    const idx = Math.min(4, Math.floor((dia - 1) / 7));
    if (l.tipo === "ganho") semanas[idx].ganhos += Number(l.valor);
    else semanas[idx].despesas += Number(l.valor);
  }

  // cenário do mês: saldo acumulado por dia
  const porDia = new Map<string, number>();
  for (const l of lancamentos) {
    const delta = l.tipo === "ganho" ? Number(l.valor) : -Number(l.valor);
    porDia.set(l.data, (porDia.get(l.data) ?? 0) + delta);
  }
  const dias = [...porDia.keys()].sort();
  let acumulado = 0;
  const cenario = dias.map((d) => {
    acumulado += porDia.get(d) ?? 0;
    return { dia: d.slice(8, 10), saldo: Math.round(acumulado * 100) / 100 };
  });

  // onde mais gasto
  const porCategoria = new Map<string, number>();
  for (const l of despesas) {
    porCategoria.set(l.categoria, (porCategoria.get(l.categoria) ?? 0) + Number(l.valor));
  }
  const pizza = [...porCategoria.entries()]
    .map(([categoria, valor]) => ({ categoria, valor: Math.round(valor * 100) / 100 }))
    .sort((a, b) => b.valor - a.valor);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold">Dashboard</h1>
        <MesSelector mes={mes} onChange={setMes} />
      </div>

      {/* Cards resumo */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <ResumoCard
          titulo="Entradas"
          valor={formatarBRL(totalGanhos)}
          icone={<ArrowUpRight className="h-4 w-4 text-primary" />}
        />
        <ResumoCard
          titulo="Saídas"
          valor={formatarBRL(totalDespesas)}
          icone={<ArrowDownRight className="h-4 w-4 text-destructive" />}
        />
        <ResumoCard
          titulo="Lucro real"
          valor={formatarBRL(lucroReal)}
          destaque={lucroReal >= 0 ? "positivo" : "negativo"}
          icone={<TrendingUp className="h-4 w-4 text-primary" />}
        />
        <Link to="/contas-fixas" className="block">
          <ResumoCard
            titulo="Contas pendentes"
            valor={String(contasPendentes.length)}
            icone={<AlarmClock className="h-4 w-4 text-warning" />}
          />
        </Link>
      </div>

      {/* Meta */}
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle className="flex items-center gap-2">
            <Target className="h-4 w-4 text-primary" /> Meta do mês
          </CardTitle>
          <Link to="/metas" className="text-xs text-primary hover:underline">
            {meta ? "Ajustar meta" : "Definir meta"}
          </Link>
        </CardHeader>
        <CardContent>
          {meta && progressoMeta !== null ? (
            <>
              <div className="flex items-baseline justify-between text-sm">
                <span className="font-semibold text-foreground">{formatarBRL(totalGanhos)}</span>
                <span className="text-muted-foreground">de {formatarBRL(Number(meta.valor))}</span>
              </div>
              <div className="mt-2 h-3 overflow-hidden rounded-full bg-secondary">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${progressoMeta}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {progressoMeta >= 100
                  ? "Meta batida! 🏆 Bora aumentar o desafio?"
                  : `Faltam ${formatarBRL(Math.max(0, Number(meta.valor) - totalGanhos))} pra bater a meta.`}
              </p>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              Sem meta pra esse mês. Defina uma e acompanhe a barra enchendo. 🎯
            </p>
          )}
        </CardContent>
      </Card>

      {/* Gráficos */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Entradas x Saídas por semana</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={semanas}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="nome" stroke="var(--muted-foreground)" fontSize={12} />
                <YAxis stroke="var(--muted-foreground)" fontSize={12} width={70} />
                <Tooltip
                  formatter={(v: number) => formatarBRL(v)}
                  contentStyle={{
                    background: "var(--popover)",
                    border: "1px solid var(--border)",
                    borderRadius: 12,
                    color: "var(--foreground)",
                  }}
                />
                <Legend />
                <Bar dataKey="ganhos" name="Ganhos" fill="var(--chart-1)" radius={[6, 6, 0, 0]} />
                <Bar dataKey="despesas" name="Despesas" fill="var(--chart-2)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Onde mais gasto</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            {pizza.length === 0 ? (
              <p className="flex h-full items-center justify-center text-sm text-muted-foreground">
                Registre despesas pra descobrir seus vazamentos. 🔍
              </p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pizza}
                    dataKey="valor"
                    nameKey="categoria"
                    innerRadius="55%"
                    outerRadius="80%"
                    paddingAngle={3}
                  >
                    {pizza.map((f) => (
                      <Cell key={f.categoria} fill={corCategoria(f.categoria)} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(v: number) => formatarBRL(v)}
                    contentStyle={{
                      background: "var(--popover)",
                      border: "1px solid var(--border)",
                      borderRadius: 12,
                      color: "var(--foreground)",
                    }}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Cenário do mês (saldo acumulado)</CardTitle>
        </CardHeader>
        <CardContent className="h-64">
          {cenario.length === 0 ? (
            <p className="flex h-full items-center justify-center text-sm text-muted-foreground">
              Seus primeiros lançamentos desenham essa curva. 📈
            </p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={cenario}>
                <defs>
                  <linearGradient id="saldoGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="dia" stroke="var(--muted-foreground)" fontSize={12} />
                <YAxis stroke="var(--muted-foreground)" fontSize={12} width={70} />
                <Tooltip
                  formatter={(v: number) => formatarBRL(v)}
                  labelFormatter={(d) => `Dia ${d}`}
                  contentStyle={{
                    background: "var(--popover)",
                    border: "1px solid var(--border)",
                    borderRadius: 12,
                    color: "var(--foreground)",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="saldo"
                  name="Saldo"
                  stroke="var(--chart-1)"
                  strokeWidth={2}
                  fill="url(#saldoGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function ResumoCard({
  titulo,
  valor,
  icone,
  destaque,
}: {
  titulo: string;
  valor: string;
  icone: React.ReactNode;
  destaque?: "positivo" | "negativo";
}) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">{titulo}</p>
          {icone}
        </div>
        <p
          className={
            "mt-1.5 truncate font-display text-lg font-bold " +
            (destaque === "positivo"
              ? "text-primary"
              : destaque === "negativo"
                ? "text-destructive"
                : "text-foreground")
          }
        >
          {valor}
        </p>
      </CardContent>
    </Card>
  );
}
