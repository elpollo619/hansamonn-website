// Supabase Edge Function: send-email
// Sends transactional emails via Resend (https://resend.com — free: 100/day)
//
// Deploy:  supabase functions deploy send-email --project-ref teioztcidolgyqlwzlrb
// Secret:  supabase secrets set RESEND_API_KEY="re_..." --project-ref teioztcidolgyqlwzlrb
//          supabase secrets set FROM_EMAIL="noreply@yourdomain.com" (must be verified in Resend)
//          supabase secrets set NOTIFICATION_EMAIL="office@reto-amonn.ch"
//
// Who may send what (anyone can call this function, a browser check is not a protection):
// - visitors (the website's public key): messages to the office, with their own content, and a
//   fixed confirmation to the visitor's own address ("we received your request");
// - office staff signed in to the admin panel (role admin/staff): any recipient and content
//   (replies to applicants, review requests).
// So nobody can use the office's sender address to mail arbitrary content to arbitrary people.

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

// Only our own sites may call this function from a browser.
// Optional secret: ALLOWED_ORIGINS="https://www.hansamonn.ch,https://hansamonn.ch"
const ALLOWED = (Deno.env.get('ALLOWED_ORIGINS') ?? 'https://www.hansamonn.ch,https://hansamonn.ch')
  .split(',').map((o) => o.trim()).filter(Boolean);
const isAllowedOrigin = (origin: string | null) =>
  !!origin && (ALLOWED.includes(origin) || /^https:\/\/hansamonn-website[a-z0-9-]*\.vercel\.app$/.test(origin) || origin.startsWith('http://localhost'));

const EMAIL_RE = /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/;
const OFFICE = [Deno.env.get('NOTIFICATION_EMAIL'), 'office@reto-amonn.ch']
  .filter(Boolean).map((e) => e!.toLowerCase());

const cors = (origin: string | null) => ({
  'Access-Control-Allow-Origin': isAllowedOrigin(origin) ? origin! : ALLOWED[0],
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  Vary: 'Origin',
});

const escapeHtml = (value: unknown) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

// Names in the visitor confirmation: letters and a few signs only, so no links can be planted
const plain = (value: unknown, max: number) =>
  String(value ?? '').replace(/[^\p{L}\p{N} .,'’·&()-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, max);

/** True when the request carries the session of an office account (checked with Supabase Auth) */
async function isStaff(req: Request): Promise<boolean> {
  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  const url = Deno.env.get('SUPABASE_URL');
  const anon = Deno.env.get('SUPABASE_ANON_KEY');
  if (!token || !url || !anon || token === anon) return false;
  try {
    const res = await fetch(`${url}/auth/v1/user`, { headers: { apikey: anon, Authorization: `Bearer ${token}` } });
    if (!res.ok) return false;
    const user = await res.json();
    return ['admin', 'staff'].includes(user?.app_metadata?.role);
  } catch {
    return false;
  }
}

function confirmationHtml(name: string, object: string) {
  return `<div style="font-family:sans-serif;max-width:600px;margin:0 auto;color:#343C47">
<div style="background:#1F497D;padding:24px 32px;color:white"><h1 style="margin:0;font-size:22px">Hans Amonn AG</h1></div>
<div style="padding:32px;background:#F6F8FA;border:1px solid #DFE3E8">
  <p>Guten Tag${name ? ` ${escapeHtml(name)}` : ''},</p>
  <p>vielen Dank für Ihre Anfrage${object ? ` für <strong>${escapeHtml(object)}</strong>` : ''}. Wir haben sie erhalten und melden uns so schnell wie möglich bei Ihnen.</p>
  <p>Bei Fragen erreichen Sie uns unter +41 31 951 85 54 oder office@reto-amonn.ch.</p>
  <p>Freundliche Grüsse<br>Hans Amonn AG<br>Blümlisalpstrasse 4, 3074 Muri bei Bern</p>
</div></div>`;
}

serve(async (req) => {
  const origin = req.headers.get('origin');
  const CORS = cors(origin);
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (!isAllowedOrigin(origin)) return new Response('Forbidden', { status: 403, headers: CORS });

  try {
    const { to, subject, html, text, replyTo, confirmation } = await req.json();

    const apiKey = Deno.env.get('RESEND_API_KEY');
    const from   = Deno.env.get('FROM_EMAIL') ?? 'Hans Amonn AG <onboarding@resend.dev>';
    const recipient = String(to ?? Deno.env.get('NOTIFICATION_EMAIL') ?? '').trim();

    // One valid recipient, bounded content
    if (!EMAIL_RE.test(recipient)) throw new Error('Invalid or missing recipient (set NOTIFICATION_EMAIL)');
    if ((subject && String(subject).length > 200) || (html && String(html).length > 60000) || (text && String(text).length > 20000)) {
      throw new Error('Message too large');
    }
    if (replyTo && (typeof replyTo !== 'string' || !EMAIL_RE.test(replyTo))) throw new Error('Invalid reply-to');

    // Plain-text messages (e.g. appointment requests) become simple HTML
    let body = html ? String(html) : text ? `<p>${escapeHtml(text).replace(/\n/g, '<br>')}</p>` : '<p>Neue Anfrage eingegangen.</p>';
    let title = subject ? String(subject) : 'Neue Nachricht – Hans Amonn AG';

    if (!OFFICE.includes(recipient.toLowerCase()) && !(await isStaff(req))) {
      // A visitor writing to anyone but the office: only the fixed confirmation, never their own content
      const name = plain(confirmation?.name, 60);
      const object = plain(confirmation?.object, 80);
      body = confirmationHtml(name, object);
      title = object ? `Ihre Anfrage für ${object} – Hans Amonn AG` : 'Ihre Anfrage – Hans Amonn AG';
    }

    if (!apiKey) {
      // No API key configured — log and return success silently
      console.warn('RESEND_API_KEY not set — email not sent');
      return new Response(JSON.stringify({ success: true, skipped: true }), {
        headers: { ...CORS, 'Content-Type': 'application/json' },
      });
    }

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: [recipient], subject: title, html: body, reply_to: replyTo ?? undefined }),
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Resend error ${res.status}: ${err}`);
    }

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...CORS, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('send-email error:', err);
    // Return success anyway — don't fail the form submission because of email
    return new Response(JSON.stringify({ success: false, error: (err as Error).message }), {
      headers: { ...CORS, 'Content-Type': 'application/json' },
    });
  }
});
