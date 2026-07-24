import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Assinatura, Notificacao, Profile } from "@/integrations/supabase/types";

export type Contexto = {
  profile: Profile | null;
  assinatura: Assinatura | null;
  isAdmin: boolean;
};

export const obterContexto = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<Contexto> => {
    const [{ data: profile }, { data: assinatura }, { data: isAdmin }] = await Promise.all([
      context.supabase.from("profiles").select("*").eq("id", context.userId).maybeSingle(),
      context.supabase.from("assinaturas").select("*").eq("user_id", context.userId).maybeSingle(),
      context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" }),
    ]);
    return {
      profile: (profile as Profile | null) ?? null,
      assinatura: (assinatura as Assinatura | null) ?? null,
      isAdmin: Boolean(isAdmin),
    };
  });

export const salvarWhatsapp = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ whatsapp: z.string().min(10).max(20) }))
  .handler(async ({ data, context }) => {
    const digitos = data.whatsapp.replace(/\D/g, "");
    const numero = digitos.startsWith("55") ? digitos : `55${digitos}`;
    const { error } = await context.supabase
      .from("profiles")
      .update({ whatsapp: numero })
      .eq("id", context.userId);
    if (error) {
      if (error.code === "23505") {
        throw new Error("Esse número de WhatsApp já está em uso em outra conta.");
      }
      throw new Error(error.message);
    }
    return { numero };
  });

export const listarNotificacoes = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ itens: Notificacao[]; naoLidas: number }> => {
    const { data, error } = await context.supabase
      .from("notificacoes")
      .select("*")
      .order("criada_em", { ascending: false })
      .limit(20);
    if (error) throw new Error(error.message);
    const itens = (data ?? []) as Notificacao[];
    return { itens, naoLidas: itens.filter((n) => !n.lida).length };
  });

export const marcarNotificacoesLidas = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { error } = await context.supabase
      .from("notificacoes")
      .update({ lida: true })
      .eq("user_id", context.userId)
      .eq("lida", false);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
