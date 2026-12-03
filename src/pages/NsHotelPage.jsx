import React, { useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Phone, Mail, MessageCircle, MessageSquare,
  CalendarDays, ArrowRight, KeyRound, Car, Wifi, Train, Expand, Rotate3d,
} from "lucide-react";
import { Helmet } from 'react-helmet';
import Lightbox from '@/components/Lightbox';
import PanoramaViewer from '@/components/PanoramaViewer';
import Model3DSection from '@/components/Model3DSection';
import { useTranslation, msg } from '@/i18n';

const BRAND = 'var(--brand-color, #1F497D)';
const IMG = '/images/ns-hotel';

function getBookingDates() {
  const fmt = (d) => d.toISOString().split('T')[0];
  const arrival = new Date(); arrival.setDate(arrival.getDate() + 1);
  const departure = new Date(); departure.setDate(departure.getDate() + 2);
  return { arrival: fmt(arrival), departure: fmt(departure) };
}

const FACTS = [
  { Icon: KeyRound, label: msg('Self Check-in'), sub: msg('Kontaktlos') },
  { Icon: Car,      label: msg('Parkplatz'),     sub: msg('Kostenlos') },
  { Icon: Wifi,     label: msg('WLAN'),          sub: msg('Inklusive') },
  { Icon: Train,    label: 'Bern',          sub: msg('22 km entfernt') },
];

// What search engines read about the hotel: only facts shown on this page
const HOTEL_JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'Hotel',
  name: "N's Hotel",
  description: 'Modernes Boutique-Hotel in Kerzers mit Self Check-in. Ideal für Geschäftsreisen und Kurzaufenthalte.',
  url: 'https://www.hansamonn.ch/ns-hotel',
  image: ['aussen', 'doppelzimmer', 'lounge'].map((n) => `https://www.hansamonn.ch${IMG}/${n}.jpg`),
  telephone: '+41 31 951 85 54',
  email: 'info@ns-hotel.ch',
  address: { '@type': 'PostalAddress', streetAddress: 'Allmendstrasse 14', postalCode: '3210', addressLocality: 'Kerzers', addressRegion: 'FR', addressCountry: 'CH' },
  amenityFeature: ['Self Check-in', 'Kostenloser Parkplatz', 'WLAN', 'Lounge'].map((name) => ({ '@type': 'LocationFeatureSpecification', name, value: true })),
  parentOrganization: { '@type': 'Organization', name: 'Hans Amonn AG', url: 'https://www.hansamonn.ch' },
};

const ROOMS = [
  {
    key: 'doppel',
    name: msg('Doppelzimmer'),
    text: msg('Helle Doppelzimmer mit grossem Bett, Flachbild-TV, Kaffeemaschine und eigenem Badezimmer. Ideal für Paare und Geschäftsreisende.'),
    images: [
      { url: `${IMG}/doppelzimmer.jpg`,   alt: msg('Doppelzimmer mit Fenster') },
      { url: `${IMG}/doppelzimmer-2.jpg`, alt: msg('Doppelzimmer mit Garderobe') },
      { url: `${IMG}/bad.jpg`,            alt: msg('Badezimmer mit Dusche') },
    ],
  },
  {
    key: 'familie',
    name: msg('Familienzimmer'),
    text: msg('Zwei Zimmer mit Verbindungstür, genug Platz und Privatsphäre für Familien oder kleine Teams, die zusammen reisen.'),
    images: [
      { url: `${IMG}/familienzimmer.jpg`, alt: msg('Familienzimmer mit Verbindungstür') },
      { url: `${IMG}/zimmer-hell.jpg`,    alt: msg('Zimmer mit Sitzecke') },
      { url: `${IMG}/kueche.jpg`,         alt: msg('Gemeinschaftsküche') },
    ],
  },
  {
    key: 'barrierefrei',
    name: msg('Barrierefrei'),
    text: msg('Rollstuhlgängige Zimmer mit schwellenlosem Zugang und barrierefreiem Badezimmer mit Haltegriffen und Duschsitz.'),
    images: [
      { url: `${IMG}/zimmer-barrierefrei.jpg`, alt: msg('Barrierefreies Zimmer') },
      { url: `${IMG}/bad-barrierefrei.jpg`,    alt: msg('Barrierefreies Badezimmer') },
    ],
  },
  {
    key: 'gemeinschaft',
    name: msg('Gemeinschaft'),
    text: msg('Lounge, voll ausgestattete Gemeinschaftsküche und Schliessfächer, Treffpunkt für Gäste, die länger bleiben oder selbst kochen möchten.'),
    images: [
      { url: `${IMG}/lounge.jpg`,          alt: msg('Lounge') },
      { url: `${IMG}/kueche.jpg`,          alt: msg('Gemeinschaftsküche') },
      { url: `${IMG}/lounge-kueche.jpg`,   alt: msg('Essbereich') },
      { url: `${IMG}/kochnische.jpg`,      alt: msg('Kochnische') },
      { url: `${IMG}/schliessfaecher.jpg`, alt: msg('Schliessfächer') },
      { url: `${IMG}/signaletik.jpg`,      alt: msg("N's Hotel Signaletik") },
    ],
  },
];

const PANORAMAS = [
  { id: '01', label: msg('Eingang'),                lon: 100 },
  { id: '06', label: msg('Schlafbereich'),          lon: 250 },
  { id: '10', label: msg('Fenster & Arbeitsplatz'), lon: 65 },
  { id: '08', label: msg('Bett & Garderobe'),       lon: 70 },
  { id: '04', label: msg('Dusche'),                 lon: 145 },
  { id: '05', label: msg('Lavabo'),                 lon: 160 },
];

const fadeUp = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-80px' },
  transition: { duration: 0.6 },
};

export default function NsHotelPage() {
  const { tr } = useTranslation();
  const { arrival, departure } = getBookingDates();
  const [roomKey, setRoomKey] = useState(ROOMS[0].key);
  const [pano, setPano] = useState(PANORAMAS[0].id);
  const [lightbox, setLightbox] = useState(null); // { images, index }

  const room = ROOMS.find((r) => r.key === roomKey);
  const currentPano = PANORAMAS.find((p) => p.id === pano);
  const directUrl = `https://my.ns-hotel.ch/search/offers?ADULTS=1&CHILDREN=&ARRIVAL=${arrival}&DEPARTURE=${departure}&PROPERTY_IDS=NSH`;
  const airbnbUrl = `https://www.airbnb.ch/rooms/1300557231274190252?check_in=${arrival}&check_out=${departure}&guests=1&adults=1`;

  return (
    <div className="bg-white text-gray-900">
      <Helmet>
        <title>{`${tr("N's Hotel Kerzers – Boutique Hotel")} | Hans Amonn AG`}</title>
        <meta name="description" content={tr('Modernes Boutique-Hotel in Kerzers mit Self Check-in. Ideal für Geschäftsreisen und Kurzaufenthalte.')} />
        <meta property="og:type" content="website" />
        <meta property="og:title" content={`${tr("N's Hotel Kerzers – Boutique Hotel")} | Hans Amonn AG`} />
        <meta property="og:description" content={tr('Modernes Boutique-Hotel in Kerzers mit Self Check-in. Ideal für Geschäftsreisen und Kurzaufenthalte.')} />
        <meta property="og:image" content="https://www.hansamonn.ch/images/ns-hotel/aussen.jpg" />
        <meta property="og:url" content="https://www.hansamonn.ch/ns-hotel" />
        <meta property="og:site_name" content="Hans Amonn AG" />
        <meta name="twitter:card" content="summary_large_image" />
        <script type="application/ld+json">{JSON.stringify(HOTEL_JSON_LD)}</script>
      </Helmet>

      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section className="relative min-h-[88vh] flex items-end overflow-hidden bg-[#0D1B2B]">
        <div
          className="absolute inset-0 bg-cover bg-center kenburns"
          style={{ backgroundImage: `url(${IMG}/aussen.jpg)` }}
          aria-hidden="true"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0D1B2B] via-[#0D1B2B]/45 to-[#0D1B2B]/10" />

        <div className="relative container mx-auto px-6 pb-14 pt-32">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="max-w-3xl"
          >
            <p className="text-[11px] font-semibold tracking-hairline text-white/70 uppercase mb-4">
              Hans Amonn AG · Short Stay · Kerzers
            </p>
            <h1 className="font-display text-white text-4xl md:text-6xl font-semibold leading-[1.04] mb-6">
              N&apos;s Hotel
            </h1>
            <p className="text-lg md:text-xl text-white/80 max-w-2xl leading-relaxed mb-9">
              {tr('Modernes Boutique-Hotel mit Self Check-in, für Geschäftsreisen, Kurzaufenthalte und alle, die unkompliziert übernachten möchten.')}
            </p>
            <div className="flex flex-wrap gap-3">
              <a
                href={directUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-7 py-3.5 bg-white text-gray-900 font-semibold text-sm hover:bg-gray-100 transition-colors"
              >
                <CalendarDays size={16} /> {tr('Direkt buchen')}
              </a>
              <a href="https://www.booking.com/Share-WIWuII" target="_blank" rel="noreferrer"
                className="px-6 py-3.5 border border-white/40 text-white font-semibold text-sm hover:bg-white/10 transition-colors">
                Booking.com
              </a>
              <a href={airbnbUrl} target="_blank" rel="noreferrer"
                className="px-6 py-3.5 border border-white/40 text-white font-semibold text-sm hover:bg-white/10 transition-colors">
                Airbnb
              </a>
            </div>
            <p className="mt-4 text-xs text-white/60">
              {tr('Preise pro Zimmer und Nacht in CHF, zuzüglich Aufenthaltstaxe des Kantons Freiburg.')}
            </p>
          </motion.div>
        </div>
      </section>

      {/* ── Quick facts ──────────────────────────────────────────────────── */}
      <section className="border-b border-gray-100">
        <div className="container mx-auto px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-gray-100">
            {FACTS.map(({ Icon, label, sub }) => (
              <div key={label} className="flex items-center gap-4 py-7 px-4 md:px-8">
                <Icon size={22} style={{ color: BRAND }} className="shrink-0" />
                <div>
                  <div className="font-display text-base md:text-lg font-semibold leading-tight">{tr(label)}</div>
                  <div className="text-xs text-gray-500 mt-1">{tr(sub)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Intro + mosaic ───────────────────────────────────────────────── */}
      <section className="container mx-auto px-6 py-24">
        <div className="grid gap-12 lg:grid-cols-12 items-center">
          <motion.div {...fadeUp} className="lg:col-span-5">
            <p className="eyebrow mb-3">{tr('Ihr Aufenthalt')}</p>
            <h2 className="display-heading text-3xl md:text-4xl mb-6">
              {tr('Ankommen,')} <br />{tr('einchecken, wohlfühlen')}
            </h2>
            <p className="text-gray-600 leading-relaxed mb-5">
              {tr("Das N's Hotel ist ideal für Gäste, Touristen und Business-Trips. Buchungen können direkt über unsere eigene Plattform oder alternativ über Booking und Airbnb erfolgen.")}
            </p>
            <p className="text-gray-600 leading-relaxed mb-8">
              {tr('Für direkte Anfragen kann das Formular ebenfalls verwendet werden.')}
            </p>
            <Link
              to="/immobilien/anfrage"
              className="inline-flex items-center gap-2 font-semibold text-sm hover:gap-3 transition-all"
              style={{ color: BRAND }}
            >
              {tr('Direkt anfragen')} <ArrowRight size={15} />
            </Link>
          </motion.div>

          <motion.div {...fadeUp} className="lg:col-span-7 grid grid-cols-6 grid-rows-2 gap-3 h-[420px] md:h-[520px]">
            {[
              { url: `${IMG}/lounge.jpg`,        alt: tr('Lounge'),            cls: 'col-span-4 row-span-1' },
              { url: `${IMG}/detail-blumen.jpg`, alt: tr('Essbereich'),        cls: 'col-span-2 row-span-2' },
              { url: `${IMG}/schliessfaecher.jpg`, alt: tr('Self-Check-in Schliessfächer'), cls: 'col-span-2 row-span-1' },
              { url: `${IMG}/kochnische.jpg`,    alt: tr('Kochnische'),        cls: 'col-span-2 row-span-1' },
            ].map((img, i, arr) => (
              <button
                key={img.url}
                type="button"
                onClick={() => setLightbox({ images: arr, index: i })}
                className={`${img.cls} relative overflow-hidden group bg-gray-100`}
              >
                <img src={img.url} alt={img.alt} loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
              </button>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ── Rooms ────────────────────────────────────────────────────────── */}
      <section className="surface-warm py-24">
        <div className="container mx-auto px-6">
          <motion.div {...fadeUp} className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-10">
            <div>
              <p className="eyebrow mb-3">{tr('Zimmer & Räume')}</p>
              <h2 className="display-heading text-3xl md:text-4xl">{tr('Für jeden Aufenthalt')}</h2>
            </div>
            <div className="flex flex-wrap gap-2" role="tablist">
              {ROOMS.map((r) => (
                <button
                  key={r.key}
                  role="tab"
                  aria-selected={r.key === roomKey}
                  onClick={() => setRoomKey(r.key)}
                  className={`px-4 py-2 text-sm font-semibold border transition-colors ${
                    r.key === roomKey
                      ? 'text-white border-transparent'
                      : 'bg-white text-gray-700 border-gray-200 hover:border-gray-400'
                  }`}
                  style={r.key === roomKey ? { backgroundColor: BRAND } : undefined}
                >
                  {tr(r.name)}
                </button>
              ))}
            </div>
          </motion.div>

          <AnimatePresence mode="wait">
            <motion.div
              key={room.key}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.35 }}
              className="grid lg:grid-cols-12 gap-6"
            >
              <button
                type="button"
                onClick={() => setLightbox({ images: room.images.map((img) => ({ ...img, alt: tr(img.alt) })), index: 0 })}
                className="lg:col-span-8 relative overflow-hidden group bg-gray-200 aspect-[3/2]"
              >
                <img src={room.images[0].url} alt={tr(room.images[0].alt)}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
                <span className="absolute top-4 right-4 inline-flex items-center gap-1.5 bg-white/90 px-3 py-1.5 text-xs font-semibold text-gray-800">
                  <Expand size={13} /> {tr('{count} Bilder', { count: room.images.length })}
                </span>
              </button>

              <div className="lg:col-span-4 flex flex-col">
                <h3 className="font-display text-3xl font-semibold mb-3">{tr(room.name)}</h3>
                <p className="text-gray-600 leading-relaxed mb-6">{tr(room.text)}</p>
                <div className="grid grid-cols-2 gap-3 mt-auto">
                  {room.images.slice(1, 5).map((img, i) => (
                    <button
                      key={img.url + i}
                      type="button"
                      onClick={() => setLightbox({ images: room.images.map((im) => ({ ...im, alt: tr(im.alt) })), index: i + 1 })}
                      className="relative overflow-hidden group bg-gray-200 aspect-[3/2]"
                    >
                      <img src={img.url} alt={tr(img.alt)} loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* ── 360° tour ────────────────────────────────────────────────────── */}
      <section className="bg-[#0D1B2B] text-white py-24">
        <div className="container mx-auto px-6">
          <motion.div {...fadeUp} className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-10">
            <div>
              <p className="text-[11px] font-semibold tracking-hairline text-white/60 uppercase mb-3 inline-flex items-center gap-2">
                <Rotate3d size={14} /> {tr('360° Rundgang')}
              </p>
              <h2 className="font-display text-3xl md:text-4xl font-semibold leading-tight">
                {tr('Das Musterzimmer')}
              </h2>
            </div>
            <p className="text-white/60 max-w-md leading-relaxed">
              {tr('Schauen Sie sich um, bevor Sie buchen: Ziehen Sie mit der Maus oder dem Finger, um sich im Zimmer zu drehen.')}
            </p>
          </motion.div>

          <div className="relative aspect-[4/3] md:aspect-[21/9] border border-white/10 overflow-hidden">
            <PanoramaViewer
              key={currentPano.id}
              src={`${IMG}/360/${currentPano.id}.jpg`}
              initialLon={currentPano.lon}
              fallback={`${IMG}/360/${currentPano.id}-thumb.jpg`}
              alt={tr('360° Ansicht Musterzimmer – {label}', { label: tr(currentPano.label) })}
            />
          </div>

          <div className="mt-4 flex gap-3 overflow-x-auto pb-2">
            {PANORAMAS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPano(p.id)}
                className={`relative shrink-0 w-40 md:w-48 aspect-[2/1] overflow-hidden border-2 transition-colors ${
                  p.id === pano ? 'border-white' : 'border-transparent opacity-60 hover:opacity-100'
                }`}
              >
                <img src={`${IMG}/360/${p.id}-thumb.jpg`} alt="" loading="lazy" className="w-full h-full object-cover" />
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-2 pt-4 pb-1.5 text-left text-[11px] font-semibold tracking-wide">
                  {tr(p.label)}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ── 3D model from the plans ─────────────────────────────────────── */}
      <Model3DSection />

      {/* ── Aerial ───────────────────────────────────────────────────────── */}
      <section className="py-24">
        <div className="container mx-auto px-6">
          <motion.div {...fadeUp} className="max-w-2xl mb-10">
            <p className="eyebrow mb-3">{tr('Von oben')}</p>
            <h2 className="display-heading text-3xl md:text-4xl mb-4">Allmendstrasse 12 + 14</h2>
            <p className="text-gray-600 leading-relaxed">
              {tr('Ruhig gelegen in Kerzers, direkt an der Bahnlinie Bern–Neuchâtel, mit begrünten Dächern, Garten und eigenen Parkplätzen.')}
            </p>
          </motion.div>
          <div className="grid md:grid-cols-2 gap-3">
            {[
              { url: `${IMG}/drohne-2.jpg`, alt: tr("Luftaufnahme N's Hotel Kerzers") },
              { url: `${IMG}/drohne-1.jpg`, alt: tr("Luftaufnahme Allmendstrasse Kerzers") },
            ].map((img, i, arr) => (
              <motion.button
                key={img.url}
                {...fadeUp}
                type="button"
                onClick={() => setLightbox({ images: arr, index: i })}
                className="relative overflow-hidden group aspect-[16/9] bg-gray-100"
              >
                <img src={img.url} alt={img.alt} loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
              </motion.button>
            ))}
          </div>
        </div>
      </section>

      {/* ── Contact ──────────────────────────────────────────────────────── */}
      <section className="surface-warm border-t border-gray-100">
        <div className="container mx-auto px-6 py-24">
          <div className="grid lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5">
              <MessageSquare style={{ color: BRAND }} size={30} className="mb-5" />
              <h3 className="display-heading text-3xl md:text-4xl mb-4">
                {tr('Fragen oder Probleme?')}
              </h3>
              <p className="text-gray-600 leading-relaxed">
                {tr('Kontaktieren Sie uns, wir helfen gerne weiter, auch kurzfristig.')}
              </p>
            </div>
            <div className="lg:col-span-7 grid sm:grid-cols-2 gap-3">
              {[
                { href: 'tel:+41319518554', Icon: Phone, label: msg('Telefon'), value: '+41 31 951 85 54' },
                { href: 'https://wa.me/41319518553', Icon: MessageCircle, label: 'WhatsApp', value: '+41 31 951 85 53', external: true },
                { href: 'mailto:info@ns-hotel.ch', Icon: Mail, label: msg('E-Mail'), value: 'info@ns-hotel.ch' },
                { href: 'sms:+41775350668', Icon: MessageSquare, label: 'SMS', value: '+41 77 535 06 68' },
              ].map(({ href, Icon, label, value, external }) => (
                <a
                  key={label}
                  href={href}
                  {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}
                  className="flex items-center gap-5 bg-white border border-gray-100 p-5 hover:border-gray-300 transition-colors"
                >
                  <Icon style={{ color: BRAND }} className="shrink-0" size={24} />
                  <div>
                    <div className="text-sm text-gray-600">{tr(label)}</div>
                    <div className="text-base font-semibold" style={{ color: BRAND }}>{value}</div>
                  </div>
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>

      {lightbox && (
        <Lightbox
          images={lightbox.images}
          initialIndex={lightbox.index}
          onClose={() => setLightbox(null)}
        />
      )}
    </div>
  );
}
