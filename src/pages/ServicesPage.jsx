import React from 'react';
import { Helmet } from 'react-helmet';
import Services from '@/components/Services';

const ServicesPage = () => {
  return (
    <>
      <Helmet>
        <title>Leistungen - Hans Amonn AG | Architektur & Immobilien</title>
        <meta name="description" content="Architektur und Immobilien aus einer Hand: Planung, Neubau, Umbau und Bauleitung, dazu Vermietung, Verkauf und Projektentwicklung in der Region Bern." />
      </Helmet>
      
      <Services />
    </>
  );
};

export default ServicesPage;