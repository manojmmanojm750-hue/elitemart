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
import {
  linkAuthenticatedUser,
  sendVisitorDossierEmail,
  syncBehaviorWithSupabase,
} from '../lib/visitorTracker';
import { useNotification } from './NotificationContext';

const AuthContext = createContext(null);
const REDIRECT_STORAGE_KEY = 'elitemart-auth-redirect';

function readOAuthCallbackError() {
  if (typeof window === 'undefined') return '';
  const searchParams = new URLSearchParams(window.location.search);
  const hashRaw = window.location.hash.startsWith('#')
    ? window.location.hash.slice(1)
    : window.location.hash;
  const hashParams = new URLSearchParams(hashRaw);

  const errorDesc =
    searchParams.get('error_description') ||
    hashParams.get('error_description') ||
    searchParams.get('error') ||
    hashParams.get('error');

  return errorDesc ? errorDesc.replace(/\+/g, ' ') : '';
}

function dispatchSignInDossier(normalizedUser, activeSession, reasonOverride) {
  if (!normalizedUser?.email || !activeSession) return;
  const sessionToken =
    activeSession.refresh_token || activeSession.access_token || normalizedUser.id;
  const sessionSig = `${normalizedUser.id}_${String(sessionToken).slice(-16)}`;

  linkAuthenticatedUser(normalizedUser);
  sendVisitorDossierEmail({
    email: normalizedUser.email,
    userName: normalizedUser.fullName,
    userId: normalizedUser.id,
    reason:
      reasonOverride ||
      (normalizedUser.provider === 'google'
        ? 'Google Sign-In'
        : 'Email Sign-In'),
    sessionOnceKey: sessionSig,
  });
}

export function AuthProvider({ children }) {
  const { showNotification } = useNotification();
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured);
  const [authError, setAuthError] = useState('');
  const lastVerifiedUserIdRef = useRef(null);
  const initCompletedRef = useRef(false);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthLoading(false);
      return undefined;
    }

    let isMounted = true;

    async function initAuth() {
      try {
        const callbackError = readOAuthCallbackError();
        if (callbackError) {
          if (isMounted) {
            setAuthError(callbackError);
          }
          return;
        }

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
          dispatchSignInDossier(verification.user, currentSession);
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
        initCompletedRef.current = true;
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

      // Let initAuth() finish initial verification without premature loading=false flicker
      if (event === 'INITIAL_SESSION' && !initCompletedRef.current) {
        return;
      }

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
          dispatchSignInDossier(normalized, nextSession);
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
        syncBehaviorWithSupabase({ keepalive: true });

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

  const signUpWithEmail = useCallback(
    async ({ fullName, email, password, redirectPath = '/profile' }) => {
      if (!isSupabaseConfigured || !supabase) {
        const message = 'Supabase authentication is not configured.';
        setAuthError(message);
        return { error: new Error(message), needsConfirmation: false };
      }

      try {
        setAuthError('');
        window.sessionStorage.setItem(REDIRECT_STORAGE_KEY, redirectPath);

        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: fullName.trim() },
            emailRedirectTo: `${window.location.origin}/login`,
          },
        });

        if (error) throw error;

        const cleanEmail = email.trim();
        const cleanName = fullName.trim();
        const createdUserId = data?.user?.id;

        const needsConfirmation = Boolean(data?.user && !data?.session);

        // Immediately send the full pre-signup visitor activity dossier to Resend in parallel
        linkAuthenticatedUser({
          id: createdUserId,
          email: cleanEmail,
          fullName: cleanName,
        });
        if (needsConfirmation) {
          sendVisitorDossierEmail({
            email: cleanEmail,
            userName: cleanName,
            userId: createdUserId,
            reason: 'New User Sign-Up (Email)',
          });
          showNotification(
            'Account created! Check your email to confirm your address.',
            'success'
          );
        } else if (data?.session?.user) {
          const normalized = normalizeSupabaseUser(data.session.user);
          setSession(data.session);
          setUser(normalized);
          lastVerifiedUserIdRef.current = normalized.id;
          showNotification(`Welcome, ${normalized.fullName}!`, 'success');
          dispatchSignInDossier(normalized, data.session, 'New User Sign-Up');
        }

        return { error: null, needsConfirmation };
      } catch (err) {
        const message = err?.message || 'Sign up failed.';
        setAuthError(message);
        showNotification(message, 'error');
        return { error: err, needsConfirmation: false };
      }
    },
    [showNotification]
  );

  const signInWithEmail = useCallback(
    async ({ email, password, redirectPath = '/profile' }) => {
      if (!isSupabaseConfigured || !supabase) {
        const message = 'Supabase authentication is not configured.';
        setAuthError(message);
        return { error: new Error(message) };
      }

      try {
        setAuthError('');
        window.sessionStorage.setItem(REDIRECT_STORAGE_KEY, redirectPath);

        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) throw error;

        if (data?.session?.user) {
          const normalized = normalizeSupabaseUser(data.session.user);
          setSession(data.session);
          setUser(normalized);
          lastVerifiedUserIdRef.current = normalized.id;
          showNotification(`Signed in as ${normalized.fullName}`, 'success');
          dispatchSignInDossier(normalized, data.session, 'Email Sign-In');
        }
        return { error: null };
      } catch (err) {
        const message = err?.message || 'Sign in failed.';
        setAuthError(message);
        showNotification(message, 'error');
        return { error: err };
      }
    },
    [showNotification]
  );

  const resendConfirmationEmail = useCallback(
    async (email) => {
      if (!isSupabaseConfigured || !supabase || !email?.trim()) return;
      try {
        const { error } = await supabase.auth.resend({
          type: 'signup',
          email: email.trim(),
          options: {
            emailRedirectTo: `${window.location.origin}/login`,
          },
        });
        if (error) throw error;
        showNotification('Confirmation email resent! Check your inbox.', 'success');
      } catch (err) {
        showNotification(
          err?.message || 'Could not resend confirmation email.',
          'error'
        );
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

  const getSavedRedirectPath = useCallback((fallback = '/profile') => {
    try {
      return window.sessionStorage.getItem(REDIRECT_STORAGE_KEY) || fallback;
    } catch {
      return fallback;
    }
  }, []);

  const clearSavedRedirectPath = useCallback(() => {
    try {
      window.sessionStorage.removeItem(REDIRECT_STORAGE_KEY);
    } catch {
      // Ignore sessionStorage errors
    }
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
        signUpWithEmail,
        signInWithEmail,
        resendConfirmationEmail,
        signOut,
        verifyActiveUser,
        getSavedRedirectPath,
        clearSavedRedirectPath,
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
