import React, { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Calendar, ArrowRight, Tag } from 'lucide-react';
import { getBlogPosts } from '@/data/blogStore';
import { PROJECT_NEWS } from '@/data/newsFallback';
import { useTranslation } from '@/i18n';
import PageHero from '@/components/PageHero';

const CATEGORY_COLORS = {
  Immobilien: 'text-gray-500',
  Architektur: 'text-gray-500',
  Unternehmen: 'text-gray-500',
  Allgemein:   'text-gray-500',
};

function categoryColor(cat) {
  return CATEGORY_COLORS[cat] ?? 'text-gray-500';
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString('de-CH', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

// ── Skeleton card ────────────────────────────────────────────────────────────
function SkeletonCard() {
  return (
    <div className="bg-white overflow-hidden border border-gray-100 animate-pulse">
      <div className="aspect-[4/3] bg-gray-200" />
      <div className="p-6 space-y-3">
        <div className="h-4 bg-gray-200 w-1/4" />
        <div className="h-5 bg-gray-200 w-3/4" />
        <div className="h-4 bg-gray-200 w-full" />
        <div className="h-4 bg-gray-200 w-5/6" />
        <div className="h-4 bg-gray-200 w-1/3 mt-4" />
      </div>
    </div>
  );
}

// ── Single blog card ─────────────────────────────────────────────────────────
function BlogCard({ post, index, lang }) {
  const { tr } = useTranslation();
  const to = post.href || `/neuigkeiten/${post.slug}`;
  const displayTitle   = (lang === 'it' && post.title_it)   || post.title;
  const displayExcerpt = (lang === 'it' && post.excerpt_it) || post.excerpt;
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: index * 0.08 }}
      className="bg-white overflow-hidden border border-gray-100 hover:border-gray-300 transition-colors group flex flex-col"
    >
      {/* Cover image */}
      <Link to={to} className="block overflow-hidden aspect-[4/3] bg-gray-100">
        {post.cover_image ? (
          <img
            src={post.cover_image}
            alt={post.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center surface-warm">
            <Tag size={32} className="text-gray-300" />
          </div>
        )}
      </Link>

      <div className="p-6 md:p-7 flex flex-col flex-1">
        {/* Category + date */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mb-4">
          <span className={`inline-block text-xs font-semibold uppercase tracking-wider ${categoryColor(post.category)}`}>
            {post.category}
          </span>
          {post.published_at && (
            <span className="flex items-center gap-1 text-xs text-gray-400">
              <Calendar size={12} />
              {formatDate(post.published_at)}
            </span>
          )}
        </div>

        {/* Title */}
        <Link to={to}>
          <h2 className="font-display text-2xl font-semibold leading-tight text-[#121D2B] mb-3 group-hover:text-[#1F497D] transition-colors line-clamp-2">
            {displayTitle}
          </h2>
        </Link>

        {/* Excerpt */}
        {displayExcerpt && (
          <p className="text-sm text-gray-600 leading-relaxed line-clamp-3 mb-6">
            {displayExcerpt}
          </p>
        )}

        {/* Weiterlesen */}
        <Link
          to={to}
          className="mt-auto inline-flex items-center gap-1.5 text-sm font-semibold hover:gap-2.5 transition-all" style={{ color: 'var(--brand-color, #1F497D)' }}
        >
          {tr('Weiterlesen')} <ArrowRight size={14} />
        </Link>
      </div>
    </motion.div>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────
export default function NeuigkeitenPage() {
  const { lang, tr } = useTranslation();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    getBlogPosts()
      .then(setPosts)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <Helmet>
        <title>{`${tr('Neuigkeiten')} – Hans Amonn AG`}</title>
        <meta name="description" content={tr('Aktuelle Neuigkeiten, Projekte und Einblicke von Hans Amonn AG – Immobilien und Architektur in Bern.')} />
        <meta property="og:type" content="website" />
        <meta property="og:title" content={`${tr('Neuigkeiten')} – Hans Amonn AG`} />
        <meta property="og:description" content={tr('Aktuelle Neuigkeiten, Projekte und Einblicke von Hans Amonn AG – Immobilien und Architektur in Bern.')} />
        <meta property="og:url" content="https://www.hansamonn.ch/neuigkeiten" />
        <meta property="og:site_name" content="Hans Amonn AG" />
        <meta name="twitter:card" content="summary_large_image" />
      </Helmet>

      <PageHero
        title={tr('Neuigkeiten')}
        subtitle={tr('Aktuelle Beiträge, Projekte und Einblicke aus unserem Unternehmen.')}
        size="md"
      />

      <div className="bg-white">
        {/* Grid */}
        <div className="container mx-auto px-6 py-20 md:py-24 min-h-[40vh]">
          {loading && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
            </div>
          )}

          {!loading && (error || posts.length === 0) && (
            <>
              <p className="eyebrow mb-6">{tr('Aus unseren Projekten')}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
                {PROJECT_NEWS.map((post, i) => (
                  <BlogCard key={post.id} post={{ ...post, title: tr(post.title), excerpt: tr(post.excerpt), category: tr(post.category) }} index={i} lang={lang} />
                ))}
              </div>
            </>
          )}

          {!loading && !error && posts.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
              {posts.map((post, i) => (
                <BlogCard key={post.id} post={post} index={i} lang={lang} />
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
