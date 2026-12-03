import React from 'react';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Heart, Home, MapPin, ArrowRight,
  Coffee, Building2, Sun, Trash2,
} from 'lucide-react';
import { useTranslation } from '@/i18n';
import { useFavorites } from '@/context/FavoritesContext';
import { getNormalizedVisibleProperties } from '@/data/propertiesStore';
import FavoriteButton from '@/components/FavoriteButton';
import OccupancyBadge from '@/components/OccupancyBadge';
import PageHero from '@/components/PageHero';

// ─── Type config ──────────────────────────────────────────────────────────────

const TYPE_CFG = {
  apartment:   { badge: 'bg-white/95 text-gray-700 border-transparent', icon: Home },
  'long-stay': { badge: 'bg-white/95 text-gray-700 border-transparent', icon: Coffee },
  hotel:       { badge: 'bg-white/95 text-gray-700 border-transparent', icon: Building2 },
  project:     { badge: 'bg-white/95 text-gray-700 border-transparent', icon: Sun },
};

const TypeBadge = ({ type, t }) => {
  const cfg = TYPE_CFG[type] || TYPE_CFG.apartment;
  const Icon = cfg.icon;
  const labels = {
    apartment:   t('vermietung.types.apartment'),
    'long-stay': t('vermietung.types.longStay'),
    hotel:       t('vermietung.types.hotel'),
    project:     t('vermietung.types.project'),
  };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider border ${cfg.badge}`}>
      <Icon size={11} />
      {labels[type] || type}
    </span>
  );
};

// ─── Image with fallback ──────────────────────────────────────────────────────

const RentalImage = ({ src, alt, className }) => {
  const [errored, setErrored] = React.useState(false);
  return errored ? (
    <div className={`${className} surface-warm flex items-center justify-center`}>
      <Home size={32} className="text-gray-300" />
    </div>
  ) : (
    <img
      src={src}
      alt={alt}
      className={className}
      loading="lazy"
      decoding="async"
      onError={() => setErrored(true)}
    />
  );
};

// ─── Detail URL mapping ───────────────────────────────────────────────────────

const getDetailUrl = (item) =>
  item.link || `/immobilien/${item.id || item.slug}`;

// ─── Favorite Card ────────────────────────────────────────────────────────────

const FavoriteCard = ({ item, index, t, tr }) => {
  const image = (item.images && item.images[0]) || { url: '', alt: item.title };
  const isHotel    = item.type === 'hotel';
  const isProject  = item.type === 'project';
  const isLongStay = item.type === 'long-stay';

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.5, delay: index * 0.06 }}
      className="group bg-white overflow-hidden border border-gray-100 flex flex-col transition-colors duration-300 hover:border-gray-300"
    >
      {/* Image */}
      <Link to={getDetailUrl(item)} className={`relative overflow-hidden block bg-gray-100 ${isProject ? 'h-60' : 'h-56'}`}>
        <RentalImage
          src={image.url}
          alt={tr(image.alt)}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0D1B2B]/50 via-transparent to-transparent pointer-events-none" />

        {/* Top-left type badge */}
        <div className="absolute top-3 left-3">
          <TypeBadge type={item.type} t={t} />
        </div>

        {/* Top-right favorite button */}
        <div className="absolute top-3 right-3">
          <FavoriteButton propertyId={item.id} size="md" />
        </div>

        {/* Price chip */}
        <div className="absolute bottom-3 right-3">
          <div className="bg-white/95 backdrop-blur-sm px-3 py-1.5">
            {item.price ? (
              <span className="font-semibold text-sm text-[#121D2B]">
                CHF {item.price.toLocaleString('de-CH')}
                <span className="text-gray-400 font-normal text-xs">
                  {isHotel ? t('vermietung.card.nightPrice') : `${t('vermietung.longStay.from')}${t('common.perMonth')}`}
                </span>
              </span>
            ) : (
              <span className="text-gray-600 font-semibold text-xs">
                {t('vermietung.project.onRequest')}
              </span>
            )}
          </div>
        </div>
      </Link>

      {/* Content */}
      <div className="p-6 flex flex-col flex-1">
        <div className="flex items-start justify-between gap-3 mb-1">
          <Link to={getDetailUrl(item)} className="hover:text-[#1F497D] transition-colors">
            <h3 className="font-display text-xl font-semibold text-[#121D2B] leading-tight">{tr(item.title)}</h3>
          </Link>
          <OccupancyBadge status={item.occupancy || 'frei'} />
        </div>
        <p className="text-sm text-gray-600 mb-3 leading-relaxed">{tr(item.subtitle)}</p>

        <div className="flex items-center gap-1.5 text-sm font-semibold text-gray-700 mb-6">
          <MapPin size={11} className="flex-shrink-0" />
          <span>{item.location}</span>
        </div>

        {/* CTA */}
        <div className="mt-auto">
          <Link
            to={getDetailUrl(item)}
            className="w-full flex items-center justify-center gap-2 font-semibold py-3 px-6 transition-colors text-sm text-white"
            style={{ backgroundColor: 'var(--brand-color, #1F497D)' }}
            onMouseOver={e => e.currentTarget.style.setProperty('background-color', 'var(--brand-color-dark, #173963)')}
            onMouseOut={e => e.currentTarget.style.setProperty('background-color', 'var(--brand-color, #1F497D)')}
          >
            {tr('Details ansehen')}
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </motion.div>
  );
};

// ─── Empty State ──────────────────────────────────────────────────────────────

const EmptyState = ({ tr }) => (
  <motion.div
    initial={{ opacity: 0, y: 24 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.6 }}
    className="text-center py-12 md:py-16 px-4"
  >
    <div className="w-20 h-20 surface-warm flex items-center justify-center mx-auto mb-6">
      <Heart size={32} style={{ color: 'var(--brand-color, #1F497D)' }} />
    </div>
    <h2 className="font-display text-3xl md:text-4xl font-semibold text-[#121D2B] leading-tight mb-4">
      {tr('Noch keine Favoriten gespeichert')}
    </h2>
    <p className="text-gray-600 leading-relaxed mb-8 max-w-md mx-auto">
      {tr('Klicken Sie auf das Herz-Symbol bei einer Immobilie, um sie hier zu speichern.')}
    </p>
    <Link
      to="/immobilien"
      className="inline-flex items-center gap-2 text-white font-semibold px-6 py-3 transition-colors text-sm"
      style={{ backgroundColor: 'var(--brand-color, #1F497D)' }}
      onMouseOver={e => e.currentTarget.style.setProperty('background-color', 'var(--brand-color-dark, #173963)')}
      onMouseOut={e => e.currentTarget.style.setProperty('background-color', 'var(--brand-color, #1F497D)')}
    >
      {tr('Alle Immobilien ansehen')}
      <ArrowRight size={15} />
    </Link>
  </motion.div>
);

// ─── Page ─────────────────────────────────────────────────────────────────────

const FavoritenPage = () => {
  const { t, tr } = useTranslation();
  const { favorites, clearFavorites } = useFavorites();

  const allItems = getNormalizedVisibleProperties();
  const favoritedItems = allItems.filter((item) => favorites.includes(item.id));

  return (
    <>
      <Helmet>
        <title>{`${tr('Meine Favoriten')} – Hans Amonn AG`}</title>
        <meta name="description" content={tr('Ihre gespeicherten Favoriten bei Hans Amonn AG Immobilien.')} />
      </Helmet>

      <PageHero
        eyebrow={tr('Immobilien')}
        title={tr('Meine Favoriten')}
        subtitle={
          favoritedItems.length === 0
            ? tr('Keine gespeicherten Objekte')
            : favoritedItems.length === 1
            ? tr('{count} gespeichertes Objekt', { count: favoritedItems.length })
            : tr('{count} gespeicherte Objekte', { count: favoritedItems.length })
        }
        size="sm"
      >
        {favoritedItems.length > 0 && (
          <button
            onClick={clearFavorites}
            className="flex items-center gap-2 bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 px-6 py-3 text-sm font-semibold transition-colors"
          >
            <Trash2 size={14} />
            {tr('Alle entfernen')}
          </button>
        )}
      </PageHero>

      <div className="bg-white">
        {/* Content */}
        <div className="container mx-auto px-4 sm:px-6 py-16 md:py-20 min-h-[40vh]">
          {favoritedItems.length === 0 ? (
            <EmptyState tr={tr} />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
              {favoritedItems.map((item, index) => (
                <FavoriteCard key={item.id} item={item} index={index} t={t} tr={tr} />
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default FavoritenPage;
