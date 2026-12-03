import React, { useEffect, lazy, Suspense } from 'react';
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useLocation,
} from 'react-router-dom';

import { motion } from 'framer-motion';
import { Helmet } from 'react-helmet';
import { Toaster } from '@/components/ui/toaster';
import { LanguageProvider, useTranslation, translate, detectDefaultLang } from '@/i18n';
import { ComparisonProvider } from '@/context/ComparisonContext';
import { FavoritesProvider } from '@/context/FavoritesContext';
import CompareBar from '@/components/CompareBar';
import { getBrandColor, darkenHex } from '@/data/settingsStore';

import Header from '@/components/Header';
import Footer from '@/components/Footer';
import VirtualAgent from '@/components/VirtualAgent';
import CookieBanner from '@/components/CookieBanner';
import GoogleAnalytics from '@/components/GoogleAnalytics';
import BackToTop from '@/components/BackToTop';

// Pages — lazy loaded for route-based code splitting
const HomePage              = lazy(() => import('@/pages/HomePage'));
const AboutPage             = lazy(() => import('@/pages/AboutPage'));
const TeamPage              = lazy(() => import('@/pages/TeamPage'));
const TeamMemberPage        = lazy(() => import('@/pages/TeamMemberPage'));
const ProjectsPage          = lazy(() => import('@/pages/ProjectsPage'));
const ProjectDetailPage     = lazy(() => import('@/pages/ProjectDetailPage'));
const ServicesPage          = lazy(() => import('@/pages/ServicesPage'));
const ServiceDetailPage     = lazy(() => import('@/pages/ServiceDetailPage'));
const ArchitekturPage       = lazy(() => import('@/pages/ArchitekturPage'));
const ContactPage           = lazy(() => import('@/pages/ContactPage'));
const AdminPage             = lazy(() => import('@/pages/AdminPage'));
const ImpressumPage         = lazy(() => import('@/pages/ImpressumPage'));
const PrivacyPolicyPage     = lazy(() => import('@/pages/PrivacyPolicyPage'));
const AgbPage               = lazy(() => import('@/pages/AgbPage'));
const CookiePolicyPage      = lazy(() => import('@/pages/CookiePolicyPage'));
const StornoPage            = lazy(() => import('@/pages/StornoPage'));

// Immobilien / Rentals
const ImmobilienOverviewPage = lazy(() => import('@/pages/ImmobilienOverviewPage'));
const VermietungPage         = lazy(() => import('@/pages/VermietungPage'));
const VerkaufPage            = lazy(() => import('@/pages/VerkaufPage'));
const ApartmentDetailPage    = lazy(() => import('@/pages/ApartmentDetailPage'));
const LongStayPage           = lazy(() => import('@/pages/LongStayPage'));
const ShortStayPage          = lazy(() => import('@/pages/ShortStayPage'));
const ApartmentsPage         = lazy(() => import('@/pages/ApartmentsPage'));
const NsHotelPage            = lazy(() => import('@/pages/NsHotelPage'));
const CasaRetoPage           = lazy(() => import('@/pages/CasaRetoPage'));
const MietanfragePage        = lazy(() => import('@/pages/MietanfragePage'));
const TerminbuchungPage      = lazy(() => import('@/pages/TerminbuchungPage'));
const NotFoundPage           = lazy(() => import('@/pages/NotFoundPage'));
const NeuigkeitenPage        = lazy(() => import('@/pages/NeuigkeitenPage'));
const BlogPostPage           = lazy(() => import('@/pages/BlogPostPage'));
const FAQPage                = lazy(() => import('@/pages/FAQPage'));

// Feature pages
const FavoritenPage          = lazy(() => import('@/pages/FavoritenPage'));
const PreisrechnerPage       = lazy(() => import('@/pages/PreisrechnerPage'));
const VergleichPage          = lazy(() => import('@/pages/VergleichPage'));
const KartePage              = lazy(() => import('@/pages/KartePage'));
const HyporechnerPage        = lazy(() => import('@/pages/HyporechnerPage'));

// Minimal page-transition loader shown while a lazy chunk is loading. It fills the screen so the
// footer stays below the fold instead of flashing up and jumping down when the page arrives.
function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-6 h-6 border-2 border-gray-200 border-t-gray-500 rounded-full animate-spin" />
    </div>
  );
}

// Old addresses: the redirect keeps the page as tall as the loader, so the footer does not flash up
const Redirect = ({ to }) => (
  <div className="min-h-screen">
    <Navigate to={to} replace />
  </div>
);

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() { return { hasError: true }; }
  componentDidCatch(error, info) { console.error('App error:', error, info); }
  render() {
    if (this.state.hasError) {
      // Outside the LanguageProvider: the visitor's chosen language, already loaded at start
      const lang = detectDefaultLang();
      return (
        <div className="min-h-screen flex items-center justify-center bg-white px-4">
          <div className="text-center max-w-md">
            <h1 className="text-2xl font-bold text-gray-900 mb-3">{translate(lang, 'Etwas ist schiefgelaufen')}</h1>
            <p className="text-gray-500 mb-6">{translate(lang, 'Es ist ein unerwarteter Fehler aufgetreten. Bitte laden Sie die Seite neu.')}</p>
            <button onClick={() => window.location.reload()} className="inline-flex items-center gap-2 bg-gray-900 text-white px-6 py-3 rounded-xl font-semibold hover:bg-gray-700 transition-colors">
              {translate(lang, 'Seite neu laden')}
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

/** New page: start at the top, or at the #section in the link once the (lazy) page has rendered it. */
const ScrollToTop = () => {
  const { pathname, search, hash } = useLocation();
  // a changed query string alone (filters) must not scroll; together with a #section it should
  const target = hash ? `${search}${hash}` : '';
  useEffect(() => {
    if (!target) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      return undefined;
    }
    const id = decodeURIComponent(target.slice(target.indexOf('#') + 1));
    let tries = 0;
    let timer;
    const find = () => {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      else if (tries++ < 40) timer = setTimeout(find, 100);
    };
    find();
    return () => clearTimeout(timer);
  }, [pathname, target]);
  return null;
};

/** The page's address on www.hansamonn.ch, so search engines count preview and old addresses as one page. */
const SITE_URL = 'https://www.hansamonn.ch';
const SiteMeta = () => {
  const { pathname } = useLocation();
  const url = `${SITE_URL}${pathname.replace(/\/+$/, '') || '/'}`;
  return (
    <Helmet>
      <link rel="canonical" href={url} />
      <meta property="og:url" content={url} />
    </Helmet>
  );
};

function AppRoutes() {
  const { pathname } = useLocation();
  const { tr } = useTranslation();
  return (
    <>
      <GoogleAnalytics />
      <SiteMeta />
      <ScrollToTop />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:bg-white focus:text-[#121D2B] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:shadow-lg"
      >
        {tr('Zum Inhalt springen')}
      </a>
      <Header />
      <main id="main" tabIndex={-1} className="pt-16 outline-none">
        <Suspense fallback={<PageLoader />}>
        {/* Soft fade between pages (opacity only, so fixed overlays inside pages keep working) */}
        <motion.div key={pathname} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35 }}>
        <Routes>
          {/* HOME */}
          <Route path="/" element={<HomePage />} />

          {/* ABOUT */}
          <Route path="/uber-uns" element={<AboutPage />} />

          {/* TEAM */}
          <Route path="/team" element={<TeamPage />} />
          <Route path="/team/:slug" element={<TeamMemberPage />} />

          {/* PROJECTS */}
          <Route path="/projekte" element={<ProjectsPage />} />
          <Route path="/projekte/:id" element={<ProjectDetailPage />} />

          {/* ARCHITEKTUR overview */}
          <Route path="/architektur" element={<ArchitekturPage />} />

          {/* SERVICES */}
          <Route path="/leistungen" element={<ServicesPage />} />
          <Route path="/leistungen/:slug" element={<ServiceDetailPage />} />

          {/* IMMOBILIEN — overview */}
          <Route path="/immobilien" element={<ImmobilienOverviewPage />} />

          {/* IMMOBILIEN — Vermietung */}
          <Route path="/immobilien/vermietung" element={<VermietungPage />} />
          <Route path="/immobilien/long-stay" element={<LongStayPage />} />
          <Route path="/immobilien/short-stay" element={<ShortStayPage />} />
          <Route path="/immobilien/apartments" element={<ApartmentsPage />} />
          <Route path="/immobilien/anfrage" element={<MietanfragePage />} />

          {/* IMMOBILIEN — Verkauf */}
          <Route path="/immobilien/verkauf" element={<VerkaufPage />} />

          {/* CASA RETO — dedicated holiday-home page (must precede :slug) */}
          <Route path="/immobilien/casa-reto" element={<CasaRetoPage />} />

          {/* IMMOBILIEN — detail pages */}
          <Route path="/immobilien/:slug" element={<ApartmentDetailPage />} />

          {/* SPECIAL PAGES */}
          <Route path="/casa-reto" element={<Redirect to="/immobilien/casa-reto" />} />
          <Route path="/ns-hotel" element={<NsHotelPage />} />

          {/* LONG STAY LOCATIONS — redirect to unified detail pages */}
          <Route path="/long-stay/kerzers" element={<Redirect to="/immobilien/kerzers-ls" />} />
          <Route path="/long-stay/munchenbuchsee" element={<Redirect to="/immobilien/munchenbuchsee-ls" />} />
          <Route path="/long-stay/muri" element={<Redirect to="/immobilien/muri-ls" />} />

          {/* LEGACY REDIRECTS — old /vermietung/* → new /immobilien/* */}
          <Route path="/vermietung" element={<Redirect to="/immobilien/vermietung" />} />
          <Route path="/vermietung/long-stay" element={<Redirect to="/immobilien/long-stay" />} />
          <Route path="/vermietung/short-stay" element={<Redirect to="/immobilien/short-stay" />} />
          <Route path="/vermietung/apartments" element={<Redirect to="/immobilien/apartments" />} />
          <Route path="/vermietung/:slug" element={<Redirect to="/immobilien" />} />
          <Route path="/vermieten" element={<Redirect to="/immobilien/anfrage" />} />

          {/* NEUIGKEITEN / BLOG */}
          <Route path="/neuigkeiten" element={<NeuigkeitenPage />} />
          <Route path="/neuigkeiten/:slug" element={<BlogPostPage />} />

          {/* FAVORITEN */}
          <Route path="/favoriten" element={<FavoritenPage />} />

          {/* TOOLS */}
          <Route path="/preisrechner" element={<PreisrechnerPage />} />
          <Route path="/hyporechner" element={<HyporechnerPage />} />
          <Route path="/vergleich" element={<VergleichPage />} />
          <Route path="/karte" element={<KartePage />} />

          {/* FAQ */}
          <Route path="/faq" element={<FAQPage />} />

          {/* TERMINBUCHUNG */}
          <Route path="/termin" element={<TerminbuchungPage />} />

          {/* CONTACT */}
          <Route path="/kontakt" element={<ContactPage />} />

          {/* ADMIN */}
          <Route path="/admin" element={<AdminPage />} />

          {/* LEGAL */}
          <Route path="/impressum" element={<ImpressumPage />} />
          <Route path="/datenschutz" element={<PrivacyPolicyPage />} />
          <Route path="/agb" element={<AgbPage />} />
          <Route path="/cookies" element={<CookiePolicyPage />} />
          <Route path="/stornierung" element={<StornoPage />} />

          {/* CATCH-ALL — show 404 page for unknown URLs */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
        </motion.div>
        </Suspense>
      </main>
      <Footer />
      <CompareBar />
      <Toaster />
      <VirtualAgent />
      <CookieBanner />
      <BackToTop />
    </>
  );
}

function App() {
  // Inject brand colour CSS variables on every mount so dynamic colour from settings works
  useEffect(() => {
    const color = getBrandColor();
    document.documentElement.style.setProperty('--brand-color', color);
    document.documentElement.style.setProperty('--brand-color-dark', darkenHex(color));
  }, []);

  return (
    <ErrorBoundary>
      <LanguageProvider>
        <FavoritesProvider>
          <ComparisonProvider>
            <Router>
              <div className="min-h-screen bg-white">
                <AppRoutes />
              </div>
            </Router>
          </ComparisonProvider>
        </FavoritesProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
}

export default App;
