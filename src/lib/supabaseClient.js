import { createClient } from '@supabase/supabase-js';

const DEFAULT_SUPABASE_URL = 'https://dwxrrqotpggbajpcwtll.supabase.co';
const DEFAULT_SUPABASE_PUBLISHABLE_KEY =
  'sb_publishable_qfbp_-CvhTMETm92TDAYbg_cpQ41HvL';

const envUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const envKey = (
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
)?.trim();

const supabaseUrl =
  envUrl && !envUrl.includes('your-project-ref') ? envUrl : DEFAULT_SUPABASE_URL;

const supabaseAnonKey =
  envKey && envKey !== 'your-supabase-anon-key'
    ? envKey
    : DEFAULT_SUPABASE_PUBLISHABLE_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    })
  : null;
