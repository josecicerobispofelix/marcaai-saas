import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Assinatura, Profile, StatusAssinatura } from "@/integrations/supabase/types";

async function assertAdmin(context: { supabase: any; userId: string }) {
  const { data: isAdmin } = await context.supabase.rpc("has_role", {
    _user_id: context.userId,
    _role: "admin",
  });
  if (!isAdmin) throw new Error("Acesso negado: apenas administradores.");
}

export type UsuarioAdmin = Profile & { assinatura: Assinatura | null };

export const listarUsuariosAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<UsuarioAdmin[]> => {
    await assertAdmin(context);
    const [{ data: profiles, error }, { data: assinaturas }] = await Promise.all([
      context.supabase.from("profiles").select("*").order("criado_em", { ascending: false }),
      context.supabase.from("assinaturas").select("*"),
    ]);
    if (error) throw new Error(error.message);
    const porUsuario = new Map(
      ((assinaturas ?? []) as Assinatura[]).map((a) => [a.user_id, a] as const),
    );
    return ((profiles ?? []) as Profile[]).map((p) => ({
      ...p,
      assinatura: porUsuario.get(p.id) ?? null,
    }));
  });

export const definirAssinaturaAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      userId: z.string().uuid(),
      status: z.enum(["trial", "ativa", "atrasada", "cancelada"]),
      diasValidade: z.number().int().min(0).max(3650).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    // Escrita de assinatura exige service role (RLS não permite update via authenticated).
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const validaAte =
      data.diasValidade && data.diasValidade > 0
        ? new Date(Date.now() + data.diasValidade * 86_400_000).toISOString()
        : null;
    const { error } = await supabaseAdmin.from("assinaturas").upsert({
      user_id: data.userId,
      status: data.status as StatusAssinatura,
      valida_ate: validaAte,
      atualizado_em: new Date().toISOString(),
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });
