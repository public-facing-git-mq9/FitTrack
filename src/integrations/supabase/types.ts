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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      auth_attempts: {
        Row: {
          attempt_type: string
          created_at: string
          email: string
          fraud_score: number | null
          fraud_triggered: boolean | null
          id: string
          ip_address: unknown
          latitude: number | null
          longitude: number | null
          os_info: string | null
          session_token: string
          user_agent: string | null
        }
        Insert: {
          attempt_type: string
          created_at?: string
          email: string
          fraud_score?: number | null
          fraud_triggered?: boolean | null
          id?: string
          ip_address?: unknown
          latitude?: number | null
          longitude?: number | null
          os_info?: string | null
          session_token: string
          user_agent?: string | null
        }
        Update: {
          attempt_type?: string
          created_at?: string
          email?: string
          fraud_score?: number | null
          fraud_triggered?: boolean | null
          id?: string
          ip_address?: unknown
          latitude?: number | null
          longitude?: number | null
          os_info?: string | null
          session_token?: string
          user_agent?: string | null
        }
        Relationships: []
      }
      data_deletion_requests: {
        Row: {
          additional_details: string | null
          created_at: string
          email: string
          id: string
          processed_at: string | null
          reason: string
          session_token: string | null
          status: string
        }
        Insert: {
          additional_details?: string | null
          created_at?: string
          email: string
          id?: string
          processed_at?: string | null
          reason: string
          session_token?: string | null
          status?: string
        }
        Update: {
          additional_details?: string | null
          created_at?: string
          email?: string
          id?: string
          processed_at?: string | null
          reason?: string
          session_token?: string | null
          status?: string
        }
        Relationships: []
      }
      form_completion_tracking: {
        Row: {
          anonymous_id: string
          completed_at: string | null
          created_at: string
          duration_seconds: number | null
          id: string
          session_token: string
          started_at: string
        }
        Insert: {
          anonymous_id: string
          completed_at?: string | null
          created_at?: string
          duration_seconds?: number | null
          id?: string
          session_token: string
          started_at: string
        }
        Update: {
          anonymous_id?: string
          completed_at?: string | null
          created_at?: string
          duration_seconds?: number | null
          id?: string
          session_token?: string
          started_at?: string
        }
        Relationships: []
      }
      form_interactions: {
        Row: {
          anonymous_id: string
          browser_info: Json
          device_info: Json
          field_category: string | null
          id: string
          input_name: string
          input_value: string | null
          interaction_timestamp: string
          interaction_type: string
          latitude: number | null
          longitude: number | null
          session_token: string
        }
        Insert: {
          anonymous_id: string
          browser_info: Json
          device_info: Json
          field_category?: string | null
          id?: string
          input_name: string
          input_value?: string | null
          interaction_timestamp?: string
          interaction_type: string
          latitude?: number | null
          longitude?: number | null
          session_token: string
        }
        Update: {
          anonymous_id?: string
          browser_info?: Json
          device_info?: Json
          field_category?: string | null
          id?: string
          input_name?: string
          input_value?: string | null
          interaction_timestamp?: string
          interaction_type?: string
          latitude?: number | null
          longitude?: number | null
          session_token?: string
        }
        Relationships: []
      }
      form_submissions: {
        Row: {
          ambitions: string
          anonymous_id: string
          browser_info: Json
          build_next: string | null
          created_at: string
          device_info: Json
          first_name: string
          funny_link: string | null
          id: string
          latitude: number | null
          link_description: string | null
          longitude: number | null
          make_tshirts: string
          presidential_phrase: string | null
          presidential_slogan: string | null
          run_for_president: string
          session_token: string
          share_contact: boolean | null
          support_type: string
        }
        Insert: {
          ambitions?: string
          anonymous_id: string
          browser_info: Json
          build_next?: string | null
          created_at?: string
          device_info: Json
          first_name?: string
          funny_link?: string | null
          id?: string
          latitude?: number | null
          link_description?: string | null
          longitude?: number | null
          make_tshirts?: string
          presidential_phrase?: string | null
          presidential_slogan?: string | null
          run_for_president?: string
          session_token: string
          share_contact?: boolean | null
          support_type?: string
        }
        Update: {
          ambitions?: string
          anonymous_id?: string
          browser_info?: Json
          build_next?: string | null
          created_at?: string
          device_info?: Json
          first_name?: string
          funny_link?: string | null
          id?: string
          latitude?: number | null
          link_description?: string | null
          longitude?: number | null
          make_tshirts?: string
          presidential_phrase?: string | null
          presidential_slogan?: string | null
          run_for_president?: string
          session_token?: string
          share_contact?: boolean | null
          support_type?: string
        }
        Relationships: []
      }
      privacy_policy: {
        Row: {
          content: string
          created_at: string
          effective_date: string
          id: string
          version: number
        }
        Insert: {
          content: string
          created_at?: string
          effective_date?: string
          id?: string
          version?: number
        }
        Update: {
          content?: string
          created_at?: string
          effective_date?: string
          id?: string
          version?: number
        }
        Relationships: []
      }
      section_timings: {
        Row: {
          anonymous_id: string
          created_at: string
          id: string
          section_name: string
          session_token: string
          time_spent_seconds: number
        }
        Insert: {
          anonymous_id: string
          created_at?: string
          id?: string
          section_name: string
          session_token: string
          time_spent_seconds: number
        }
        Update: {
          anonymous_id?: string
          created_at?: string
          id?: string
          section_name?: string
          session_token?: string
          time_spent_seconds?: number
        }
        Relationships: []
      }
      share_click_tracking: {
        Row: {
          anonymous_id: string
          clicked_at: string
          id: string
          session_token: string
          share_method: string
        }
        Insert: {
          anonymous_id: string
          clicked_at?: string
          id?: string
          session_token: string
          share_method: string
        }
        Update: {
          anonymous_id?: string
          clicked_at?: string
          id?: string
          session_token?: string
          share_method?: string
        }
        Relationships: []
      }
      share_tracking: {
        Row: {
          created_at: string
          id: string
          referred_session_token: string | null
          share_method: string
          shared_by_session_token: string
        }
        Insert: {
          created_at?: string
          id?: string
          referred_session_token?: string | null
          share_method: string
          shared_by_session_token: string
        }
        Update: {
          created_at?: string
          id?: string
          referred_session_token?: string | null
          share_method?: string
          shared_by_session_token?: string
        }
        Relationships: []
      }
      statistics: {
        Row: {
          category: string | null
          confidence_interval_lower: number | null
          confidence_interval_upper: number | null
          id: string
          last_calculated: string
          mean_value: number | null
          metadata: Json | null
          metric_name: string
          metric_type: string
          outliers_removed: number | null
          p_value: number | null
          sample_size: number | null
          standard_deviation: number | null
          test_statistic: number | null
        }
        Insert: {
          category?: string | null
          confidence_interval_lower?: number | null
          confidence_interval_upper?: number | null
          id?: string
          last_calculated?: string
          mean_value?: number | null
          metadata?: Json | null
          metric_name: string
          metric_type: string
          outliers_removed?: number | null
          p_value?: number | null
          sample_size?: number | null
          standard_deviation?: number | null
          test_statistic?: number | null
        }
        Update: {
          category?: string | null
          confidence_interval_lower?: number | null
          confidence_interval_upper?: number | null
          id?: string
          last_calculated?: string
          mean_value?: number | null
          metadata?: Json | null
          metric_name?: string
          metric_type?: string
          outliers_removed?: number | null
          p_value?: number | null
          sample_size?: number | null
          standard_deviation?: number | null
          test_statistic?: number | null
        }
        Relationships: []
      }
      workout_exercises: {
        Row: {
          category: string
          encrypted_name: string | null
          encrypted_user_id: string | null
          id: string
          name: string
          user_id: string
        }
        Insert: {
          category: string
          encrypted_name?: string | null
          encrypted_user_id?: string | null
          id?: string
          name: string
          user_id: string
        }
        Update: {
          category?: string
          encrypted_name?: string | null
          encrypted_user_id?: string | null
          id?: string
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      workout_logs: {
        Row: {
          encrypted_exercise_name: string | null
          encrypted_rpe: string | null
          encrypted_weight: string | null
          encrypted_workout_type: Json | null
          encryption_key_id: string | null
          id: string
          reps: number
          session_id: string
          sets: number
        }
        Insert: {
          encrypted_exercise_name?: string | null
          encrypted_rpe?: string | null
          encrypted_weight?: string | null
          encrypted_workout_type?: Json | null
          encryption_key_id?: string | null
          id?: string
          reps: number
          session_id: string
          sets: number
        }
        Update: {
          encrypted_exercise_name?: string | null
          encrypted_rpe?: string | null
          encrypted_weight?: string | null
          encrypted_workout_type?: Json | null
          encryption_key_id?: string | null
          id?: string
          reps?: number
          session_id?: string
          sets?: number
        }
        Relationships: [
          {
            foreignKeyName: "workout_logs_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "workout_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_predictions: {
        Row: {
          encrypted_exercise_name: Json | null
          encrypted_formula_weights: Json | null
          encrypted_predicted_1rm: Json | null
          encrypted_session_id: Json | null
          encryption_key_id: string | null
          exercise_name: string
          formula_weights: Json
          id: string
          predicted_1rm: number
          session_id: string
        }
        Insert: {
          encrypted_exercise_name?: Json | null
          encrypted_formula_weights?: Json | null
          encrypted_predicted_1rm?: Json | null
          encrypted_session_id?: Json | null
          encryption_key_id?: string | null
          exercise_name: string
          formula_weights: Json
          id?: string
          predicted_1rm: number
          session_id: string
        }
        Update: {
          encrypted_exercise_name?: Json | null
          encrypted_formula_weights?: Json | null
          encrypted_predicted_1rm?: Json | null
          encrypted_session_id?: Json | null
          encryption_key_id?: string | null
          exercise_name?: string
          formula_weights?: Json
          id?: string
          predicted_1rm?: number
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_predictions_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "workout_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_sessions: {
        Row: {
          completed: boolean
          encrypted_user_id: string | null
          encrypted_workout_type: Json | null
          id: string
          user_id: string
          workout_type: string
        }
        Insert: {
          completed?: boolean
          encrypted_user_id?: string | null
          encrypted_workout_type?: Json | null
          id?: string
          user_id: string
          workout_type: string
        }
        Update: {
          completed?: boolean
          encrypted_user_id?: string | null
          encrypted_workout_type?: Json | null
          id?: string
          user_id?: string
          workout_type?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      calculate_statistics_with_outlier_removal: {
        Args: never
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
