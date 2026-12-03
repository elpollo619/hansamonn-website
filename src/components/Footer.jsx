import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MapPin, Phone, Mail, Facebook, Instagram, Linkedin, ArrowRight, CalendarDays, Clock, Send } from 'lucide-react';
import { useTranslation, msg } from '@/i18n';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import { openCookieSettings } from '@/lib/consent';
import AmonnLogo from '@/components/AmonnLogo';
import { getSetting } from '@/data/settingsStore';
import { OFFICE_HOURS_SHORT, PHONE_HOURS_SHORT } from '@/data/officeHours';

// Pages that already end in their own contact block skip the footer CTA band
const NO_CTA = ['/', '/kontakt', '/termin', '/immobilien', '/immobilien/vermietung', '/immobilien/long-stay', '/immobilien/short-stay', '/immobilien/anfrage', '/ns-hotel', '/team', '/faq'];

// Rental and property pages get a CTA about offers instead of building projects
const PROPERTY_PATHS = ['/immobilien', '/long-stay', '/ns-hotel', '/casa-reto', '/karte', '/vergleich', '/favoriten', '/hyporechner', '/preisrechner'];
const CTA = {
  project: {
    title: msg('Haben Sie ein Projekt?'), sub: msg('Sprechen wir darüber.'),
    secondary: { to: '/termin', label: msg('Termin buchen'), icon: CalendarDays },
  },
  property: {
    title: msg('Fragen zu unseren Angeboten?'), sub: msg('Wir beraten Sie gern.'),
    secondary: { to: '/immobilien/anfrage', label: msg('Mietanfrage stellen'), icon: Send },
  },
};

const Footer = () => {
  const { pathname } = useLocation();
  const showCta = !NO_CTA.includes(pathname);
  const cta = PROPERTY_PATHS.some((p) => pathname === p || pathname.startsWith(p + '/')) ? CTA.property : CTA.project;
  const SecondaryIcon = cta.secondary.icon;
  const { t, tr } = useTranslation();
  const year    = new Date().getFullYear();
  const phone   = getSetting('phone');
  const email   = getSetting('email');
  const address = getSetting('address');

  const cols = [
    {
      heading: msg('Immobilien'),
      links: [
        { to: '/immobilien/vermietung', label: msg('Vermietung') },
        { to: '/immobilien/long-stay',  label: 'Long Stay' },
        { to: '/immobilien/short-stay', label: 'Short Stay' },
        { to: '/immobilien/apartments', label: msg('Apartments') },
        { to: '/immobilien/verkauf',    label: msg('Verkauf') },
        { to: '/immobilien/anfrage',    label: msg('Mietanfrage') },
      ],
    },
    {
      heading: msg('Architektur'),
      links: [
        { to: '/architektur',                   label: msg('Übersicht') },
        { to: '/leistungen/planung-entwurf',    label: msg('Planung & Entwurf') },
        { to: '/leistungen/neubauten',          label: msg('Neubauten') },
        { to: '/leistungen/sanierungen-umbauten', label: msg('Sanierungen') },
        { to: '/leistungen/projektbegleitung',  label: msg('Projektbegleitung') },
        { to: '/projekte',                      label: msg('Projekte') },
      ],
    },
    {
      heading: msg('Über uns'),
      links: [
        { to: '/uber-uns',   label: msg('Über uns') },
        { to: '/team',       label: msg('Team') },
        { to: '/kontakt',    label: msg('Kontakt') },
        { to: '/neuigkeiten', label: msg('Neuigkeiten') },
        { to: '/faq',        label: 'FAQ' },
      ],
    },
  ];

  return (
    <footer className="relative overflow-hidden bg-[#0D1B2B] text-white">
      {/* ── CTA band ── */}
      {showCta && (
      <div className="container mx-auto px-6 pt-20 pb-14 border-b border-white/10">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <h2 className="font-display font-semibold leading-tight tracking-tight text-2xl md:text-3xl">
              {tr(cta.title)}<br />
              <span className="text-white/60">{tr(cta.sub)}</span>
            </h2>
          </motion.div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/kontakt"
              className="inline-flex items-center gap-2 bg-white text-gray-900 px-6 py-3.5 text-sm font-semibold hover:bg-gray-100 transition-colors"
            >
              {tr('Kontakt aufnehmen')} <ArrowRight size={16} />
            </Link>
            <Link
              to={cta.secondary.to}
              className="inline-flex items-center gap-2 border border-white/30 px-6 py-3.5 text-sm font-semibold text-white hover:bg-white/10 transition-colors"
            >
              <SecondaryIcon size={16} /> {tr(cta.secondary.label)}
            </Link>
          </div>
        </div>
      </div>
      )}

      {/* ── Columns ── */}
      <div className="container mx-auto px-6 py-14">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-x-8 gap-y-10">

          {/* Brand column */}
          <div className="col-span-2 md:col-span-3 lg:col-span-2">
            <Link to="/" className="block mb-5">
              <AmonnLogo variant="main" size="md" color="#fff" lightColor="rgba(255,255,255,0.8)" />
            </Link>
            <p className="text-white/55 text-sm leading-relaxed mb-6 max-w-xs">
              {t('footer.tagline') || tr('Ihr Partner für Architektur und Immobilien in der Region Bern, seit über 55 Jahren.')}
            </p>
            <div className="space-y-2.5 mb-6">
              <div className="flex items-start gap-2.5">
                <MapPin size={14} className="text-white/40 mt-0.5 flex-shrink-0" />
                <p className="text-white/55 text-sm">{address}</p>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone size={14} className="text-white/40 flex-shrink-0" />
                <a href={`tel:${phone.replace(/\D/g, '')}`} className="text-white/55 hover:text-white text-sm transition-colors">
                  {phone}
                </a>
              </div>
              <div className="flex items-start gap-2.5">
                <Clock size={14} className="text-white/40 mt-0.5 flex-shrink-0" />
                <p className="text-white/55 text-sm leading-relaxed">{tr(PHONE_HOURS_SHORT)}<br />{tr(OFFICE_HOURS_SHORT)}</p>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail size={14} className="text-white/40 flex-shrink-0" />
                <a href={`mailto:${email}`} className="text-white/55 hover:text-white text-sm transition-colors">
                  {email}
                </a>
              </div>
            </div>
            <div className="flex items-center gap-3 mb-6">
              <a href="https://www.facebook.com/people/Hans-Amonn-AG/100084327557360/" target="_blank" rel="noopener noreferrer"
                className="w-9 h-9 border border-white/20 flex items-center justify-center hover:border-white/60 hover:bg-white/10 transition-colors" aria-label="Facebook">
                <Facebook size={15} />
              </a>
              <a href="https://www.instagram.com/amonnarchitektur/?hl=de" target="_blank" rel="noopener noreferrer"
                className="w-9 h-9 border border-white/20 flex items-center justify-center hover:border-white/60 hover:bg-white/10 transition-colors" aria-label="Instagram">
                <Instagram size={15} />
              </a>
              <a href="https://www.linkedin.com/in/hans-amonn-689b7938b" target="_blank" rel="noopener noreferrer"
                className="w-9 h-9 border border-white/20 flex items-center justify-center hover:border-white/60 hover:bg-white/10 transition-colors" aria-label="LinkedIn">
                <Linkedin size={15} />
              </a>
            </div>
            <LanguageSwitcher variant="dark" />
          </div>

          {/* Link columns */}
          {cols.map((col) => (
            <div key={col.heading}>
              <p className="text-[11px] font-semibold tracking-hairline text-white/60 uppercase mb-4">
                {tr(col.heading)}
              </p>
              <ul className="space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.to}>
                    <Link to={l.to} className="text-white/60 hover:text-white text-sm transition-colors">
                      {tr(l.label)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* ── Bottom bar ── */}
      <div className="container mx-auto px-6">
        <div className="border-t border-white/10 py-6 flex flex-col md:flex-row justify-between items-center gap-3">
          <p className="text-white/60 text-xs">
            © {year} Hans Amonn AG · Blümlisalpstrasse 4, 3074 Muri bei Bern · UID CHE-106.957.227
          </p>
          <div className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs">
            <Link to="/impressum" className="text-white/60 hover:text-white/70 transition-colors">{tr('Impressum')}</Link>
            <Link to="/datenschutz" className="text-white/60 hover:text-white/70 transition-colors">{tr('Datenschutz')}</Link>
            <Link to="/agb" className="text-white/60 hover:text-white/70 transition-colors">{tr('AGB')}</Link>
            <Link to="/stornierung" className="text-white/60 hover:text-white/70 transition-colors">{tr('Stornierung')}</Link>
            <Link to="/cookies" className="text-white/60 hover:text-white/70 transition-colors">{tr('Cookies')}</Link>
            <button type="button" onClick={openCookieSettings} className="text-white/60 hover:text-white/70 transition-colors">{tr('Cookie-Einstellungen')}</button>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
