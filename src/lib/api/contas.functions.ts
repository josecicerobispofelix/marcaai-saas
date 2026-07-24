import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { ContaFixa, ContaPagamento } from "@/integrations/supabase/types";

const mesSchema = z.string().regex(/^\d{4}-\d{2}$/);

export type ContaComStatus = ContaFixa & { pagaNoMes: boolean };

export const listarContasFixas = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ mes: mesSchema }))
  .handler(async ({ data, context }): Promise<ContaComStatus[]> => {
    const competencia = `${data.mes}-01`;
    const [{ data: contas, error }, { data: pagamentos }] = await Promise.all([
      context.supabase.from("contas_fixas").select("*").order("dia_vencimento"),
      context.supabase.from("contas_pagamentos").select("*").eq("competencia", competencia),
    ]);
    if (error) throw new Error(error.message);
    const pagas = new Set(((pagamentos ?? []) as ContaPagamento[]).map((p) => p.conta_id));
    return ((contas ?? []) as ContaFixa[]).map((c) => ({ ...c, pagaNoMes: pagas.has(c.id) }));
  });

export const criarContaFixa = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      nome: z.string().min(1).max(80),
      valor: z.number().positive().max(9_999_999),
      dia_vencimento: z.number().int().min(1).max(31),
    }),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("contas_fixas").insert({
      user_id: context.userId,
      nome: data.nome,
      valor: data.valor,
      dia_vencimento: data.dia_vencimento,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const atualizarContaFixa = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      id: z.string().uuid(),
      nome: z.string().min(1).max(80),
      valor: z.number().positive().max(9_999_999),
      dia_vencimento: z.number().int().min(1).max(31),
      ativa: z.boolean(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("contas_fixas")
      .update({
        nome: data.nome,
        valor: data.valor,
        dia_vencimento: data.dia_vencimento,
        ativa: data.ativa,
      })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const excluirContaFixa = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("contas_fixas").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const marcarContaPaga = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ contaId: z.string().uuid(), mes: mesSchema, paga: z.boolean() }))
  .handler(async ({ data, context }) => {
    const competencia = `${data.mes}-01`;
    if (data.paga) {
      const { error } = await context.supabase.from("contas_pagamentos").insert({
        conta_id: data.contaId,
        user_id: context.userId,
        competencia,
      });
      if (error && error.code !== "23505") throw new Error(error.message);
    } else {
      const { error } = await context.supabase
        .from("contas_pagamentos")
        .delete()
        .eq("conta_id", data.contaId)
        .eq("competencia", competencia);
      if (error) throw new Error(error.message);
    }
    return { ok: true };
  });
