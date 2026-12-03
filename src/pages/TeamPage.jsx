import React from 'react';
import { Helmet } from 'react-helmet';
import Team from '@/components/Team';
import PageHero from '@/components/PageHero';
import { useTranslation } from '@/i18n';

const TeamPage = () => {
  const { tr } = useTranslation();
  return (
    <>
      <Helmet>
        <title>{tr('Unser Team - Hans Amonn AG | Bau & Immobilien')}</title>
        <meta name="description" content={tr('Lernen Sie das erfahrene Team der Hans Amonn AG kennen. Von Reto Amonn als CEO bis zu unseren Architekten und Zeichnern - Expertise seit 1968 in Muri bei Bern.')} />
      </Helmet>

      <PageHero
        title={tr('Unser Team')}
        subtitle={tr('Lernen Sie die Fachkräfte der Hans Amonn AG kennen, mit Erfahrung und Engagement für Ihre Projekte.')}
        size="md"
      />

      <Team />
    </>
  );
};

export default TeamPage;
