// Categorias fixas do Marca Aí. A IA e o painel usam a mesma lista,
// então o gráfico "onde mais gasto" nunca quebra por categoria inventada.

export const CATEGORIAS_GANHO = [
  "corridas/entregas",
  "salário",
  "freelas",
  "vendas",
  "outros ganhos",
] as const;

export const CATEGORIAS_DESPESA = [
  "combustível",
  "alimentação",
  "manutenção",
  "contas",
  "moradia",
  "transporte",
  "saúde",
  "lazer",
  "educação",
  "outras despesas",
] as const;

export type CategoriaGanho = (typeof CATEGORIAS_GANHO)[number];
export type CategoriaDespesa = (typeof CATEGORIAS_DESPESA)[number];

export function normalizarCategoria(tipo: "ganho" | "despesa", categoria: string): string {
  const lista: readonly string[] = tipo === "ganho" ? CATEGORIAS_GANHO : CATEGORIAS_DESPESA;
  const alvo = categoria.trim().toLowerCase();
  return lista.find((c) => c === alvo) ?? (tipo === "ganho" ? "outros ganhos" : "outras despesas");
}

const CORES: Record<string, string> = {
  "corridas/entregas": "var(--chart-1)",
  "salário": "var(--chart-1)",
  "freelas": "var(--chart-4)",
  "vendas": "var(--chart-5)",
  "outros ganhos": "var(--chart-3)",
  "combustível": "var(--chart-2)",
  "alimentação": "var(--chart-3)",
  "manutenção": "var(--chart-4)",
  "contas": "var(--chart-5)",
  "moradia": "var(--chart-1)",
  "transporte": "var(--chart-2)",
  "saúde": "var(--chart-4)",
  "lazer": "var(--chart-5)",
  "educação": "var(--chart-3)",
  "outras despesas": "var(--chart-2)",
};

export function corCategoria(categoria: string): string {
  return CORES[categoria] ?? "var(--chart-1)";
}
