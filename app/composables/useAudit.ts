export function useAudit() {
  const supabase = useSupabaseClient()
  const user = useSupabaseUser()

  async function log(action: string, entity: string, entityId?: string, metadata?: Record<string, unknown>) {
    if (!user.value) return
    // Silently swallow errors — audit failures should never block the user flow
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (supabase.from('audit_logs') as any).insert({
        actor_id: user.value.id,
        action,
        entity,
        entity_id: entityId ?? null,
        metadata: metadata ?? null,
      })
    } catch { /* non-blocking */ }
  }

  return { log }
}
