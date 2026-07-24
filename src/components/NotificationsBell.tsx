import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell } from "lucide-react";
import { useState } from "react";

import { listarNotificacoes, marcarNotificacoesLidas } from "@/lib/api/perfil.functions";
import { cn } from "@/lib/utils";

export function NotificationsBell() {
  const [aberto, setAberto] = useState(false);
  const queryClient = useQueryClient();

  const { data } = useQuery({
    queryKey: ["notificacoes"],
    queryFn: () => listarNotificacoes(),
    refetchInterval: 20_000, // polling a cada 20s
  });

  const marcarLidas = useMutation({
    mutationFn: () => marcarNotificacoesLidas(),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["notificacoes"] }),
  });

  const naoLidas = data?.naoLidas ?? 0;

  return (
    <div className="relative">
      <button
        onClick={() => {
          setAberto((v) => !v);
          if (!aberto && naoLidas > 0) marcarLidas.mutate();
        }}
        className="relative rounded-lg p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        aria-label="Notificações"
      >
        <Bell className="h-5 w-5" />
        {naoLidas > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
            {naoLidas > 9 ? "9+" : naoLidas}
          </span>
        )}
      </button>

      {aberto && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setAberto(false)} />
          <div className="absolute right-0 z-50 mt-2 w-80 rounded-2xl border border-border bg-popover p-2 shadow-xl">
            <p className="px-3 py-2 text-sm font-semibold">Notificações</p>
            <div className="max-h-80 overflow-y-auto">
              {(data?.itens ?? []).length === 0 && (
                <p className="px-3 py-6 text-center text-sm text-muted-foreground">
                  Nada por aqui ainda. Seus lembretes aparecem aqui. 🔔
                </p>
              )}
              {(data?.itens ?? []).map((n) => (
                <div
                  key={n.id}
                  className={cn(
                    "rounded-xl px-3 py-2.5 text-sm",
                    !n.lida && "bg-primary/5",
                  )}
                >
                  <p className="font-medium text-foreground">{n.titulo}</p>
                  {n.corpo && <p className="mt-0.5 text-xs text-muted-foreground">{n.corpo}</p>}
                  <p className="mt-1 text-[10px] text-muted-foreground">
                    {new Date(n.criada_em).toLocaleString("pt-BR")}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
