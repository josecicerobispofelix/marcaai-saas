import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { CalendarClock, Check, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { MesSelector } from "@/components/MesSelector";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  criarContaFixa,
  excluirContaFixa,
  listarContasFixas,
  marcarContaPaga,
} from "@/lib/api/contas.functions";
import { mesAtual, parseValorBR } from "@/lib/moeda";
import { formatarBRL } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/contas-fixas/")({
  component: ContasFixas,
});

function ContasFixas() {
  const [mes, setMes] = useState(mesAtual());
  const [formAberto, setFormAberto] = useState(false);
  const queryClient = useQueryClient();

  const { data: contas = [], isLoading } = useQuery({
    queryKey: ["contas", mes],
    queryFn: () => listarContasFixas({ data: { mes } }),
  });

  const marcar = useMutation({
    mutationFn: (args: { contaId: string; paga: boolean }) =>
      marcarContaPaga({ data: { contaId: args.contaId, mes, paga: args.paga } }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["contas"] }),
    onError: (e: Error) => toast.error("Não deu pra atualizar", { description: e.message }),
  });

  const excluir = useMutation({
    mutationFn: (id: string) => excluirContaFixa({ data: { id } }),
    onSuccess: () => {
      toast.success("Conta removida.");
      void queryClient.invalidateQueries({ queryKey: ["contas"] });
    },
    onError: (e: Error) => toast.error("Não deu pra excluir", { description: e.message }),
  });

  const ativas = contas.filter((c) => c.ativa);
  const totalMes = ativas.reduce((s, c) => s + Number(c.valor), 0);
  const pendentes = ativas.filter((c) => !c.pagaNoMes);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold">Contas fixas</h1>
        <div className="flex items-center gap-2">
          <MesSelector mes={mes} onChange={setMes} />
          <Button onClick={() => setFormAberto((v) => !v)}>
            <Plus /> Nova conta
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Total do mês</p>
            <p className="mt-1 font-display text-lg font-bold">{formatarBRL(totalMes)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Pendentes</p>
            <p className="mt-1 font-display text-lg font-bold text-warning">
              {pendentes.length} {pendentes.length === 1 ? "conta" : "contas"}
            </p>
          </CardContent>
        </Card>
      </div>

      {formAberto && (
        <FormConta
          onSalvo={() => {
            setFormAberto(false);
            void queryClient.invalidateQueries({ queryKey: ["contas"] });
          }}
        />
      )}

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <p className="p-8 text-center text-sm text-muted-foreground">Carregando…</p>
          ) : ativas.length === 0 ? (
            <div className="p-10 text-center">
              <CalendarClock className="mx-auto h-8 w-8 text-muted-foreground" />
              <p className="mt-3 text-sm text-muted-foreground">
                Cadastre internet, aluguel, financiamento… e receba lembrete antes de vencer. Adeus
                juros. 👋
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {ativas.map((c) => (
                <li key={c.id} className="flex items-center gap-3 px-4 py-3">
                  <button
                    onClick={() => marcar.mutate({ contaId: c.id, paga: !c.pagaNoMes })}
                    className={
                      "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors " +
                      (c.pagaNoMes
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border hover:border-primary")
                    }
                    aria-label={c.pagaNoMes ? "Desmarcar pagamento" : "Marcar como paga"}
                  >
                    {c.pagaNoMes && <Check className="h-3.5 w-3.5" />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p
                      className={
                        "truncate text-sm font-medium " +
                        (c.pagaNoMes ? "text-muted-foreground line-through" : "")
                      }
                    >
                      {c.nome}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Vence dia {c.dia_vencimento}
                      {c.pagaNoMes ? " · paga ✅" : ""}
                    </p>
                  </div>
                  <span className="font-display text-sm font-semibold">
                    {formatarBRL(Number(c.valor))}
                  </span>
                  <button
                    onClick={() => excluir.mutate(c.id)}
                    className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                    aria-label="Excluir conta"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function FormConta({ onSalvo }: { onSalvo: () => void }) {
  const [nome, setNome] = useState("");
  const [valor, setValor] = useState("");
  const [dia, setDia] = useState("10");

  const criar = useMutation({
    mutationFn: () => {
      const v = parseValorBR(valor);
      if (v === null) throw new Error("Valor inválido. Use algo como 99,90.");
      const d = Number(dia);
      if (!Number.isInteger(d) || d < 1 || d > 31) throw new Error("Dia de vencimento entre 1 e 31.");
      if (!nome.trim()) throw new Error("Dê um nome pra conta (ex.: Internet).");
      return criarContaFixa({ data: { nome: nome.trim(), valor: v, dia_vencimento: d } });
    },
    onSuccess: () => {
      toast.success("Conta cadastrada! Vamos te lembrar antes de vencer. ⏰");
      onSalvo();
    },
    onError: (e: Error) => toast.error("Não deu pra salvar", { description: e.message }),
  });

  return (
    <Card>
      <CardContent className="p-5">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="nome">Nome da conta</Label>
            <Input
              id="nome"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex.: Internet, Aluguel"
            />
            <p className="text-xs text-muted-foreground">Como ela aparece nos lembretes.</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="valorConta">Valor (R$)</Label>
            <Input
              id="valorConta"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              placeholder="Ex.: 99,90"
              inputMode="decimal"
            />
            <p className="text-xs text-muted-foreground">Valor aproximado, dá pra ajustar depois.</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="dia">Dia do vencimento</Label>
            <Input
              id="dia"
              type="number"
              min={1}
              max={31}
              value={dia}
              onChange={(e) => setDia(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">Ex.: 10 = todo dia 10.</p>
          </div>
        </div>
        <div className="mt-5 flex justify-end">
          <Button onClick={() => criar.mutate()} disabled={criar.isPending}>
            {criar.isPending ? "Salvando…" : "Salvar conta"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
