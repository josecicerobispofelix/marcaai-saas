import { createMiddleware } from "@tanstack/react-start";
import { supabase } from "./client";

// Precisa estar registrado como `functionMiddleware` global em src/start.ts;
// sem isso o browser nunca envia o bearer token nas RPCs de server function.
export const attachSupabaseAuth = createMiddleware({ type: "function" }).client(
  async ({ next }) => {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    return next({
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  },
);
