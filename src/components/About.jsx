import React from 'react';
import { motion } from 'framer-motion';
import { Award, Users, Building, Calendar, Linkedin } from 'lucide-react';
import { useTranslation, msg } from '@/i18n';

const BRAND = 'var(--brand-color, #1F497D)';

const fadeUp = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-80px' },
  transition: { duration: 0.6 },
};

const About = () => {
  const { tr } = useTranslation();
  const stats = [
    { icon: Building, number: '4', label: tr('Orte mit eigenen Liegenschaften') },
    { icon: Users, number: '2', label: tr('Generationen') },
    { icon: Award, number: String(new Date().getFullYear() - 1968), label: tr('Jahre Firmengeschichte') },
    { icon: Calendar, number: '1968', label: tr('Gegründet') }
  ];

  return (
    <>
      <section id="about" className="bg-white py-20 md:py-24">
        <div className="container mx-auto px-6">
          <div className="grid gap-14 lg:grid-cols-12 items-center">
            {/* Text Content */}
            <motion.div {...fadeUp} className="lg:col-span-5 min-w-0">
              <p className="font-display text-xl md:text-2xl font-medium leading-snug text-[#121D2B] mb-6">
                {tr('Mit langjähriger Erfahrung und einem engagierten Team bieten wir massgeschneiderte Lösungen für Ihre Projekte an, von der Planung bis zur Umsetzung.')}
              </p>
              <p className="text-lg text-gray-600 mb-8 leading-relaxed">
                {tr('Für uns ist Architektur weit mehr als das Planen und Bauen von Gebäuden. Es geht darum, Lebensräume zu gestalten, die inspirieren und das Leben der Menschen bereichern.')}
              </p>

              {/* LinkedIn Link */}
              <a
                href="https://www.linkedin.com/in/hans-amonn-689b7938b"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-3 px-6 py-3 text-sm font-semibold text-white transition-colors"
                style={{ backgroundColor: BRAND }}
                onMouseOver={e => e.currentTarget.style.setProperty('background-color', 'var(--brand-color-dark, #173963)')}
                onMouseOut={e => e.currentTarget.style.setProperty('background-color', 'var(--brand-color, #1F497D)')}
              >
                <Linkedin className="h-4 w-4" />
                {tr('Unser Unternehmensprofil auf LinkedIn')}
              </a>
            </motion.div>

            {/* Image */}
            <motion.div {...fadeUp} className="lg:col-span-7 min-w-0 relative pb-6 md:pb-0">
              <div className="relative overflow-hidden bg-gray-100 group">
                <img
                  alt={tr("Signaletik im N's Hotel Kerzers – Architektur bis ins Detail")}
                  className="w-full h-80 md:h-[460px] object-cover transition-transform duration-700 group-hover:scale-105"
                  src="/images/ns-hotel/signaletik.jpg"
                  loading="lazy"
                  decoding="async" />
              </div>

            </motion.div>
          </div>

          {/* Stats Grid */}
          <motion.div
            {...fadeUp}
            className="mt-20 grid grid-cols-2 md:grid-cols-4 border-t border-l border-gray-100"
          >
            {stats.map((stat, index) => (
              <div
                key={index}
                className="border-r border-b border-gray-100 px-5 py-8 md:px-8 md:py-10"
              >
                <stat.icon className="w-5 h-5 mb-5" style={{ color: BRAND }} />
                <div className="font-display text-3xl md:text-4xl font-semibold leading-none text-[#121D2B] mb-2">
                  {stat.number}
                </div>
                <div className="text-sm text-gray-600 leading-snug">
                  {stat.label}
                </div>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Company History Section */}
      <section className="surface-warm py-20 md:py-24">
        <div className="container mx-auto px-6">
          <motion.div {...fadeUp} className="max-w-3xl mb-14">
            <p className="eyebrow mb-3">{tr('Unsere Geschichte')}</p>
            <h2 className="display-heading text-3xl md:text-4xl">
              {tr('Tradition und Vision seit 1968')}
            </h2>
          </motion.div>

          <div className="grid gap-px bg-gray-200 border border-gray-200 md:grid-cols-2">
            {[
              {
                mark: '1968',
                text: msg('Die Geschichte der Hans Amonn AG beginnt mit Hans Amonn, einem visionären Möbelschreiner, der nach seinem Lehrabschluss eine Ausbildung zum Architekten absolvierte. Nach mehreren Jahren Berufserfahrung bei renommierten Unternehmen entschloss er sich 1968, seinen Traum zu verwirklichen, und gründete die Hans Amonn AG.'),
              },
              {
                mark: msg('Anfangsjahre'),
                text: msg('In den Anfangsjahren lag der Fokus des Unternehmens auf Architektur- und Ingenieuraufträgen. Unter der Leitung von Hans Amonn entwickelte sich die Firma schnell zu einem geschätzten Partner für hochwertige Bauprojekte.'),
              },
              {
                mark: '1983',
                text: msg('Ein einschneidendes Ereignis traf das Unternehmen im Frühjahr 1983: Hans Amonn verstarb unerwartet an einem Herzinfarkt. Sein Sohn Reto Amonn übernahm daraufhin nahezu über Nacht die Verantwortung für das Familienunternehmen.'),
              },
              {
                mark: msg('Heute'),
                text: msg('Heute ist die Hans Amonn AG weit mehr als ein Architekturbüro. Das Unternehmen plant, baut, verkauft und vermietet Liegenschaften und bietet massgeschneiderte Lösungen für seine Kunden. Diese Tradition ist die Grundlage für unsere Zukunft: innovativ, nachhaltig und zuverlässig.'),
              },
            ].map((item, i) => (
              <motion.div
                key={item.mark}
                {...fadeUp}
                transition={{ duration: 0.6, delay: i * 0.08 }}
                className="bg-white p-8 md:p-10"
              >
                <div
                  className="font-display text-3xl md:text-4xl font-semibold leading-tight mb-5"
                  style={{ color: BRAND }}
                >
                  {tr(item.mark)}
                </div>
                <p className="text-gray-600 leading-relaxed">{tr(item.text)}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
};

export default About;
