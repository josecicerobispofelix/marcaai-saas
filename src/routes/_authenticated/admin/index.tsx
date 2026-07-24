import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Shield } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  definirAssinaturaAdmin,
  listarUsuariosAdmin,
} from "@/lib/api/admin.functions";
import { statusAcesso } from "@/lib/planos";

export const Route = createFileRoute("/_authenticated/admin/")({
  component: Admin,
});

function Admin() {
  const queryClient = useQueryClient();

  const { data: usuarios = [], error } = useQuery({
    queryKey: ["admin-usuarios"],
    queryFn: () => listarUsuariosAdmin(),
    retry: false,
  });

  const definir = useMutation({
    mutationFn: (args: { userId: string; status: "ativa" | "cancelada"; dias?: number }) =>
      definirAssinaturaAdmin({
        data: { userId: args.userId, status: args.status, diasValidade: args.dias },
      }),
    onSuccess: () => {
      toast.success("Assinatura atualizada.");
      void queryClient.invalidateQueries({ queryKey: ["admin-usuarios"] });
    },
    onError: (e: Error) => toast.error("Não deu pra atualizar", { description: e.message }),
  });

  if (error) {
    return (
      <div className="mx-auto mt-10 max-w-md rounded-2xl border border-border bg-card p-8 text-center">
        <Shield className="mx-auto h-8 w-8 text-muted-foreground" />
        <p className="mt-3 text-sm text-muted-foreground">
          Área restrita a administradores. Se você deveria ter acesso, rode o SQL de admin do
          schema.sql com seu e-mail.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold">Admin</h1>

      <Card>
        <CardHeader>
          <CardTitle>Usuários ({usuarios.length})</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs text-muted-foreground">
                <th className="px-4 py-2">Usuário</th>
                <th className="px-4 py-2">WhatsApp</th>
                <th className="px-4 py-2">Cadastro</th>
                <th className="px-4 py-2">Acesso</th>
                <th className="px-4 py-2 text-right">Ações</th>
              </tr>
            </thead>
            <tbody>
              {usuarios.map((u) => {
                const acesso = statusAcesso(u, u.assinatura);
                return (
                  <tr key={u.id} className="border-b border-border/50">
                    <td className="px-4 py-2.5">
                      <p className="font-medium">{u.nome || "—"}</p>
                      <p className="text-xs text-muted-foreground">{u.email}</p>
                    </td>
                    <td className="px-4 py-2.5 text-xs">{u.whatsapp ? `+${u.whatsapp}` : "—"}</td>
                    <td className="px-4 py-2.5 text-xs">
                      {new Date(u.criado_em).toLocaleDateString("pt-BR")}
                    </td>
                    <td className="px-4 py-2.5">
                      {acesso.tipo === "ativa" ? (
                        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                          ativa
                        </span>
                      ) : acesso.tipo === "trial" ? (
                        <span className="rounded-full bg-warning/10 px-2 py-0.5 text-xs font-medium text-warning">
                          trial ({acesso.diasRestantes}d)
                        </span>
                      ) : (
                        <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive">
                          expirada
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <div className="flex justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => definir.mutate({ userId: u.id, status: "ativa", dias: 31 })}
                        >
                          Ativar 31d
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => definir.mutate({ userId: u.id, status: "cancelada" })}
                        >
                          Cancelar
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
