import React from 'react';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Check, X, RotateCcw, GitCompare } from 'lucide-react';
import { useComparison } from '@/context/ComparisonContext';
import PageHero from '@/components/PageHero';
import { getPropertyById, getNormalizedVisibleProperties } from '@/data/propertiesStore';
import { useTranslation, msg } from '@/i18n';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getPropertyData(id) {
  // Try propertiesStore first
  const raw = getPropertyById(id);
  if (raw) return raw;
  // Fallback: normalised list
  const norm = getNormalizedVisibleProperties().find((p) => p.id === id);
  return norm || null;
}

function getImageSrc(prop) {
  if (!prop) return null;
  const imgs = prop.images || [];
  if (!imgs.length) return null;
  const first = imgs[0];
  if (typeof first === 'string') return first;
  return first.url || null;
}

function formatPrice(prop, tr) {
  if (!prop) return '—';
  const price = prop.priceFrom || prop.price;
  if (!price) return tr('Auf Anfrage');
  const period = tr(prop.pricePeriod || 'Mt.');
  return `CHF ${price.toLocaleString('de-CH')} / ${period}`;
}

function getStatus(prop) {
  return prop?.status || '—';
}

// Status and type values from the admin area are shown as they are; marked here for translation
const SHOWN_VALUES = [msg('verfügbar'), msg('nicht-verfügbar'), msg('frei'), msg('reserviert'), msg('vermietet'), msg('ferienhaus')];
const shownValue = (value, tr) => (SHOWN_VALUES.includes(value) ? tr(value) : value);

function getFeatures(prop) {
  return Array.isArray(prop?.features) ? prop.features : [];
}

// Collect all unique features across all selected properties
function collectAllFeatures(properties) {
  const set = new Set();
  properties.forEach((p) => getFeatures(p).forEach((f) => set.add(f)));
  return Array.from(set);
}

// ─── Table Row helpers ────────────────────────────────────────────────────────

const ROW_LABEL_CLASS = 'text-sm font-semibold text-gray-700 py-4 pr-4 pl-3 whitespace-nowrap w-36';
const CELL_CLASS = 'text-sm text-gray-700 py-4 px-3 text-center';

function FeatureCell({ hasFeature }) {
  return (
    <td className={CELL_CLASS}>
      {hasFeature ? (
        <div className="flex justify-center">
          <div className="w-6 h-6 surface-warm flex items-center justify-center">
            <Check size={12} style={{ color: 'var(--brand-color, #1F497D)' }} />
          </div>
        </div>
      ) : (
        <div className="flex justify-center">
          <div className="w-6 h-6 bg-gray-50 flex items-center justify-center">
            <X size={12} className="text-gray-400" />
          </div>
        </div>
      )}
    </td>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const VergleichPage = () => {
  const { tr } = useTranslation();
  const { compared, clearComparison } = useComparison();

  const properties = compared.map(getPropertyData);
  const allFeatures = collectAllFeatures(properties.filter(Boolean));

  const colCount = properties.length;

  return (
    <>
      <Helmet>
        <title>{`${tr('Objektvergleich')} | Hans Amonn AG`}</title>
        <meta name="description" content={tr('Vergleichen Sie unsere Mietobjekte direkt nebeneinander.')} />
      </Helmet>

      {/* Hero */}
      <PageHero
        title={tr('Objektvergleich')}
        back={{ to: '/immobilien/vermietung', label: tr('Zurück zu Vermietung') }}
        size="sm"
      >
        {compared.length > 0 && (
          <button
            onClick={clearComparison}
            className="inline-flex items-center gap-2 bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 px-6 py-3 text-sm font-semibold transition-colors"
          >
            <RotateCcw size={14} />
            {tr('Zurücksetzen')}
          </button>
        )}
      </PageHero>

      <section className="container mx-auto px-4 sm:px-6 py-16 md:py-20">
        {/* Not enough items */}
        {compared.length < 2 ? (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-lg mx-auto text-center py-12 md:py-16"
          >
            <div className="w-16 h-16 surface-warm flex items-center justify-center mx-auto mb-6">
              <GitCompare size={28} style={{ color: 'var(--brand-color, #1F497D)' }} />
            </div>
            <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#121D2B] leading-tight mb-4">
              {tr('Bitte wählen Sie mindestens 2 Objekte zum Vergleichen aus')}
            </h2>
            <p className="text-gray-600 mb-8 leading-relaxed">
              {tr('Gehen Sie zurück zur Übersicht und klicken Sie bei den gewünschten Objekten auf «Vergleichen».')}
            </p>
            <Link
              to="/immobilien/vermietung"
              className="inline-flex items-center gap-2 text-white font-semibold px-6 py-3 transition-colors text-sm"
              style={{ backgroundColor: 'var(--brand-color, #1F497D)' }}
              onMouseOver={e => e.currentTarget.style.setProperty('background-color', 'var(--brand-color-dark, #173963)')}
              onMouseOut={e => e.currentTarget.style.setProperty('background-color', 'var(--brand-color, #1F497D)')}
            >
              <ArrowLeft size={14} />
              {tr('Zur Übersicht')}
            </Link>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="overflow-x-auto"
          >
            <table className="w-full border-collapse min-w-[480px]">
              <thead>
                <tr>
                  {/* Label column spacer */}
                  <th className="w-36" />
                  {properties.map((prop, i) => {
                    if (!prop) return <th key={i} className="px-3 pb-4" />;
                    const imgSrc = getImageSrc(prop);
                    return (
                      <th
                        key={prop.id}
                        className="px-3 pb-4 text-center align-bottom"
                        style={{ width: `${100 / colCount}%` }}
                      >
                        <div className="flex flex-col items-center gap-3">
                          {imgSrc ? (
                            <img
                              src={imgSrc}
                              alt={tr(prop.name || prop.title)}
                              className="w-full max-w-[200px] aspect-[4/3] object-cover"
                              loading="lazy"
                              decoding="async"
                            />
                          ) : (
                            <div className="w-full max-w-[200px] aspect-[4/3] surface-warm flex items-center justify-center">
                              <span className="text-gray-500 text-xs">{tr('Kein Bild')}</span>
                            </div>
                          )}
                          <span className="font-display text-lg font-semibold text-[#121D2B] text-center leading-tight">
                            {tr(prop.name || prop.title)}
                          </span>
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100 border-t border-gray-200">
                {/* Typ */}
                <tr className="surface-warm">
                  <td className={ROW_LABEL_CLASS}>{tr('Typ')}</td>
                  {properties.map((prop, i) => (
                    <td key={i} className={CELL_CLASS}>
                      {shownValue(prop?.type || '—', tr)}
                    </td>
                  ))}
                </tr>

                {/* Standort */}
                <tr>
                  <td className={ROW_LABEL_CLASS}>{tr('Standort')}</td>
                  {properties.map((prop, i) => (
                    <td key={i} className={CELL_CLASS}>
                      {prop?.location || prop?.address || '—'}
                    </td>
                  ))}
                </tr>

                {/* Preis */}
                <tr className="surface-warm">
                  <td className={ROW_LABEL_CLASS}>{tr('Preis')}</td>
                  {properties.map((prop, i) => (
                    <td key={i} className={`${CELL_CLASS} font-semibold text-gray-800`}>
                      {formatPrice(prop, tr)}
                    </td>
                  ))}
                </tr>

                {/* Zimmer / Grösse */}
                <tr>
                  <td className={ROW_LABEL_CLASS}>{tr('Grösse')}</td>
                  {properties.map((prop, i) => (
                    <td key={i} className={CELL_CLASS}>
                      {prop?.size ? `${prop.size} m²` : '—'}
                    </td>
                  ))}
                </tr>

                {/* Verfügbarkeit */}
                <tr className="surface-warm">
                  <td className={ROW_LABEL_CLASS}>{tr('Verfügbarkeit')}</td>
                  {properties.map((prop, i) => {
                    const status = getStatus(prop);
                    const isAvail = status === 'verfügbar';
                    return (
                      <td key={i} className={CELL_CLASS}>
                        <span
                          className={`inline-block px-2.5 py-1 text-xs font-semibold ${
                            isAvail
                              ? 'bg-white border border-gray-200 text-gray-700'
                              : 'bg-white border border-gray-100 text-gray-500'
                          }`}
                        >
                          {shownValue(status, tr)}
                        </span>
                      </td>
                    );
                  })}
                </tr>

                {/* Feature rows */}
                {allFeatures.length > 0 && (
                  <tr>
                    <td
                      colSpan={colCount + 1}
                      className="pt-10 pb-3 pl-3 eyebrow"
                    >
                      {tr('Ausstattung')}
                    </td>
                  </tr>
                )}

                {allFeatures.map((feature, fi) => (
                  <tr key={feature} className={fi % 2 === 0 ? 'surface-warm' : ''}>
                    <td className={ROW_LABEL_CLASS}>{tr(feature)}</td>
                    {properties.map((prop, i) => (
                      <FeatureCell
                        key={i}
                        hasFeature={getFeatures(prop).includes(feature)}
                      />
                    ))}
                  </tr>
                ))}

                {/* CTA row */}
                <tr>
                  <td className="py-6" />
                  {properties.map((prop, i) => {
                    if (!prop) return <td key={i} />;
                    const link = prop.link || `/immobilien/${prop.id}`;
                    return (
                      <td key={i} className="py-6 px-3 text-center">
                        <Link
                          to={link}
                          className="inline-flex items-center gap-1.5 text-white font-semibold px-6 py-3 transition-colors text-sm"
                          style={{ backgroundColor: 'var(--brand-color, #1F497D)' }}
                          onMouseOver={e => e.currentTarget.style.setProperty('background-color', 'var(--brand-color-dark, #173963)')}
                          onMouseOut={e => e.currentTarget.style.setProperty('background-color', 'var(--brand-color, #1F497D)')}
                        >
                          {tr('Details')}
                        </Link>
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </motion.div>
        )}
      </section>
    </>
  );
};

export default VergleichPage;
