import { ChevronLeft, ChevronRight } from "lucide-react";

import { mesAnterior, mesSeguinte, nomeDoMes } from "@/lib/moeda";

export function MesSelector({ mes, onChange }: { mes: string; onChange: (mes: string) => void }) {
  return (
    <div className="inline-flex items-center gap-1 rounded-xl border border-border bg-card p-1">
      <button
        onClick={() => onChange(mesAnterior(mes))}
        className="rounded-lg p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
        aria-label="Mês anterior"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      <span className="min-w-36 text-center text-sm font-medium capitalize">{nomeDoMes(mes)}</span>
      <button
        onClick={() => onChange(mesSeguinte(mes))}
        className="rounded-lg p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
        aria-label="Próximo mês"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}
