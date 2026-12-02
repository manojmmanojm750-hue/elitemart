// Optional Supabase Edge Function for production Resend email delivery
// Deploy with: supabase functions deploy visitor-dossier
// Secrets: supabase secrets set RESEND_API_KEY=re_... CONTACT_NOTIFICATION_EMAIL=...

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const apiKey = Deno.env.get('RESEND_API_KEY');
    const toEmail = Deno.env.get('CONTACT_NOTIFICATION_EMAIL');

    if (!apiKey || !toEmail) {
      return new Response(
        JSON.stringify({ ok: false, error: 'Missing RESEND_API_KEY or CONTACT_NOTIFICATION_EMAIL' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const behavior = body.behavior || {};
    const score = Number(behavior.leadScore || 0);
    const temp = behavior.leadTemperature || 'COLD';
    const subject = `[${temp} ${score}/100] Elite Mart — ${body.email || behavior.email || behavior.visitorId || 'Visitor'}`;

    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'onboarding@resend.dev',
        to: [toEmail],
        subject,
        html: body.html || `<pre>${JSON.stringify(behavior, null, 2)}</pre>`,
      }),
    });

    const data = await resendRes.json();
    return new Response(JSON.stringify({ ok: resendRes.ok, data }), {
      status: resendRes.status,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ ok: false, error: err?.message || 'Error sending dossier' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
