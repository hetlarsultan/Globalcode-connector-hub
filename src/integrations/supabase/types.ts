export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      ad_placements: {
        Row: {
          ad_app_id: string | null
          ad_client: string | null
          ad_type: string
          ad_unit_id: string | null
          created_at: string
          gross_value: number
          id: string
          is_active: boolean
          label: string
          reward_rate: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ad_app_id?: string | null
          ad_client?: string | null
          ad_type: string
          ad_unit_id?: string | null
          created_at?: string
          gross_value?: number
          id?: string
          is_active?: boolean
          label: string
          reward_rate?: number
          updated_at?: string
        }
        Update: {
          ad_app_id?: string | null
          ad_client?: string | null
          ad_type?: string
          ad_unit_id?: string | null
          created_at?: string
          gross_value?: number
          id?: string
          is_active?: boolean
          label?: string
          reward_rate?: number
          updated_at?: string
        }
        Relationships: []
      }
      ad_reward_transactions: {
        Row: {
          ad_network: string
          ad_type: string
          created_at: string
          credit_status: string
          credited_at: string | null
          gross_value: number
          id: string
          reward_rate: number
          reward_value: number
          transaction_id: string
          updated_at: string
          user_id: string
          verification_status: string
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          ad_network?: string
          ad_type?: string
          created_at?: string
          credit_status?: string
          credited_at?: string | null
          gross_value?: number
          id?: string
          reward_rate?: number
          reward_value?: number
          transaction_id: string
          updated_at?: string
          user_id: string
          verification_status?: string
          verified_at?: string | null
        }
        Update: {
          ad_network?: string
          ad_type?: string
          created_at?: string
          credit_status?: string
          credited_at?: string | null
          gross_value?: number
          id?: string
          reward_rate?: number
          reward_value?: number
          transaction_id?: string
          updated_at?: string
          user_id?: string
          verification_status?: string
          verified_at?: string | null
        }
        Relationships: []
      }
      ad_views: {
        Row: {
          ad_network: string
          ad_type: string
          ad_unit_id: string | null
          completed: boolean
          completed_at: string | null
          created_at: string
          id: string
          started_at: string
          transaction_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ad_network?: string
          ad_type?: string
          ad_unit_id?: string | null
          completed?: boolean
          completed_at?: string | null
          created_at?: string
          id?: string
          started_at?: string
          transaction_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          ad_network?: string
          ad_type?: string
          ad_unit_id?: string | null
          completed?: boolean
          completed_at?: string | null
          created_at?: string
          id?: string
          started_at?: string
          transaction_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      banned_words: {
        Row: {
          created_at: string
          id: string
          word: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          word: string
        }
        Update: {
          created_at?: string
          id?: string
          word?: string
        }
        Relationships: []
      }
      friendships: {
        Row: {
          addressee_id: string
          created_at: string
          id: string
          requester_id: string
          status: Database["public"]["Enums"]["friendship_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          addressee_id: string
          created_at?: string
          id?: string
          requester_id: string
          status?: Database["public"]["Enums"]["friendship_status"]
          updated_at?: string
        }
        Update: {
          addressee_id?: string
          created_at?: string
          id?: string
          requester_id?: string
          status?: Database["public"]["Enums"]["friendship_status"]
          updated_at?: string
        }
        Relationships: []
      }
      integration_tokens: {
        Row: {
          access_token: string | null
          account_id: string | null
          connected_by: string | null
          expires_at: string | null
          provider: string
          refresh_token: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_token?: string | null
          account_id?: string | null
          connected_by?: string | null
          expires_at?: string | null
          provider: string
          refresh_token?: string | null
          updated_at?: string
        }
        Update: {
          access_token?: string | null
          account_id?: string | null
          connected_by?: string | null
          expires_at?: string | null
          provider?: string
          refresh_token?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      messages: {
        Row: {
          content: string
          created_at: string
          id: string
          image_url: string | null
          is_deleted: boolean
          reply_to_id: string | null
          reply_to_username: string | null
          room_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          image_url?: string | null
          is_deleted?: boolean
          reply_to_id?: string | null
          reply_to_username?: string | null
          room_id: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          image_url?: string | null
          is_deleted?: boolean
          reply_to_id?: string | null
          reply_to_username?: string | null
          room_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_reply_to_id_fkey"
            columns: ["reply_to_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      oauth_states: {
        Row: {
          created_at: string
          return_to: string
          state: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          return_to: string
          state: string
          user_id: string
        }
        Update: {
          created_at?: string
          return_to?: string
          state?: string
          user_id?: string
        }
        Relationships: []
      }
      payout_audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          after_data: NonNullable<Json>
          before_data: NonNullable<Json>
          created_at: string
          id: string
          payout_id: string | null
          subject_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          after_data?: NonNullable<Json>
          before_data?: NonNullable<Json>
          created_at?: string
          id?: string
          payout_id?: string | null
          subject_user_id?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          after_data?: NonNullable<Json>
          before_data?: NonNullable<Json>
          created_at?: string
          id?: string
          payout_id?: string | null
          subject_user_id?: string | null
        }
        Relationships: []
      }
      payout_events: {
        Row: {
          created_at: string
          event_name: string
          id: string
          metadata: NonNullable<Json>
          payout_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_name: string
          id?: string
          metadata?: NonNullable<Json>
          payout_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          event_name?: string
          id?: string
          metadata?: NonNullable<Json>
          payout_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      payout_settings: {
        Row: {
          auto_enabled: boolean
          currency: string
          id: number
          max_auto_amount: number
          min_amount: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auto_enabled?: boolean
          currency?: string
          id?: number
          max_auto_amount?: number
          min_amount?: number
          updated_at?: string
        }
        Update: {
          auto_enabled?: boolean
          currency?: string
          id?: number
          max_auto_amount?: number
          min_amount?: number
          updated_at?: string
        }
        Relationships: []
      }
      payouts: {
        Row: {
          account_details: string
          action_by: string | null
          admin_note: string | null
          amount: number
          created_at: string
          failure_reason: string | null
          id: string
          method: string
          processed_at: string | null
          status: string
          stripe_transfer_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_details: string
          action_by?: string | null
          admin_note?: string | null
          amount: number
          created_at?: string
          failure_reason?: string | null
          id?: string
          method?: string
          processed_at?: string | null
          status?: string
          stripe_transfer_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          account_details?: string
          action_by?: string | null
          admin_note?: string | null
          amount?: number
          created_at?: string
          failure_reason?: string | null
          id?: string
          method?: string
          processed_at?: string | null
          status?: string
          stripe_transfer_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      private_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          image_url: string | null
          is_read: boolean
          recipient_id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          image_url?: string | null
          is_read?: boolean
          recipient_id: string
          sender_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          image_url?: string | null
          is_read?: boolean
          recipient_id?: string
          sender_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          age: number | null
          avatar_url: string | null
          bio: string | null
          created_at: string
          display_name: string
          font_family: string | null
          gender: Database["public"]["Enums"]["user_gender"]
          id: string
          is_online: boolean
          last_seen: string
          name_color: string | null
          text_color: string | null
          updated_at: string
          username: string
        }
        ComputedFields: never
        Insert: {
          age?: number | null
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name: string
          font_family?: string | null
          gender?: Database["public"]["Enums"]["user_gender"]
          id: string
          is_online?: boolean
          last_seen?: string
          name_color?: string | null
          text_color?: string | null
          updated_at?: string
          username: string
        }
        Update: {
          age?: number | null
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string
          font_family?: string | null
          gender?: Database["public"]["Enums"]["user_gender"]
          id?: string
          is_online?: boolean
          last_seen?: string
          name_color?: string | null
          text_color?: string | null
          updated_at?: string
          username?: string
        }
        Relationships: []
      }
      reward_anomaly_reports: {
        Row: {
          created_at: string
          created_by: string
          findings: NonNullable<Json>
          id: string
          record_count: number
          summary: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          findings?: NonNullable<Json>
          id?: string
          record_count?: number
          summary?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string
          findings?: NonNullable<Json>
          id?: string
          record_count?: number
          summary?: string | null
        }
        Relationships: []
      }
      rooms: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          icon: string | null
          id: string
          is_default: boolean
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          icon?: string | null
          id?: string
          is_default?: boolean
          name: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          icon?: string | null
          id?: string
          is_default?: boolean
          name?: string
        }
        Relationships: []
      }
      stripe_accounts: {
        Row: {
          created_at: string
          payouts_enabled: boolean
          stripe_account_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          payouts_enabled?: boolean
          stripe_account_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          payouts_enabled?: boolean
          stripe_account_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_bans: {
        Row: {
          banned_by: string | null
          created_at: string
          expires_at: string | null
          id: string
          reason: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          banned_by?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          reason?: string | null
          user_id: string
        }
        Update: {
          banned_by?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          reason?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      wallets: {
        Row: {
          balance: number
          created_at: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance?: number
          created_at?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          created_at?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      consume_message_image: { Args: { p_id: string }; Returns: undefined }
      consume_pm_image: { Args: { p_id: string }; Returns: undefined }
      credit_ad_reward: {
        Args: {
          p_ad_network?: string
          p_ad_type?: string
          p_gross_value: number
          p_transaction_id: string
          p_user_id: string
        }
        Returns: {
          credited: boolean
          reward_value: number
        }[]
      }
      finalize_stripe_payout: {
        Args: {
          p_payout_id: string
          p_reason?: string
          p_status: string
          p_transfer_id?: string
        }
        Returns: string
      }
      get_member_badges: {
        Args: { p_ids: string[] }
        Returns: {
          badge: string
          user_id: string
        }[]
      }
      get_my_age: { Args: Record<PropertyKey, never>; Returns: number }
      mark_pm_read: { Args: { p_id: string }; Returns: undefined }
      mark_pm_thread_read: { Args: { p_sender: string }; Returns: undefined }
      request_payout: {
        Args: { p_account_details: string; p_amount: number; p_method: string }
        Returns: {
          new_balance: number
          payout_id: string
        }[]
      }
      settle_payout: {
        Args: { p_note?: string; p_payout_id: string; p_status: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "member" | "visitor"
      friendship_status: "pending" | "accepted" | "rejected" | "blocked"
      user_gender: "male" | "female" | "unspecified"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "moderator", "member", "visitor"],
      friendship_status: ["pending", "accepted", "rejected", "blocked"],
      user_gender: ["male", "female", "unspecified"],
    },
  },
} as const
