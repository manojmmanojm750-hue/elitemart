import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import {
  normalizeSupabaseUser,
  verifySupabaseSessionUser,
} from '../utils/authVerification';
import { useNotification } from './NotificationContext';

const AuthContext = createContext(null);
const REDIRECT_STORAGE_KEY = 'elitemart-auth-redirect';

export function AuthProvider({ children }) {
  const { showNotification } = useNotification();
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured);
  const [authError, setAuthError] = useState('');
  const lastVerifiedUserIdRef = useRef(null);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthLoading(false);
      return undefined;
    }

    let isMounted = true;

    async function initAuth() {
      try {
        const { data, error } = await supabase.auth.getSession();
        if (error) {
          throw error;
        }

        const currentSession = data?.session || null;
        if (!currentSession) {
          if (isMounted) {
            setSession(null);
            setUser(null);
          }
          return;
        }

        const verification = await verifySupabaseSessionUser(supabase);
        if (!isMounted) return;

        if (verification.valid) {
          setSession(currentSession);
          setUser(verification.user);
          lastVerifiedUserIdRef.current = verification.user.id;
          setAuthError('');
        } else {
          await supabase.auth.signOut();
          setSession(null);
          setUser(null);
          setAuthError(verification.reason);
        }
      } catch (err) {
        if (isMounted) {
          console.error('Auth initialization error:', err);
          setSession(null);
          setUser(null);
          setAuthError(err?.message || 'Unable to verify authentication session.');
        }
      } finally {
        if (isMounted) {
          setAuthLoading(false);
        }
      }
    }

    initAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!isMounted) return;

      setSession(nextSession);

      if (nextSession?.user) {
        const normalized = normalizeSupabaseUser(nextSession.user);
        setUser(normalized);
        setAuthError('');

        if (
          event === 'SIGNED_IN' &&
          lastVerifiedUserIdRef.current !== normalized.id
        ) {
          lastVerifiedUserIdRef.current = normalized.id;
          showNotification(`Signed in as ${normalized.fullName}`, 'success');
        }
      } else {
        lastVerifiedUserIdRef.current = null;
        setUser(null);
      }

      setAuthLoading(false);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [showNotification]);

  const signInWithGoogle = useCallback(
    async (redirectPath = '/profile') => {
      if (!isSupabaseConfigured || !supabase) {
        const message =
          'Supabase credentials are missing. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.';
        setAuthError(message);
        showNotification(message, 'error');
        return { error: new Error(message) };
      }

      try {
        setAuthError('');
        window.sessionStorage.setItem(REDIRECT_STORAGE_KEY, redirectPath);

        const { error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: `${window.location.origin}/login`,
            queryParams: {
              access_type: 'offline',
              prompt: 'select_account',
            },
          },
        });

        if (error) {
          throw error;
        }
        return { error: null };
      } catch (err) {
        const message = err?.message || 'Google Sign-In failed.';
        setAuthError(message);
        showNotification(message, 'error');
        return { error: err };
      }
    },
    [showNotification]
  );

  const signOut = useCallback(async () => {
    if (!supabase) return;
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      lastVerifiedUserIdRef.current = null;
      setSession(null);
      setUser(null);
      showNotification('Signed out successfully', 'info');
    } catch (err) {
      showNotification(err?.message || 'Failed to sign out.', 'error');
    }
  }, [showNotification]);

  const verifyActiveUser = useCallback(async () => {
    const result = await verifySupabaseSessionUser(supabase, user?.id);
    if (!result.valid) {
      setSession(null);
      setUser(null);
      setAuthError(result.reason);
    } else {
      setUser(result.user);
      setAuthError('');
    }
    return result;
  }, [user?.id]);

  const consumeRedirectPath = useCallback((fallback = '/profile') => {
    try {
      const saved = window.sessionStorage.getItem(REDIRECT_STORAGE_KEY);
      if (saved) {
        window.sessionStorage.removeItem(REDIRECT_STORAGE_KEY);
        return saved;
      }
    } catch {
      // Ignore sessionStorage errors
    }
    return fallback;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        isAuthenticated: Boolean(user),
        isConfigured: isSupabaseConfigured,
        authLoading,
        authError,
        signInWithGoogle,
        signOut,
        verifyActiveUser,
        consumeRedirectPath,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
