import { useEffect } from 'react';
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
    consumeRedirectPath,
  } = useAuth();

  const queryRedirect = searchParams.get('redirect');
  const targetRedirect = queryRedirect || '/profile';

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      const nextPath = queryRedirect || consumeRedirectPath('/profile');
      navigate(nextPath, { replace: true });
    }
  }, [authLoading, isAuthenticated, queryRedirect, consumeRedirectPath, navigate]);

  if (authLoading) {
    return (
      <div className="page-status">
        <h2>Checking authentication...</h2>
        <p>Please wait while we verify your Supabase session.</p>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <img
          src="/images/Elite-mart.png"
          alt="Elite Mart"
          className="auth-logo"
        />
        <h1>Sign in to Elite Mart</h1>
        <p className="auth-subtitle">
          Verify your identity with Google to sync your cart, protect checkout,
          and access your order history.
        </p>

        {!isConfigured && (
          <div className="auth-alert auth-alert-warning">
            <strong>Supabase setup required:</strong> Copy{' '}
            <code>.env.example</code> to <code>.env</code> and set{' '}
            <code>VITE_SUPABASE_URL</code> and{' '}
            <code>VITE_SUPABASE_ANON_KEY</code>, then enable Google OAuth in
            your Supabase Dashboard.
          </div>
        )}

        {authError && (
          <div className="auth-alert auth-alert-error">{authError}</div>
        )}

        <GoogleSignInButton redirectPath={targetRedirect} />

        <ul className="auth-benefits">
          <li>
            <i className="fas fa-check-circle" />
            <span>Server-verified Google session via Supabase Auth</span>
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
