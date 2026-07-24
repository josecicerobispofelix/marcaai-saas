// Tipos do banco Marca Aí — espelham supabase/schema.sql.
// Se alterar o schema, atualize aqui (ou gere via `supabase gen types`).

export type AppRole = "admin" | "user";
export type TipoLancamento = "ganho" | "despesa";
export type StatusAssinatura = "trial" | "ativa" | "atrasada" | "cancelada";

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          nome: string | null;
          email: string | null;
          whatsapp: string | null;
          trial_ends_at: string;
          criado_em: string;
        };
        Insert: {
          id: string;
          nome?: string | null;
          email?: string | null;
          whatsapp?: string | null;
          trial_ends_at?: string;
          criado_em?: string;
        };
        Update: {
          nome?: string | null;
          email?: string | null;
          whatsapp?: string | null;
          trial_ends_at?: string;
        };
        Relationships: [];
      };
      user_roles: {
        Row: { id: number; user_id: string; role: AppRole };
        Insert: { id?: number; user_id: string; role: AppRole };
        Update: { role?: AppRole };
        Relationships: [];
      };
      assinaturas: {
        Row: {
          user_id: string;
          status: StatusAssinatura;
          kiwify_order_id: string | null;
          kiwify_subscription_id: string | null;
          valida_ate: string | null;
          atualizado_em: string;
        };
        Insert: {
          user_id: string;
          status?: StatusAssinatura;
          kiwify_order_id?: string | null;
          kiwify_subscription_id?: string | null;
          valida_ate?: string | null;
          atualizado_em?: string;
        };
        Update: {
          status?: StatusAssinatura;
          kiwify_order_id?: string | null;
          kiwify_subscription_id?: string | null;
          valida_ate?: string | null;
          atualizado_em?: string;
        };
        Relationships: [];
      };
      lancamentos: {
        Row: {
          id: string;
          user_id: string;
          tipo: TipoLancamento;
          valor: number;
          categoria: string;
          descricao: string | null;
          data: string;
          origem: string;
          criado_em: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          tipo: TipoLancamento;
          valor: number;
          categoria: string;
          descricao?: string | null;
          data?: string;
          origem?: string;
          criado_em?: string;
        };
        Update: {
          tipo?: TipoLancamento;
          valor?: number;
          categoria?: string;
          descricao?: string | null;
          data?: string;
        };
        Relationships: [];
      };
      contas_fixas: {
        Row: {
          id: string;
          user_id: string;
          nome: string;
          valor: number;
          dia_vencimento: number;
          ativa: boolean;
          criado_em: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          nome: string;
          valor: number;
          dia_vencimento: number;
          ativa?: boolean;
          criado_em?: string;
        };
        Update: {
          nome?: string;
          valor?: number;
          dia_vencimento?: number;
          ativa?: boolean;
        };
        Relationships: [];
      };
      contas_pagamentos: {
        Row: {
          id: string;
          conta_id: string;
          user_id: string;
          competencia: string;
          pago_em: string;
        };
        Insert: {
          id?: string;
          conta_id: string;
          user_id: string;
          competencia: string;
          pago_em?: string;
        };
        Update: { pago_em?: string };
        Relationships: [];
      };
      metas: {
        Row: { id: string; user_id: string; mes: string; valor: number };
        Insert: { id?: string; user_id: string; mes: string; valor: number };
        Update: { valor?: number };
        Relationships: [];
      };
      notificacoes: {
        Row: {
          id: string;
          user_id: string;
          titulo: string;
          corpo: string | null;
          lida: boolean;
          criada_em: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          titulo: string;
          corpo?: string | null;
          lida?: boolean;
          criada_em?: string;
        };
        Update: { lida?: boolean };
        Relationships: [];
      };
      kiwify_events: {
        Row: { id: number; payload: unknown; recebido_em: string };
        Insert: { id?: number; payload: unknown; recebido_em?: string };
        Update: Record<string, never>;
        Relationships: [];
      };
      whatsapp_mensagens: {
        Row: {
          id: number;
          user_id: string | null;
          numero: string;
          direcao: string;
          conteudo: string;
          criada_em: string;
        };
        Insert: {
          id?: number;
          user_id?: string | null;
          numero: string;
          direcao: string;
          conteudo: string;
          criada_em?: string;
        };
        Update: Record<string, never>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      has_role: {
        Args: { _user_id: string; _role: AppRole };
        Returns: boolean;
      };
    };
    Enums: {
      app_role: AppRole;
      tipo_lancamento: TipoLancamento;
      status_assinatura: StatusAssinatura;
    };
    CompositeTypes: Record<string, never>;
  };
}

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type Assinatura = Database["public"]["Tables"]["assinaturas"]["Row"];
export type Lancamento = Database["public"]["Tables"]["lancamentos"]["Row"];
export type ContaFixa = Database["public"]["Tables"]["contas_fixas"]["Row"];
export type ContaPagamento = Database["public"]["Tables"]["contas_pagamentos"]["Row"];
export type Meta = Database["public"]["Tables"]["metas"]["Row"];
export type Notificacao = Database["public"]["Tables"]["notificacoes"]["Row"];
