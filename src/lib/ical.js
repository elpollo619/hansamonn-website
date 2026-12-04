// Calendars for the availability display come through the Supabase function "ical-proxy".
// A calendar is either a link (the export link of Airbnb or Booking.com) or a name saved in
// Supabase, written "saved:<name>". A saved name keeps the private links out of this code, and
// it can stand for several platforms: "saved:casa-reto" is Airbnb and Booking.com together.

const SAVED = 'saved:';

/** What to send to ical-proxy for one calendar */
export const icalRequest = (calendar) =>
  calendar.startsWith(SAVED) ? { property: calendar.slice(SAVED.length) } : { url: calendar };

/** True for the Airbnb link that older versions of the website kept for a property in the browser */
export const isAirbnbIcal = (calendar) => /^https:\/\/(www\.)?airbnb\.[a-z.]+\/calendar\/ical\//.test(calendar || '');
