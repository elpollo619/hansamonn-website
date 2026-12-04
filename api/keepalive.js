/**
 * Keeps the Supabase project awake (Vercel Serverless Function, called once a day by the cron
 * entry in vercel.json).
 *
 * Supabase pauses a project on the Free plan after a week without database activity; while it is
 * paused the forms cannot save requests. This reads one row of the public FAQ table, which counts
 * as activity. It needs no secret: it uses the website's public key, like any visitor.
 *
 * Not needed on the Pro plan; then remove this file and the "crons" entry.
 */
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../src/lib/supabaseConfig.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/faqs?select=id&limit=1`, {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
      signal: AbortSignal.timeout(15000),
    });
    // A failing status makes the run show as failed in Vercel (Project → Cron Jobs)
    res.status(r.ok ? 200 : 502).json({ ok: r.ok, supabase: r.status });
  } catch (err) {
    res.status(502).json({ ok: false, error: String(err?.message ?? err) });
  }
}
