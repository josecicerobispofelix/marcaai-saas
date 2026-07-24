// Interpretação das mensagens do WhatsApp via Claude (Anthropic).
// Só importar em código de servidor.

import { CATEGORIAS_DESPESA, CATEGORIAS_GANHO } from "@/lib/categorias";

const ANTHROPIC_URL = "https://api.anthropic.com/v1/messages";
const MODEL = process.env.ANTHROPIC_MODEL || "claude-haiku-4-5";

export type Interpretacao =
  | {
      acao: "registrar";
      lancamentos: {
        tipo: "ganho" | "despesa";
        valor: number;
        categoria: string;
        descricao?: string;
      }[];
    }
  | { acao: "conta_fixa"; nome: string; valor: number; dia_vencimento: number }
  | { acao: "meta"; valor: number }
  | { acao: "pergunta"; pergunta: string }
  | { acao: "ajuda" }
  | { acao: "outro" };

async function chamarClaude(system: string, user: string, maxTokens = 700): Promise<string> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error("ANTHROPIC_API_KEY não configurada.");

  const res = await fetch(ANTHROPIC_URL, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: maxTokens,
      system,
      messages: [{ role: "user", content: user }],
    }),
  });
  if (!res.ok) {
    const corpo = await res.text();
    throw new Error(`Anthropic ${res.status}: ${corpo.slice(0, 300)}`);
  }
  const json = (await res.json()) as { content: { type: string; text?: string }[] };
  return json.content.find((b) => b.type === "text")?.text ?? "";
}

export async function interpretarMensagem(texto: string): Promise<Interpretacao> {
  const system = `Você é o interpretador do Marca Aí, assistente financeiro brasileiro no WhatsApp.
Sua única saída é JSON válido (sem markdown, sem comentários).

Categorias de ganho: ${CATEGORIAS_GANHO.join(", ")}.
Categorias de despesa: ${CATEGORIAS_DESPESA.join(", ")}.

Decida a ação:
1. Registrar lançamentos (ex.: "ganhei 250 hoje", "gastei 40 gasolina e 25 almoço"):
   {"acao":"registrar","lancamentos":[{"tipo":"ganho|despesa","valor":numero,"categoria":"uma das categorias","descricao":"curta ou omitir"}]}
   Pode haver vários lançamentos numa mensagem.
2. Cadastrar conta fixa (ex.: "cadastra internet 99,90 todo dia 10"):
   {"acao":"conta_fixa","nome":"Internet","valor":99.9,"dia_vencimento":10}
3. Definir meta do mês (ex.: "minha meta é 4000"):
   {"acao":"meta","valor":4000}
4. Pergunta sobre as finanças (ex.: "quanto gastei com gasolina esse mês?"):
   {"acao":"pergunta","pergunta":"texto da pergunta"}
5. Pedido de ajuda / saudação (oi, olá, como funciona):
   {"acao":"ajuda"}
6. Nada a ver com finanças:
   {"acao":"outro"}

Valores: interprete vírgula como decimal ("40,50" → 40.5). Nunca invente valor que não foi dito.`;

  const bruto = await chamarClaude(system, texto, 500);
  const json = bruto.slice(bruto.indexOf("{"), bruto.lastIndexOf("}") + 1);
  try {
    return JSON.parse(json) as Interpretacao;
  } catch {
    return { acao: "outro" };
  }
}

export async function responderPergunta(pergunta: string, resumo: unknown): Promise<string> {
  const system = `Você é o Marca Aí, assistente financeiro brasileiro no WhatsApp: parceiro, direto,
acolhedor, "gente como a gente". Responda em 1 a 4 frases curtas, com números formatados em reais
(R$ 1.234,56) e no máximo 1 emoji. Use APENAS os dados do resumo JSON fornecido — se o dado não
estiver lá, diga que ainda não tem registros suficientes. Nunca dê conselho de investimento
específico; dicas gerais de organização são bem-vindas.`;

  const user = `Resumo financeiro do usuário (JSON): ${JSON.stringify(resumo)}\n\nPergunta: ${pergunta}`;
  return (await chamarClaude(system, user, 400)).trim();
}
