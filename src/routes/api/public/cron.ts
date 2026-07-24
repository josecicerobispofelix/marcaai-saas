import { createFileRoute } from "@tanstack/react-router";

// Endpoint de rotinas: agende UMA chamada diária (ex.: cron-job.org às 09:00
// America/Sao_Paulo): GET /api/public/cron?secret=CRON_SECRET
// - Todo dia: lembretes de contas que vencem em até 2 dias
// - Domingo: resumo semanal automático no WhatsApp

export const Route = createFileRoute("/api/public/cron")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const secret = new URL(request.url).searchParams.get("secret");
        if (!process.env.CRON_SECRET || secret !== process.env.CRON_SECRET) {
          return Response.json({ error: "unauthorized" }, { status: 401 });
        }

        const resultado = { lembretes: 0, resumos: 0, erros: 0 };
        try {
          resultado.lembretes = await enviarLembretesDeContas();
          if (diaDaSemanaSP() === 0) {
            resultado.resumos = await enviarResumosSemanais();
          }
        } catch (err) {
          console.error("[cron]", err);
          resultado.erros++;
        }
        return Response.json(resultado);
      },
    },
  },
});

function agoraSP(): Date {
  return new Date(new Date().toLocaleString("en-US", { timeZone: "America/Sao_Paulo" }));
}

function diaDaSemanaSP(): number {
  return agoraSP().getDay(); // 0 = domingo
}

function brl(v: number): string {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

async function enviarLembretesDeContas(): Promise<number> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { enviarTexto } = await import("@/lib/server/whatsapp.server");

  const agora = agoraSP();
  const hojeDia = agora.getDate();
  const mes = `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, "0")}`;
  const competencia = `${mes}-01`;
  const ultimoDiaDoMes = new Date(agora.getFullYear(), agora.getMonth() + 1, 0).getDate();

  const [{ data: contas }, { data: pagamentos }, { data: profiles }] = await Promise.all([
    supabaseAdmin.from("contas_fixas").select("*").eq("ativa", true),
    supabaseAdmin.from("contas_pagamentos").select("conta_id").eq("competencia", competencia),
    supabaseAdmin.from("profiles").select("id, nome, whatsapp").not("whatsapp", "is", null),
  ]);

  const pagas = new Set((pagamentos ?? []).map((p) => p.conta_id));
  const perfilPorId = new Map((profiles ?? []).map((p) => [p.id, p] as const));
  let enviados = 0;

  for (const conta of contas ?? []) {
    if (pagas.has(conta.id)) continue;
    const vence = Math.min(conta.dia_vencimento, ultimoDiaDoMes);
    const faltam = vence - hojeDia;
    if (faltam < 0 || faltam > 2) continue; // lembra de hoje até 2 dias antes

    const perfil = perfilPorId.get(conta.user_id);
    const quando = faltam === 0 ? "vence HOJE" : faltam === 1 ? "vence amanhã" : `vence em ${faltam} dias`;
    const texto = `⏰ Lembrete: *${conta.nome}* (${brl(Number(conta.valor))}) ${quando} (dia ${vence}). Pagou? Marca como paga no painel pra eu parar de te lembrar. 😉`;

    await supabaseAdmin.from("notificacoes").insert({
      user_id: conta.user_id,
      titulo: `${conta.nome} ${quando}`,
      corpo: `Valor: ${brl(Number(conta.valor))}. Evite juros pagando em dia.`,
    });
    if (perfil?.whatsapp) {
      await enviarTexto(perfil.whatsapp, texto);
    }
    enviados++;
  }
  return enviados;
}

async function enviarResumosSemanais(): Promise<number> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { enviarTexto } = await import("@/lib/server/whatsapp.server");

  const fim = agoraSP();
  const inicio = new Date(fim.getTime() - 7 * 86_400_000);
  const iso = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

  const { data: profiles } = await supabaseAdmin
    .from("profiles")
    .select("id, nome, whatsapp")
    .not("whatsapp", "is", null);

  let enviados = 0;
  for (const perfil of profiles ?? []) {
    const { data: lancamentos } = await supabaseAdmin
      .from("lancamentos")
      .select("tipo, valor, categoria")
      .eq("user_id", perfil.id)
      .gte("data", iso(inicio))
      .lte("data", iso(fim));

    if (!lancamentos?.length) continue;

    let ganhos = 0;
    let despesas = 0;
    const porCategoria = new Map<string, number>();
    for (const l of lancamentos) {
      const v = Number(l.valor);
      if (l.tipo === "ganho") ganhos += v;
      else {
        despesas += v;
        porCategoria.set(l.categoria, (porCategoria.get(l.categoria) ?? 0) + v);
      }
    }
    const maiorGasto = [...porCategoria.entries()].sort((a, b) => b[1] - a[1])[0];
    const lucro = ganhos - despesas;

    const texto = `📬 *Fechamento da semana, ${perfil.nome || "parceiro(a)"}!*\n\n💰 Ganhos: ${brl(ganhos)}\n🧾 Gastos: ${brl(despesas)}\n${lucro >= 0 ? "🏆" : "⚠️"} Lucro real: *${brl(lucro)}*${maiorGasto ? `\n🔍 Maior vazamento: ${maiorGasto[0]} (${brl(maiorGasto[1])})` : ""}\n\nSemana nova, jogo novo. Painel completo: https://marcai.appsrapidos.com.br/dashboard`;

    await enviarTexto(perfil.whatsapp!, texto);
    enviados++;
  }
  return enviados;
}
