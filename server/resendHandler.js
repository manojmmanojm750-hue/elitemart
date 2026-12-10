import { Resend } from 'resend';

const visitorJourneys = new Map();

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function extractGeoFromHeaders(headers = {}) {
  const getHeader = (name) => {
    const val = headers[name] || headers[name.toLowerCase()];
    return typeof val === 'string' ? val.trim() : '';
  };
  const country = getHeader('x-vercel-ip-country');
  const region = getHeader('x-vercel-ip-country-region');
  const city = getHeader('x-vercel-ip-city');
  const parts = [city, region, country].filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : '';
}

function buildRichBehaviorHtml(behavior = {}) {
  const d = behavior.deviceDetails;
  const deviceLabel = d
    ? `${d.brand} ${d.model} (${d.os} ${d.osVersion}) • ${d.browser} ${d.browserVersion}`.trim()
    : behavior.device || 'Unknown';

  const pages = Object.values(behavior.pages || {});
  const pagesRows = pages
    .map(
      (p) => `
      <tr>
        <td style="padding:8px;border:1px solid #cbd5e1;">${escapeHtml(p.path)}</td>
        <td style="padding:8px;border:1px solid #cbd5e1;text-align:center;">${Number(p.visitCount || 0)}</td>
        <td style="padding:8px;border:1px solid #cbd5e1;text-align:center;">${Number(p.totalDurationSeconds || 0)}s</td>
        <td style="padding:8px;border:1px solid #cbd5e1;text-align:center;">${Number(p.maxScrollDepth || 0)}%</td>
      </tr>`
    )
    .join('');

  const clickRows = (behavior.clicks || [])
    .slice(-15)
    .reverse()
    .map(
      (c) => `
      <li><strong>[${escapeHtml(new Date(c.timestamp).toLocaleTimeString())}]</strong> "${escapeHtml(c.text)}" on <code>${escapeHtml(c.page)}</code>${c.targetUrl ? ` &rarr; ${escapeHtml(c.targetUrl)}` : ''}</li>`
    )
    .join('');

  const interestsBadges = (behavior.inferredInterests || [])
    .map(
      (interest) =>
        `<span style="display:inline-block;padding:4px 10px;margin:2px;background:#e0e7ff;color:#3730a3;border-radius:999px;font-size:12px;">${escapeHtml(interest)}</span>`
    )
    .join('');

  const temp = behavior.leadTemperature || 'COLD';
  const tempBadge =
    temp === 'HOT' ? '🔥 HOT' : temp === 'WARM' ? '⚡ WARM' : '❄️ COLD';

  const attributionEntries = [
    ...Object.entries(behavior.utm || {}),
    ...Object.entries(behavior.sourceParams || {}),
  ];
  const attributionLine =
    attributionEntries.length > 0
      ? `<p><strong>Attribution / Campaign:</strong> ${attributionEntries
          .map(([k, v]) => `${escapeHtml(k)}=${escapeHtml(v)}`)
          .join(' • ')}</p>`
      : '';

  const geoLine = behavior.geo
    ? `<p><strong>Location (IP Geo):</strong> ${escapeHtml(behavior.geo)}</p>`
    : '';

  const rageBox =
    behavior.rageClicks?.length > 0
      ? `<div style="margin:14px 0;padding:12px;background:#fef2f2;border:1px solid #ef4444;border-radius:8px;color:#991b1b;">
          <strong>Rage Click Alerts (${behavior.rageClicks.length}):</strong>
          <ul style="margin:6px 0 0;padding-left:18px;">
            ${behavior.rageClicks
              .slice(-5)
              .map(
                (rc) =>
                  `<li>"${escapeHtml(rc.text)}" (${Number(rc.count || 0)}x) on <code>${escapeHtml(rc.page)}</code></li>`
              )
              .join('')}
          </ul>
        </div>`
      : '';

  const copyBox =
    behavior.copyEvents?.length > 0
      ? `<div style="margin:14px 0;padding:12px;background:#fefce8;border:1px solid #eab308;border-radius:8px;color:#854d0e;">
          <strong>Copied Text (${behavior.copyEvents.length}):</strong>
          <ul style="margin:6px 0 0;padding-left:18px;">
            ${behavior.copyEvents
              .slice(-5)
              .map(
                (cp) =>
                  `<li>"${escapeHtml(cp.text)}" on <code>${escapeHtml(cp.page)}</code></li>`
              )
              .join('')}
          </ul>
        </div>`
      : '';

  return `
    <div style="font-family:Arial,sans-serif;color:#1e293b;max-width:720px;margin:0 auto;padding:20px;border:1px solid #cbd5e1;border-radius:12px;">
      <h2 style="margin-top:0;">Elite Mart Visitor Audit Dossier (${tempBadge} — ${Number(behavior.leadScore || 0)}/100)</h2>
      <p><strong>Visitor ID:</strong> ${escapeHtml(behavior.visitorId || 'Unknown')} | <strong>Sessions:</strong> ${Number(behavior.sessionCount || 1)} | <strong>Form Touches:</strong> ${Number(behavior.formInteractions || 0)}</p>
      <p><strong>Identified User:</strong> ${escapeHtml(behavior.userName || 'Guest')} (${escapeHtml(behavior.email || 'Anonymous')})</p>
      <p><strong>Device:</strong> ${escapeHtml(deviceLabel)}</p>
      <p><strong>Active Time:</strong> ${Number(behavior.totalTimeOnSiteSeconds || 0)}s | <strong>Landing:</strong> <code>${escapeHtml(behavior.landingPage || '/')}</code> | <strong>Referrer:</strong> ${escapeHtml(behavior.referrer || 'Direct')} | <strong>Timezone:</strong> ${escapeHtml(behavior.timezone || 'Unknown')}</p>
      ${geoLine}
      ${attributionLine}
      <div style="margin:12px 0;"><strong>Detected Interests:</strong><br/>${interestsBadges || 'None detected yet'}</div>
      ${rageBox}
      ${copyBox}
      <h3>Pages Visited</h3>
      <table style="width:100%;border-collapse:collapse;font-size:13px;">
        <thead>
          <tr style="background:#f1f5f9;">
            <th style="padding:8px;border:1px solid #cbd5e1;text-align:left;">Path</th>
            <th style="padding:8px;border:1px solid #cbd5e1;">Visits</th>
            <th style="padding:8px;border:1px solid #cbd5e1;">Duration</th>
            <th style="padding:8px;border:1px solid #cbd5e1;">Max Scroll</th>
          </tr>
        </thead>
        <tbody>${pagesRows || '<tr><td colspan="4" style="padding:8px;border:1px solid #cbd5e1;">No pages recorded</td></tr>'}</tbody>
      </table>
      <h3 style="margin-top:16px;">Recent Clicks (Latest 15)</h3>
      <ul style="font-size:13px;line-height:1.6;">${clickRows || '<li>No clicks recorded</li>'}</ul>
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

export async function handleVisitorApiRequest(
  body,
  env = process.env,
  meta = {}
) {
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
    const geo = extractGeoFromHeaders(meta?.headers);
    if (geo && !behavior.geo) {
      behavior.geo = geo;
    }

    const temp = behavior.leadTemperature || 'COLD';
    const tempEmoji =
      temp === 'HOT' ? '🔥 HOT' : temp === 'WARM' ? '⚡ WARM' : '❄️ COLD';
    const score = Number(behavior.leadScore || 0);
    const reason = body?.reason || 'Visitor Dossier';
    const subject = `[${tempEmoji} ${score}/100] Elite Mart — ${
      visitorEmail || behavior.visitorId || 'Visitor'
    } (${reason})`;

    const dossierHtml = body?.html || buildRichBehaviorHtml(behavior);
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
