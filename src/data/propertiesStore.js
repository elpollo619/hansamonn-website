// LocalStorage-based property store.
// Firebase-ready architecture: replace localStorage.getItem/setItem calls
// with Firestore reads/writes (getDoc, setDoc, collection) to migrate to Firebase.

import { isAirbnbIcal } from '@/lib/ical';

const STORAGE_KEY = 'ha_properties_v3';

// Known coordinates for default properties (used for migration when lat/lng is missing)
// Kerzers and Münchenbuchsee: village centre (no street address published); Muri: Blümlisalpstrasse 4;
// N's Hotel: Allmendstrasse 14; Casa Reto: village level only (Gordola). Source: swisstopo address search.
const COORDS_DEFAULTS = {
  'kerzers-ls':        { lat: 46.9749, lng: 7.1968 },
  'munchenbuchsee-ls': { lat: 47.0202, lng: 7.4487 },
  'muri-ls':           { lat: 46.9277, lng: 7.4765 },
  'ns-hotel':          { lat: 46.9709, lng: 7.1906 },
  'casa-reto':         { lat: 46.18, lng: 8.86 },
};

// Coordinates that earlier versions stored for the default properties, which were off by up to several km
const WRONG_COORDS = { '46.9949,7.1985': 1, '47.0214,7.4484': 1, '46.9261,7.5039': 1, '47.002,7.199': 1, '46.0503,8.7026': 1 };


const DEFAULT_PROPERTIES = [
  {
    id: 'kerzers-ls',
    name: 'Kerzers · Long Stay',
    type: 'long-stay',
    address: 'Kerzers, 3210',
    location: 'Kerzers, 3210',
    description: 'Möblierte Einzel- und Doppelzimmer im Herzen des Seelandes. Die Unterkunft in Kerzers eignet sich ideal für Mitarbeitende, Projektteams und alle, die eine flexible Wohnlösung für mehrere Monate suchen. Alle Nebenkosten (Strom, Wasser, Internet) sind inklusive. Ruhige Wohnlage mit guter Anbindung an die Agglomeration Bern.',
    status: 'verfügbar',
    priceFrom: 900,
    priceCurrency: 'CHF',
    pricePeriod: 'Mt.',
    images: [
      '/images/kerzers/titel.jpg',
      '/images/kerzers/01.jpg',
      '/images/kerzers/02.jpg',
      '/images/kerzers/03.jpg',
      '/images/kerzers/04.jpg',
      '/images/kerzers/05.jpg',
      '/images/kerzers/06.jpg',
      '/images/kerzers/07.jpg',
      '/images/kerzers/08.jpg',
    ],
    link: '/immobilien/kerzers-ls',
    bookingUrl: '',
    airbnbUrl: '',
    contactEmail: 'office@reto-amonn.ch',
    visible: true,
    features: ['Strom inkl.', 'Internet inkl.', 'Wasser inkl.', 'Möbliert', 'Parkplatz möglich', 'Ruhige Lage'],
    lat: 46.9749,
    lng: 7.1968,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: 'munchenbuchsee-ls',
    name: 'Münchenbuchsee · Long Stay',
    type: 'long-stay',
    address: 'Münchenbuchsee, 3053',
    location: 'Münchenbuchsee, 3053',
    description: 'Vollmöblierte Zimmer in ruhiger Lage mit ausgezeichneter Anbindung an Bern. Münchenbuchsee liegt direkt an der Bahnlinie Bern–Solothurn und ist ideal für Pendler und Projektmitarbeitende. Küche, Bad und Gemeinschaftsräume stehen zur Verfügung. Flexible Mietdauer ab einem Monat.',
    status: 'verfügbar',
    priceFrom: 750,
    priceCurrency: 'CHF',
    pricePeriod: 'Mt.',
    images: [
      '/images/muenchenbuchsee/titel.jpg',
      '/images/muenchenbuchsee/01.jpg',
      '/images/muenchenbuchsee/02.jpeg',
      '/images/muenchenbuchsee/03.jpg',
    ],
    link: '/immobilien/munchenbuchsee-ls',
    bookingUrl: '',
    airbnbUrl: '',
    contactEmail: 'office@reto-amonn.ch',
    visible: true,
    features: ['Möbliert', 'Gemeinschaftsküche', 'Parking möglich', 'ÖV-nah', 'Strom inkl.', 'Internet inkl.'],
    lat: 47.0202,
    lng: 7.4487,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: 'muri-ls',
    name: 'Muri bei Bern · Long Stay',
    type: 'long-stay',
    address: 'Blümlisalpstrasse 4, 3074 Muri bei Bern',
    location: 'Blümlisalpstrasse 4, 3074 Muri bei Bern',
    description: 'Komfortables Wohnen in der Agglomeration Bern. Unsere Unterkunft in Muri bei Bern eignet sich ideal für längere Aufenthalte, Mitarbeitende, Projektteams und alle, die eine hochwertige, flexible Wohnlösung in der Nähe von Bern suchen. Die ruhige Lage kombiniert mit guter Anbindung an die Stadt und den öffentlichen Verkehr macht diese Unterkunft besonders attraktiv.',
    status: 'verfügbar',
    priceFrom: 900,
    priceCurrency: 'CHF',
    pricePeriod: 'Mt.',
    images: [
      '/images/muri/titel.jpg',
      '/images/muri/01.jpg',
      '/images/muri/02.jpg',
      '/images/muri/03.jpeg',
      '/images/muri/04.jpeg',
      '/images/muri/05.jpeg',
      '/images/muri/06.jpeg',
    ],
    link: '/immobilien/muri-ls',
    bookingUrl: '',
    airbnbUrl: '',
    contactEmail: 'office@reto-amonn.ch',
    visible: true,
    features: ['Möbliert', 'Zentral gelegen', 'ÖV-nah', 'Strom inkl.', 'Internet inkl.', 'Ruhige Lage'],
    lat: 46.9277,
    lng: 7.4765,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: 'ns-hotel',
    name: "N's Hotel",
    type: 'short-stay',
    address: 'Kerzers, 3210',
    location: 'Kerzers, 3210',
    description: 'Modernes Boutique-Hotel mit Self Check-in.',
    status: 'verfügbar',
    priceFrom: null,
    priceCurrency: 'CHF',
    pricePeriod: 'Nacht',
    images: [
      '/images/ns-hotel/aussen.jpg',
      '/images/ns-hotel/drohne-2.jpg',
      '/images/ns-hotel/lounge.jpg',
      '/images/ns-hotel/doppelzimmer.jpg',
      '/images/ns-hotel/familienzimmer.jpg',
      '/images/ns-hotel/zimmer-barrierefrei.jpg',
      '/images/ns-hotel/kueche.jpg',
      '/images/ns-hotel/lounge-kueche.jpg',
      '/images/ns-hotel/bad.jpg',
      '/images/ns-hotel/kochnische.jpg',
      '/images/ns-hotel/06.jpg',
      '/images/ns-hotel/08.jpg',
      '/images/ns-hotel/schliessfaecher.jpg',
    ],
    link: '/ns-hotel',
    bookingUrl: 'https://my.ns-hotel.ch/search/offers?PROPERTY_IDS=NSH',
    airbnbUrl: 'https://www.airbnb.ch/rooms/1300557231274190252',
    contactEmail: 'office@reto-amonn.ch',
    visible: true,
    features: ['Self Check-in', 'Boutique', 'Geschäftsreisen'],
    lat: 46.9709,
    lng: 7.1906,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: 'casa-reto',
    name: 'Casa Reto',
    type: 'ferienhaus',
    address: 'Gordemo (Gordola), Tessin',
    location: 'Gordemo (Gordola), Tessin',
    description: 'Ferienhaus in Gordemo oberhalb von Tenero, am Eingang zum Verzascatal. Vier Schlafzimmer für bis zu acht Gäste, Wohnzimmer mit Holzofen, Garten mit Pergola und weiter Blick über den Lago Maggiore. Buchung direkt, über Airbnb oder Booking.com.',
    status: 'verfügbar',
    priceFrom: null,
    priceCurrency: 'CHF',
    pricePeriod: 'Woche',
    images: [
      '/images/casa-reto/titel.jpg',
      '/images/casa-reto/garten-pergola.jpg',
      '/images/casa-reto/wohnzimmer-1.jpg',
      '/images/casa-reto/essen-1.jpg',
      '/images/casa-reto/zimmer2-1.jpg',
    ],
    link: '/immobilien/casa-reto',
    bookingUrl: '',
    airbnbUrl: 'https://www.airbnb.ch/rooms/625660996936132774',
    icalUrl: 'saved:casa-reto', // Airbnb and Booking.com, links saved in Supabase (src/lib/ical.js)
    contactEmail: 'office@reto-amonn.ch',
    visible: true,
    features: ['Seeblick', 'Garten mit Pergola', 'Bis 8 Gäste'],
    seasons: [
      { name: 'Sommer', icon: 'sun', months: [5, 6, 7, 8], priceNight: 180, priceWeek: 1100, minNights: 3 },
      { name: 'Winter', icon: 'snowflake', months: [0, 1, 2, 3, 9, 10, 11], priceNight: 130, priceWeek: 800, minNights: 2 },
      { name: 'Ostern', icon: 'flower', months: [2, 3], priceNight: 160, priceWeek: 950, minNights: 3 },
    ],
    priceClean: 80,
    lat: 46.18,
    lng: 8.86,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
];

// ── Migration helpers ─────────────────────────────────────────────────────────
const LINK_MIGRATIONS = {
  '/long-stay/kerzers': '/immobilien/kerzers-ls',
  '/long-stay/munchenbuchsee': '/immobilien/munchenbuchsee-ls',
  '/long-stay/muri': '/immobilien/muri-ls',
  '/casa-reto': '/immobilien/casa-reto',
};

// For default properties: migrate images and icalUrl if stored data is outdated
const DEFAULT_BY_ID = Object.fromEntries(DEFAULT_PROPERTIES.map((p) => [p.id, p]));

function migrate(props) {
  return props.map((p, index) => {
    const def = DEFAULT_BY_ID[p.id];
    // Upgrade images if stored count is less than defaults (user hasn't customized them)
    const storedImages = Array.isArray(p.images) ? p.images : [];
    const defaultImages = def?.images ?? [];
    const images = storedImages.length < defaultImages.length ? defaultImages : storedImages;
    // Restore icalUrls from defaults if missing. A default with a saved calendar (Casa Reto) replaces
    // the Airbnb link that older versions kept here: alone it misses the days booked on Booking.com.
    const outdated = def?.icalUrl?.startsWith('saved:') && isAirbnbIcal(p.icalUrl);
    const icalUrl  = (!outdated && p.icalUrl) || def?.icalUrl || '';
    const icalUrl2 = p.icalUrl2 || def?.icalUrl2 || '';
    const icalUrl3 = p.icalUrl3 || def?.icalUrl3 || '';
    return {
      address: p.location || '',
      ...p,
      images,
      icalUrl,
      icalUrl2,
      icalUrl3,
      ...(() => {
        const wrong = WRONG_COORDS[`${p.lat},${p.lng}`] && COORDS_DEFAULTS[p.id];
        return {
          lat: wrong ? COORDS_DEFAULTS[p.id].lat : p.lat ?? COORDS_DEFAULTS[p.id]?.lat ?? null,
          lng: wrong ? COORDS_DEFAULTS[p.id].lng : p.lng ?? COORDS_DEFAULTS[p.id]?.lng ?? null,
        };
      })(),
      seasons: p.seasons || def?.seasons || [],
      priceClean: p.priceClean ?? def?.priceClean ?? null,
      occupancy: p.occupancy || 'frei',
      sort_order: p.sort_order ?? index,
      beforeImage: p.beforeImage ?? '',
      afterImage: p.afterImage ?? '',
      link: LINK_MIGRATIONS[p.link] ?? p.link ?? '',
    };
  });
}

export function getProperties() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const withOrder = DEFAULT_PROPERTIES.map((p, i) => ({ ...p, sort_order: i }));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(withOrder));
      return withOrder;
    }
    const parsed = JSON.parse(raw);
    const migrated = migrate(parsed);
    // Persist migration silently
    if (JSON.stringify(migrated) !== raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
    }
    return [...migrated].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
  } catch {
    return DEFAULT_PROPERTIES;
  }
}

export function saveProperties(properties) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(properties));
}

export function getVisibleProperties(type) {
  const all = getProperties();
  return all.filter((p) => p.visible && (type ? p.type === type : true));
}

export function createProperty(data) {
  const props = getProperties();
  const newProp = {
    address: data.location || '',
    lat: null,
    lng: null,
    ...data,
    id: `prop-${Date.now()}`,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  saveProperties([...props, newProp]);
  return newProp;
}

export function updateProperty(id, data) {
  const props = getProperties();
  const updated = props.map((p) =>
    p.id === id ? { ...p, ...data, updatedAt: Date.now() } : p
  );
  saveProperties(updated);
}

export function deleteProperty(id) {
  const props = getProperties();
  saveProperties(props.filter((p) => p.id !== id));
}

export function getPropertyById(id) {
  return getProperties().find((p) => p.id === id) ?? null;
}

export function savePropertyOrder(orderedIds) {
  const props = getProperties();
  const updated = props.map((p) => {
    const idx = orderedIds.indexOf(p.id);
    return { ...p, sort_order: idx === -1 ? props.length : idx };
  });
  updated.sort((a, b) => a.sort_order - b.sort_order);
  saveProperties(updated);
}

// ── Normalizer: maps propertiesStore format → VermietungPage ListingCard format ──
// type mapping: short-stay → hotel | ferienhaus → project | rest unchanged
const TYPE_MAP = { 'short-stay': 'hotel', ferienhaus: 'project' };

export function getNormalizedVisibleProperties() {
  return getVisibleProperties().map((p) => {
    const mappedType = TYPE_MAP[p.type] || p.type;
    const images = (Array.isArray(p.images) ? p.images : [])
      .filter(Boolean)
      .map((img) => (typeof img === 'string' ? { url: img, alt: p.name } : img));
    if (images.length === 0) images.push({ url: '', alt: p.name });

    return {
      ...p,
      title: p.name,
      subtitle: p.description || '',
      type: mappedType,
      price: p.priceFrom || null,
      images,
      features: Array.isArray(p.features) ? p.features : [],
      directBookingUrl: p.bookingUrl || '',
      bookingUrls: {
        booking: p.bookingUrl || '',
        airbnb: p.airbnbUrl || '',
      },
      icalUrl: p.icalUrl || '',
      icalUrl2: p.icalUrl2 || '',
      icalUrl3: p.icalUrl3 || '',
      videoUrl: p.videoUrl || '',
      tourUrl: p.tourUrl || '',
      link: p.link || `/immobilien/${p.id}`,
      occupancy: p.occupancy || 'frei',
    };
  });
}
