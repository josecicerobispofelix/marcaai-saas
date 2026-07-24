// Envio de mensagens e mídia via Evolution API. Só importar em código de servidor.

function config() {
  const url = process.env.EVOLUTION_API_URL;
  const key = process.env.EVOLUTION_API_KEY;
  const instance = process.env.EVOLUTION_INSTANCE;
  if (!url || !key || !instance) {
    throw new Error("Configure EVOLUTION_API_URL, EVOLUTION_API_KEY e EVOLUTION_INSTANCE no .env.");
  }
  return { url: url.replace(/\/$/, ""), key, instance };
}

export async function enviarTexto(numero: string, texto: string): Promise<void> {
  const { url, key, instance } = config();
  const res = await fetch(`${url}/message/sendText/${instance}`, {
    method: "POST",
    headers: { "content-type": "application/json", apikey: key },
    body: JSON.stringify({ number: numero, text: texto }),
  });
  if (!res.ok) {
    console.error(`[whatsapp] falha ao enviar para ${numero}: ${res.status} ${await res.text()}`);
  }
}

/** Busca o base64 de uma mensagem de mídia (áudio) na Evolution API. */
export async function baixarBase64DaMensagem(messageId: string): Promise<string | null> {
  const { url, key, instance } = config();
  const res = await fetch(`${url}/chat/getBase64FromMediaMessage/${instance}`, {
    method: "POST",
    headers: { "content-type": "application/json", apikey: key },
    body: JSON.stringify({ message: { key: { id: messageId } }, convertToMp4: false }),
  });
  if (!res.ok) return null;
  const json = (await res.json()) as { base64?: string };
  return json.base64 ?? null;
}

/** Transcreve áudio via OpenAI Whisper. Retorna null se OPENAI_API_KEY não estiver configurada. */
export async function transcreverAudio(base64: string, mime = "audio/ogg"): Promise<string | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  const form = new FormData();
  form.append("file", new Blob([bytes], { type: mime }), "audio.ogg");
  form.append("model", "whisper-1");
  form.append("language", "pt");

  const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
    method: "POST",
    headers: { authorization: `Bearer ${apiKey}` },
    body: form,
  });
  if (!res.ok) {
    console.error(`[whisper] ${res.status}: ${await res.text()}`);
    return null;
  }
  const json = (await res.json()) as { text?: string };
  return json.text ?? null;
}
