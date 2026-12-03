import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import TiltCard from '@/components/TiltCard';
import ProjectCover from '@/components/ProjectCover';
import { Link } from 'react-router-dom';
import { getVisibleProjects, categories } from '@/data/projectsStore';
import { ArrowRight } from 'lucide-react';
import PageHero from '@/components/PageHero';
import { useTranslation } from '@/i18n';

// Projects with an interactive 3D model built from their plans
const HAS_3D_MODEL = new Set(['ns-hotel-kerzers', 'wohnkomplex-allmendstrasse-kerzers', 'baeren-kerzers', 'renovation-hoeheweg-muri', 'neubau-wohnhaus-bremgarten']);

const BRAND = 'var(--brand-color, #1F497D)';
const FINISHED = new Set(['Fertiggestellt', 'Abgeschlossen']);

// "Höheweg 8, 3074 Muri bei Bern" -> "Muri bei Bern"
const townOf = (location = '') => {
  const parts = location.split(',').map((x) => x.trim()).filter((x) => x && x !== 'Schweiz');
  return (parts[parts.length - 1] || '').replace(/^\d{4}\s+/, '');
};

const Projects = () => {
  const { tr } = useTranslation();
  const [activeCategory, setActiveCategory] = useState('alle');
  const [projectsData, setProjectsData] = useState(() => getVisibleProjects());

  useEffect(() => {
    setProjectsData(getVisibleProjects());
  }, []);

  const filteredProjects = activeCategory === 'alle'
    ? projectsData
    : projectsData.filter(project => project.category === activeCategory);

  return (
    <>
      {/* Header */}
      <PageHero
        title={tr('Unsere Projekte')}
        subtitle={tr('Realisierte und geplante Projekte, von Wohnbau bis Hotel, mit Leidenschaft für Architektur und nachhaltige Bauweise.')}
      />

      <section id="projects" className="py-20 md:py-24 bg-white">
        <div className="container mx-auto px-6">
          {/* Category Filter */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
            className="flex flex-wrap gap-2 mb-10"
          >
            {categories.map((category) => (
              <button
                key={category.id}
                onClick={() => setActiveCategory(category.id)}
                style={activeCategory === category.id ? { backgroundColor: BRAND } : {}}
                className={`px-4 py-2 text-sm font-semibold transition-colors border ${
                  activeCategory === category.id
                    ? 'text-white border-transparent'
                    : 'bg-white text-gray-700 border-gray-200 hover:border-gray-400'
                }`}
              >
                {tr(category.label)}
              </button>
            ))}
          </motion.div>

          {/* Projects Grid */}
          <div className="grid gap-3">
            {filteredProjects.map((project, index) => (
              <motion.div
                key={project.id}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.08 }}
                viewport={{ once: true }}
              >
                <TiltCard max={2.5}>
                <Link
                  to={`/projekte/${project.id}`}
                  className="block bg-white border border-gray-100 hover:border-gray-300 transition-colors group"
                >
                  <div className={`md:flex ${index % 2 ? 'md:flex-row-reverse' : ''}`}>
                    <div className="md:flex-shrink-0 md:w-1/2">
                      <div className="relative h-64 md:h-full md:min-h-[380px] overflow-hidden bg-gray-100">
                        <ProjectCover
                          src={project.coverImage}
                          alt={tr(project.title)}
                          label={project.status === 'In Planung' || project.status === 'In Ausführung' ? tr('{status} · Bilder folgen', { status: tr(project.status) }) : undefined}
                          className="group-hover:scale-105 transition-transform duration-700"
                        />
                        <span
                          className="absolute top-4 left-4 text-white px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider"
                          style={{ backgroundColor: BRAND }}
                        >
                          {tr(project.status)}
                        </span>
                        {HAS_3D_MODEL.has(project.slug) && (
                          <span className="absolute top-4 right-4 bg-white/95 text-[#121D2B] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider">
                            {tr('3D-Modell')}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="p-8 md:p-12 md:w-1/2 flex flex-col justify-between">
                      <div>
                        <p className="text-sm text-gray-500 mb-3">
                          {[
                            tr(categories.find((c) => c.id === project.category)?.label),
                            townOf(project.location),
                            FINISHED.has(project.status) ? project.year : null,
                          ].filter(Boolean).join(' · ')}
                        </p>
                        <h3 className="font-display text-2xl md:text-3xl font-semibold text-[#121D2B] leading-tight mb-4">
                          {tr(project.title)}
                        </h3>
                        <p className="text-gray-600 leading-relaxed">{tr(project.description)}</p>
                      </div>
                      <div className="mt-8 inline-flex items-center gap-2 text-sm font-semibold group-hover:gap-3 transition-all" style={{ color: BRAND }}>
                        <span>{tr('Details ansehen')}</span>
                        <ArrowRight size={15} />
                      </div>
                    </div>
                  </div>
                </Link>
                </TiltCard>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
};

export default Projects;
