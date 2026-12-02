export function normalizeSupabaseUser(supabaseUser) {
  if (!supabaseUser) return null;

  const meta = supabaseUser.user_metadata || {};
  const fullName = (
    meta.full_name ||
    meta.name ||
    [meta.given_name, meta.family_name].filter(Boolean).join(' ') ||
    supabaseUser.email?.split('@')[0] ||
    'User'
  ).trim();

  const nameParts = fullName.split(/\s+/);
  const firstName = meta.given_name || nameParts[0] || 'User';
  const lastName =
    meta.family_name || (nameParts.length > 1 ? nameParts.slice(1).join(' ') : '');

  const provider =
    supabaseUser.app_metadata?.provider ||
    supabaseUser.identities?.[0]?.provider ||
    'google';

  const emailVerified = Boolean(
    supabaseUser.email_confirmed_at || meta.email_verified
  );

  return {
    id: supabaseUser.id,
    email: supabaseUser.email || '',
    emailVerified,
    fullName,
    firstName,
    lastName,
    avatarUrl: meta.avatar_url || meta.picture || '',
    provider,
  };
}

export async function verifySupabaseSessionUser(supabase, expectedUserId) {
  if (!supabase) {
    return {
      valid: false,
      user: null,
      reason: 'Supabase authentication is not configured.',
    };
  }

  try {
    const { data, error } = await supabase.auth.getUser();

    if (error || !data?.user) {
      return {
        valid: false,
        user: null,
        reason: error?.message || 'Your session could not be verified. Please sign in again.',
      };
    }

    const normalized = normalizeSupabaseUser(data.user);

    if (!normalized.id || !normalized.email) {
      return {
        valid: false,
        user: null,
        reason: 'Authenticated account is missing a valid user ID or email.',
      };
    }

    if (!normalized.emailVerified) {
      return {
        valid: false,
        user: null,
        reason: 'Google account email is not verified.',
      };
    }

    if (expectedUserId && normalized.id !== expectedUserId) {
      return {
        valid: false,
        user: null,
        reason: 'Authenticated user mismatch detected. Please sign in again.',
      };
    }

    return {
      valid: true,
      user: normalized,
      reason: '',
    };
  } catch (err) {
    return {
      valid: false,
      user: null,
      reason: err?.message || 'Failed to verify active user session.',
    };
  }
}
