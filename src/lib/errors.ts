/** Supabase/PostgREST errors are plain objects, not `instanceof Error`. */
export function getErrorMessage(e: unknown, fallback = 'Try again'): string {
  if (e instanceof Error) return e.message;
  if (e && typeof e === 'object' && 'message' in e && typeof e.message === 'string') {
    const msg = e.message;
    const code = 'code' in e && typeof e.code === 'string' ? e.code : '';
    const details = 'details' in e && typeof e.details === 'string' ? e.details : '';
    return [msg, code && `(${code})`, details].filter(Boolean).join(' ');
  }
  return fallback;
}
