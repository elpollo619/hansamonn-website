import React from 'react';
import { Helmet } from 'react-helmet';
import Contact from '@/components/Contact';
import { useTranslation } from '@/i18n';

const ContactPage = () => {
  const { tr } = useTranslation();
  return (
    <>
      <Helmet>
        <title>{`${tr('Kontakt')} – Hans Amonn AG`}</title>
        <meta name="description" content={tr('Kontaktieren Sie Hans Amonn AG in Muri bei Bern. Telefon, E-Mail und Kontaktformular für Immobilien, Mietanfragen und Beratung.')} />
        <meta property="og:type" content="website" />
        <meta property="og:title" content={`${tr('Kontakt')} – Hans Amonn AG`} />
        <meta property="og:description" content={tr('Kontaktieren Sie Hans Amonn AG in Muri bei Bern. Wir freuen uns auf Ihre Anfrage.')} />
        <meta property="og:url" content="https://www.hansamonn.ch/kontakt" />
        <meta property="og:site_name" content="Hans Amonn AG" />
        <meta name="twitter:card" content="summary" />
      </Helmet>
      
      <Contact />
    </>
  );
};

export default ContactPage;