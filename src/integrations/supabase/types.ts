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
      career_sources: {
        Row: {
          ats_provider: Database["public"]["Enums"]["ats_provider"] | null
          company_id: string
          created_at: string
          id: string
          is_active: boolean
          is_primary: boolean
          last_checked_at: string | null
          last_error: string | null
          last_error_at: string | null
          last_success_at: string | null
          source_type: Database["public"]["Enums"]["source_type"]
          updated_at: string
          url: string
        }
        Insert: {
          ats_provider?: Database["public"]["Enums"]["ats_provider"] | null
          company_id: string
          created_at?: string
          id?: string
          is_active?: boolean
          is_primary?: boolean
          last_checked_at?: string | null
          last_error?: string | null
          last_error_at?: string | null
          last_success_at?: string | null
          source_type: Database["public"]["Enums"]["source_type"]
          updated_at?: string
          url: string
        }
        Update: {
          ats_provider?: Database["public"]["Enums"]["ats_provider"] | null
          company_id?: string
          created_at?: string
          id?: string
          is_active?: boolean
          is_primary?: boolean
          last_checked_at?: string | null
          last_error?: string | null
          last_error_at?: string | null
          last_success_at?: string | null
          source_type?: Database["public"]["Enums"]["source_type"]
          updated_at?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_career_sources_company_id_companies"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      companies: {
        Row: {
          career_url: string | null
          company_size: string | null
          country: string | null
          created_at: string
          description: string | null
          id: string
          industry: string | null
          linkedin_url: string | null
          logo_url: string | null
          name: string
          slug: string
          status: Database["public"]["Enums"]["company_status"]
          tagline: string | null
          updated_at: string
          website_url: string
        }
        Insert: {
          career_url?: string | null
          company_size?: string | null
          country?: string | null
          created_at?: string
          description?: string | null
          id?: string
          industry?: string | null
          linkedin_url?: string | null
          logo_url?: string | null
          name: string
          slug: string
          status?: Database["public"]["Enums"]["company_status"]
          tagline?: string | null
          updated_at?: string
          website_url: string
        }
        Update: {
          career_url?: string | null
          company_size?: string | null
          country?: string | null
          created_at?: string
          description?: string | null
          id?: string
          industry?: string | null
          linkedin_url?: string | null
          logo_url?: string | null
          name?: string
          slug?: string
          status?: Database["public"]["Enums"]["company_status"]
          tagline?: string | null
          updated_at?: string
          website_url?: string
        }
        Relationships: []
      }
      crawl_logs: {
        Row: {
          company_id: string
          crawl_run_id: string
          created_at: string
          error_message: string | null
          error_type: string | null
          finished_at: string | null
          http_status: number | null
          id: string
          jobs_added: number
          jobs_found: number
          jobs_removed: number
          jobs_updated: number
          retry_count: number
          source_id: string
          started_at: string
          status: Database["public"]["Enums"]["crawl_status"]
        }
        Insert: {
          company_id: string
          crawl_run_id: string
          created_at?: string
          error_message?: string | null
          error_type?: string | null
          finished_at?: string | null
          http_status?: number | null
          id?: string
          jobs_added?: number
          jobs_found?: number
          jobs_removed?: number
          jobs_updated?: number
          retry_count?: number
          source_id: string
          started_at: string
          status: Database["public"]["Enums"]["crawl_status"]
        }
        Update: {
          company_id?: string
          crawl_run_id?: string
          created_at?: string
          error_message?: string | null
          error_type?: string | null
          finished_at?: string | null
          http_status?: number | null
          id?: string
          jobs_added?: number
          jobs_found?: number
          jobs_removed?: number
          jobs_updated?: number
          retry_count?: number
          source_id?: string
          started_at?: string
          status?: Database["public"]["Enums"]["crawl_status"]
        }
        Relationships: [
          {
            foreignKeyName: "fk_crawl_logs_company_id_companies"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_crawl_logs_company_id_source_id_career_sources"
            columns: ["company_id", "source_id"]
            isOneToOne: false
            referencedRelation: "career_sources"
            referencedColumns: ["company_id", "id"]
          },
          {
            foreignKeyName: "fk_crawl_logs_crawl_run_id_crawl_runs"
            columns: ["crawl_run_id"]
            isOneToOne: false
            referencedRelation: "crawl_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      crawl_runs: {
        Row: {
          companies_failed: number
          companies_successful: number
          companies_targeted: number
          created_at: string
          error_count: number
          finished_at: string | null
          id: string
          jobs_added: number
          jobs_found: number
          jobs_removed: number
          jobs_updated: number
          started_at: string
          status: Database["public"]["Enums"]["crawl_status"]
        }
        Insert: {
          companies_failed?: number
          companies_successful?: number
          companies_targeted?: number
          created_at?: string
          error_count?: number
          finished_at?: string | null
          id?: string
          jobs_added?: number
          jobs_found?: number
          jobs_removed?: number
          jobs_updated?: number
          started_at: string
          status: Database["public"]["Enums"]["crawl_status"]
        }
        Update: {
          companies_failed?: number
          companies_successful?: number
          companies_targeted?: number
          created_at?: string
          error_count?: number
          finished_at?: string | null
          id?: string
          jobs_added?: number
          jobs_found?: number
          jobs_removed?: number
          jobs_updated?: number
          started_at?: string
          status?: Database["public"]["Enums"]["crawl_status"]
        }
        Relationships: []
      }
      job_skills: {
        Row: {
          job_id: string
          skill_id: string
        }
        Insert: {
          job_id: string
          skill_id: string
        }
        Update: {
          job_id?: string
          skill_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_job_skills_job_id_jobs"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_job_skills_skill_id_skills"
            columns: ["skill_id"]
            isOneToOne: false
            referencedRelation: "skills"
            referencedColumns: ["id"]
          },
        ]
      }
      job_source_snapshots: {
        Row: {
          content_hash: string | null
          crawled_at: string
          description_hash: string | null
          id: string
          job_id: string
          location_hash: string | null
          source_hash: string
          source_id: string
          title_hash: string | null
        }
        Insert: {
          content_hash?: string | null
          crawled_at: string
          description_hash?: string | null
          id?: string
          job_id: string
          location_hash?: string | null
          source_hash: string
          source_id: string
          title_hash?: string | null
        }
        Update: {
          content_hash?: string | null
          crawled_at?: string
          description_hash?: string | null
          id?: string
          job_id?: string
          location_hash?: string | null
          source_hash?: string
          source_id?: string
          title_hash?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_job_source_snapshots_job_id_source_id_jobs"
            columns: ["job_id", "source_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id", "source_id"]
          },
          {
            foreignKeyName: "fk_job_source_snapshots_source_id_career_sources"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "career_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      jobs: {
        Row: {
          application_deadline: string | null
          apply_url: string
          city: string | null
          company_id: string
          country: string | null
          created_at: string
          description: string | null
          domain: string | null
          employment_type: Database["public"]["Enums"]["employment_type"]
          experience_level: Database["public"]["Enums"]["experience_level"]
          external_job_id: string | null
          first_seen_at: string
          id: string
          last_seen_at: string
          last_updated_at: string | null
          location_text: string | null
          opening_date: string | null
          salary_currency: string | null
          salary_max: number | null
          salary_min: number | null
          slug: string | null
          source_fingerprint: string | null
          source_id: string
          source_url: string
          state: string | null
          status: Database["public"]["Enums"]["job_status"]
          title: string
          updated_at: string
          work_mode: Database["public"]["Enums"]["work_mode"]
        }
        Insert: {
          application_deadline?: string | null
          apply_url: string
          city?: string | null
          company_id: string
          country?: string | null
          created_at?: string
          description?: string | null
          domain?: string | null
          employment_type?: Database["public"]["Enums"]["employment_type"]
          experience_level?: Database["public"]["Enums"]["experience_level"]
          external_job_id?: string | null
          first_seen_at: string
          id?: string
          last_seen_at: string
          last_updated_at?: string | null
          location_text?: string | null
          opening_date?: string | null
          salary_currency?: string | null
          salary_max?: number | null
          salary_min?: number | null
          slug?: string | null
          source_fingerprint?: string | null
          source_id: string
          source_url: string
          state?: string | null
          status: Database["public"]["Enums"]["job_status"]
          title: string
          updated_at?: string
          work_mode?: Database["public"]["Enums"]["work_mode"]
        }
        Update: {
          application_deadline?: string | null
          apply_url?: string
          city?: string | null
          company_id?: string
          country?: string | null
          created_at?: string
          description?: string | null
          domain?: string | null
          employment_type?: Database["public"]["Enums"]["employment_type"]
          experience_level?: Database["public"]["Enums"]["experience_level"]
          external_job_id?: string | null
          first_seen_at?: string
          id?: string
          last_seen_at?: string
          last_updated_at?: string | null
          location_text?: string | null
          opening_date?: string | null
          salary_currency?: string | null
          salary_max?: number | null
          salary_min?: number | null
          slug?: string | null
          source_fingerprint?: string | null
          source_id?: string
          source_url?: string
          state?: string | null
          status?: Database["public"]["Enums"]["job_status"]
          title?: string
          updated_at?: string
          work_mode?: Database["public"]["Enums"]["work_mode"]
        }
        Relationships: [
          {
            foreignKeyName: "fk_jobs_company_id_companies"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_jobs_company_id_source_id_career_sources"
            columns: ["company_id", "source_id"]
            isOneToOne: false
            referencedRelation: "career_sources"
            referencedColumns: ["company_id", "id"]
          },
        ]
      }
      locations: {
        Row: {
          city: string | null
          country: string | null
          country_code: string | null
          created_at: string
          id: string
          latitude: number | null
          longitude: number | null
          state: string | null
        }
        Insert: {
          city?: string | null
          country?: string | null
          country_code?: string | null
          created_at?: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          state?: string | null
        }
        Update: {
          city?: string | null
          country?: string | null
          country_code?: string | null
          created_at?: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          state?: string | null
        }
        Relationships: []
      }
      skills: {
        Row: {
          created_at: string
          id: string
          name: string
          slug: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          slug: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          slug?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      ats_provider:
        | "workday"
        | "greenhouse"
        | "lever"
        | "ashby"
        | "workable"
        | "bamboohr"
        | "recruitee"
        | "custom"
        | "unknown"
      company_status: "active" | "acquired" | "inactive" | "needs_review"
      crawl_status: "running" | "completed" | "partial" | "failed"
      employment_type:
        | "full_time"
        | "part_time"
        | "contract"
        | "internship"
        | "temporary"
        | "freelance"
        | "other"
        | "not_specified"
      experience_level:
        | "internship"
        | "fresher"
        | "entry"
        | "mid"
        | "senior"
        | "lead"
        | "manager"
        | "not_specified"
      job_status: "active" | "expired" | "closed" | "removed"
      source_type: "company_careers" | "ats" | "linkedin" | "other"
      work_mode: "remote" | "hybrid" | "onsite" | "flexible" | "not_specified"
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
      ats_provider: [
        "workday",
        "greenhouse",
        "lever",
        "ashby",
        "workable",
        "bamboohr",
        "recruitee",
        "custom",
        "unknown",
      ],
      company_status: ["active", "acquired", "inactive", "needs_review"],
      crawl_status: ["running", "completed", "partial", "failed"],
      employment_type: [
        "full_time",
        "part_time",
        "contract",
        "internship",
        "temporary",
        "freelance",
        "other",
        "not_specified",
      ],
      experience_level: [
        "internship",
        "fresher",
        "entry",
        "mid",
        "senior",
        "lead",
        "manager",
        "not_specified",
      ],
      job_status: ["active", "expired", "closed", "removed"],
      source_type: ["company_careers", "ats", "linkedin", "other"],
      work_mode: ["remote", "hybrid", "onsite", "flexible", "not_specified"],
    },
  },
} as const
