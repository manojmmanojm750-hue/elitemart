import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseAnonKey = (
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
)?.trim();

const hasPlaceholderUrl =
  !supabaseUrl || supabaseUrl.includes('your-project-ref');
const hasPlaceholderKey =
  !supabaseAnonKey || supabaseAnonKey === 'your-supabase-anon-key';

export const isSupabaseConfigured = !hasPlaceholderUrl && !hasPlaceholderKey;

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    })
  : null;
