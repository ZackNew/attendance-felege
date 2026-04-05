// Explicit types — no circular references so Insert types don't resolve to `never`
export type Database = {
  public: {
    Tables: {
      classes: {
        Row:    { id: string; name: string; is_active: boolean; created_by: string | null; created_at: string; updated_at: string }
        Insert: { name: string; is_active?: boolean; created_by?: string | null }
        Update: { name?: string; is_active?: boolean; updated_at?: string }
      }
      class_admins: {
        Row:    { class_id: string; user_id: string }
        Insert: { class_id: string; user_id: string }
        Update: { class_id?: string; user_id?: string }
      }
      class_checkers: {
        Row:    { class_id: string; user_id: string }
        Insert: { class_id: string; user_id: string }
        Update: { class_id?: string; user_id?: string }
      }
      students: {
        Row:    { id: string; class_id: string; student_id: string; name: string; is_active: boolean; created_at: string; updated_at: string }
        Insert: { class_id: string; student_id: string; name: string; is_active?: boolean }
        Update: { name?: string; student_id?: string; is_active?: boolean; updated_at?: string }
      }
      sessions: {
        Row:    { id: string; class_id: string; start_time: string; duration_hours: number; grace_minutes: number; is_recurring: boolean; recurring_parent_id: string | null; is_cancelled: boolean; is_locked: boolean; created_by: string | null; created_at: string; updated_at: string }
        Insert: { class_id: string; start_time: string; duration_hours?: number; grace_minutes?: number; is_recurring?: boolean; recurring_parent_id?: string | null; is_cancelled?: boolean; is_locked?: boolean; created_by?: string | null }
        Update: { start_time?: string; duration_hours?: number; grace_minutes?: number; is_cancelled?: boolean; is_locked?: boolean; updated_at?: string }
      }
      attendance: {
        Row:    { id: string; session_id: string; student_id: string; status: 'present' | 'late' | 'absent'; marked_at: string | null; marked_by: string | null; created_at: string; updated_at: string }
        Insert: { session_id: string; student_id: string; status: 'present' | 'late' | 'absent'; marked_at?: string | null; marked_by?: string | null }
        Update: { status?: 'present' | 'late' | 'absent'; marked_at?: string | null; marked_by?: string | null; updated_at?: string }
      }
      audit_logs: {
        Row:    { id: string; actor_id: string | null; action: string; entity: string; entity_id: string | null; metadata: Record<string, unknown> | null; created_at: string }
        Insert: { actor_id?: string | null; action: string; entity: string; entity_id?: string | null; metadata?: Record<string, unknown> | null }
        Update: Record<string, never>
      }
    }
    Functions: {
      auto_mark_absent: { Args: Record<never, never>; Returns: void }
      is_superadmin:    { Args: Record<never, never>; Returns: boolean }
      get_my_role:      { Args: Record<never, never>; Returns: string }
    }
  }
}
