/**
 * Tipos do banco, escritos à mão para espelhar supabase/schema.sql.
 * Depois de alterar o SQL, dá para regerar com:
 *   npx supabase gen types typescript --project-id <id> > src/lib/database.types.ts
 */

export type PlanTier = "free" | "starter" | "pro" | "agency";
/** "motion" existe no banco desde a 0004, mas ainda nao e oferecido na interface. */
export type VideoType = "clone" | "broll" | "motion" | "palco";
export type VideoStatus = "processing" | "completed" | "failed";
export type PurchaseKind = "subscription" | "pack";
import type { CenarioId } from "./motion/cenarios";
import type { LookId } from "./motion/looks";

export type PurchaseStatus = "pending" | "paid" | "canceled" | "failed";

export type Profile = {
  id: string;
  company_name: string | null;
  niche: string | null;
  plan_tier: PlanTier;
  credits: number;
  voice_id: string | null;
  base_video_url: string | null;
  base_audio_url: string | null;
  created_at: string;
  /* Etapa 2 — cobrança (migração 0002_billing_asaas.sql) */
  asaas_customer_id: string | null;
  cpf_cnpj: string | null;
  asaas_subscription_id: string | null;
  subscription_status: string | null;
  plan_renews_at: string | null;
};

export type Purchase = {
  id: string;
  user_id: string;
  kind: PurchaseKind;
  catalog_id: string;
  description: string;
  amount_cents: number;
  credits: number;
  plan_tier: Exclude<PlanTier, "free"> | null;
  status: PurchaseStatus;
  asaas_customer_id: string | null;
  asaas_payment_id: string | null;
  asaas_subscription_id: string | null;
  invoice_url: string | null;
  paid_at: string | null;
  created_at: string;
};

export type Video = {
  id: string;
  user_id: string;
  title: string;
  video_type: VideoType;
  category: string | null;
  script: string;
  status: VideoStatus;
  final_video_url: string | null;
  error_message: string | null;
  created_at: string;
  /* Etapa — look da animação (migração 0006_look_do_video.sql) */
  look: LookId | null;
  /* Etapa — cenário de fundo (migração 0007_cenario_do_video.sql) */
  cenario: CenarioId | null;
};

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Partial<Profile> & { id: string };
        Update: Partial<Omit<Profile, "id" | "created_at">>;
        Relationships: [];
      };
      videos: {
        Row: Video;
        Insert: Omit<Video, "id" | "created_at" | "final_video_url" | "error_message" | "status"> &
          Partial<Pick<Video, "id" | "status" | "final_video_url" | "error_message">>;
        Update: Partial<Omit<Video, "id" | "user_id" | "created_at">>;
        Relationships: [];
      };
      purchases: {
        Row: Purchase;
        Insert: Omit<Purchase, "id" | "created_at" | "paid_at" | "status"> &
          Partial<Pick<Purchase, "id" | "status" | "paid_at">>;
        Update: Partial<Omit<Purchase, "id" | "user_id" | "created_at">>;
        Relationships: [];
      };
      billing_events: {
        Row: {
          id: string;
          event: string;
          payment_id: string | null;
          payload: unknown;
          outcome: string | null;
          received_at: string;
        };
        Insert: {
          id: string;
          event: string;
          payment_id?: string | null;
          payload?: unknown;
          outcome?: string | null;
        };
        Update: { outcome?: string | null };
        Relationships: [];
      };
      credited_payments: {
        Row: { asaas_payment_id: string; purchase_id: string; credited_at: string };
        Insert: { asaas_payment_id: string; purchase_id: string };
        Update: never;
        Relationships: [];
      };
    };
    Views: Record<never, never>;
    Functions: {
      create_video_job: {
        Args: {
          p_title: string;
          p_video_type: VideoType;
          p_category: string | null;
          p_script: string;
          /** Id do look da animação. Ausente ou nulo = o padrão. */
          p_look?: string | null;
          /** Id do cenário de fundo. Ausente ou nulo = o padrão. */
          p_cenario?: string | null;
        };
        Returns: Video;
      };
      fail_video_job: {
        Args: { p_video_id: string; p_reason?: string | null };
        Returns: undefined;
      };
      /*
       * A mesma coisa sem auth.uid(): o dono sai da linha do vídeo. É a que
       * o servidor chama, porque nas rotas quem fala é a chave de serviço e
       * ali auth.uid() é nulo. Só service_role tem execute.
       */
      fail_video_job_admin: {
        Args: { p_video_id: string; p_reason?: string | null };
        /** false quando o vídeo já não estava em 'processing' (nada a estornar). */
        Returns: boolean;
      };
      apply_asaas_payment: {
        Args: {
          p_event_id: string;
          p_event: string;
          p_payment_id: string;
          p_external_reference?: string | null;
          p_subscription_id?: string | null;
          p_payload?: unknown;
        };
        /** 'credited' | 'duplicate_event' | 'already_credited' | 'unknown_purchase' */
        Returns: string;
      };
      mark_subscription_status: {
        Args: { p_subscription_id: string; p_status: string };
        Returns: undefined;
      };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};
