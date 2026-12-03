// Supabase Edge Function: ical-proxy
// Fetches an iCal (.ics) URL server-side (avoids CORS), parses VEVENT blocks,
// and returns blocked date ranges as JSON.
//
// Deploy: supabase functions deploy ical-proxy
// Set secret: supabase secrets set CASA_RETO_ICAL_URL="https://www.airbnb.com/calendar/ical/..."
//
// It only fetches Airbnb calendar links, or the calendar saved as a secret ({ property: 'casa-reto' }):
// an open "fetch any address for me" service could be misused to reach other servers.

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function parseDate(raw: string): string | null {
  // Handles DTSTART;VALUE=DATE:20240101 or DTSTART:20240101T000000Z
  const m = raw.match(/(\d{8})/);
  if (!m) return null;
  const d = m[1];
  return `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`;
}

function parseIcal(text: string) {
  const events: { start: string; end: string }[] = [];
  const blocks = text.split('BEGIN:VEVENT');

  for (let i = 1; i < blocks.length; i++) {
    const block = blocks[i];
    const startLine = block.match(/DTSTART[^:]*:([^\r\n]+)/)?.[1];
    const endLine   = block.match(/DTEND[^:]*:([^\r\n]+)/)?.[1];
    const start = startLine ? parseDate(startLine) : null;
    const end   = endLine   ? parseDate(endLine)   : null;
    if (start && end) events.push({ start, end });
  }

  return events;
}

// Calendars kept as secrets, so their private links are not in the website's code
const SAVED: Record<string, string | undefined> = {
  'casa-reto': Deno.env.get('CASA_RETO_ICAL_URL'),
};
const AIRBNB_ICAL = /^https:\/\/(www\.)?airbnb\.[a-z]{2,3}(\.[a-z]{2})?\/calendar\/ical\/\d+\.ics(\?[\w=&.-]*)?$/;

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });

  try {
    let body: { url?: string; property?: string } = {};
    if (req.method === 'POST') {
      try { body = await req.json(); } catch { /* ignore */ }
    }
    const asked = body?.url ?? new URL(req.url).searchParams.get('url');

    let icalUrl: string | null = null;
    if (body?.property && SAVED[body.property]) icalUrl = SAVED[body.property]!;
    else if (asked && AIRBNB_ICAL.test(asked)) icalUrl = asked;
    else if (!asked && !body?.property) icalUrl = SAVED['casa-reto'] ?? null;

    if (!icalUrl) {
      return new Response(JSON.stringify({ error: 'No allowed iCal URL provided' }), {
        status: 400,
        headers: { ...CORS, 'Content-Type': 'application/json' },
      });
    }

    // Follow at most one redirect, and only to another Airbnb calendar link
    const headers = { 'User-Agent': 'Mozilla/5.0 (compatible; HansAmonn/1.0)' };
    let res = await fetch(icalUrl, { headers, redirect: 'manual' });
    if (res.status >= 300 && res.status < 400) {
      const next = new URL(res.headers.get('location') ?? '', icalUrl).href;
      if (!AIRBNB_ICAL.test(next)) throw new Error('iCal redirect not allowed');
      res = await fetch(next, { headers, redirect: 'manual' });
    }

    if (!res.ok) throw new Error(`iCal fetch failed: HTTP ${res.status}`);

    const text   = await res.text();
    const events = parseIcal(text);

    return new Response(JSON.stringify({ events }), {
      headers: {
        ...CORS,
        'Content-Type': 'application/json',
        'Cache-Control': 'public, s-maxage=1800', // cache 30 min
      },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { ...CORS, 'Content-Type': 'application/json' },
    });
  }
});
