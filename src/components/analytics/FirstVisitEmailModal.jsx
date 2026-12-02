import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import {
  captureVisitorEmail,
  getVisitorBehavior,
} from '../../lib/visitorTracker';

const DISMISS_KEY = 'elitemart_email_modal_dismissed';

export function FirstVisitEmailModal() {
  const { isAuthenticated } = useAuth();
  const { showNotification } = useNotification();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthenticated) return undefined;

    try {
      const dismissed = window.localStorage.getItem(DISMISS_KEY);
      const behavior = getVisitorBehavior();
      if (dismissed || behavior.email) return undefined;
    } catch {
      return undefined;
    }

    const timer = window.setTimeout(() => {
      setOpen(true);
    }, 7000);

    return () => window.clearTimeout(timer);
  }, [isAuthenticated]);

  if (!open || isAuthenticated) return null;

  const handleClose = () => {
    try {
      window.localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // Ignore storage errors
    }
    setOpen(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    const result = await captureVisitorEmail(email.trim());
    setSubmitting(false);

    try {
      window.localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // Ignore storage errors
    }
    setOpen(false);

    if (result?.sent) {
      showNotification('Subscribed! Welcome to Elite Mart deals.', 'success');
    } else {
      if (result?.reason) {
        console.warn('Visitor dossier email status:', result.reason);
      }
      showNotification('Email saved to your Elite Mart profile.', 'info');
    }
  };

  return (
    <div className="email-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="vip-modal-title">
      <div className="email-modal-card">
        <button
          type="button"
          className="email-modal-close"
          onClick={handleClose}
          aria-label="Close popup"
        >
          &times;
        </button>
        <div className="email-modal-badge">VIP OFFERS</div>
        <h2 id="vip-modal-title">Get 15% Off Today&apos;s Deals</h2>
        <p>
          Enter your email to unlock exclusive price drops and save your browsing
          session on Elite Mart.
        </p>
        <form onSubmit={handleSubmit} className="email-modal-form">
          <input
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <button type="submit" className="btn" disabled={submitting}>
            {submitting ? 'Saving...' : 'Unlock Deals'}
          </button>
        </form>
        <button
          type="button"
          className="email-modal-skip"
          onClick={handleClose}
        >
          No thanks, continue browsing
        </button>
      </div>
    </div>
  );
}
