import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Lancamento } from "@/integrations/supabase/types";

/** mes no formato "YYYY-MM" → [início, fim exclusivo] */
export function intervaloDoMes(mes: string): { inicio: string; fim: string } {
  const [ano, m] = mes.split("-").map(Number);
  const inicio = `${mes}-01`;
  const proximo = m === 12 ? `${ano + 1}-01-01` : `${ano}-${String(m + 1).padStart(2, "0")}-01`;
  return { inicio, fim: proximo };
}

const mesSchema = z.string().regex(/^\d{4}-\d{2}$/, "mês deve ser YYYY-MM");

export const listarLancamentos = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ mes: mesSchema }))
  .handler(async ({ data, context }): Promise<Lancamento[]> => {
    const { inicio, fim } = intervaloDoMes(data.mes);
    const { data: rows, error } = await context.supabase
      .from("lancamentos")
      .select("*")
      .gte("data", inicio)
      .lt("data", fim)
      .order("data", { ascending: false })
      .order("criado_em", { ascending: false });
    if (error) throw new Error(error.message);
    return (rows ?? []) as Lancamento[];
  });

export const criarLancamento = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      tipo: z.enum(["ganho", "despesa"]),
      valor: z.number().positive().max(9_999_999),
      categoria: z.string().min(1).max(40),
      descricao: z.string().max(200).optional(),
      data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    }),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("lancamentos").insert({
      user_id: context.userId,
      tipo: data.tipo,
      valor: data.valor,
      categoria: data.categoria,
      descricao: data.descricao ?? null,
      data: data.data,
      origem: "painel",
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const atualizarLancamento = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      id: z.string().uuid(),
      valor: z.number().positive().max(9_999_999),
      categoria: z.string().min(1).max(40),
      descricao: z.string().max(200).optional(),
      data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    }),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("lancamentos")
      .update({
        valor: data.valor,
        categoria: data.categoria,
        descricao: data.descricao ?? null,
        data: data.data,
      })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const excluirLancamento = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("lancamentos").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
