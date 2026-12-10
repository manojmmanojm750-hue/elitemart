import {
  isSupabaseConfigured,
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  supabase,
} from './supabaseClient';

const BEHAVIOR_STORAGE_KEY = 'elitemart_visitor_behavior';
const VISITOR_ID_KEY = 'elitemart_vid';
const SESSION_FLAG_KEY = 'elitemart_session_active';
const AUTO_SENT_SIG_KEY = 'elitemart_auto_dossier_sig';
const AUTO_SENT_AT_KEY = 'elitemart_auto_dossier_at';
const AUTO_SEND_COOLDOWN_MS = 15000;
const MAX_CLICKS = 100;
const MAX_COPY_EVENTS = 20;
const MAX_RAGE_CLICKS = 20;

const ECOMMERCE_INTEREST_KEYWORDS = {
  electronics: 'Electronics & Tech',
  tv: 'TVs & Home Entertainment',
  headphones: 'Audio & Headphones',
  books: 'Books & Literature',
  clothing: 'Fashion & Apparel',
  jeans: 'Fashion & Apparel',
  jacket: 'Fashion & Apparel',
  home: 'Home & Kitchen',
  coffee: 'Home & Kitchen',
  sports: 'Sports & Fitness',
  basketball: 'Sports & Fitness',
  tennis: 'Sports & Fitness',
  beauty: 'Beauty & Skincare',
  toys: 'Toys & Kids',
  jewelry: 'Jewelry & Accessories',
  furniture: 'Furniture & Decor',
  sofa: 'Furniture & Decor',
  chair: 'Furniture & Decor',
  health: 'Health & Wellness',
  automotive: 'Automotive Care',
  music: 'Musical Instruments',
  games: 'Games & Consoles',
  '/cart': 'Cart Review Intent',
  '/checkout': 'High Checkout Intent',
  '/wishlist': 'Wishlist & Saved Items',
  '/login': 'Account Sign-In Intent',
  'add to cart': 'Active Cart Addition',
  'proceed to checkout': 'Checkout Conversion Intent',
  'place your order': 'Order Purchase Intent',
};

let recentClickHistory = [];

export function getVisitorId() {
  if (typeof window === 'undefined') return '';

  let vid = '';
  try {
    vid = window.localStorage.getItem(VISITOR_ID_KEY) || '';
    if (!vid) {
      vid =
        'v_' +
        Math.random().toString(36).substring(2, 11) +
        Date.now().toString(36);
      window.localStorage.setItem(VISITOR_ID_KEY, vid);
      document.cookie = `${VISITOR_ID_KEY}=${vid}; path=/; max-age=31536000; SameSite=Lax`;
    }
  } catch {
    vid = 'v_ephemeral';
  }
  return vid;
}

function extractUtmParams() {
  if (typeof window === 'undefined') return {};
  const params = new URLSearchParams(window.location.search);
  const utm = {};
  for (const key of [
    'utm_source',
    'utm_medium',
    'utm_campaign',
    'utm_term',
    'utm_content',
  ]) {
    const val = params.get(key);
    if (val) utm[key] = val;
  }
  return utm;
}

function extractAttributionParams() {
  if (typeof window === 'undefined') {
    return { emailFromUrl: '', sourceParams: {}, landingPage: '' };
  }
  const params = new URLSearchParams(window.location.search);
  const emailCandidate = (
    params.get('email') ||
    params.get('user_email') ||
    params.get('subscriber') ||
    ''
  ).trim();
  const emailFromUrl = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailCandidate)
    ? emailCandidate
    : '';

  const sourceParams = {};
  for (const key of ['ref', 'source', 'src', 'via', 'campaign', 'vid']) {
    const val = params.get(key);
    if (val) sourceParams[key] = val.trim().slice(0, 120);
  }

  const landingPage = `${window.location.pathname}${window.location.search}`;
  return { emailFromUrl, sourceParams, landingPage };
}

function createInitialBehavior() {
  const now = new Date().toISOString();
  const isMobile =
    typeof navigator !== 'undefined' && /Mobi|Android|iPhone/i.test(navigator.userAgent);
  const { emailFromUrl, sourceParams, landingPage } = extractAttributionParams();

  return {
    visitorId: getVisitorId(),
    sessionStarted: now,
    lastActive: now,
    sessionCount: 1,
    totalTimeOnSiteSeconds: 0,
    pages: {},
    clicks: [],
    rageClicks: [],
    copyEvents: [],
    formInteractions: 0,
    inferredInterests: [],
    email: emailFromUrl || undefined,
    userId: undefined,
    userName: undefined,
    landingPage: landingPage || '/',
    referrer: typeof document !== 'undefined' ? document.referrer || 'Direct' : 'Direct',
    timezone:
      typeof Intl !== 'undefined'
        ? Intl.DateTimeFormat().resolvedOptions().timeZone
        : 'Unknown',
    utm: extractUtmParams(),
    sourceParams,
    device: isMobile ? 'Mobile' : 'Desktop',
    deviceDetails: null,
    leadScore: 0,
    leadTemperature: 'COLD',
  };
}

export function getVisitorBehavior() {
  if (typeof window === 'undefined') return createInitialBehavior();
  try {
    const raw = window.localStorage.getItem(BEHAVIOR_STORAGE_KEY);
    if (!raw) {
      const initial = createInitialBehavior();
      saveVisitorBehavior(initial);
      return initial;
    }
    const parsed = JSON.parse(raw);
    return {
      ...createInitialBehavior(),
      ...parsed,
      pages: parsed.pages || {},
      clicks: Array.isArray(parsed.clicks) ? parsed.clicks : [],
      rageClicks: Array.isArray(parsed.rageClicks) ? parsed.rageClicks : [],
      copyEvents: Array.isArray(parsed.copyEvents) ? parsed.copyEvents : [],
      inferredInterests: Array.isArray(parsed.inferredInterests)
        ? parsed.inferredInterests
        : [],
    };
  } catch (err) {
    console.error('Error reading visitor behavior:', err);
    return createInitialBehavior();
  }
}

export function saveVisitorBehavior(behavior) {
  if (typeof window === 'undefined') return;
  try {
    const scored = calculateLeadScore(behavior);
    behavior.leadScore = scored.score;
    behavior.leadTemperature = scored.temperature;
    behavior.lastActive = new Date().toISOString();
    window.localStorage.setItem(BEHAVIOR_STORAGE_KEY, JSON.stringify(behavior));
    window.dispatchEvent(new CustomEvent('elitemart:behavior-updated'));
  } catch (err) {
    console.error('Error saving visitor behavior:', err);
  }
}

function detectInterest(behavior, text) {
  if (!text) return;
  const lower = text.toLowerCase();
  for (const [keyword, category] of Object.entries(ECOMMERCE_INTEREST_KEYWORDS)) {
    if (lower.includes(keyword) && !behavior.inferredInterests.includes(category)) {
      behavior.inferredInterests.push(category);
    }
  }
}

function inferBrandFromModel(model, ua) {
  const m = (model || '').toUpperCase();
  const u = (ua || '').toLowerCase();

  if (m.startsWith('V2') || m.startsWith('V1') || u.includes('vivo')) return 'Vivo';
  if (m.startsWith('SM-') || m.startsWith('GT-') || u.includes('samsung')) return 'Samsung';
  if (m.startsWith('CPH') || m.startsWith('PEX') || u.includes('oppo')) return 'Oppo';
  if (m.startsWith('RMX') || u.includes('realme')) return 'Realme';
  if (
    m.startsWith('M2') ||
    m.startsWith('22') ||
    m.startsWith('23') ||
    u.includes('xiaomi') ||
    u.includes('redmi') ||
    u.includes('poco')
  ) {
    return 'Xiaomi / Redmi';
  }
  if (m.includes('PIXEL') || u.includes('pixel')) return 'Google Pixel';
  if (u.includes('oneplus') || m.startsWith('LE2') || m.startsWith('CPH24')) return 'OnePlus';
  if (u.includes('iphone') || u.includes('ipad') || u.includes('macintosh')) return 'Apple';
  if (u.includes('windows')) return 'Windows PC';
  if (u.includes('linux')) return 'Linux PC';
  return 'Unknown';
}

function parseBrowserFallback(ua) {
  const edge = ua.match(/Edg\/([\d.]+)/i);
  if (edge) return { browser: 'Edge', browserVersion: edge[1] };

  const chrome = ua.match(/Chrome\/([\d.]+)/i);
  if (chrome && !ua.includes('Edg/')) {
    return { browser: 'Chrome', browserVersion: chrome[1] };
  }

  const firefox = ua.match(/Firefox\/([\d.]+)/i);
  if (firefox) return { browser: 'Firefox', browserVersion: firefox[1] };

  const safari = ua.match(/Version\/([\d.]+).*Safari/i);
  if (safari) return { browser: 'Safari', browserVersion: safari[1] };

  return { browser: 'Unknown', browserVersion: '' };
}

export async function detectDeviceInfo() {
  if (typeof window === 'undefined') {
    return {
      type: 'Unknown',
      brand: 'Unknown',
      model: 'Unknown',
      os: 'Unknown',
      osVersion: '',
      browser: 'Unknown',
      browserVersion: '',
    };
  }

  const ua = navigator.userAgent || '';
  const isMobile = /Mobi|Android|iPhone/i.test(ua);
  const isTablet = /iPad|Tablet/i.test(ua);
  const type = isTablet ? 'Tablet' : isMobile ? 'Mobile' : 'Desktop';

  let model = 'Unknown';
  let os = 'Unknown';
  let osVersion = '';
  let browser = 'Unknown';
  let browserVersion = '';

  const uaData = navigator.userAgentData;
  if (uaData && typeof uaData.getHighEntropyValues === 'function') {
    try {
      const hints = await uaData.getHighEntropyValues([
        'model',
        'platform',
        'platformVersion',
        'fullVersionList',
      ]);

      model = hints.model || 'Unknown';
      os = hints.platform || 'Unknown';
      osVersion = hints.platformVersion || '';

      const brandEntry =
        (hints.fullVersionList || []).find(
          (b) => !b.brand.includes('Not') && !b.brand.includes('Chromium')
        ) || (hints.fullVersionList || [])[0];

      if (brandEntry) {
        browser = brandEntry.brand;
        browserVersion = brandEntry.version;
      }
    } catch {
      // Fallback to UA parsing below
    }
  }

  if (model === 'Unknown' || !model) {
    const androidModelMatch = ua.match(/;\s*([^;)]+?)\s+Build\//i);
    if (androidModelMatch?.[1]) {
      model = androidModelMatch[1].trim();
    } else if (/iPhone/i.test(ua)) {
      model = 'iPhone';
    } else if (/iPad/i.test(ua)) {
      model = 'iPad';
    } else if (/Macintosh/i.test(ua)) {
      model = 'Mac';
    } else if (/Windows NT/i.test(ua)) {
      model = 'Windows PC';
    }
  }

  if (os === 'Unknown') {
    const androidVer = ua.match(/Android\s([\d.]+)/i);
    const iosVer = ua.match(/OS\s([\d_]+)\slike Mac OS X/i);
    const winVer = ua.match(/Windows NT\s([\d.]+)/i);

    if (androidVer) {
      os = 'Android';
      osVersion = androidVer[1];
    } else if (iosVer) {
      os = 'iOS';
      osVersion = iosVer[1].replace(/_/g, '.');
    } else if (winVer) {
      os = 'Windows';
      osVersion = winVer[1];
    } else if (/Mac OS X/i.test(ua)) {
      os = 'macOS';
    } else if (/Linux/i.test(ua)) {
      os = 'Linux';
    }
  }

  if (browser === 'Unknown') {
    const parsedBrowser = parseBrowserFallback(ua);
    browser = parsedBrowser.browser;
    browserVersion = parsedBrowser.browserVersion;
  }

  const brand = inferBrandFromModel(model, ua);
  return { type, brand, model, os, osVersion, browser, browserVersion };
}

export async function initDeviceAndAttribution() {
  const behavior = getVisitorBehavior();

  try {
    if (!window.sessionStorage.getItem(SESSION_FLAG_KEY)) {
      window.sessionStorage.setItem(SESSION_FLAG_KEY, '1');
      if (Object.keys(behavior.pages).length > 0) {
        behavior.sessionCount = (behavior.sessionCount || 1) + 1;
      }
    }
  } catch {
    // Ignore sessionStorage errors
  }

  const freshUtm = extractUtmParams();
  if (Object.keys(freshUtm).length > 0) {
    behavior.utm = { ...(behavior.utm || {}), ...freshUtm };
  }

  const { emailFromUrl, sourceParams, landingPage } = extractAttributionParams();
  if (emailFromUrl && !behavior.email) {
    behavior.email = emailFromUrl;
  }
  if (Object.keys(sourceParams).length > 0) {
    behavior.sourceParams = { ...(behavior.sourceParams || {}), ...sourceParams };
  }
  if (!behavior.landingPage && landingPage) {
    behavior.landingPage = landingPage;
  }
  if (emailFromUrl || freshUtm.utm_source === 'email' || sourceParams.source === 'email') {
    if (!behavior.inferredInterests.includes('Email Campaign Visitor')) {
      behavior.inferredInterests.push('Email Campaign Visitor');
    }
  }

  saveVisitorBehavior(behavior);

  const details = await detectDeviceInfo();
  const latest = getVisitorBehavior();
  latest.deviceDetails = details;
  latest.device = details.type;

  saveVisitorBehavior(latest);
  return latest;
}

export function recordPageView(path, title = document.title) {
  if (!path) return;
  const behavior = getVisitorBehavior();
  const now = new Date().toISOString();

  if (behavior.pages[path]) {
    behavior.pages[path].visitCount += 1;
    behavior.pages[path].lastVisited = now;
    if (title) behavior.pages[path].title = title;
  } else {
    behavior.pages[path] = {
      path,
      title: title || path,
      visitCount: 1,
      totalDurationSeconds: 0,
      maxScrollDepth: 0,
      firstVisited: now,
      lastVisited: now,
    };
  }

  detectInterest(behavior, path);
  saveVisitorBehavior(behavior);
}

export function recordPageDuration(path, seconds) {
  if (!path || !seconds || seconds <= 0) return;
  const behavior = getVisitorBehavior();
  if (!behavior.pages[path]) {
    recordPageView(path);
  }
  const updated = getVisitorBehavior();
  if (updated.pages[path]) {
    updated.pages[path].totalDurationSeconds += seconds;
  }
  updated.totalTimeOnSiteSeconds = (updated.totalTimeOnSiteSeconds || 0) + seconds;
  saveVisitorBehavior(updated);
}

export function recordScrollDepth(path, depthPercent) {
  if (!path) return;
  const clamped = Math.max(0, Math.min(100, Math.round(depthPercent)));
  const behavior = getVisitorBehavior();
  if (!behavior.pages[path]) return;

  if (clamped > (behavior.pages[path].maxScrollDepth || 0)) {
    behavior.pages[path].maxScrollDepth = clamped;
    saveVisitorBehavior(behavior);
  }
}

export function recordButtonClick({ text, elementId, elementClass, targetUrl, page }) {
  const behavior = getVisitorBehavior();
  const timestamp = new Date().toISOString();
  const cleanText = (text || 'Icon/Unnamed Action').trim().substring(0, 80);

  behavior.clicks.push({
    text: cleanText,
    elementId,
    elementClass,
    targetUrl,
    page,
    timestamp,
  });

  if (behavior.clicks.length > MAX_CLICKS) {
    behavior.clicks = behavior.clicks.slice(-MAX_CLICKS);
  }

  // Rage click detection: 3+ clicks on same label within 1.5s
  const nowMs = Date.now();
  recentClickHistory = recentClickHistory.filter(
    (c) => nowMs - c.time <= 1500
  );
  recentClickHistory.push({ label: cleanText, page, time: nowMs });
  const sameLabelCount = recentClickHistory.filter(
    (c) => c.label === cleanText && c.page === page
  ).length;

  if (sameLabelCount === 3) {
    behavior.rageClicks.push({
      text: cleanText,
      page,
      count: sameLabelCount,
      timestamp,
    });
    if (behavior.rageClicks.length > MAX_RAGE_CLICKS) {
      behavior.rageClicks = behavior.rageClicks.slice(-MAX_RAGE_CLICKS);
    }
  }

  detectInterest(behavior, `${cleanText} ${targetUrl || ''} ${page}`);
  saveVisitorBehavior(behavior);
}

export function recordCopyEvent(copiedText, page) {
  const trimmed = (copiedText || '').trim().substring(0, 120);
  if (!trimmed) return;

  const behavior = getVisitorBehavior();
  behavior.copyEvents.push({
    text: trimmed,
    page,
    timestamp: new Date().toISOString(),
  });
  if (behavior.copyEvents.length > MAX_COPY_EVENTS) {
    behavior.copyEvents = behavior.copyEvents.slice(-MAX_COPY_EVENTS);
  }
  saveVisitorBehavior(behavior);
}

export function recordFormInteraction() {
  const behavior = getVisitorBehavior();
  behavior.formInteractions = (behavior.formInteractions || 0) + 1;
  saveVisitorBehavior(behavior);
}

export function linkAuthenticatedUser(user) {
  if (!user) return;
  const behavior = getVisitorBehavior();
  if (user.id) behavior.userId = user.id;
  if (user.email) behavior.email = user.email;
  if (user.fullName) behavior.userName = user.fullName;
  saveVisitorBehavior(behavior);
}

export async function captureVisitorEmail(email) {
  const trimmed = (email || '').trim();
  if (!trimmed) return { sent: false, reason: 'Email is required' };
  const behavior = getVisitorBehavior();
  behavior.email = trimmed;
  saveVisitorBehavior(behavior);
  recordButtonClick({
    text: `VIP Email Submitted: ${trimmed}`,
    elementId: 'vip-email-submit',
    page: window.location.pathname + window.location.search,
  });
  return sendVisitorDossierEmail({
    email: trimmed,
    reason: 'VIP Deal Email Capture',
  });
}

export async function sendVisitorDossierEmail({
  email,
  userName,
  userId,
  reason = 'Visitor Dossier',
  order = null,
  onceKey = null,
  sessionOnceKey = null,
} = {}) {
  if (typeof window === 'undefined') {
    return { sent: false, reason: 'Browser context required' };
  }

  if (onceKey) {
    try {
      const sentFlag = window.localStorage.getItem(
        `elitemart_dossier_sent_${onceKey}`
      );
      if (sentFlag) {
        return { sent: false, skipped: true, reason: 'Already sent' };
      }
    } catch {
      // Ignore storage errors
    }
  }

  if (sessionOnceKey) {
    try {
      const sessionFlag = window.sessionStorage.getItem(
        `elitemart_dossier_session_${sessionOnceKey}`
      );
      if (sessionFlag) {
        return { sent: false, skipped: true, reason: 'Already sent for this sign-in session' };
      }
    } catch {
      // Ignore storage errors
    }
  }

  const behavior = getVisitorBehavior();
  let updated = false;
  if (email && behavior.email !== email) {
    behavior.email = email;
    updated = true;
  }
  if (userName && !behavior.userName) {
    behavior.userName = userName;
    updated = true;
  }
  if (userId && !behavior.userId) {
    behavior.userId = userId;
    updated = true;
  }
  if (updated) {
    saveVisitorBehavior(behavior);
  }

  const html = generateBehaviorHtml(behavior);

  try {
    // Dispatch Resend email dossier and Supabase cloud sync in parallel
    const [emailOutcome] = await Promise.allSettled([
      fetch('/api/visitors', {
        method: 'POST',
        keepalive: true,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'capture_email',
          email: email || behavior.email || '',
          reason,
          order,
          behavior,
          html,
        }),
      }),
      syncBehaviorWithSupabase({ keepalive: true }),
    ]);

    if (emailOutcome.status !== 'fulfilled') {
      return {
        sent: false,
        reason: emailOutcome.reason?.message || 'Network error',
      };
    }

    const response = emailOutcome.value;
    const data = await response.json().catch(() => ({}));
    if (response.ok && data.ok) {
      if (onceKey) {
        try {
          window.localStorage.setItem(
            `elitemart_dossier_sent_${onceKey}`,
            new Date().toISOString()
          );
        } catch {
          // Ignore storage errors
        }
      }
      if (sessionOnceKey) {
        try {
          window.sessionStorage.setItem(
            `elitemart_dossier_session_${sessionOnceKey}`,
            new Date().toISOString()
          );
        } catch {
          // Ignore storage errors
        }
      }
      return { sent: true, id: data.id, to: data.to };
    }
    return { sent: false, reason: data.error || `HTTP ${response.status}` };
  } catch (err) {
    return { sent: false, reason: err?.message || 'Network error' };
  }
}

function buildAutoActivitySignature(behavior) {
  const pageCount = Object.keys(behavior.pages || {}).length;
  const totalPageVisits = Object.values(behavior.pages || {}).reduce(
    (sum, p) => sum + (p.visitCount || 0),
    0
  );
  const timeBucket = Math.floor((behavior.totalTimeOnSiteSeconds || 0) / 5);
  return [
    behavior.email || '',
    pageCount,
    totalPageVisits,
    behavior.clicks?.length || 0,
    behavior.rageClicks?.length || 0,
    behavior.copyEvents?.length || 0,
    behavior.formInteractions || 0,
    timeBucket,
  ].join(':');
}

function hasMeaningfulActivity(behavior) {
  const pageCount = Object.keys(behavior.pages || {}).length;
  const clicksCount = behavior.clicks?.length || 0;
  const timeOnSite = behavior.totalTimeOnSiteSeconds || 0;
  const forms = behavior.formInteractions || 0;
  const copies = behavior.copyEvents?.length || 0;

  return (
    Boolean(behavior.email) ||
    timeOnSite >= 3 ||
    clicksCount >= 1 ||
    pageCount >= 2 ||
    forms >= 1 ||
    copies >= 1
  );
}

export function sendAutoSessionDossier({
  reason = 'Visitor Session Activity',
  useBeacon = false,
} = {}) {
  if (typeof window === 'undefined') return { sent: false, skipped: true };

  const behavior = getVisitorBehavior();
  if (!hasMeaningfulActivity(behavior)) {
    return { sent: false, skipped: true, reason: 'No meaningful activity yet' };
  }

  const sig = buildAutoActivitySignature(behavior);
  const now = Date.now();

  try {
    const lastSig = window.sessionStorage.getItem(AUTO_SENT_SIG_KEY);
    const lastAt = Number(window.sessionStorage.getItem(AUTO_SENT_AT_KEY) || 0);
    if (lastSig === sig) {
      return { sent: false, skipped: true, reason: 'No new activity since last dossier' };
    }
    if (lastAt && now - lastAt < AUTO_SEND_COOLDOWN_MS) {
      return { sent: false, skipped: true, reason: 'Cooldown active' };
    }
    window.sessionStorage.setItem(AUTO_SENT_SIG_KEY, sig);
    window.sessionStorage.setItem(AUTO_SENT_AT_KEY, String(now));
  } catch {
    // Continue even if sessionStorage is unavailable
  }

  const payload = JSON.stringify({
    action: 'send_dossier',
    email: behavior.email || '',
    reason,
    behavior,
  });

  if (useBeacon && typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
    const queued = navigator.sendBeacon(
      '/api/visitors',
      new Blob([payload], { type: 'application/json' })
    );
    if (queued) {
      return { sent: true, transport: 'beacon' };
    }
  }

  fetch('/api/visitors', {
    method: 'POST',
    keepalive: true,
    headers: { 'Content-Type': 'application/json' },
    body: payload,
  }).catch(() => {});

  return { sent: true, transport: 'fetch-keepalive' };
}

export function calculateLeadScore(behavior) {
  let score = 0;

  const pageEntries = Object.values(behavior.pages || {});
  score += Math.min(20, pageEntries.length * 4);

  const timeOnSite = behavior.totalTimeOnSiteSeconds || 0;
  if (timeOnSite >= 120) score += 20;
  else if (timeOnSite >= 45) score += 12;
  else if (timeOnSite >= 15) score += 5;

  const maxScroll = pageEntries.reduce(
    (max, p) => Math.max(max, p.maxScrollDepth || 0),
    0
  );
  if (maxScroll >= 75) score += 10;
  else if (maxScroll >= 40) score += 5;

  score += Math.min(15, (behavior.clicks?.length || 0) * 1.5);
  score += Math.min(10, (behavior.formInteractions || 0) * 3);
  score += Math.min(5, (behavior.copyEvents?.length || 0) * 2);

  const visitedPaths = Object.keys(behavior.pages || {}).join(' ').toLowerCase();
  if (visitedPaths.includes('/checkout')) score += 25;
  else if (visitedPaths.includes('/cart')) score += 15;
  else if (visitedPaths.includes('/wishlist')) score += 10;
  else if (visitedPaths.includes('/products/')) score += 8;

  if ((behavior.sessionCount || 1) > 1) score += 10;
  if (behavior.email) score += 10;

  const capped = Math.min(100, Math.round(score));
  const temperature = capped >= 60 ? 'HOT' : capped >= 30 ? 'WARM' : 'COLD';

  return { score: capped, temperature };
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function generateBehaviorHtml(behavior) {
  const d = behavior.deviceDetails;
  const deviceLabel = d
    ? `${d.brand} ${d.model} (${d.os} ${d.osVersion}) • ${d.browser} ${d.browserVersion}`.trim()
    : behavior.device || 'Unknown';

  const pagesRows = Object.values(behavior.pages || {})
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

  const tempBadge =
    behavior.leadTemperature === 'HOT'
      ? '🔥 HOT'
      : behavior.leadTemperature === 'WARM'
        ? '⚡ WARM'
        : '❄️ COLD';

  const utmEntries = [
    ...Object.entries(behavior.utm || {}),
    ...Object.entries(behavior.sourceParams || {}),
  ];
  const utmLine =
    utmEntries.length > 0
      ? `<p><strong>Attribution / Campaign:</strong> ${utmEntries.map(([k, v]) => `${escapeHtml(k)}=${escapeHtml(v)}`).join(' • ')}</p>`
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
              .map((cp) => `<li>"${escapeHtml(cp.text)}" on <code>${escapeHtml(cp.page)}</code></li>`)
              .join('')}
          </ul>
        </div>`
      : '';

  return `
    <div style="font-family:Arial,sans-serif;color:#1e293b;max-width:720px;margin:0 auto;padding:20px;border:1px solid #cbd5e1;border-radius:12px;">
      <h2 style="margin-top:0;">Elite Mart Visitor Audit Dossier (${tempBadge} — ${Number(behavior.leadScore || 0)}/100)</h2>
      <p><strong>Visitor ID:</strong> ${escapeHtml(behavior.visitorId)} | <strong>Sessions:</strong> ${Number(behavior.sessionCount || 1)} | <strong>Form Touches:</strong> ${Number(behavior.formInteractions || 0)}</p>
      <p><strong>Identified User:</strong> ${escapeHtml(behavior.userName || 'Guest')} (${escapeHtml(behavior.email || 'Anonymous')})</p>
      <p><strong>Device:</strong> ${escapeHtml(deviceLabel)}</p>
      <p><strong>Active Time:</strong> ${Number(behavior.totalTimeOnSiteSeconds || 0)}s | <strong>Landing:</strong> <code>${escapeHtml(behavior.landingPage || '/')}</code> | <strong>Referrer:</strong> ${escapeHtml(behavior.referrer || 'Direct')} | <strong>Timezone:</strong> ${escapeHtml(behavior.timezone || 'Unknown')}</p>
      ${utmLine}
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
        <tbody>${pagesRows}</tbody>
      </table>
      <h3 style="margin-top:16px;">Recent Clicks (Latest 15)</h3>
      <ul style="font-size:13px;line-height:1.6;">${clickRows || '<li>No clicks recorded</li>'}</ul>
    </div>
  `.trim();
}

export async function syncBehaviorWithSupabase({ keepalive = false } = {}) {
  if (!isSupabaseConfigured || typeof window === 'undefined') {
    return { synced: false, reason: 'Supabase not configured' };
  }

  const behavior = getVisitorBehavior();

  let bearerToken = SUPABASE_ANON_KEY;
  if (supabase && !keepalive) {
    try {
      const { data } = await supabase.auth.getSession();
      if (data?.session?.access_token) {
        bearerToken = data.session.access_token;
      }
    } catch {
      // Fallback to anon key
    }
  }

  try {
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/visitor_audits?on_conflict=visitor_id`,
      {
        method: 'POST',
        keepalive,
        headers: {
          'Content-Type': 'application/json',
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${bearerToken}`,
          Prefer: 'resolution=merge-duplicates,return=minimal',
        },
        body: JSON.stringify({
          visitor_id: behavior.visitorId,
          user_id: behavior.userId || null,
          user_email: behavior.email || null,
          lead_score: behavior.leadScore,
          lead_temperature: behavior.leadTemperature,
          device_label: behavior.deviceDetails
            ? `${behavior.deviceDetails.brand} ${behavior.deviceDetails.model}`.trim()
            : behavior.device,
          behavior_payload: behavior,
          updated_at: new Date().toISOString(),
        }),
      }
    );

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      return {
        synced: false,
        status: response.status,
        reason: errText || `HTTP ${response.status}`,
      };
    }

    return { synced: true, status: response.status };
  } catch (err) {
    return { synced: false, reason: err?.message || 'Sync error' };
  }
}

export async function fetchAllVisitorAuditsFromSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    return { data: [], error: 'Supabase not configured' };
  }

  try {
    const { data, error } = await supabase
      .from('visitor_audits')
      .select('*')
      .order('updated_at', { ascending: false })
      .limit(50);

    if (error) {
      return { data: [], error: error.message };
    }
    return { data: data || [], error: null };
  } catch (err) {
    return { data: [], error: err?.message || 'Failed to load audits' };
  }
}
