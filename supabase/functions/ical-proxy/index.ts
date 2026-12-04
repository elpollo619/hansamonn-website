// Supabase Edge Function: ical-proxy
// Fetches iCal (.ics) calendars server-side (avoids CORS), parses VEVENT blocks,
// and returns blocked date ranges as JSON.
//
// Deploy: supabase functions deploy ical-proxy
// Set secrets (Casa Reto, one per platform):
//   supabase secrets set CASA_RETO_ICAL_URL="https://www.airbnb.ch/calendar/ical/..."
//   supabase secrets set CASA_RETO_BOOKING_ICAL_URL="https://ical.booking.com/v1/export?t=..."
//
// It only fetches Airbnb and Booking.com calendar links, or the calendars saved as secrets
// ({ property: 'casa-reto' }): an open "fetch any address for me" service could be misused to
// reach other servers.
//
// A property needs the calendar of every platform it is listed on. Airbnb's export leaves out the
// days it imported from Booking.com, so with the Airbnb link alone those days look free.

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

type Event = { start: string; end: string };

function parseDate(raw: string): string | null {
  // Handles DTSTART;VALUE=DATE:20240101 or DTSTART:20240101T000000Z
  const m = raw.match(/(\d{8})/);
  if (!m) return null;
  const d = m[1];
  return `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`;
}

function parseIcal(text: string) {
  const events: Event[] = [];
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

const AIRBNB_ICAL = /^https:\/\/(www\.)?airbnb\.[a-z]{2,3}(\.[a-z]{2})?\/calendar\/ical\/\d+\.ics(\?[\w=&.-]*)?$/;
const BOOKING_ICAL = /^https:\/\/ical\.booking\.com\/v1\/export\?t=[\w-]+$/;
const allowed = (url: string) => AIRBNB_ICAL.test(url) || BOOKING_ICAL.test(url);

// Calendars kept as secrets, so their private links are not in the website's code
const saved = (...names: string[]) => names.map((n) => (Deno.env.get(n) ?? '').trim()).filter(allowed);
const SAVED: Record<string, string[]> = {
  'casa-reto': saved('CASA_RETO_ICAL_URL', 'CASA_RETO_BOOKING_ICAL_URL'),
};
const savedFor = (name: string | null) => (name && Object.hasOwn(SAVED, name) ? SAVED[name] : []);

const listingId = (url: string) => url.match(/\/calendar\/ical\/(\d+)\.ics/)?.[1] ?? null;

/** The saved property an Airbnb link belongs to: a page that still sends the link gets every calendar too */
function propertyOf(url: string): string | null {
  const id = listingId(url);
  if (!id) return null;
  for (const [name, urls] of Object.entries(SAVED)) {
    if (urls.some((u) => listingId(u) === id)) return name;
  }
  return null;
}

async function fetchEvents(icalUrl: string): Promise<Event[]> {
  const init = {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; HansAmonn/1.0)' },
    redirect: 'manual' as const,
    signal: AbortSignal.timeout(8000),
  };
  // Follow at most one redirect, and only to another allowed calendar link
  let res = await fetch(icalUrl, init);
  if (res.status >= 300 && res.status < 400) {
    const next = new URL(res.headers.get('location') ?? '', icalUrl).href;
    if (!allowed(next)) throw new Error('iCal redirect not allowed');
    res = await fetch(next, init);
  }
  if (!res.ok) throw new Error(`iCal fetch failed: HTTP ${res.status}`);
  return parseIcal(await res.text());
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });

  try {
    let body: { url?: string; property?: string } = {};
    if (req.method === 'POST') {
      try { body = await req.json(); } catch { /* ignore */ }
    }
    const asked = body?.url ?? new URL(req.url).searchParams.get('url');

    let urls: string[] = [];
    if (body?.property) urls = savedFor(String(body.property));
    else if (asked && allowed(asked)) urls = propertyOf(asked) ? savedFor(propertyOf(asked)) : [asked];
    else if (!asked) urls = savedFor('casa-reto');

    if (!urls.length) {
      return new Response(JSON.stringify({ error: 'No allowed iCal URL provided' }), {
        status: 400,
        headers: { ...CORS, 'Content-Type': 'application/json' },
      });
    }

    const results = await Promise.allSettled(urls.map(fetchEvents));
    const failed = results.filter((r) => r.status === 'rejected') as PromiseRejectedResult[];
    if (failed.length === results.length) throw failed[0].reason;

    // One list without repeats, in date order
    const byRange = new Map<string, Event>();
    for (const r of results) {
      if (r.status !== 'fulfilled') continue;
      for (const ev of r.value) byRange.set(`${ev.start}|${ev.end}`, ev);
    }
    const events = [...byRange.values()].sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end));

    // partial: a calendar could not be read, so days booked only there are missing
    const partial = failed.length > 0;
    return new Response(JSON.stringify(partial ? { events, partial } : { events }), {
      headers: {
        ...CORS,
        'Content-Type': 'application/json',
        'Cache-Control': partial ? 'no-store' : 'public, s-maxage=1800', // cache 30 min
      },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { ...CORS, 'Content-Type': 'application/json' },
    });
  }
});
