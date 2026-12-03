import React, { useState, useEffect } from 'react';
import { useParams, Link, Navigate } from 'react-router-dom';
import { getSupabase } from '@/lib/db';
import PriceCalculatorWidget from '@/components/PriceCalculatorWidget';
import Breadcrumbs from '@/components/Breadcrumbs';
import { Helmet } from 'react-helmet';
import { motion } from 'framer-motion';
import {
  ArrowLeft, Phone, Mail, MapPin, Home, Maximize2,
  CheckCircle2, Calendar, ExternalLink, Sun, Coffee,
  Building2, Car, Wifi, Download, ChevronDown,
} from 'lucide-react';
import { useTranslation, msg } from '@/i18n';
import { getListingBySlug } from '@/data/rentalData';
import { getPropertyById } from '@/data/propertiesStore';
import { trackPropertyView } from '@/data/statsStore';
import { getSetting } from '@/data/settingsStore';
import MietanfrageForm from '@/components/MietanfrageForm';
import AvailabilityCalendar from '@/components/AvailabilityCalendar';
import PropertyDocuments from '@/components/PropertyDocuments';
import Lightbox from '@/components/Lightbox';
import StructuredData from '@/components/StructuredData';
import PropertyVideo from '@/components/PropertyVideo';
import VirtualTour from '@/components/VirtualTour';
import OccupancyBadge from '@/components/OccupancyBadge';
import RecentlyViewedSection from '@/components/RecentlyViewedSection';
import ShareButtons from '@/components/ShareButtons';
import FavoriteButton from '@/components/FavoriteButton';
import { addRecentlyViewed } from '@/hooks/useRecentlyViewed';
import BeforeAfterSlider from '@/components/BeforeAfterSlider';
import TerminbuchungForm from '@/components/TerminbuchungForm';
import PropertyAnfrageForm from '@/components/PropertyAnfrageForm';
import LocationMap from '@/components/LocationMap';
import { metaDescription } from '@/lib/seo';

// Normalize a propertiesStore property to the format ApartmentDetailPage expects
function normalizeStoreProperty(p, tr) {
  const images = (Array.isArray(p.images) ? p.images : [])
    .filter(Boolean)
    .map((img) => (typeof img === 'string' ? { url: img, alt: p.name } : img));
  if (images.length === 0) images.push({ url: '', alt: p.name || msg('Wohnung') });
  const typeMap = { 'short-stay': 'hotel', ferienhaus: 'project' };
  return {
    id: p.id,
    slug: p.id,
    type: typeMap[p.type] || p.type || 'apartment',
    status: p.status === 'verfügbar' ? 'available' : 'rented',
    title: p.name || msg('Wohnung'),
    subtitle: p.description ? tr(p.description).slice(0, 120) : '',
    description: p.description || '',
    location: p.address || p.location || '',
    price: p.priceFrom || null,
    currency: p.priceCurrency || 'CHF',
    rooms: p.rooms || null,
    size: p.size || null,
    availableFrom: p.availableFrom || null,
    images,
    features: Array.isArray(p.features) ? p.features : [],
    details: p.details || null,
    contact: p.contact || { phone: getSetting('phone'), email: getSetting('email') },
    directBookingUrl: p.bookingUrl || '',
    bookingUrls: { booking: p.bookingUrl || '', airbnb: p.airbnbUrl || '' },
    longStayRooms: p.longStayRooms || null,
    holidayHome: false,
    icalUrl: p.icalUrl || '',
    icalUrl2: p.icalUrl2 || '',
    icalUrl3: p.icalUrl3 || '',
    videoUrl: p.videoUrl || '',
    tourUrl: p.tourUrl || '',
    occupancy: p.occupancy || 'frei',
    beforeImage: p.beforeImage || '',
    afterImage: p.afterImage || '',
    lat: p.lat ?? null,
    lng: p.lng ?? null,
    seasons: p.seasons || [],
    priceClean: p.priceClean ?? null,
  };
}

// ─── Image with fallback ──────────────────────────────────────────────────────

const RentalImage = ({ src, alt, className }) => {
  const [err, setErr] = useState(false);
  return err ? (
    <div className={`${className} bg-gray-100 flex items-center justify-center`}>
      <Home size={32} className="text-gray-300" />
    </div>
  ) : (
    <img src={src} alt={alt} className={className} loading="lazy" decoding="async" onError={() => setErr(true)} />
  );
};

// ─── Lightbox: imported from @/components/Lightbox ─────────────────────────

// ─── Type badge ────────────────────────────────────────────────────────────

const TypeBadge = ({ type, t }) => {
  const cfg = {
    apartment:   { icon: Home,      cls: 'bg-gray-100 text-gray-600 border border-gray-200' },
    'long-stay': { icon: Coffee,    cls: 'bg-gray-100 text-gray-600 border border-gray-200' },
    hotel:       { icon: Building2, cls: 'bg-gray-100 text-gray-600 border border-gray-200' },
    project:     { icon: Sun,       cls: 'bg-gray-100 text-gray-600 border border-gray-200' },
  }[type] || { icon: Home, cls: 'bg-gray-100 text-gray-600' };
  const Icon = cfg.icon;
  const labels = {
    apartment:   t('vermietung.types.apartment'),
    'long-stay': t('vermietung.types.longStay'),
    hotel:       t('vermietung.types.hotel'),
    project:     t('vermietung.types.project'),
  };
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold ${cfg.cls}`}>
      <Icon size={12} />
      {labels[type] || type}
    </span>
  );
};

// Module-level settings (read once from settingsStore, used across all sidebar components)
const settingsPhone = getSetting('phone');
const settingsEmail = getSetting('email');

// ─── HOTEL SIDEBAR ─────────────────────────────────────────────────────────

const HotelSidebar = ({ apt, t, tr }) => (
  <motion.div
    initial={{ opacity: 0, x: 10 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ duration: 0.4, delay: 0.2 }}
    className="bg-white border border-gray-100 overflow-hidden sticky top-24"
  >
    {/* Price header */}
    <div className="px-6 py-5 text-white" style={{ backgroundColor: 'var(--brand-color, #1F497D)' }}>
      <div className="flex items-center gap-2 flex-wrap">
        <TypeBadge type="hotel" t={t} />
        <OccupancyBadge status={apt.occupancy || 'frei'} />
      </div>
      <p className="text-3xl font-bold mt-3">
        {apt.currency} {apt.price}
        <span className="text-base font-normal opacity-70"> {t('vermietung.card.nightPrice')}</span>
      </p>
      <p className="text-sm opacity-70 mt-1">{apt.location}</p>
    </div>

    <div className="p-5 space-y-3">
      {/* 1. Direct booking — PRIMARY */}
      <div>
        <p className="text-sm font-semibold text-gray-700 mb-2">
          {t('vermietung.hotel.bookDirectly')}
        </p>
        <a
          href={apt.directBookingUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full flex items-center justify-center gap-2.5 text-white font-bold py-4 px-4 transition-colors text-base"
          style={{ backgroundColor: 'var(--brand-color, #1F497D)' }}
          onMouseOver={e => e.currentTarget.style.setProperty('background-color', 'var(--brand-color-dark, #173963)')}
          onMouseOut={e => e.currentTarget.style.setProperty('background-color', 'var(--brand-color, #1F497D)')}
        >
          <ExternalLink size={18} />
          {t('vermietung.hotel.bookDirectly')}
        </a>
        <p className="text-xs text-gray-400 text-center mt-1.5">ns-hotel.ch · {t('vermietung.hotel.directBookingNote')}</p>
      </div>

      {/* Divider */}
      <div className="flex items-center gap-3">
        <div className="flex-1 h-px bg-gray-100" />
        <span className="text-xs text-gray-400">{t('vermietung.hotel.orPlatforms')}</span>
        <div className="flex-1 h-px bg-gray-100" />
      </div>

      {/* 2. Booking.com */}
      {apt.bookingUrls?.booking && (
        <a
          href={apt.bookingUrls.booking}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full flex items-center justify-center gap-2.5 bg-[#003580] hover:bg-[#002e6e] text-white font-semibold py-3 px-4 transition-colors text-sm"
        >
          <ExternalLink size={15} />
          {t('vermietung.hotel.bookOnBooking')}
        </a>
      )}

      {/* 3. Airbnb */}
      {apt.bookingUrls?.airbnb && (
        <a
          href={apt.bookingUrls.airbnb}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full flex items-center justify-center gap-2.5 bg-[#FF5A5F] hover:bg-[#e5484d] text-white font-semibold py-3 px-4 transition-colors text-sm"
        >
          <ExternalLink size={15} />
          {t('vermietung.hotel.bookOnAirbnb')}
        </a>
      )}

      {/* Divider */}
      <div className="flex items-center gap-3">
        <div className="flex-1 h-px bg-gray-100" />
        <span className="text-xs text-gray-400">{t('vermietung.hotel.orContact')}</span>
        <div className="flex-1 h-px bg-gray-100" />
      </div>

      {/* Phone + email */}
      <a href={`tel:${settingsPhone.replace(/\D/g, '')}`} className="w-full flex items-center justify-center gap-2 border border-gray-200 text-gray-700 hover:bg-gray-50 py-2.5 px-4 transition-colors text-sm">
        <Phone size={15} />
        {apt.contact?.phone ?? '+41 (0)31 951 85 54'}
      </a>
      <a href={`mailto:${apt.contact?.email ?? 'office@reto-amonn.ch'}?subject=Anfrage N's Hotel`} className="w-full flex items-center justify-center gap-2 border border-gray-200 text-gray-700 hover:bg-gray-50 py-2.5 px-4 transition-colors text-sm">
        <Mail size={15} />
        {apt.contact?.email ?? 'office@reto-amonn.ch'}
      </a>

      {/* Share + Favorite */}
      <div className="pt-1 flex items-center gap-2">
        <FavoriteButton propertyId={apt.id} size="md" />
        <ShareButtons title={tr(apt.title)} />
      </div>
    </div>
  </motion.div>
);

// ─── LONG STAY SIDEBAR ─────────────────────────────────────────────────────

const LongStaySidebar = ({ apt, t, tr }) => (
  <motion.div
    initial={{ opacity: 0, x: 10 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ duration: 0.4, delay: 0.2 }}
    className="bg-white border border-gray-100 overflow-hidden sticky top-24"
  >
    {/* Header */}
    <div className="px-6 py-5 text-white" style={{ backgroundColor: 'var(--brand-color, #1F497D)' }}>
      <div className="flex items-center gap-2 flex-wrap">
        <TypeBadge type="long-stay" t={t} />
        <OccupancyBadge status={apt.occupancy || 'frei'} />
      </div>
      <p className="text-3xl font-bold mt-3">
        {apt.currency} {apt.price}
        <span className="text-base font-normal opacity-75"> {t('vermietung.longStay.from')} / {t('common.perMonth').replace('/ ', '')}</span>
      </p>
      <p className="text-sm opacity-75 mt-1">{apt.location}</p>
    </div>

    {/* Pricing table */}
    {apt.longStayRooms && apt.longStayRooms.length > 0 && (
      <div className="px-5 pt-5">
        <p className="text-sm font-semibold text-gray-700 mb-3">
          {t('vermietung.longStay.pricingTitle')}
        </p>
        <div className="space-y-2">
          {apt.longStayRooms.map((room, i) => (
            <div
              key={i}
              className={`flex items-center justify-between px-4 py-3 text-sm ${
                room.isAddon ? 'bg-gray-50 text-gray-600' : 'bg-gray-50'
              }`}
            >
              <span className={`font-medium ${room.isAddon ? 'text-gray-600' : 'text-gray-800'}`}>
                {tr(room.label)}
                {room.size && <span className="text-gray-400 font-normal ml-1.5">{room.size} m²</span>}
              </span>
              <span className={`font-bold ${room.isAddon ? 'text-gray-500' : 'text-gray-700'}`}>
                {room.isFrom && <span className="font-normal text-xs mr-1">{t('vermietung.longStay.from')}</span>}
                CHF {room.price}
                <span className="text-xs font-normal">{tr('/Mt.')}</span>
              </span>
            </div>
          ))}
        </div>
      </div>
    )}

    {/* Includes */}
    {apt.includes && (
      <div className="px-5 pt-4">
        <p className="text-sm font-semibold text-gray-700 mb-2">
          {t('vermietung.longStay.includes')}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {apt.includes.map((inc) => (
            <span key={inc} className="flex items-center gap-1 bg-gray-50 text-gray-600 text-xs px-2.5 py-1 border border-gray-200">
              <CheckCircle2 size={10} />
              {tr(inc)}
            </span>
          ))}
        </div>
      </div>
    )}

    {/* Deposit */}
    {apt.deposit && (
      <div className="mx-5 mt-4 bg-gray-50 px-4 py-3">
        <span className="text-xs text-gray-500">{t('vermietung.longStay.deposit')}: </span>
        <span className="text-sm font-semibold text-gray-800">CHF {apt.deposit}</span>
      </div>
    )}

    {/* CTA */}
    <div className="p-5">
      <a
        href="#anfrage"
        className="w-full flex items-center justify-center gap-2 text-white font-semibold py-4 px-4 transition-colors text-base"
        style={{ backgroundColor: 'var(--brand-color, #1F497D)' }}
        onMouseOver={e => e.currentTarget.style.setProperty('background-color', 'var(--brand-color-dark, #173963)')}
        onMouseOut={e => e.currentTarget.style.setProperty('background-color', 'var(--brand-color, #1F497D)')}
      >
        <Mail size={18} />
        {t('vermietung.longStay.requestTitle')}
      </a>
      <p className="text-xs text-gray-400 text-center mt-2">{t('vermietung.longStay.requestSubtitle')}</p>
      <div className="mt-3 flex items-center gap-2">
        <FavoriteButton propertyId={apt.id} size="md" />
        <ShareButtons title={tr(apt.title)} />
      </div>
    </div>
  </motion.div>
);

// ─── CASA RETO / PROJECT SIDEBAR ───────────────────────────────────────────

const ProjectSidebar = ({ apt, t, tr, icalUrl }) => (
  <motion.div
    initial={{ opacity: 0, x: 10 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ duration: 0.4, delay: 0.2 }}
    className="space-y-4 sticky top-24"
  >
    {/* Main card */}
    <div className="bg-white border border-gray-100 overflow-hidden">
      {/* Header */}
      <div className="px-6 py-5 text-white" style={{ backgroundColor: 'var(--brand-color, #1F497D)' }}>
        <div className="flex items-center gap-2 flex-wrap">
          <TypeBadge type="project" t={t} />
          <OccupancyBadge status={apt.occupancy || 'frei'} />
        </div>
        <h3 className="font-display text-2xl font-semibold leading-tight mt-3 mb-1">{tr(apt.title)}</h3>
        <p className="text-sm opacity-75">{apt.location}</p>
      </div>

      <div className="p-5 space-y-3">
        {/* Features */}
        <div className="flex flex-wrap gap-1.5">
          {apt.features.map((f) => (
            <span key={f} className="bg-gray-50 text-gray-600 text-xs px-2.5 py-1 border border-gray-200">
              {tr(f)}
            </span>
          ))}
        </div>

        {/* Price info */}
        <div className="bg-gray-50 border border-gray-100 px-4 py-3 text-center">
          <p className="text-sm font-semibold text-gray-800">{t('vermietung.project.onRequest')}</p>
          <p className="text-xs text-gray-500 mt-0.5">{tr('Wir senden Ihnen gerne alle Details')}</p>
        </div>

        {/* Price calculator */}
        {apt.seasons?.length > 0 && (
          <div className="px-0 pb-0">
            <PriceCalculatorWidget
              seasons={apt.seasons}
              priceClean={apt.priceClean}
              currency={apt.currency ?? 'CHF'}
            />
          </div>
        )}

        {/* Primary CTA */}
        <a
          href={`mailto:${apt.contact?.email ?? 'office@reto-amonn.ch'}?subject=Anfrage Casa Reto – Ferienhaus Tessin`}
          className="w-full flex items-center justify-center gap-2 text-white font-semibold py-4 px-4 transition-colors text-base"
          style={{ backgroundColor: 'var(--brand-color, #1F497D)' }}
          onMouseOver={e => e.currentTarget.style.setProperty('background-color', 'var(--brand-color-dark, #173963)')}
          onMouseOut={e => e.currentTarget.style.setProperty('background-color', 'var(--brand-color, #1F497D)')}
        >
          <Mail size={18} />
          {tr('Aufenthalt anfragen')}
        </a>

        {/* Phone */}
        <a
          href={`tel:${settingsPhone.replace(/\D/g, '')}`}
          className="w-full flex items-center justify-center gap-2 border border-gray-200 text-gray-700 hover:bg-gray-50 py-3 px-4 transition-colors text-sm"
        >
          <Phone size={15} />
          {apt.contact?.phone ?? '+41 (0)31 951 85 54'}
        </a>

        {/* Share + Favorite */}
        <div className="pt-1 flex items-center gap-2">
          <FavoriteButton propertyId={apt.id} size="md" />
          <ShareButtons title={tr(apt.title)} />
        </div>
      </div>
    </div>

  </motion.div>
);

// ─── APARTMENT SIDEBAR ─────────────────────────────────────────────────────

const ApartmentSidebar = ({ apt, t, tr, showForm, setShowForm }) => {
  const isAvailable = apt.status === 'available';
  return (
    <motion.div
      initial={{ opacity: 0, x: 10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4, delay: 0.2 }}
      className="sticky top-24 space-y-4"
    >
      {/* Info card */}
      <div className="bg-white border border-gray-100 overflow-hidden">
        <div className="px-6 py-5 text-white" style={{ backgroundColor: 'var(--brand-color, #1F497D)' }}>
          <div className="flex items-center gap-2 flex-wrap">
            <TypeBadge type="apartment" t={t} />
            <OccupancyBadge status={apt.occupancy || 'frei'} />
          </div>
          <p className="text-3xl font-bold mt-3">
            {apt.currency} {apt.price?.toLocaleString('de-CH')}
            <span className="text-base font-normal opacity-75"> {t('common.perMonth')}</span>
          </p>
          <div className="flex gap-3 mt-2 text-sm opacity-75">
            {apt.rooms && <span>{tr('{rooms} Zimmer', { rooms: apt.rooms })}</span>}
            {apt.size && <span>·</span>}
            {apt.size && <span>{apt.size} m²</span>}
          </div>
        </div>

        <div className="p-5 space-y-2.5">
          {isAvailable ? (
            <>
              {apt.availableFrom && (
                <div className="flex items-center gap-2 text-sm text-gray-600 bg-gray-50 border border-gray-100 px-4 py-2.5">
                  <Calendar size={15} className="text-gray-500 flex-shrink-0" />
                  <span>{tr('Verfügbar ab {date}', { date: new Date(apt.availableFrom).toLocaleDateString('de-CH', { day: 'numeric', month: 'long', year: 'numeric' }) })}</span>
                </div>
              )}
              <button
                onClick={() => setShowForm(!showForm)}
                className="w-full flex items-center justify-center gap-2 text-white font-semibold py-4 px-4 transition-colors text-base"
                style={{ backgroundColor: 'var(--brand-color, #1F497D)' }}
                onMouseOver={e => e.currentTarget.style.setProperty('background-color', 'var(--brand-color-dark, #173963)')}
                onMouseOut={e => e.currentTarget.style.setProperty('background-color', 'var(--brand-color, #1F497D)')}
              >
                <Mail size={18} />
                {t('vermietung.card.requestInquiry')}
              </button>
              <a
                href={`tel:${settingsPhone.replace(/\D/g, '')}`}
                className="w-full flex items-center justify-center gap-2 border border-gray-200 text-gray-700 hover:bg-gray-50 py-3 px-4 transition-colors text-sm"
              >
                <Phone size={15} />
                {settingsPhone}
              </a>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2 text-sm text-gray-500 bg-gray-50 border border-gray-200 px-4 py-3">
                <span className="w-2 h-2 rounded-full bg-gray-400 flex-shrink-0" />
                {t('vermietung.detail.rented.title')}
              </div>
              <p className="text-xs text-gray-500">{t('vermietung.detail.rented.subtitle')}</p>
              <a
                href={`mailto:${settingsEmail}?subject=Warteliste Wohnung`}
                className="w-full flex items-center justify-center gap-2 border border-gray-200 text-gray-700 hover:bg-gray-50 py-3 px-4 transition-colors text-sm font-medium"
              >
                <Mail size={15} />
                {tr('Auf Warteliste setzen')}
              </a>
            </>
          )}

          {/* Share + Favorite */}
          <div className="pt-1 flex items-center gap-2">
            <FavoriteButton propertyId={apt.id} size="md" />
            <ShareButtons title={tr(apt.title)} />
          </div>
        </div>
      </div>

      {/* Details card */}
      {apt.details && (
        <div className="bg-white border border-gray-100 p-5">
          <p className="text-sm font-semibold text-gray-700 mb-3">{tr('Objektdetails')}</p>
          <div className="space-y-2 text-sm">
            {apt.details.heating && (
              <div className="flex justify-between">
                <span className="text-gray-500">{tr('Heizung')}</span>
                <span className="font-medium text-gray-800">{tr(apt.details.heating)}</span>
              </div>
            )}
            {apt.details.parking && (
              <div className="flex justify-between">
                <span className="text-gray-500"><Car size={12} className="inline mr-1" />{tr('Parkplatz')}</span>
                <span className="font-medium text-gray-800">{tr(apt.details.parking)}</span>
              </div>
            )}
            {apt.details.buildYear && (
              <div className="flex justify-between">
                <span className="text-gray-500">{tr('Baujahr')}</span>
                <span className="font-medium text-gray-800">{apt.details.buildYear}</span>
              </div>
            )}
            {apt.details.energyClass && (
              <div className="flex justify-between">
                <span className="text-gray-500">{tr('Energieklasse')}</span>
                <span className="font-medium text-gray-800">{apt.details.energyClass}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
};

// ─── Property Testimonials ─────────────────────────────────────────────────

function PropertyTestimonials({ propertyTitle }) {
  const { tr } = useTranslation();
  const [items, setItems] = useState([]);

  useEffect(() => {
    getSupabase()
      .then((supabase) => supabase.from('testimonials').select('*').eq('visible', true).order('sort_order', { ascending: true }))
      .then(({ data }) => {
        if (!data) return;
        // Filter by property name match (case insensitive) or show all if none match
        const matched = data.filter(t => t.property && propertyTitle &&
          propertyTitle.toLowerCase().includes(t.property.toLowerCase()));
        if (matched.length >= 1) setItems(matched);
      });
  }, [propertyTitle]);

  if (items.length === 0) return null;

  return (
    <div>
      <h2 className="font-display text-2xl font-semibold leading-tight text-[#121D2B] mb-4">{tr('Bewertungen')}</h2>
      <div className="space-y-3">
        {items.map(t => (
          <div key={t.id} className="bg-gray-50 border border-gray-100 p-4">
            <div className="flex items-center gap-1 mb-2">
              {[1,2,3,4,5].map(n => (
                <svg key={n} viewBox="0 0 20 20" className={`w-3.5 h-3.5 ${n <= (t.rating ?? 5) ? 'fill-yellow-400' : 'fill-gray-200'}`}>
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
                </svg>
              ))}
            </div>
            <p className="text-sm text-gray-700 leading-relaxed mb-2">„{t.text}"</p>
            <p className="text-xs font-semibold text-gray-500">{t.name}{t.role ? ` · ${t.role}` : ''}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Gallery grid ──────────────────────────────────────────────────────────

const Gallery = ({ images, onOpen }) => {
  const { tr } = useTranslation();
  const main = images[0];
  const rest = images.slice(1, 5);

  return (
    <div className="grid grid-cols-4 grid-rows-2 gap-2 overflow-hidden h-72 md:h-96">
      {/* Main image */}
      <div
        className={`col-span-2 row-span-2 cursor-pointer overflow-hidden group ${rest.length === 0 ? 'col-span-4' : ''}`}
        onClick={() => onOpen(0)}
      >
        <RentalImage src={main.url} alt={tr(main.alt)} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
      </div>
      {/* Thumbnails */}
      {rest.map((img, i) => (
        <div
          key={i}
          className="cursor-pointer overflow-hidden group relative"
          onClick={() => onOpen(i + 1)}
        >
          <RentalImage src={img.url} alt={tr(img.alt)} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
          {i === rest.length - 1 && images.length > 5 && (
            <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
              <span className="text-white font-semibold text-sm">{tr('+{count} Fotos', { count: images.length - 5 })}</span>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

// ─── Page ──────────────────────────────────────────────────────────────────

const ApartmentDetailPage = () => {
  // The fixed mobile CTA bar sits at the bottom; lift the floating chat buttons above it
  useEffect(() => {
    document.body.classList.add('has-bottom-bar');
    return () => document.body.classList.remove('has-bottom-bar');
  }, []);

  const { slug }    = useParams();
  const { t, tr }   = useTranslation();
  const [lightbox, setLightbox] = useState({ open: false, index: 0 });
  const [showForm, setShowForm] = useState(false);

  const fromStore  = getPropertyById(slug);
  const fromRental = !fromStore ? getListingBySlug(slug) : null;
  const apt = fromStore ? normalizeStoreProperty(fromStore, tr) : (fromRental ?? null);

  useEffect(() => {
    if (apt) {
      trackPropertyView(apt.id ?? apt.slug, apt.title);
      addRecentlyViewed(String(apt.id ?? apt.slug));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  if (!apt) return <Navigate to="/immobilien/vermietung" replace />;

  const openLightbox  = (i) => setLightbox({ open: true, index: i });
  const closeLightbox = ()  => setLightbox({ open: false, index: 0 });

  // ── PDF Exposé export ──────────────────────────────────────────────────
  const handleExposeDownload = async () => {
    try {
      const { jsPDF } = await import('jspdf');
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageW = 210;
      const margin = 18;
      const contentW = pageW - margin * 2;
      let y = 20;

      const line = (h = 6) => { y += h; };
      const checkPage = (needed = 12) => {
        if (y + needed > 275) { doc.addPage(); y = 20; }
      };

      // ── Logo header ────────────────────────────────────────────────────────
      const lx = margin;
      // Square bracket logo
      doc.setDrawColor(17, 24, 39);
      doc.setLineWidth(1.2);
      doc.line(lx, 10, lx, 26);
      doc.line(lx, 10, lx + 4, 10);
      doc.line(lx, 26, lx + 4, 26);
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(17, 24, 39);
      doc.text('A', lx + 0.8, 22);
      // "AMONN" text
      doc.setFontSize(13);
      doc.setFont('helvetica', 'black');
      doc.setTextColor(17, 24, 39);
      doc.text('AMONN', lx + 7, 19);
      doc.setFontSize(7);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(107, 114, 128);
      doc.text('IMMOBILIEN', lx + 7, 25);
      // "EXPOSÉ" right side
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(17, 24, 39);
      doc.text('EXPOSÉ', pageW - margin, 20, { align: 'right' });
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(107, 114, 128);
      doc.text(new Date().toLocaleDateString('de-CH'), pageW - margin, 26, { align: 'right' });
      // Separator
      doc.setDrawColor(229, 231, 235);
      doc.setLineWidth(0.4);
      doc.line(margin, 30, pageW - margin, 30);

      y = 38;

      // Title
      doc.setTextColor(17, 24, 39);
      doc.setFontSize(22);
      doc.setFont('helvetica', 'bold');
      const titleLines = doc.splitTextToSize(tr(apt.title), contentW);
      doc.text(titleLines, margin, y);
      y += titleLines.length * 9;

      // Subtitle / location
      doc.setFontSize(11);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(107, 114, 128);
      if (apt.subtitle) {
        const subLines = doc.splitTextToSize(tr(apt.subtitle), contentW);
        doc.text(subLines, margin, y);
        y += subLines.length * 6;
      }
      if (apt.location) { doc.text(tr('Standort: {location}', { location: apt.location }), margin, y); line(6); }

      // Divider
      line(3);
      doc.setDrawColor(229, 231, 235);
      doc.line(margin, y, pageW - margin, y);
      line(6);

      // Key stats
      const stats = [];
      if (apt.price)         stats.push({ label: tr('Preis'), value: `${apt.currency ?? 'CHF'} ${apt.price?.toLocaleString('de-CH')}${apt.type === 'apartment' ? ` ${tr('/ Mt.')}` : apt.type === 'hotel' ? ` ${tr('/ Nacht')}` : ''}` });
      if (apt.rooms)         stats.push({ label: t('vermietung.card.rooms'), value: String(apt.rooms) });
      if (apt.size)          stats.push({ label: tr('Fläche'), value: `${apt.size} m²` });
      if (apt.availableFrom) stats.push({ label: tr('Verfügbar ab'), value: new Date(apt.availableFrom).toLocaleDateString('de-CH') });

      if (stats.length) {
        checkPage(20);
        const colW = contentW / Math.min(stats.length, 4);
        stats.slice(0, 4).forEach((s, i) => {
          const x = margin + i * colW;
          doc.setFillColor(239, 246, 255);
          doc.roundedRect(x, y, colW - 3, 16, 2, 2, 'F');
          doc.setFontSize(7);
          doc.setFont('helvetica', 'normal');
          doc.setTextColor(107, 114, 128);
          doc.text(s.label.toUpperCase(), x + 4, y + 5.5);
          doc.setFontSize(11);
          doc.setFont('helvetica', 'bold');
          doc.setTextColor(17, 24, 39);
          doc.text(s.value, x + 4, y + 12.5);
        });
        y += 22;
      }

      // Description
      if (apt.description) {
        checkPage(16);
        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(17, 24, 39);
        doc.text(tr('Beschreibung'), margin, y);
        line(7);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(55, 65, 81);
        const descLines = doc.splitTextToSize(tr(apt.description), contentW);
        descLines.forEach((dl) => { checkPage(6); doc.text(dl, margin, y); line(5.5); });
        line(2);
      }

      // Features
      if (apt.features?.length) {
        checkPage(16);
        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(17, 24, 39);
        doc.text(tr('Ausstattung'), margin, y);
        line(7);
        const cols = 2;
        const fColW = contentW / cols;
        apt.features.forEach((f, i) => {
          const col = i % cols;
          const row = Math.floor(i / cols);
          if (col === 0) checkPage(7);
          const fx = margin + col * fColW;
          const fy = y + row * 7;
          doc.setFillColor(59, 130, 246);
          doc.circle(fx + 2, fy - 1.5, 1.2, 'F');
          doc.setFontSize(10);
          doc.setFont('helvetica', 'normal');
          doc.setTextColor(55, 65, 81);
          doc.text(tr(f), fx + 6, fy);
        });
        y += Math.ceil(apt.features.length / cols) * 7 + 4;
      }

      // Contact
      checkPage(28);
      doc.setDrawColor(229, 231, 235);
      doc.line(margin, y, pageW - margin, y);
      line(6);
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(17, 24, 39);
      doc.text(tr('Kontakt'), margin, y);
      line(7);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(55, 65, 81);
      doc.text('Hans Amonn AG', margin, y); line(5.5);
      doc.text(tr('Tel: {phone}', { phone: apt.contact?.phone ?? '+41 (0)31 951 85 54' }), margin, y); line(5.5);
      doc.text(tr('E-Mail: {email}', { email: apt.contact?.email ?? 'office@reto-amonn.ch' }), margin, y);

      // Page footers
      const pages = doc.getNumberOfPages();
      for (let p = 1; p <= pages; p++) {
        doc.setPage(p);
        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(156, 163, 175);
        doc.text(
          `AMONN IMMOBILIEN · Hans Amonn AG · ${getSetting('email')} · ${getSetting('phone')} · ${tr('Seite {page} / {pages}', { page: p, pages })}`,
          margin, 291,
        );
      }

      const filename = `expose-${(apt.title ?? 'objekt').toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')}.pdf`;
      doc.save(filename);
    } catch (err) {
      console.error('PDF export failed:', err);
      window.print();
    }
  };

  // Long addresses make the title too long for search results; then the name alone is enough
  const fullTitle = `${tr(apt.title)} – ${apt.location} | Hans Amonn AG`;
  const pageTitle = fullTitle.length <= 65 ? fullTitle : `${tr(apt.title)} | Hans Amonn AG`;
  const pageUrl   = `https://www.hansamonn.ch/immobilien/${apt.slug}`;

  const schemaType = apt.type === 'hotel' ? 'LodgingBusiness'
    : apt.type === 'project' ? 'Accommodation'
    : 'RealEstateListing';

  const allImages = (apt.images ?? [])
    .filter(img => img?.url)
    .map(img => `https://www.hansamonn.ch${img.url}`);

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': schemaType,
    name: apt.title,
    description: apt.description,
    url: pageUrl,
    image: allImages.length > 0 ? allImages : undefined,
    address: {
      '@type': 'PostalAddress',
      streetAddress: apt.location,
      addressCountry: 'CH',
    },
    ...(apt.lat && apt.lng && {
      geo: {
        '@type': 'GeoCoordinates',
        latitude: apt.lat,
        longitude: apt.lng,
      },
    }),
    ...(apt.features?.length > 0 && {
      amenityFeature: apt.features.map(f => ({ '@type': 'LocationFeatureSpecification', name: f, value: true })),
    }),
    ...(apt.price && {
      offers: {
        '@type': 'Offer',
        price: apt.price,
        priceCurrency: apt.currency ?? 'CHF',
        availability: 'https://schema.org/InStock',
      },
    }),
    provider: {
      '@type': 'Organization',
      name: 'Hans Amonn AG',
      url: 'https://www.hansamonn.ch',
      telephone: settingsPhone.replace(/\D/g, ''),
      email: settingsEmail,
    },
  };

  return (
    <>
      <Helmet>
        <title>{pageTitle}</title>
        <meta name="description" content={metaDescription(tr(apt.description))} />
        <meta property="og:type" content="website" />
        <meta property="og:title" content={`${tr(apt.title)} – Hans Amonn AG`} />
        <meta property="og:description" content={tr(apt.description)?.slice(0, 160)} />
        <meta property="og:image" content={new URL(apt.images?.[0]?.url || apt.titleImage || '/images/kerzers/titel.jpg', 'https://www.hansamonn.ch').href} />
        <meta property="og:url" content={pageUrl} />
        <meta property="og:site_name" content="Hans Amonn AG" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={`${tr(apt.title)} – Hans Amonn AG`} />
        <meta name="twitter:description" content={tr(apt.description)?.slice(0, 160)} />
        <meta name="twitter:image" content={apt.images?.[0]?.url || apt.titleImage || ''} />
      </Helmet>
      <StructuredData data={structuredData} />

      {lightbox.open && (
        <Lightbox
          images={apt.images}
          initialIndex={lightbox.index}
          onClose={closeLightbox}
        />
      )}

      {/* ── Breadcrumbs ── */}
      {(() => {
        const breadcrumbCategory =
          apt.type === 'project'
            ? { label: tr('Ferienhaus'), href: '/immobilien' }
            : apt.type === 'hotel'
            ? { label: tr('Hotel'), href: '/immobilien' }
            : apt.type === 'long-stay'
            ? { label: tr('Langzeitmiete'), href: '/immobilien/long-stay' }
            : { label: tr('Vermietung'), href: '/immobilien/vermietung' };

        const items = [
          { label: tr('Home'), href: '/' },
          { label: tr('Immobilien'), href: '/immobilien' },
          { label: breadcrumbCategory.label, href: breadcrumbCategory.href },
          { label: tr(apt.title) },
        ];

        return (
          <div className="border-b border-gray-100 bg-white print:hidden">
            <div className="container mx-auto px-4 sm:px-6 max-w-6xl py-2.5">
              <Breadcrumbs items={items} />
            </div>
          </div>
        );
      })()}

      {/* ── Back nav + Exposé button ── */}
      <div className="border-b border-gray-100 bg-white print:hidden">
        <div className="container mx-auto px-4 sm:px-6 max-w-6xl py-3 flex items-center justify-between">
          <Link
            to="/immobilien/vermietung"
            className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-[#1F497D] transition-colors"
          >
            <ArrowLeft size={16} />
            {t('vermietung.detail.back')}
          </Link>
          <button
            onClick={handleExposeDownload}
            className="inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-[#1F497D] border border-gray-200 hover:border-gray-400 bg-white hover:bg-gray-50 px-3 py-1.5 transition-colors"
          >
            <Download size={14} />
            {tr('Exposé herunterladen')}
          </button>
        </div>
      </div>

      {/* ── Hero image (all property types) ── */}
      {apt.images[0]?.url && (
        <div className="relative h-72 md:h-[460px] overflow-hidden bg-[#0D1B2B]">
          <img
            src={apt.images[0].url}
            alt={tr(apt.images[0].alt)}
            className="w-full h-full object-cover"
            loading="eager"
            decoding="async"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0D1B2B]/90 via-[#0D1B2B]/30 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-6 md:p-8 text-white">
            <div className="container mx-auto max-w-6xl">
              <TypeBadge type={apt.type} t={t} />
              <h1 className="font-display text-3xl md:text-5xl font-semibold leading-[1.04] mt-4 mb-3">{tr(apt.title)}</h1>
              <p className="text-white/80 flex items-center gap-2 text-sm">
                <MapPin size={14} />
                {apt.location}
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="container mx-auto px-4 sm:px-6 max-w-6xl py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* ── Main content ── */}
          <div className="lg:col-span-2 space-y-8">

            {/* Thumbnail strip — remaining images (visible after hero) */}
            {apt.images.length > 1 && (
              <div className="grid grid-cols-4 gap-2">
                {apt.images.slice(1, 5).map((img, i) => (
                  <div key={i} className="overflow-hidden h-28 cursor-pointer group relative" onClick={() => openLightbox(i + 1)}>
                    <RentalImage src={img.url} alt={tr(img.alt)} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    {i === 3 && apt.images.length > 5 && (
                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                        <span className="text-white font-semibold text-sm">{tr('+{count} Fotos', { count: apt.images.length - 5 })}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Status badge — apartment only */}
            {apt.type === 'apartment' && (
              <div className="flex flex-wrap items-center gap-2">
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold ${
                  apt.status === 'available'
                    ? 'bg-gray-100 text-gray-700 border border-gray-200'
                    : 'bg-gray-100 text-gray-500 border border-gray-200'
                }`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${apt.status === 'available' ? 'bg-green-500 animate-pulse' : 'bg-gray-400'}`} />
                  {apt.status === 'available' ? t('vermietung.card.available') : t('vermietung.card.rented')}
                </span>
              </div>
            )}

            {/* Quick stats (apartment / long-stay only) */}
            {(apt.type === 'apartment') && apt.rooms && (
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-gray-50 p-4 text-center">
                  <Home size={20} className="mx-auto mb-2" style={{ color: 'var(--brand-color, #1F497D)' }} />
                  <p className="text-lg font-bold text-gray-900">{apt.rooms}</p>
                  <p className="text-xs text-gray-500">{t('vermietung.card.rooms')}</p>
                </div>
                <div className="bg-gray-50 p-4 text-center">
                  <Maximize2 size={20} className="mx-auto mb-2" style={{ color: 'var(--brand-color, #1F497D)' }} />
                  <p className="text-lg font-bold text-gray-900">{apt.size}</p>
                  <p className="text-xs text-gray-500">m²</p>
                </div>
                <div className="bg-gray-50 p-4 text-center">
                  <Calendar size={20} className="mx-auto mb-2" style={{ color: 'var(--brand-color, #1F497D)' }} />
                  <p className="text-sm font-bold text-gray-900 leading-tight">
                    {apt.availableFrom
                      ? new Date(apt.availableFrom).toLocaleDateString('de-CH', { month: 'short', year: 'numeric' })
                      : '—'}
                  </p>
                  <p className="text-xs text-gray-500">{t('vermietung.card.availableFrom')}</p>
                </div>
              </div>
            )}

            {/* Description */}
            {apt.description && (
              <div>
                <h2 className="font-display text-2xl font-semibold leading-tight text-[#121D2B] mb-3">
                  {t('vermietung.detail.description')}
                </h2>
                <p className="text-gray-600 leading-relaxed whitespace-pre-line">{tr(apt.description)}</p>
              </div>
            )}

            {/* Video */}
            <PropertyVideo videoUrl={apt.videoUrl} />

            {/* Virtual Tour */}
            <VirtualTour tourUrl={apt.tourUrl} />

            {/* Long Stay: pricing table (mobile – shown in sidebar on desktop) */}
            {apt.type === 'long-stay' && apt.longStayRooms && (
              <div className="lg:hidden">
                <h2 className="font-display text-2xl font-semibold leading-tight text-[#121D2B] mb-3">{t('vermietung.longStay.pricingTitle')}</h2>
                <div className="space-y-2">
                  {apt.longStayRooms.map((room, i) => (
                    <div key={i} className={`flex items-center justify-between px-4 py-3 text-sm bg-gray-50`}>
                      <span className="font-medium text-gray-800">
                        {tr(room.label)}
                        {room.size && <span className="text-gray-400 font-normal ml-1">{room.size} m²</span>}
                      </span>
                      <span className={`font-bold ${room.isAddon ? 'text-gray-500' : 'text-gray-700'}`}>
                        {room.isFrom && <span className="font-normal text-xs mr-1">{tr('ab')}</span>}
                        CHF {room.price}<span className="text-xs font-normal">{tr('/Mt.')}</span>
                      </span>
                    </div>
                  ))}
                </div>
                {apt.includes && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {apt.includes.map((inc) => (
                      <span key={inc} className="flex items-center gap-1 bg-gray-50 text-gray-600 text-xs px-2.5 py-1 border border-gray-200">
                        <CheckCircle2 size={10} />
                        {tr(inc)}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Features */}
            {apt.features && apt.features.length > 0 && (
              <div>
                <h2 className="font-display text-2xl font-semibold leading-tight text-[#121D2B] mb-3">
                  {t('vermietung.detail.features')}
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {apt.features.map((f) => (
                    <div key={f} className="flex items-center gap-2 text-sm text-gray-700 bg-gray-50 px-3 py-2.5">
                      <CheckCircle2 size={14} className="flex-shrink-0" style={{ color: 'var(--brand-color, #1F497D)' }} />
                      {tr(f)}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Testimonials */}
            <PropertyTestimonials propertyTitle={apt.title} />

            {/* Availability calendar (main content — shown for all types when icalUrl set) */}
            {apt.icalUrl && (
              <div>
                <h2 className="font-display text-2xl font-semibold leading-tight text-[#121D2B] mb-3">{tr('Verfügbarkeit')}</h2>
                <AvailabilityCalendar
                  icalUrls={[apt.icalUrl, apt.icalUrl2, apt.icalUrl3].filter(Boolean)}
                />
              </div>
            )}

            {/* Location map */}
            {apt.lat && apt.lng && (
              <div>
                <h2 className="font-display text-2xl font-semibold leading-tight text-[#121D2B] mb-2">{tr('Lage & Standort')}</h2>
                <p className="flex items-center gap-1.5 text-sm text-gray-500 mb-3">
                  <MapPin size={13} />
                  {apt.location}
                </p>
                {/* Street address known → building level; otherwise only the village */}
                <LocationMap lat={apt.lat} lng={apt.lng} label={tr(apt.title)} zoom={/strasse|weg|platz|gasse/i.test(apt.location || '') ? 16 : 13} height={320} />
                {!/strasse|weg|platz|gasse/i.test(apt.location || '') && (
                  <p className="mt-2 text-sm text-gray-600">{tr('Ungefähre Lage. Die genaue Adresse erhalten Sie mit der Bestätigung.')}</p>
                )}
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(apt.location)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sm hover:underline mt-2"
                  style={{ color: 'var(--brand-color, #1F497D)' }}
                >
                  <MapPin size={13} />
                  {tr('Route in Google Maps öffnen')}
                </a>
              </div>
            )}

            {/* Apartment: inline multi-step form */}
            {apt.type === 'apartment' && apt.status === 'available' && (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-display text-2xl font-semibold leading-tight text-[#121D2B]">
                    {t('vermietung.mietanfrage.title')}
                  </h2>
                  <button
                    onClick={() => setShowForm(!showForm)}
                    className="text-sm hover:underline"
                    style={{ color: 'var(--brand-color, #1F497D)' }}
                  >
                    {tr(showForm ? 'Formular ausblenden' : 'Formular öffnen')}
                  </button>
                </div>
                {showForm && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    transition={{ duration: 0.3 }}
                  >
                    <MietanfrageForm
                      preselectedSlug={apt.slug}
                      onSuccess={() => setShowForm(false)}
                    />
                  </motion.div>
                )}
                {!showForm && (
                  <button
                    onClick={() => setShowForm(true)}
                    className="w-full flex items-center justify-center gap-2 text-white font-semibold py-4 px-4 transition-colors"
                    style={{ backgroundColor: 'var(--brand-color, #1F497D)' }}
                    onMouseOver={e => e.currentTarget.style.setProperty('background-color', 'var(--brand-color-dark, #173963)')}
                    onMouseOut={e => e.currentTarget.style.setProperty('background-color', 'var(--brand-color, #1F497D)')}
                  >
                    <Mail size={18} />
                    {t('vermietung.card.requestInquiry')}
                  </button>
                )}
              </div>
            )}

            {/* Downloadable documents */}
            <PropertyDocuments propertyId={apt.id ?? apt.slug} />

            {/* Casa Reto: holiday home highlights */}
            {apt.holidayHome && (
              <div className="grid sm:grid-cols-3 gap-4">
                <div className="bg-gray-50 p-5 text-center border border-gray-100">
                  <Sun size={24} className="mx-auto mb-2" style={{ color: 'var(--brand-color, #1F497D)' }} />
                  <p className="font-semibold text-gray-800 text-sm">Lago Maggiore</p>
                  <p className="text-xs text-gray-500 mt-1">Gordemo, Tessin</p>
                </div>
                <div className="bg-gray-50 p-5 text-center border border-gray-100">
                  <Wifi size={24} className="mx-auto mb-2" style={{ color: 'var(--brand-color, #1F497D)' }} />
                  <p className="font-semibold text-gray-800 text-sm">{tr('Vollmöbliert')}</p>
                  <p className="text-xs text-gray-500 mt-1">{tr('Alles vorhanden')}</p>
                </div>
                <div className="bg-gray-50 p-5 text-center border border-gray-100">
                  <MapPin size={24} className="mx-auto mb-2" style={{ color: 'var(--brand-color, #1F497D)' }} />
                  <p className="font-semibold text-gray-800 text-sm">{tr('Familien')}</p>
                  <p className="text-xs text-gray-500 mt-1">{tr('Ideal für Gruppen')}</p>
                </div>
              </div>
            )}

            {/* Vorher / Nachher Slider */}
            {apt.beforeImage && apt.afterImage && (
              <div>
                <h2 className="font-display text-2xl font-semibold leading-tight text-[#121D2B] mb-3">{tr('Vorher / Nachher')}</h2>
                <BeforeAfterSlider
                  beforeImage={apt.beforeImage}
                  afterImage={apt.afterImage}
                />
              </div>
            )}

            {/* Terminbuchung (collapsed, the inquiry form below is the main path) */}
            <details className="group border border-gray-200 bg-white">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 [&::-webkit-details-marker]:hidden">
                <span>
                  <span className="block font-display text-xl font-semibold text-[#121D2B]">{tr('Besichtigung vereinbaren')}</span>
                  <span className="block text-sm text-gray-600 mt-0.5">{tr('Wunschtermin für eine Besichtigung oder ein Gespräch vorschlagen')}</span>
                </span>
                <ChevronDown size={20} className="shrink-0 text-gray-500 transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div className="border-t border-gray-200 p-5">
                <TerminbuchungForm
                  propertyId={apt.id ?? apt.slug}
                  propertyName={apt.title}
                />
              </div>
            </details>

            {/* Direct contact + inquiry form (long-stay & ferienhaus/project) */}
            {(apt.type === 'long-stay' || apt.type === 'project') && (
              <div id="anfrage" className="scroll-mt-24 border-t border-gray-100 pt-8">
                <div className="grid lg:grid-cols-2 gap-10 items-start">
                  <div>
                    <h2 className="display-heading text-2xl md:text-3xl mb-3">{tr('Direkt anfragen')}</h2>
                    <p className="text-gray-500 text-sm mb-6 leading-relaxed">
                      {tr(apt.type === 'long-stay'
                        ? 'Interesse an einer Unterkunft? Füllen Sie das Formular aus, wir melden uns innerhalb von 24 Stunden.'
                        : 'Fragen oder Buchungswunsch? Wir melden uns innerhalb von 24 Stunden.')}
                    </p>
                    <div className="space-y-3">
                      {[
                        { href: `tel:${(apt.contact?.phone ?? '+41319518554').replace(/\s/g, '')}`, icon: Phone, label: tr('Telefon'), value: apt.contact?.phone ?? '+41 31 951 85 54' },
                        { href: `mailto:${apt.contact?.email ?? 'office@reto-amonn.ch'}`, icon: Mail, label: tr('E-Mail'), value: apt.contact?.email ?? 'office@reto-amonn.ch' },
                      ].map(({ href, icon: Icon, label, value }) => (
                        <a key={label} href={href}
                          className="flex items-center gap-4 bg-gray-50 border border-gray-100 p-4 hover:bg-gray-100 transition-colors">
                          <Icon className="shrink-0" style={{ color: 'var(--brand-color, #1F497D)' }} size={20} />
                          <div>
                            <div className="text-sm text-gray-600">{label}</div>
                            <div className="text-sm font-medium text-gray-900">{value}</div>
                          </div>
                        </a>
                      ))}
                    </div>
                  </div>
                  <div className="bg-white border border-gray-100 p-6">
                    <PropertyAnfrageForm
                      propertyName={apt.title}
                      contactEmail={apt.contact?.email ?? 'office@reto-amonn.ch'}
                      showDate={apt.type === 'long-stay'}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Recently viewed */}
            <RecentlyViewedSection currentId={apt.id ?? apt.slug} />
          </div>

          {/* ── Sidebar ── */}
          <div className="order-first lg:order-none lg:col-span-1 space-y-4">
            {apt.type === 'hotel'      && <HotelSidebar apt={apt} t={t} tr={tr} />}
            {apt.type === 'long-stay'  && <LongStaySidebar apt={apt} t={t} tr={tr} />}
            {apt.type === 'project'    && <ProjectSidebar apt={apt} t={t} tr={tr} icalUrl={apt.icalUrl} />}
            {apt.type === 'apartment'  && (
              <ApartmentSidebar apt={apt} t={t} tr={tr} showForm={showForm} setShowForm={setShowForm} />
            )}
          </div>

        </div>
      </div>

      {/* ── Sticky mobile CTA ── */}
      <div className="fixed bottom-0 inset-x-0 z-40 lg:hidden bg-white border-t border-gray-100 shadow-lg px-4 py-3 safe-area-bottom">
        {apt.type === 'hotel' ? (
          <div className="flex gap-2">
            <a
              href={apt.directBookingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center gap-2 text-white font-semibold py-3 text-sm"
              style={{ backgroundColor: 'var(--brand-color, #1F497D)' }}
            >
              <ExternalLink size={15} />
              {t('vermietung.hotel.bookDirectly')}
            </a>
            <a
              href={`tel:${settingsPhone.replace(/\D/g, '')}`}
              className="flex items-center justify-center gap-2 border border-gray-200 text-gray-700 py-3 px-4 text-sm"
            >
              <Phone size={16} />
            </a>
          </div>
        ) : apt.type === 'project' ? (
          <a
            href={`mailto:${apt.contact.email}?subject=Anfrage Casa Reto`}
            className="w-full flex items-center justify-center gap-2 text-white font-semibold py-3 text-sm"
            style={{ backgroundColor: 'var(--brand-color, #1F497D)' }}
          >
            <Mail size={16} />
            {tr('Aufenthalt anfragen')}
          </a>
        ) : apt.type === 'long-stay' ? (
          <a
            href="#anfrage"
            className="w-full flex items-center justify-center gap-2 text-white font-semibold py-3 text-sm"
            style={{ backgroundColor: 'var(--brand-color, #1F497D)' }}
          >
            <Mail size={16} />
            {t('vermietung.longStay.requestTitle')}
          </a>
        ) : (
          <div className="flex gap-2">
            <button
              onClick={() => { setShowForm(true); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
              className="flex-1 flex items-center justify-center gap-2 text-white font-semibold py-3 text-sm"
              style={{ backgroundColor: 'var(--brand-color, #1F497D)' }}
            >
              <Mail size={15} />
              {t('vermietung.card.requestInquiry')}
            </button>
            <a
              href={`tel:${settingsPhone.replace(/\D/g, '')}`}
              className="flex items-center justify-center gap-2 border border-gray-200 text-gray-700 py-3 px-4 text-sm"
            >
              <Phone size={16} />
            </a>
          </div>
        )}
      </div>

      {/* Bottom padding for mobile sticky bar */}
      <div className="h-20 lg:hidden" />
    </>
  );
};

export default ApartmentDetailPage;
