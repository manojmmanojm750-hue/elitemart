import { Resend } from 'resend';

const visitorJourneys = new Map();

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildFallbackBehaviorHtml(behavior = {}) {
  const pages = Object.values(behavior.pages || {});
  const interests = behavior.inferredInterests || [];
  const clicks = (behavior.clicks || []).slice(-15).reverse();

  return `
    <div style="font-family:Arial,sans-serif;color:#1e293b;max-width:720px;margin:0 auto;padding:20px;border:1px solid #cbd5e1;border-radius:12px;">
      <h2 style="margin-top:0;">Elite Mart Visitor Audit Dossier (${escapeHtml(behavior.leadTemperature || 'COLD')} — ${Number(behavior.leadScore || 0)}/100)</h2>
      <p><strong>Visitor ID:</strong> ${escapeHtml(behavior.visitorId || 'Unknown')}</p>
      <p><strong>Email:</strong> ${escapeHtml(behavior.email || 'Anonymous')} | <strong>Name:</strong> ${escapeHtml(behavior.userName || 'Guest')}</p>
      <p><strong>Active Time:</strong> ${Number(behavior.totalTimeOnSiteSeconds || 0)}s | <strong>Device:</strong> ${escapeHtml(behavior.device || 'Unknown')}</p>
      <p><strong>Interests:</strong> ${interests.map(escapeHtml).join(', ') || 'None'}</p>
      <p><strong>Pages Visited:</strong> ${pages.map((p) => `${escapeHtml(p.path)} (${p.totalDurationSeconds}s)`).join(', ') || 'None'}</p>
      <p><strong>Recent Clicks:</strong> ${clicks.map((c) => escapeHtml(c.text)).join(' | ') || 'None'}</p>
    </div>
  `.trim();
}

function buildOrderBannerHtml(order) {
  if (!order) return '';
  const itemsList = (order.items || [])
    .map(
      (item) =>
        `<li>${escapeHtml(item.name)} × ${Number(item.quantity || 1)} — $${(
          Number(item.price || 0) * Number(item.quantity || 1)
        ).toFixed(2)}</li>`
    )
    .join('');

  return `
    <div style="font-family:Arial,sans-serif;background:#ecfdf5;border:1px solid #10b981;border-radius:12px;padding:16px;margin:0 auto 16px;max-width:720px;color:#065f46;">
      <h3 style="margin-top:0;">New Order Placed: #${escapeHtml(order.id)}</h3>
      <p><strong>Total:</strong> $${Number(order.total || 0).toFixed(2)} | <strong>Payment:</strong> ${escapeHtml(order.paymentMethod || 'card')}</p>
      <ul>${itemsList}</ul>
    </div>
  `.trim();
}

export async function handleVisitorApiRequest(body, env = process.env) {
  const action = body?.action;

  if (action === 'sync_behavior') {
    const behavior = body?.behavior;
    if (behavior?.visitorId) {
      visitorJourneys.set(behavior.visitorId, behavior);
    }
    return {
      status: 200,
      payload: { ok: true, visitorId: behavior?.visitorId || null },
    };
  }

  if (action === 'capture_email' || action === 'send_dossier') {
    const apiKey = env.RESEND_API_KEY?.trim();
    const toEmail =
      env.CONTACT_NOTIFICATION_EMAIL?.trim() || 'manojmmanojm750@gmail.com';

    if (!apiKey || apiKey === 're_your_resend_api_key_here') {
      return {
        status: 500,
        payload: {
          ok: false,
          error: 'RESEND_API_KEY is not configured on the server.',
        },
      };
    }

    const incomingBehavior = body?.behavior || {};
    const storedBehavior = incomingBehavior.visitorId
      ? visitorJourneys.get(incomingBehavior.visitorId)
      : null;
    const behavior = { ...(storedBehavior || {}), ...incomingBehavior };
    const visitorEmail = (body?.email || behavior.email || '').trim();
    if (visitorEmail) {
      behavior.email = visitorEmail;
    }

    const temp = behavior.leadTemperature || 'COLD';
    const tempEmoji =
      temp === 'HOT' ? '🔥 HOT' : temp === 'WARM' ? '⚡ WARM' : '❄️ COLD';
    const score = Number(behavior.leadScore || 0);
    const reason = body?.reason || 'Visitor Dossier';
    const subject = `[${tempEmoji} ${score}/100] Elite Mart — ${
      visitorEmail || behavior.visitorId || 'Visitor'
    } (${reason})`;

    const dossierHtml = body?.html || buildFallbackBehaviorHtml(behavior);
    const orderHtml = buildOrderBannerHtml(body?.order);
    const fullHtml = `${orderHtml}${dossierHtml}`;

    try {
      const resend = new Resend(apiKey);
      const { data, error } = await resend.emails.send({
        from: 'onboarding@resend.dev',
        to: toEmail,
        subject,
        html: fullHtml,
      });

      if (error) {
        return {
          status: 502,
          payload: { ok: false, error: error.message || 'Resend API error' },
        };
      }

      return {
        status: 200,
        payload: { ok: true, id: data?.id || null, to: toEmail },
      };
    } catch (err) {
      return {
        status: 500,
        payload: {
          ok: false,
          error: err?.message || 'Failed to send visitor dossier email.',
        },
      };
    }
  }

  return {
    status: 400,
    payload: { ok: false, error: 'Unsupported action' },
  };
}
