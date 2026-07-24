import type { Assinatura, Profile } from "@/integrations/supabase/types";

export const PLANO = {
  nome: "Marca Aí",
  precoMensal: 19.9,
  precoFormatado: "R$ 19,90",
  trialDias: 7,
} as const;

export function checkoutUrl(): string {
  return import.meta.env.VITE_KIWIFY_CHECKOUT_URL || "#configure-VITE_KIWIFY_CHECKOUT_URL";
}

export type StatusAcesso =
  | { tipo: "trial"; diasRestantes: number }
  | { tipo: "ativa"; validaAte: string | null }
  | { tipo: "expirada" };

/**
 * Regra de acesso: assinatura ativa (ou atrasada dentro da validade) libera;
 * senão vale o trial de 7 dias criado no cadastro; senão, expirou.
 * Upgrade só acontece via webhook Kiwify ou ação manual de admin.
 */
export function statusAcesso(
  profile: Pick<Profile, "trial_ends_at"> | null,
  assinatura: Pick<Assinatura, "status" | "valida_ate"> | null,
): StatusAcesso {
  const agora = Date.now();

  if (assinatura) {
    const validaAte = assinatura.valida_ate ? Date.parse(assinatura.valida_ate) : null;
    const dentroDaValidade = validaAte === null || validaAte > agora;
    if ((assinatura.status === "ativa" || assinatura.status === "atrasada") && dentroDaValidade) {
      return { tipo: "ativa", validaAte: assinatura.valida_ate };
    }
  }

  if (profile) {
    const fimTrial = Date.parse(profile.trial_ends_at);
    if (fimTrial > agora) {
      const diasRestantes = Math.max(1, Math.ceil((fimTrial - agora) / 86_400_000));
      return { tipo: "trial", diasRestantes };
    }
  }

  return { tipo: "expirada" };
}
