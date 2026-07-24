import { createHmac, timingSafeEqual } from "node:crypto";

import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const TAMANHO_MAX = 100 * 1024; // 100KB

// A Kiwify manda o corpo inteiro e a assinatura HMAC-SHA1 na query (?signature=...)
const eventoSchema = z
  .object({
    order_id: z.string().optional(),
    order_status: z.string().optional(),
    webhook_event_type: z.string().optional(),
    Subscription: z.object({ id: z.string().optional() }).partial().optional(),
    subscription_id: z.string().optional(),
    Customer: z.object({ email: z.string().optional() }).partial().optional(),
  })
  .passthrough();

export const Route = createFileRoute("/api/public/kiwify-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const bruto = await request.text();
        if (bruto.length > TAMANHO_MAX) {
          return Response.json({ error: "payload too large" }, { status: 413 });
        }

        // 1. Valida assinatura HMAC antes de qualquer processamento
        const secret = process.env.KIWIFY_WEBHOOK_SECRET;
        if (!secret) {
          console.error("[kiwify-webhook] KIWIFY_WEBHOOK_SECRET não configurada");
          return Response.json({ error: "misconfigured" }, { status: 500 });
        }
        const assinaturaRecebida = new URL(request.url).searchParams.get("signature") ?? "";
        const esperada = createHmac("sha1", secret).update(bruto).digest("hex");
        const a = Buffer.from(assinaturaRecebida);
        const b = Buffer.from(esperada);
        if (a.length !== b.length || !timingSafeEqual(a, b)) {
          return Response.json({ error: "invalid signature" }, { status: 401 });
        }

        try {
          await processar(bruto);
        } catch (err) {
          console.error("[kiwify-webhook]", err);
          return Response.json({ error: "processing failed" }, { status: 500 });
        }
        return Response.json({ ok: true });
      },
    },
  },
});

async function processar(bruto: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  const json = JSON.parse(bruto) as unknown;
  // 2. Log do evento cru (auditoria/debug)
  await supabaseAdmin.from("kiwify_events").insert({ payload: json });

  const evento = eventoSchema.parse(json);
  const email = evento.Customer?.email?.toLowerCase().trim();
  if (!email) return;

  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("id")
    .ilike("email", email)
    .maybeSingle();
  if (!profile) {
    console.warn(`[kiwify-webhook] compra de ${email} sem conta correspondente — aguardando cadastro`);
    return;
  }

  const tipo = (evento.webhook_event_type ?? evento.order_status ?? "").toLowerCase();
  const subscriptionId = evento.Subscription?.id ?? evento.subscription_id ?? null;

  // 3. Mapeia evento → status da assinatura
  let status: "ativa" | "atrasada" | "cancelada" | null = null;
  if (
    tipo.includes("order_approved") ||
    tipo.includes("subscription_renewed") ||
    tipo === "paid" ||
    tipo === "approved"
  ) {
    status = "ativa";
  } else if (tipo.includes("subscription_late")) {
    status = "atrasada";
  } else if (
    tipo.includes("subscription_canceled") ||
    tipo.includes("refund") ||
    tipo.includes("chargeback") ||
    tipo === "refunded"
  ) {
    status = "cancelada";
  }
  if (!status) return;

  // Assinatura ativa vale por 32 dias (margem sobre o ciclo mensal); renovação estende.
  const validaAte =
    status === "ativa" ? new Date(Date.now() + 32 * 86_400_000).toISOString() : null;

  const { error } = await supabaseAdmin.from("assinaturas").upsert({
    user_id: profile.id,
    status,
    kiwify_order_id: evento.order_id ?? null,
    kiwify_subscription_id: subscriptionId,
    valida_ate: validaAte,
    atualizado_em: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);

  if (status === "ativa") {
    await supabaseAdmin.from("notificacoes").insert({
      user_id: profile.id,
      titulo: "Assinatura ativada! 🎉",
      corpo: "Bem-vindo(a) ao Marca Aí. Seu acesso está liberado — bora organizar esse dinheiro.",
    });
  }
}
