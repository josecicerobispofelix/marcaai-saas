import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, MessageCircle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { obterContexto, salvarWhatsapp } from "@/lib/api/perfil.functions";

export const Route = createFileRoute("/_authenticated/whatsapp/")({
  component: WhatsappPage,
});

function WhatsappPage() {
  const [numero, setNumero] = useState("");
  const queryClient = useQueryClient();

  const { data: contexto } = useQuery({
    queryKey: ["contexto"],
    queryFn: () => obterContexto(),
  });

  const salvar = useMutation({
    mutationFn: () => salvarWhatsapp({ data: { whatsapp: numero } }),
    onSuccess: () => {
      toast.success("Número conectado! Agora é só mandar mensagem. 💬");
      setNumero("");
      void queryClient.invalidateQueries({ queryKey: ["contexto"] });
    },
    onError: (e: Error) => toast.error("Não deu pra salvar", { description: e.message }),
  });

  const conectado = contexto?.profile?.whatsapp;

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="font-display text-2xl font-bold">WhatsApp</h1>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageCircle className="h-4 w-4 text-primary" /> Seu número
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {conectado ? (
            <div className="flex items-center gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4">
              <CheckCircle2 className="h-5 w-5 text-primary" />
              <div>
                <p className="text-sm font-medium">Número conectado: +{conectado}</p>
                <p className="text-xs text-muted-foreground">
                  Tudo que você mandar desse número vira lançamento automático.
                </p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Cadastre o número que você vai usar pra conversar com o assistente. É por ele que a IA
              reconhece que é você.
            </p>
          )}

          <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
            <div className="space-y-1.5">
              <Label htmlFor="numero">{conectado ? "Trocar número" : "Número com DDD"}</Label>
              <Input
                id="numero"
                value={numero}
                onChange={(e) => setNumero(e.target.value)}
                placeholder="Ex.: (11) 99999-8888"
                inputMode="tel"
              />
              <p className="text-xs text-muted-foreground">
                Só números com DDD. A gente adiciona o +55 pra você.
              </p>
            </div>
            <Button onClick={() => salvar.mutate()} disabled={salvar.isPending || !numero.trim()}>
              {salvar.isPending ? "Salvando…" : "Salvar número"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Como começar a usar</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="space-y-3 text-sm text-muted-foreground [counter-reset:passo]">
            {[
              "Cadastre seu número aqui em cima e salve.",
              "Adicione o número do Marca Aí nos seus contatos (você recebe ele no e-mail de boas-vindas).",
              "Mande um “oi” pra testar — o assistente responde na hora.",
              "Pronto! Agora é só mandar “ganhei 250 hoje” ou “gastei 40 gasolina” (texto ou áudio).",
            ].map((passo, i) => (
              <li key={passo} className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 font-display text-xs font-bold text-primary">
                  {i + 1}
                </span>
                {passo}
              </li>
            ))}
          </ol>
          <div className="mt-5 rounded-xl bg-secondary p-4 text-xs text-muted-foreground">
            💡 <b>Dica:</b> além de registrar, você pode perguntar: “quanto gastei com gasolina esse
            mês?”, “qual meu lucro da semana?”, “quais contas vencem essa semana?”.
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
