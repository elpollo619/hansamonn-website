import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { servicesData } from '@/components/servicesData';
import PageHero from '@/components/PageHero';
import { useTranslation } from '@/i18n';

const archServices = servicesData.filter((s) => s.category === 'architektur');
const immServices  = servicesData.filter((s) => s.category === 'immobilien');

/* ─── Reusable service card grid ───────────────────────────────────────── */
const ServiceGrid = ({ services, indexOffset = 0 }) => {
  const { tr } = useTranslation();
  return (
  <div className="grid md:grid-cols-2 gap-3">
    {services.map((s, i) => (
      <motion.div
        key={s.slug}
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6, delay: i * 0.07 }}
        className="min-w-0"
      >
        <Link
          to={`/leistungen/${s.slug}`}
          className="group flex flex-col bg-white border border-gray-100 hover:border-gray-300 p-8 transition-colors h-full"
        >
          <div className="flex items-start justify-between mb-6">
            <span className="flex h-10 w-10 items-center justify-center bg-blue-50 text-[#1F497D]">{s.icon && <s.icon size={18} aria-hidden="true" />}</span>
            <ArrowRight
              size={16}
              className="text-gray-300 group-hover:text-gray-700 group-hover:translate-x-1 transition-all"
            />
          </div>
          <h3 className="font-display text-2xl font-semibold text-[#121D2B] mb-3 break-words hyphens-auto">{tr(s.title)}</h3>
          <p className="text-gray-600 leading-relaxed">{tr(s.shortDescription)}</p>
          <div className="flex flex-wrap gap-2 mt-6">
            {s.features.map((f) => (
              <span key={f} className="text-[13px] text-gray-600 bg-gray-100 px-2.5 py-1">
                {tr(f)}
              </span>
            ))}
          </div>
        </Link>
      </motion.div>
    ))}
  </div>
  );
};

/* ─── Section header ────────────────────────────────────────────────────── */
const SectionHeader = ({ label, title, bold }) => (
  <motion.div
    initial={{ opacity: 0, y: 24 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true }}
    transition={{ duration: 0.6 }}
    className="mb-10"
  >
    <p className="eyebrow mb-3">{label}</p>
    <h2 className="display-heading text-3xl md:text-4xl">
      {title} {bold}
    </h2>
  </motion.div>
);

/* ─── Main ───────────────────────────────────────────────────────────────── */
const Services = () => {
  const { tr } = useTranslation();
  return (
  <div className="bg-white text-gray-900">

    {/* ── Header ── */}
    <PageHero
      eyebrow={tr('Leistungen')}
      title={tr('Was wir anbieten.')}
      subtitle={<>{tr('Architektur und Immobilien aus einer Hand, seit über 55 Jahren in der Region Bern.')}</>}
    />

    {/* ── Architektur ── */}
    <section className="py-20 md:py-24">
      <div className="container mx-auto px-6">
        <SectionHeader label={tr('Architektur')} title={tr('Von der Planung zum Bau.')} />
        <ServiceGrid services={archServices} indexOffset={0} />
      </div>
    </section>

    {/* ── Immobilien ── */}
    <section className="surface-warm py-20 md:py-24">
      <div className="container mx-auto px-6">
        <SectionHeader label={tr('Immobilien')} title={tr('Wohnen, Mieten & Investieren.')} />
        <ServiceGrid services={immServices} indexOffset={4} />
      </div>
    </section>

    {/* ── CTA ── */}

  </div>
  );
};

export default Services;
