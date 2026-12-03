import React from 'react';
import { Helmet } from 'react-helmet';
import Projects from '@/components/Projects';
import { useTranslation } from '@/i18n';

const ProjectsPage = () => {
  const { tr } = useTranslation();
  return (
    <>
      <Helmet>
        <title>{`${tr('Projekte')} - Hans Amonn AG`}</title>
        <meta name="description" content={tr('Entdecken Sie unsere realisierten und geplanten Architekturprojekte in Bern und Umgebung. Von Wohnbau bis Hotel - innovative Lösungen für jeden Bedarf.')} />
      </Helmet>
      
      <Projects />
    </>
  );
};

export default ProjectsPage;