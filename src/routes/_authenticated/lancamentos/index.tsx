import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowDownRight, ArrowUpRight, MessageCircle, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { MesSelector } from "@/components/MesSelector";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  criarLancamento,
  excluirLancamento,
  listarLancamentos,
} from "@/lib/api/lancamentos.functions";
import { CATEGORIAS_DESPESA, CATEGORIAS_GANHO } from "@/lib/categorias";
import { hojeISO, mesAtual, parseValorBR } from "@/lib/moeda";
import { formatarBRL, formatarData } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/lancamentos/")({
  component: Lancamentos,
});

function Lancamentos() {
  const [mes, setMes] = useState(mesAtual());
  const [formAberto, setFormAberto] = useState(false);
  const queryClient = useQueryClient();

  const { data: lancamentos = [], isLoading } = useQuery({
    queryKey: ["lancamentos", mes],
    queryFn: () => listarLancamentos({ data: { mes } }),
  });

  const excluir = useMutation({
    mutationFn: (id: string) => excluirLancamento({ data: { id } }),
    onSuccess: () => {
      toast.success("Lançamento excluído.");
      void queryClient.invalidateQueries({ queryKey: ["lancamentos"] });
    },
    onError: (e: Error) => toast.error("Não deu pra excluir", { description: e.message }),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold">Lançamentos</h1>
        <div className="flex items-center gap-2">
          <MesSelector mes={mes} onChange={setMes} />
          <Button onClick={() => setFormAberto((v) => !v)}>
            <Plus /> Novo
          </Button>
        </div>
      </div>

      {formAberto && (
        <FormLancamento
          onSalvo={() => {
            setFormAberto(false);
            void queryClient.invalidateQueries({ queryKey: ["lancamentos"] });
          }}
        />
      )}

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <p className="p-8 text-center text-sm text-muted-foreground">Carregando…</p>
          ) : lancamentos.length === 0 ? (
            <div className="p-10 text-center">
              <MessageCircle className="mx-auto h-8 w-8 text-muted-foreground" />
              <p className="mt-3 text-sm text-muted-foreground">
                Nenhum lançamento nesse mês ainda. Manda um “ganhei 100 hoje” no WhatsApp ou clique em{" "}
                <b>Novo</b> aqui em cima. 😉
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {lancamentos.map((l) => (
                <li key={l.id} className="flex items-center gap-3 px-4 py-3">
                  <span
                    className={
                      "rounded-xl p-2 " +
                      (l.tipo === "ganho" ? "bg-primary/10" : "bg-destructive/10")
                    }
                  >
                    {l.tipo === "ganho" ? (
                      <ArrowUpRight className="h-4 w-4 text-primary" />
                    ) : (
                      <ArrowDownRight className="h-4 w-4 text-destructive" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium capitalize">
                      {l.categoria}
                      {l.descricao ? (
                        <span className="font-normal text-muted-foreground"> · {l.descricao}</span>
                      ) : null}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatarData(l.data)}
                      {l.origem === "whatsapp" && " · via WhatsApp 💬"}
                    </p>
                  </div>
                  <span
                    className={
                      "font-display text-sm font-semibold " +
                      (l.tipo === "ganho" ? "text-primary" : "text-destructive")
                    }
                  >
                    {l.tipo === "ganho" ? "+" : "−"}
                    {formatarBRL(Number(l.valor))}
                  </span>
                  <button
                    onClick={() => excluir.mutate(l.id)}
                    className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                    aria-label="Excluir lançamento"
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

function FormLancamento({ onSalvo }: { onSalvo: () => void }) {
  const [tipo, setTipo] = useState<"ganho" | "despesa">("despesa");
  const [valor, setValor] = useState("");
  const [categoria, setCategoria] = useState<string>(CATEGORIAS_DESPESA[0]);
  const [descricao, setDescricao] = useState("");
  const [data, setData] = useState(hojeISO());

  const criar = useMutation({
    mutationFn: () => {
      const v = parseValorBR(valor);
      if (v === null) throw new Error("Valor inválido. Use algo como 40 ou 40,50.");
      return criarLancamento({
        data: { tipo, valor: v, categoria, descricao: descricao.trim() || undefined, data },
      });
    },
    onSuccess: () => {
      toast.success("Marcado! ✅");
      onSalvo();
    },
    onError: (e: Error) => toast.error("Não deu pra salvar", { description: e.message }),
  });

  const categorias = tipo === "ganho" ? CATEGORIAS_GANHO : CATEGORIAS_DESPESA;

  return (
    <Card>
      <CardContent className="p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Tipo</Label>
            <div className="grid grid-cols-2 rounded-xl bg-secondary p-1 text-sm font-medium">
              <button
                type="button"
                onClick={() => {
                  setTipo("ganho");
                  setCategoria(CATEGORIAS_GANHO[0]);
                }}
                className={`rounded-lg py-2 ${tipo === "ganho" ? "bg-card text-primary shadow" : "text-muted-foreground"}`}
              >
                Ganho
              </button>
              <button
                type="button"
                onClick={() => {
                  setTipo("despesa");
                  setCategoria(CATEGORIAS_DESPESA[0]);
                }}
                className={`rounded-lg py-2 ${tipo === "despesa" ? "bg-card text-destructive shadow" : "text-muted-foreground"}`}
              >
                Despesa
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="valor">Valor (R$)</Label>
            <Input
              id="valor"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              placeholder="Ex.: 40,50"
              inputMode="decimal"
            />
            <p className="text-xs text-muted-foreground">Pode usar vírgula: 40,50.</p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="categoria">Categoria</Label>
            <select
              id="categoria"
              value={categoria}
              onChange={(e) => setCategoria(e.target.value)}
              className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm capitalize text-foreground"
            >
              {categorias.map((c) => (
                <option key={c} value={c} className="capitalize">
                  {c}
                </option>
              ))}
            </select>
            <p className="text-xs text-muted-foreground">
              A mesma lista que a IA usa no WhatsApp.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="data">Data</Label>
            <Input id="data" type="date" value={data} onChange={(e) => setData(e.target.value)} />
            <p className="text-xs text-muted-foreground">Quando aconteceu o ganho/gasto.</p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="descricao">Descrição (opcional)</Label>
            <Input
              id="descricao"
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder="Ex.: troca de óleo, corrida aeroporto…"
              maxLength={200}
            />
            <p className="text-xs text-muted-foreground">Um lembrete curto pra você se achar depois.</p>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <Button onClick={() => criar.mutate()} disabled={criar.isPending}>
            {criar.isPending ? "Salvando…" : "Salvar lançamento"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
