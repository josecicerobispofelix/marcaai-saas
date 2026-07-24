import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { normalizarCategoria } from "@/lib/categorias";
import { statusAcesso } from "@/lib/planos";

const TAMANHO_MAX = 100 * 1024; // 100KB

const payloadSchema = z.object({
  event: z.string(),
  data: z.object({
    key: z.object({
      remoteJid: z.string(),
      fromMe: z.boolean().optional(),
      id: z.string().optional(),
    }),
    pushName: z.string().optional(),
    message: z.record(z.string(), z.unknown()).optional(),
  }),
});

export const Route = createFileRoute("/api/public/whatsapp-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = new URL(request.url).searchParams.get("secret");
        if (!process.env.WHATSAPP_WEBHOOK_SECRET || secret !== process.env.WHATSAPP_WEBHOOK_SECRET) {
          return Response.json({ error: "unauthorized" }, { status: 401 });
        }

        const bruto = await request.text();
        if (bruto.length > TAMANHO_MAX) {
          return Response.json({ error: "payload too large" }, { status: 413 });
        }

        try {
          const payload = payloadSchema.parse(JSON.parse(bruto));
          await processar(payload);
        } catch (err) {
          // 200 mesmo em erro pra Evolution não repetir em loop; o log fica no servidor.
          console.error("[whatsapp-webhook]", err);
        }
        return Response.json({ ok: true });
      },
    },
  },
});

type Payload = z.infer<typeof payloadSchema>;

async function processar(payload: Payload) {
  const evento = payload.event.toLowerCase().replace(/_/g, ".");
  if (evento !== "messages.upsert") return;

  const { key, message } = payload.data;
  if (key.fromMe) return;
  if (!key.remoteJid.endsWith("@s.whatsapp.net")) return; // ignora grupos/status

  const numero = key.remoteJid.split("@")[0];
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { enviarTexto, baixarBase64DaMensagem, transcreverAudio } = await import(
    "@/lib/server/whatsapp.server"
  );

  // 1. Extrai o texto (ou transcreve o áudio)
  let texto = extrairTexto(message);
  if (!texto && message && "audioMessage" in message) {
    const base64 = key.id ? await baixarBase64DaMensagem(key.id) : null;
    if (base64) texto = await transcreverAudio(base64);
    if (!texto) {
      await enviarTexto(
        numero,
        "🎙️ Recebi seu áudio, mas não consegui entender dessa vez. Pode mandar por texto? Ex.: “gastei 40 gasolina”.",
      );
      return;
    }
  }
  if (!texto) return;

  // 2. Identifica o usuário pelo número
  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("*")
    .eq("whatsapp", numero)
    .maybeSingle();

  await supabaseAdmin.from("whatsapp_mensagens").insert({
    user_id: profile?.id ?? null,
    numero,
    direcao: "recebida",
    conteudo: texto.slice(0, 2000),
  });

  async function responder(mensagem: string) {
    await supabaseAdmin.from("whatsapp_mensagens").insert({
      user_id: profile?.id ?? null,
      numero,
      direcao: "enviada",
      conteudo: mensagem.slice(0, 2000),
    });
    await enviarTexto(numero, mensagem);
  }

  if (!profile) {
    await responder(
      "Opa! 👋 Sou o Marca Aí, seu assistente financeiro. Ainda não achei seu cadastro por esse número.\n\n1️⃣ Crie sua conta (7 dias grátis): https://marcai.appsrapidos.com.br\n2️⃣ Na aba WhatsApp do painel, cadastre este número.\n\nAí é só voltar aqui e mandar “ganhei 250 hoje” que eu marco pra você! ✅",
    );
    return;
  }

  // 3. Confere acesso (trial de 7 dias ou assinatura ativa)
  const { data: assinatura } = await supabaseAdmin
    .from("assinaturas")
    .select("*")
    .eq("user_id", profile.id)
    .maybeSingle();

  const acesso = statusAcesso(profile, assinatura);
  if (acesso.tipo === "expirada") {
    await responder(
      "Seu período de acesso terminou. 😢 Seus dados continuam guardados!\n\nPra seguir organizando seu dinheiro por R$ 19,90/mês: https://marcai.appsrapidos.com.br/planos",
    );
    return;
  }

  // 4. Interpreta e executa
  const { interpretarMensagem, responderPergunta } = await import("@/lib/server/ia.server");
  const acao = await interpretarMensagem(texto);
  const hoje = dataLocalISO();
  const mes = hoje.slice(0, 7);

  switch (acao.acao) {
    case "registrar": {
      if (!acao.lancamentos.length) {
        await responder("Não consegui identificar valores nessa mensagem. Tenta algo como “gastei 40 gasolina”. 🙂");
        return;
      }
      const linhas = acao.lancamentos.map((l) => ({
        user_id: profile.id,
        tipo: l.tipo,
        valor: Math.round(Number(l.valor) * 100) / 100,
        categoria: normalizarCategoria(l.tipo, l.categoria),
        descricao: l.descricao?.slice(0, 200) ?? null,
        data: hoje,
        origem: "whatsapp",
      }));
      const { error } = await supabaseAdmin.from("lancamentos").insert(linhas);
      if (error) {
        console.error("[whatsapp-webhook] insert lancamentos:", error);
        await responder("Deu um erro aqui ao salvar. 😓 Tenta de novo em instantes?");
        return;
      }

      const resumoHoje = await totaisDoDia(supabaseAdmin, profile.id, hoje);
      const confirmacoes = linhas
        .map(
          (l) =>
            `${l.tipo === "ganho" ? "💰" : "🧾"} ${l.tipo === "ganho" ? "Ganho" : "Despesa"} de ${brl(l.valor)} em ${l.categoria}`,
        )
        .join("\n");
      await responder(
        `✅ Marcado!\n${confirmacoes}\n\n📊 Hoje: ${brl(resumoHoje.ganhos)} ganhos − ${brl(resumoHoje.despesas)} gastos = *lucro real de ${brl(resumoHoje.ganhos - resumoHoje.despesas)}*`,
      );
      return;
    }

    case "conta_fixa": {
      const { error } = await supabaseAdmin.from("contas_fixas").insert({
        user_id: profile.id,
        nome: acao.nome.slice(0, 80),
        valor: Math.round(Number(acao.valor) * 100) / 100,
        dia_vencimento: Math.min(31, Math.max(1, Math.round(acao.dia_vencimento))),
      });
      if (error) {
        await responder("Não consegui cadastrar essa conta agora. 😓 Tenta de novo?");
        return;
      }
      await responder(
        `📌 Conta fixa cadastrada: *${acao.nome}* — ${brl(acao.valor)}, vence todo dia ${acao.dia_vencimento}.\nVou te lembrar antes de vencer. ⏰`,
      );
      return;
    }

    case "meta": {
      const { error } = await supabaseAdmin
        .from("metas")
        .upsert(
          { user_id: profile.id, mes: `${mes}-01`, valor: Math.round(Number(acao.valor) * 100) / 100 },
          { onConflict: "user_id,mes" },
        );
      if (error) {
        await responder("Não consegui salvar a meta agora. 😓 Tenta de novo?");
        return;
      }
      await responder(
        `🎯 Meta do mês definida: *${brl(acao.valor)}*. Bora acompanhar a barra enchendo no painel!`,
      );
      return;
    }

    case "pergunta": {
      const resumo = await resumoDoMes(supabaseAdmin, profile.id, mes);
      const resposta = await responderPergunta(acao.pergunta, resumo);
      await responder(resposta);
      return;
    }

    case "ajuda":
      await responder(
        `Oi, ${profile.nome || "parceiro(a)"}! 👊 Eu sou o Marca Aí. Comigo é simples:\n\n💰 *“ganhei 250 hoje”* — registro seu ganho\n🧾 *“gastei 40 gasolina”* — registro a despesa\n📌 *“cadastra internet 99,90 dia 10”* — conta fixa com lembrete\n🎯 *“minha meta é 4000”* — meta do mês\n❓ *“quanto gastei com gasolina esse mês?”* — te respondo na hora\n\nSeu painel completo: https://marcai.appsrapidos.com.br/dashboard`,
      );
      return;

    default:
      await responder(
        "Sou focado no seu dinheiro! 😄 Manda um “ganhei X” / “gastei X” ou uma pergunta tipo “quanto gastei esse mês?”.",
      );
  }
}

function extrairTexto(message: Record<string, unknown> | undefined): string | null {
  if (!message) return null;
  if (typeof message.conversation === "string" && message.conversation.trim()) {
    return message.conversation.trim();
  }
  const ext = message.extendedTextMessage as { text?: string } | undefined;
  if (ext?.text?.trim()) return ext.text.trim();
  return null;
}

function brl(v: number): string {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

/** Data de hoje (YYYY-MM-DD) no fuso de São Paulo. */
function dataLocalISO(): string {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  return partes; // en-CA já sai YYYY-MM-DD
}

async function totaisDoDia(db: any, userId: string, dia: string) {
  const { data } = await db
    .from("lancamentos")
    .select("tipo, valor")
    .eq("user_id", userId)
    .eq("data", dia);
  let ganhos = 0;
  let despesas = 0;
  for (const l of data ?? []) {
    if (l.tipo === "ganho") ganhos += Number(l.valor);
    else despesas += Number(l.valor);
  }
  return { ganhos, despesas };
}

async function resumoDoMes(db: any, userId: string, mes: string) {
  const inicio = `${mes}-01`;
  const [ano, m] = mes.split("-").map(Number);
  const fim = m === 12 ? `${ano + 1}-01-01` : `${ano}-${String(m + 1).padStart(2, "0")}-01`;

  const [{ data: lancamentos }, { data: contas }, { data: meta }] = await Promise.all([
    db.from("lancamentos").select("tipo, valor, categoria, data").eq("user_id", userId).gte("data", inicio).lt("data", fim),
    db.from("contas_fixas").select("nome, valor, dia_vencimento, ativa").eq("user_id", userId).eq("ativa", true),
    db.from("metas").select("valor").eq("user_id", userId).eq("mes", inicio).maybeSingle(),
  ]);

  let ganhos = 0;
  let despesas = 0;
  const porCategoria: Record<string, number> = {};
  for (const l of lancamentos ?? []) {
    const v = Number(l.valor);
    if (l.tipo === "ganho") ganhos += v;
    else {
      despesas += v;
      porCategoria[l.categoria] = (porCategoria[l.categoria] ?? 0) + v;
    }
  }

  return {
    mes,
    total_ganhos: ganhos,
    total_despesas: despesas,
    lucro_real: ganhos - despesas,
    despesas_por_categoria: porCategoria,
    contas_fixas: contas ?? [],
    meta_do_mes: meta?.valor ?? null,
    quantidade_lancamentos: (lancamentos ?? []).length,
  };
}
