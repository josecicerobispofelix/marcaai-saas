import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Meta } from "@/integrations/supabase/types";

const mesSchema = z.string().regex(/^\d{4}-\d{2}$/);

export const obterMeta = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ mes: mesSchema }))
  .handler(async ({ data, context }): Promise<Meta | null> => {
    const { data: meta, error } = await context.supabase
      .from("metas")
      .select("*")
      .eq("mes", `${data.mes}-01`)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (meta as Meta | null) ?? null;
  });

export const salvarMeta = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ mes: mesSchema, valor: z.number().positive().max(99_999_999) }))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("metas")
      .upsert(
        { user_id: context.userId, mes: `${data.mes}-01`, valor: data.valor },
        { onConflict: "user_id,mes" },
      );
    if (error) throw new Error(error.message);
    return { ok: true };
  });
