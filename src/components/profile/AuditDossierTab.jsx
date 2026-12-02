import { useState, useEffect, useCallback } from 'react';
import {
  getVisitorBehavior,
  generateBehaviorHtml,
  sendVisitorDossierEmail,
  syncBehaviorWithSupabase,
  fetchAllVisitorAuditsFromSupabase,
} from '../../lib/visitorTracker';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';

export function AuditDossierTab() {
  const { user } = useAuth();
  const { showNotification } = useNotification();
  const [localBehavior, setLocalBehavior] = useState(() => getVisitorBehavior());
  const [selectedCloudBehavior, setSelectedCloudBehavior] = useState(null);
  const [cloudAudits, setCloudAudits] = useState([]);
  const [cloudError, setCloudError] = useState('');
  const [loadingCloud, setLoadingCloud] = useState(false);
  const [showHtmlPreview, setShowHtmlPreview] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);

  useEffect(() => {
    const refresh = () => setLocalBehavior(getVisitorBehavior());
    window.addEventListener('elitemart:behavior-updated', refresh);
    return () => {
      window.removeEventListener('elitemart:behavior-updated', refresh);
    };
  }, []);

  const loadCloudAudits = useCallback(async () => {
    setLoadingCloud(true);
    const { data, error } = await fetchAllVisitorAuditsFromSupabase();
    setLoadingCloud(false);
    if (error) {
      setCloudError(error);
    } else {
      setCloudError('');
      setCloudAudits(data);
    }
  }, []);

  useEffect(() => {
    if (user) {
      loadCloudAudits();
    }
  }, [user, loadCloudAudits]);

  const behavior = selectedCloudBehavior || localBehavior;

  const d = behavior.deviceDetails;
  const deviceLabel = d
    ? `${d.brand} ${d.model} (${d.os} ${d.osVersion}) • ${d.browser} ${d.browserVersion}`.trim()
    : behavior.device || 'Unknown';

  const pages = Object.values(behavior.pages || {}).sort(
    (a, b) => new Date(b.lastVisited) - new Date(a.lastVisited)
  );
  const recentClicks = [...(behavior.clicks || [])].reverse().slice(0, 15);
  const rageClicks = [...(behavior.rageClicks || [])].reverse();
  const copyEvents = [...(behavior.copyEvents || [])].reverse();

  const tempClass =
    behavior.leadTemperature === 'HOT'
      ? 'temp-hot'
      : behavior.leadTemperature === 'WARM'
        ? 'temp-warm'
        : 'temp-cold';

  const handleCopyHtmlDossier = async () => {
    try {
      const html = generateBehaviorHtml(behavior);
      await navigator.clipboard.writeText(html);
      showNotification('Audit dossier HTML copied to clipboard!', 'success');
    } catch {
      showNotification('Could not access clipboard.', 'error');
    }
  };

  const handleManualSync = async () => {
    setSyncing(true);
    const result = await syncBehaviorWithSupabase();
    setSyncing(false);
    if (result.synced) {
      showNotification('Visitor dossier synced to Supabase!', 'success');
      loadCloudAudits();
    } else {
      showNotification(
        `Sync skipped: ${result.reason || result.status}. Run supabase/schema.sql in Supabase SQL Editor first.`,
        'info'
      );
    }
  };

  const handleSendEmailDossier = async () => {
    setSendingEmail(true);
    const result = await sendVisitorDossierEmail({
      email: behavior.email,
      reason: 'Manual Audit Export',
    });
    setSendingEmail(false);
    if (result.sent) {
      showNotification(`Audit dossier emailed to ${result.to}!`, 'success');
    } else {
      showNotification(
        `Email failed: ${result.reason}. Make sure RESEND_API_KEY is set on your server/Vercel.`,
        'error'
      );
    }
  };

  return (
    <section className="profile-section audit-dossier">
      <div className="audit-header">
        <div>
          <h2>
            {selectedCloudBehavior
              ? 'Selected Cloud Visitor Dossier'
              : 'Visitor Behavior Audit Dossier'}
          </h2>
          <p className="audit-subtitle">
            Live behavioral signals, device fingerprint, and shopping intent score
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {selectedCloudBehavior && (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setSelectedCloudBehavior(null)}
            >
              Back to Live Session
            </button>
          )}
          <div className={`lead-score-badge ${tempClass}`}>
            <span>{behavior.leadTemperature}</span>
            <strong>{behavior.leadScore}/100</strong>
          </div>
        </div>
      </div>

      <div className="audit-meta-grid">
        <div className="audit-meta-card">
          <span className="audit-label">Visitor ID</span>
          <strong>{behavior.visitorId}</strong>
          <small>Sessions: {behavior.sessionCount || 1}</small>
        </div>
        <div className="audit-meta-card">
          <span className="audit-label">Identified User</span>
          <strong>{behavior.userName || 'Guest Visitor'}</strong>
          <small>{behavior.email || 'Not signed in yet'}</small>
        </div>
        <div className="audit-meta-card">
          <span className="audit-label">Device &amp; Browser</span>
          <strong>{deviceLabel}</strong>
          <small>Type: {d?.type || behavior.device}</small>
        </div>
        <div className="audit-meta-card">
          <span className="audit-label">Context &amp; Dwell Time</span>
          <strong>{behavior.totalTimeOnSiteSeconds || 0}s Active</strong>
          <small>
            {behavior.timezone} • {behavior.referrer || 'Direct'}
          </small>
        </div>
      </div>

      <div className="audit-block">
        <h3>Detected Shopping Interests</h3>
        <div className="interest-pills">
          {behavior.inferredInterests?.length > 0 ? (
            behavior.inferredInterests.map((interest) => (
              <span key={interest} className="interest-pill">
                {interest}
              </span>
            ))
          ) : (
            <span className="audit-empty">
              Browse categories or products to infer interests.
            </span>
          )}
        </div>
      </div>

      <div className="audit-block">
        <h3>Pages Visited &amp; Scroll Depth ({pages.length})</h3>
        {pages.length === 0 ? (
          <p className="audit-empty">No page views recorded yet.</p>
        ) : (
          <div className="audit-table-wrap">
            <table className="audit-table">
              <thead>
                <tr>
                  <th>Path</th>
                  <th>Visits</th>
                  <th>Dwell Time</th>
                  <th>Max Scroll</th>
                </tr>
              </thead>
              <tbody>
                {pages.map((page) => (
                  <tr key={page.path}>
                    <td>
                      <code>{page.path}</code>
                    </td>
                    <td>{page.visitCount}</td>
                    <td>{page.totalDurationSeconds}s</td>
                    <td>{page.maxScrollDepth || 0}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {rageClicks.length > 0 && (
        <div className="audit-alert audit-alert-rage">
          <h4>Rage Click Alerts ({rageClicks.length})</h4>
          <ul>
            {rageClicks.map((rc, idx) => (
              <li key={`${rc.timestamp}-${idx}`}>
                <strong>&ldquo;{rc.text}&rdquo;</strong> clicked {rc.count}x rapidly on{' '}
                <code>{rc.page}</code> at{' '}
                {new Date(rc.timestamp).toLocaleTimeString()}
              </li>
            ))}
          </ul>
        </div>
      )}

      {copyEvents.length > 0 && (
        <div className="audit-alert audit-alert-copy">
          <h4>Copied Text Highlights ({copyEvents.length})</h4>
          <ul>
            {copyEvents.slice(0, 5).map((cp, idx) => (
              <li key={`${cp.timestamp}-${idx}`}>
                &ldquo;{cp.text}&rdquo; on <code>{cp.page}</code>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="audit-block">
        <h3>
          Recent Clicks ({recentClicks.length} shown / {behavior.clicks?.length || 0} total •{' '}
          Form touches: {behavior.formInteractions || 0})
        </h3>
        {recentClicks.length === 0 ? (
          <p className="audit-empty">Click buttons or links to capture events.</p>
        ) : (
          <ul className="audit-clicks-list">
            {recentClicks.map((click, idx) => (
              <li key={`${click.timestamp}-${idx}`}>
                <span className="click-time">
                  {new Date(click.timestamp).toLocaleTimeString()}
                </span>
                <strong>&ldquo;{click.text}&rdquo;</strong>
                <span>
                  on <code>{click.page}</code>
                </span>
                {click.targetUrl && (
                  <span className="click-target">&rarr; {click.targetUrl}</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="audit-actions">
        <button
          type="button"
          className="btn"
          onClick={() => setShowHtmlPreview((prev) => !prev)}
        >
          {showHtmlPreview ? 'Hide HTML Email Dossier' : 'Preview HTML Email Dossier'}
        </button>
        <button
          type="button"
          className="btn-secondary"
          onClick={handleCopyHtmlDossier}
        >
          Copy HTML Dossier
        </button>
        <button
          type="button"
          className="btn-secondary"
          disabled={sendingEmail}
          onClick={handleSendEmailDossier}
        >
          {sendingEmail ? 'Sending Email...' : 'Send Email Dossier'}
        </button>
        <button
          type="button"
          className="btn-secondary"
          disabled={syncing}
          onClick={handleManualSync}
        >
          {syncing ? 'Syncing...' : 'Sync to Supabase'}
        </button>
      </div>

      {showHtmlPreview && (
        <div
          className="html-dossier-preview"
          dangerouslySetInnerHTML={{ __html: generateBehaviorHtml(behavior) }}
        />
      )}

      <div className="audit-cloud-section">
        <div className="audit-cloud-header">
          <div>
            <h3>Cloud Visitor Audits (Supabase)</h3>
            <p className="audit-subtitle">
              {user
                ? 'Synced visitor activity stored in your Supabase visitor_audits table'
                : 'Sign in with your admin account to view synced cloud visitor audits'}
            </p>
          </div>
          {user && (
            <button
              type="button"
              className="btn-secondary"
              disabled={loadingCloud}
              onClick={loadCloudAudits}
            >
              {loadingCloud ? 'Loading...' : 'Refresh Cloud Audits'}
            </button>
          )}
        </div>

        {cloudError && (
          <div className="auth-alert auth-alert-warning">
            <strong>Supabase Table Note:</strong> {cloudError}. Run{' '}
            <code>supabase/schema.sql</code> in your Supabase Dashboard SQL Editor to
            store and read all visitors&apos; activity.
          </div>
        )}

        {user && !cloudError && cloudAudits.length === 0 && !loadingCloud && (
          <p className="audit-empty">
            No synced cloud audits yet. Click &ldquo;Sync to Supabase&rdquo; or browse as
            a visitor to record entries.
          </p>
        )}

        {cloudAudits.length > 0 && (
          <div className="audit-table-wrap">
            <table className="audit-table">
              <thead>
                <tr>
                  <th>Visitor / Email</th>
                  <th>Score</th>
                  <th>Device</th>
                  <th>Last Active</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {cloudAudits.map((row) => (
                  <tr key={row.visitor_id}>
                    <td>
                      <strong>{row.user_email || 'Anonymous Visitor'}</strong>
                      <div style={{ fontSize: '12px', color: '#64748b' }}>
                        {row.visitor_id}
                      </div>
                    </td>
                    <td>
                      {row.lead_temperature} ({row.lead_score}/100)
                    </td>
                    <td>{row.device_label || 'Unknown'}</td>
                    <td>{new Date(row.updated_at).toLocaleString()}</td>
                    <td>
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => setSelectedCloudBehavior(row.behavior_payload)}
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
