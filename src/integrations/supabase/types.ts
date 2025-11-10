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
          created_at: string | null
          email: string
          fraud_occurrence: Json[] | null
          fraud_score: number | null
          fraud_triggered: boolean | null
          id: string
          ip_address: string | null
          operating_system: string | null
          session_token: string
          user_agent: string | null
        }
        Insert: {
          created_at?: string | null
          email: string
          fraud_occurrence?: Json[] | null
          fraud_score?: number | null
          fraud_triggered?: boolean | null
          id?: string
          ip_address?: string | null
          operating_system?: string | null
          session_token: string
          user_agent?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string
          fraud_occurrence?: Json[] | null
          fraud_score?: number | null
          fraud_triggered?: boolean | null
          id?: string
          ip_address?: string | null
          operating_system?: string | null
          session_token?: string
          user_agent?: string | null
        }
        Relationships: []
      }
      deletion_requests: {
        Row: {
          created_at: string
          email: string
          id: string
          processed_at: string | null
          status: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          processed_at?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          processed_at?: string | null
          status?: string
        }
        Relationships: []
      }
      form_completion_tracking: {
        Row: {
          anonymous_id: string
          completed_at: string | null
          duration_seconds: number | null
          id: string
          session_token: string
          started_at: string
        }
        Insert: {
          anonymous_id: string
          completed_at?: string | null
          duration_seconds?: number | null
          id?: string
          session_token: string
          started_at: string
        }
        Update: {
          anonymous_id?: string
          completed_at?: string | null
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
          created_at: string
          id: string
          interaction_type: string
          session_token: string
        }
        Insert: {
          anonymous_id: string
          created_at?: string
          id?: string
          interaction_type: string
          session_token: string
        }
        Update: {
          anonymous_id?: string
          created_at?: string
          id?: string
          interaction_type?: string
          session_token?: string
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
          created_at: string
          id: string
          session_token: string
          share_method: string
        }
        Insert: {
          anonymous_id: string
          created_at?: string
          id?: string
          session_token: string
          share_method: string
        }
        Update: {
          anonymous_id?: string
          created_at?: string
          id?: string
          session_token?: string
          share_method?: string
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
          sample_size: number | null
          standard_deviation: number | null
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
          sample_size?: number | null
          standard_deviation?: number | null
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
          sample_size?: number | null
          standard_deviation?: number | null
        }
        Relationships: []
      }
      workout_batches: {
        Row: {
          created_at: string | null
          encrypted_user_validator: string
          id: string
          is_current: boolean | null
          merged_at: string | null
        }
        Insert: {
          created_at?: string | null
          encrypted_user_validator: string
          id?: string
          is_current?: boolean | null
          merged_at?: string | null
        }
        Update: {
          created_at?: string | null
          encrypted_user_validator?: string
          id?: string
          is_current?: boolean | null
          merged_at?: string | null
        }
        Relationships: []
      }
      workout_exercises: {
        Row: {
          batch_id: string | null
          category: string
          id: string
          name: string
        }
        Insert: {
          batch_id?: string | null
          category: string
          id?: string
          name: string
        }
        Update: {
          batch_id?: string | null
          category?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_workout_exercises_batch"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "workout_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_exercises_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "workout_batches"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_logs: {
        Row: {
          encrypted_exercise_name: Json | null
          encrypted_reps: Json | null
          encrypted_rpe: Json | null
          encrypted_sets: Json | null
          encrypted_weight: Json | null
          id: string
          session_id: string
        }
        Insert: {
          encrypted_exercise_name?: Json | null
          encrypted_reps?: Json | null
          encrypted_rpe?: Json | null
          encrypted_sets?: Json | null
          encrypted_weight?: Json | null
          id?: string
          session_id: string
        }
        Update: {
          encrypted_exercise_name?: Json | null
          encrypted_reps?: Json | null
          encrypted_rpe?: Json | null
          encrypted_sets?: Json | null
          encrypted_weight?: Json | null
          id?: string
          session_id?: string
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
          encrypted_predicted_1rm: Json | null
          id: string
          session_id: string
        }
        Insert: {
          encrypted_exercise_name?: Json | null
          encrypted_predicted_1rm?: Json | null
          id?: string
          session_id: string
        }
        Update: {
          encrypted_exercise_name?: Json | null
          encrypted_predicted_1rm?: Json | null
          id?: string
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
          batch_id: string | null
          completed: boolean
          encrypted_session_data: Json | null
          encrypted_workout_type: Json | null
          id: string
        }
        Insert: {
          batch_id?: string | null
          completed?: boolean
          encrypted_session_data?: Json | null
          encrypted_workout_type?: Json | null
          id?: string
        }
        Update: {
          batch_id?: string | null
          completed?: boolean
          encrypted_session_data?: Json | null
          encrypted_workout_type?: Json | null
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_workout_sessions_batch"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "workout_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_sessions_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "workout_batches"
            referencedColumns: ["id"]
          },
        ]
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
