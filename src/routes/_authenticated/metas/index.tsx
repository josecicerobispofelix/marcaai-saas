import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Target } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { MesSelector } from "@/components/MesSelector";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { listarLancamentos } from "@/lib/api/lancamentos.functions";
import { obterMeta, salvarMeta } from "@/lib/api/metas.functions";
import { mesAtual, parseValorBR } from "@/lib/moeda";
import { formatarBRL } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/metas/")({
  component: Metas,
});

function Metas() {
  const [mes, setMes] = useState(mesAtual());
  const [valorMeta, setValorMeta] = useState("");
  const queryClient = useQueryClient();

  const { data: meta } = useQuery({
    queryKey: ["meta", mes],
    queryFn: () => obterMeta({ data: { mes } }),
  });
  const { data: lancamentos = [] } = useQuery({
    queryKey: ["lancamentos", mes],
    queryFn: () => listarLancamentos({ data: { mes } }),
  });

  const salvar = useMutation({
    mutationFn: () => {
      const v = parseValorBR(valorMeta);
      if (v === null) throw new Error("Valor inválido. Ex.: 4000 ou 4.000,00.");
      return salvarMeta({ data: { mes, valor: v } });
    },
    onSuccess: () => {
      toast.success("Meta salva! Agora é acelerar. 🏁");
      setValorMeta("");
      void queryClient.invalidateQueries({ queryKey: ["meta"] });
    },
    onError: (e: Error) => toast.error("Não deu pra salvar", { description: e.message }),
  });

  const totalGanhos = lancamentos
    .filter((l) => l.tipo === "ganho")
    .reduce((s, l) => s + Number(l.valor), 0);
  const progresso = meta ? Math.min(100, (totalGanhos / Number(meta.valor)) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold">Metas</h1>
        <MesSelector mes={mes} onChange={setMes} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-4 w-4 text-primary" /> Meta de ganhos do mês
          </CardTitle>
        </CardHeader>
        <CardContent>
          {meta ? (
            <>
              <div className="flex items-baseline justify-between">
                <span className="font-display text-2xl font-bold text-primary">
                  {formatarBRL(totalGanhos)}
                </span>
                <span className="text-sm text-muted-foreground">
                  meta: {formatarBRL(Number(meta.valor))}
                </span>
              </div>
              <div className="mt-3 h-4 overflow-hidden rounded-full bg-secondary">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${progresso}%` }}
                />
              </div>
              <p className="mt-3 text-sm text-muted-foreground">
                {progresso >= 100 ? (
                  <>Meta batida! 🏆 Que tal subir a régua no próximo mês?</>
                ) : (
                  <>
                    Você está em <b>{progresso.toFixed(0)}%</b>. Faltam{" "}
                    <b>{formatarBRL(Math.max(0, Number(meta.valor) - totalGanhos))}</b> — continua no
                    corre que dá!
                  </>
                )}
              </p>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              Nenhuma meta pra esse mês ainda. Definir uma meta muda o jogo: você passa a dirigir
              olhando pro placar. 🎯
            </p>
          )}

          <div className="mt-6 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
            <div className="space-y-1.5">
              <Label htmlFor="meta">{meta ? "Ajustar meta (R$)" : "Definir meta (R$)"}</Label>
              <Input
                id="meta"
                value={valorMeta}
                onChange={(e) => setValorMeta(e.target.value)}
                placeholder="Ex.: 4.000,00"
                inputMode="decimal"
              />
              <p className="text-xs text-muted-foreground">
                Quanto você quer ganhar nesse mês. Seja ambicioso, mas realista.
              </p>
            </div>
            <Button onClick={() => salvar.mutate()} disabled={salvar.isPending}>
              {salvar.isPending ? "Salvando…" : "Salvar meta"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
