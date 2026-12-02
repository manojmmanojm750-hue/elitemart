import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { GoogleSignInButton } from '../components/auth/GoogleSignInButton';

export function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const {
    isAuthenticated,
    isConfigured,
    authLoading,
    authError,
    signUpWithEmail,
    signInWithEmail,
    resendConfirmationEmail,
    getSavedRedirectPath,
    clearSavedRedirectPath,
  } = useAuth();

  const queryRedirect = searchParams.get('redirect');
  const targetRedirect = queryRedirect || '/profile';

  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmationEmail, setConfirmationEmail] = useState('');

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      const nextPath = queryRedirect || getSavedRedirectPath('/profile');
      clearSavedRedirectPath();
      navigate(nextPath, { replace: true });
    }
  }, [
    authLoading,
    isAuthenticated,
    queryRedirect,
    getSavedRedirectPath,
    clearSavedRedirectPath,
    navigate,
  ]);

  if (authLoading) {
    return (
      <div className="page-status">
        <h2>Checking authentication...</h2>
        <p>Please wait while we verify your Supabase session.</p>
      </div>
    );
  }

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) return;

    setSubmitting(true);
    setConfirmationEmail('');

    if (mode === 'signup') {
      const { error, needsConfirmation } = await signUpWithEmail({
        fullName,
        email,
        password,
        redirectPath: targetRedirect,
      });
      setSubmitting(false);
      if (!error && needsConfirmation) {
        setConfirmationEmail(email.trim());
      }
    } else {
      const { error } = await signInWithEmail({
        email,
        password,
        redirectPath: targetRedirect,
      });
      setSubmitting(false);
      if (error && error.message?.toLowerCase().includes('not confirmed')) {
        setConfirmationEmail(email.trim());
      }
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <img
          src="/images/Elite-mart.png"
          alt="Elite Mart"
          className="auth-logo"
        />
        <h1>{mode === 'signup' ? 'Create Your Account' : 'Sign in to Elite Mart'}</h1>
        <p className="auth-subtitle">
          Verify your identity with Google or email to sync your cart, protect
          checkout, and access your order history.
        </p>

        {!isConfigured && (
          <div className="auth-alert auth-alert-warning">
            <strong>Supabase setup required:</strong> Copy{' '}
            <code>.env.example</code> to <code>.env</code> and set{' '}
            <code>VITE_SUPABASE_URL</code> and{' '}
            <code>VITE_SUPABASE_ANON_KEY</code>.
          </div>
        )}

        {authError && (
          <div className="auth-alert auth-alert-error">{authError}</div>
        )}

        {confirmationEmail && (
          <div className="auth-alert auth-alert-info">
            <p style={{ marginBottom: '8px' }}>
              Check <strong>{confirmationEmail}</strong> for your Supabase
              verification link, then sign in.
            </p>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => resendConfirmationEmail(confirmationEmail)}
            >
              Resend Verification Email
            </button>
          </div>
        )}

        <GoogleSignInButton
          redirectPath={targetRedirect}
          label={mode === 'signup' ? 'Sign up with Google' : 'Continue with Google'}
        />

        <div className="auth-divider">
          <span>or</span>
        </div>

        <div className="auth-mode-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signin'}
            className={mode === 'signin' ? 'active' : ''}
            onClick={() => setMode('signin')}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signup'}
            className={mode === 'signup' ? 'active' : ''}
            onClick={() => setMode('signup')}
          >
            Create Account
          </button>
        </div>

        <form className="auth-email-form" onSubmit={handleEmailSubmit}>
          {mode === 'signup' && (
            <div className="form-group">
              <label htmlFor="auth-fullname">Full Name</label>
              <input
                id="auth-fullname"
                type="text"
                placeholder="Jane Doe"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>
          )}

          <div className="form-group">
            <label htmlFor="auth-email">Email</label>
            <input
              id="auth-email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              type="password"
              placeholder="Minimum 6 characters"
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="btn auth-submit-btn"
            disabled={!isConfigured || submitting}
          >
            {submitting
              ? mode === 'signup'
                ? 'Creating account...'
                : 'Signing in...'
              : mode === 'signup'
                ? 'Create Account'
                : 'Sign In'}
          </button>
        </form>

        <ul className="auth-benefits">
          <li>
            <i className="fas fa-check-circle" />
            <span>Server-verified session via Supabase Auth</span>
          </li>
          <li>
            <i className="fas fa-shopping-bag" />
            <span>Automatically merges your guest cart &amp; wishlist</span>
          </li>
          <li>
            <i className="fas fa-shield-alt" />
            <span>User cross-check before placing every order</span>
          </li>
        </ul>

        <Link to="/" className="auth-back-link">
          Continue browsing as guest
        </Link>
      </div>
    </div>
  );
}
