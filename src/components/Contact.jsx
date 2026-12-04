import React, { useState, useRef } from 'react';
import { OFFICE_HOURS } from '@/data/officeHours';
import FormPrivacyNote from '@/components/FormPrivacyNote';
import ConsentEmbed from '@/components/ConsentEmbed';
import { motion } from 'framer-motion';
import { MapPin, Phone, Mail, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/use-toast';
import { useTranslation } from '@/i18n';
import { getSupabase } from '@/lib/db';
import { getSetting } from '@/data/settingsStore';
import PageHero from '@/components/PageHero';
import { useSpamGuard } from '@/lib/spamGuard';
import { escapeHtml as esc } from '@/lib/escapeHtml';

const BRAND = 'var(--brand-color, #1F497D)';
const fadeUp = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-80px' },
  transition: { duration: 0.6 },
};
const inputCls =
  'w-full px-4 py-3 bg-white border border-gray-300 text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#1F497D] transition-colors';
const labelCls = 'block text-sm font-semibold text-gray-700 mb-2';

const Contact = () => {
  const { t, tr } = useTranslation();
  const [submitting, setSubmitting] = useState(false);
  const formRef = useRef(null);
  const phone   = getSetting('phone');
  const email   = getSetting('email');
  const address = getSetting('address');

  const contactInfo = [
    {
      icon: MapPin,
      title: t('common.address'),
      details: ['Hans Amonn AG', ...address.split(',').map(s => s.trim())]
    },
    {
      icon: Phone,
      title: t('common.phone'),
      details: [phone],
      href: `tel:${phone.replace(/\D/g, '')}`
    },
    {
      icon: Mail,
      title: t('common.email'),
      details: [email],
      href: `mailto:${email}`
    },
    {
      icon: Clock,
      title: t('common.hours'),
      details: [
        <><span className="block text-sm text-gray-600">{tr('Büro, Montag – Freitag')}</span>{tr('07:30–12:00 und 13:00–17:00')}</>,
        <><span className="block mt-2 text-sm text-gray-600">{tr('Telefon, Montag – Freitag')}</span>{tr('08:00–12:00 und 13:00–17:00')}</>,
      ],
      note: OFFICE_HOURS.urgent,
    }
  ];

  const spam = useSpamGuard();

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (spam.isSpam()) {
      toast({ title: t('contact.form.success'), description: t('contact.form.successDetail') });
      e.target.reset();
      return;
    }

    const fd = new FormData(e.target);
    const firstName = fd.get('firstName') || '';
    const lastName  = fd.get('lastName')  || '';
    const name      = `${firstName} ${lastName}`.trim();
    const email     = fd.get('email')     || '';
    const telefon   = fd.get('telefon')   || '';
    const betreff   = fd.get('betreff')   || '';
    const nachricht = fd.get('nachricht') || '';

    setSubmitting(true);
    try {
      // 1. Save to Supabase
      const supabase = await getSupabase();
      const { error } = await supabase.from('kontakt_anfragen').insert([{
        name, email, telefon, betreff, nachricht,
      }]);
      if (error) throw error;

      // 2. Fire-and-forget email notification
      supabase.functions.invoke('send-email', {
        body: {
          subject: `Neue Kontaktanfrage: ${name}`,
          replyTo: email,
          html: `
            <h2>Neue Kontaktanfrage</h2>
            <p><strong>Name:</strong> ${esc(name)}</p>
            <p><strong>E-Mail:</strong> ${esc(email)}</p>
            ${telefon ? `<p><strong>Telefon:</strong> ${esc(telefon)}</p>` : ''}
            ${betreff ? `<p><strong>Betreff:</strong> ${esc(betreff)}</p>` : ''}
            <p><strong>Nachricht:</strong></p>
            <p>${esc(nachricht).replace(/\n/g, '<br>')}</p>
          `,
        },
      }).catch(() => { /* ignore email errors */ });

      toast({
        title: t('contact.form.success'),
        description: t('contact.form.successDetail'),
      });
      e.target.reset();
    } catch (err) {
      toast({
        title: tr('Fehler beim Senden'),
        description: err.message || tr('Bitte versuchen Sie es erneut.'),
        variant: 'destructive',
      });
    } finally {
      setSubmitting(false);
    }
  };


  return (
    <>
      <PageHero
        title={t('contact.title')}
        subtitle={t('contact.subtitle')}
        size="sm"
      />

      <section id="contact" className="bg-white py-14 md:py-20">
        <div className="container mx-auto px-6">
          <div className="grid gap-14 lg:grid-cols-12">
            {/* Contact Information */}
            <motion.div {...fadeUp} className="lg:col-span-5 min-w-0">
              <h2 className="display-heading text-2xl md:text-3xl mb-8">
                {t('contact.infoTitle')}
              </h2>

              <div className="border-t border-gray-100">
                {contactInfo.map((info, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: index * 0.08 }}
                    viewport={{ once: true }}
                    className="flex items-start gap-5 py-6 border-b border-gray-100"
                  >
                    <div className="w-11 h-11 surface-warm flex items-center justify-center flex-shrink-0">
                      <info.icon className="w-5 h-5" style={{ color: BRAND }} />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-gray-700 mb-1.5">
                        {info.title}
                      </h3>
                      {info.details.map((detail, detailIndex) => (
                        <p key={detailIndex} className="text-gray-900 leading-relaxed">
                          {info.href ? (
                            <a href={info.href} className="hover:text-[#1F497D] transition-colors">{detail}</a>
                          ) : (
                            detail
                          )}
                        </p>
                      ))}
                      {info.note && <p className="mt-2 text-sm text-gray-600 leading-relaxed">{tr(info.note)}</p>}
                    </div>
                  </motion.div>
                ))}
              </div>

              {/* Why Choose Us */}
              <motion.div
                {...fadeUp}
                transition={{ duration: 0.6, delay: 0.2 }}
                className="mt-10 surface-warm p-8"
              >
                <h3 className="font-display text-xl font-semibold text-[#121D2B] mb-5">{t('contact.whyUs')}</h3>
                <ul className="space-y-3 text-gray-600 leading-relaxed">
                  {(t('contact.whyUsItems') || []).map((item, i) => (
                    <li key={i} className="flex gap-3">
                      <span className="mt-2.5 h-px w-4 shrink-0" style={{ backgroundColor: BRAND }} aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            </motion.div>

            {/* Contact Form */}
            <motion.div {...fadeUp} className="lg:col-span-7 min-w-0">
              <div className="border border-gray-100 p-6 md:p-10">
                <h2 className="display-heading text-3xl md:text-4xl mb-8 hyphens-auto break-words">
                  {t('contact.sendMessage')}
                </h2>

                <form onSubmit={handleFormSubmit} className="space-y-6">
                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <label className={labelCls} htmlFor="ct-firstName">
                        {t('contact.form.firstName')} *
                      </label>
                      <input id="ct-firstName"
                        type="text"
                        name="firstName"
                        required
                        className={inputCls}
                        placeholder={t('contact.form.firstNamePlaceholder')}
                      />
                    </div>
                    <div>
                      <label className={labelCls} htmlFor="ct-lastName">
                        {t('contact.form.lastName')} *
                      </label>
                      <input id="ct-lastName"
                        type="text"
                        name="lastName"
                        required
                        className={inputCls}
                        placeholder={t('contact.form.lastNamePlaceholder')}
                      />
                    </div>
                  </div>

                  <div>
                    <label className={labelCls} htmlFor="ct-email">
                      {t('contact.form.email')} *
                    </label>
                    <input id="ct-email"
                      type="email"
                      name="email"
                      required
                      className={inputCls}
                      placeholder={t('contact.form.emailPlaceholder')}
                    />
                  </div>

                  <div>
                    <label className={labelCls} htmlFor="ct-telefon">
                      {t('contact.form.phone')}
                    </label>
                    <input id="ct-telefon"
                      type="tel"
                      name="telefon"
                      className={inputCls}
                      placeholder={t('contact.form.phonePlaceholder')}
                    />
                  </div>

                  <div>
                    <label className={labelCls} htmlFor="ct-betreff">
                      {t('contact.form.projectType')}
                    </label>
                    <select id="ct-betreff" name="betreff" className={inputCls}>
                      <option value="">{t('contact.form.projectPlaceholder')}</option>
                      <option value="architektur">{t('contact.form.optArchitektur')}</option>
                      <option value="neubau">{t('contact.form.optNeubau')}</option>
                      <option value="sanierung">{t('contact.form.optSanierung')}</option>
                      <option value="immobilien">{t('contact.form.optImmobilien')}</option>
                      <option value="beratung">{t('contact.form.optBeratung')}</option>
                    </select>
                  </div>

                  <div>
                    <label className={labelCls} htmlFor="ct-nachricht">
                      {t('contact.form.message')} *
                    </label>
                    <textarea id="ct-nachricht"
                      required
                      name="nachricht"
                      rows={5}
                      className={`${inputCls} resize-none`}
                      placeholder={t('contact.form.messagePlaceholder')}
                    ></textarea>
                  </div>

                  <FormPrivacyNote className="mb-3" />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full text-white px-6 py-3.5 text-sm font-semibold transition-colors disabled:opacity-60"
                    style={{ backgroundColor: BRAND }}
                    onMouseOver={e => !e.currentTarget.disabled && e.currentTarget.style.setProperty('background-color', 'var(--brand-color-dark, #173963)')}
                    onMouseOut={e => e.currentTarget.style.setProperty('background-color', 'var(--brand-color, #1F497D)')}
                  >
                    {submitting ? tr('Wird gesendet…') : t('contact.form.submit')}
                  </button>
                  {spam.trap}
                </form>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Location */}
      <section className="surface-warm py-20 md:py-24">
        <div className="container mx-auto px-6">
          <motion.div {...fadeUp} className="grid gap-6 lg:grid-cols-12 lg:items-end mb-12">
            <div className="lg:col-span-5">
              <p className="eyebrow mb-3">Muri bei Bern</p>
              <h2 className="display-heading text-3xl md:text-4xl">
                {tr('Unser Standort')}
              </h2>
            </div>
            <p className="lg:col-span-7 text-lg text-gray-600 leading-relaxed">
              {tr('Besuchen Sie uns in unserem Büro in Muri bei Bern. Wir freuen uns auf ein persönliches Gespräch über Ihr Bau- oder Immobilienprojekt.')}
            </p>
          </motion.div>

          <motion.div {...fadeUp} className="bg-white border border-gray-100 overflow-hidden">
            <ConsentEmbed className="h-[420px]">
              <iframe
                title="Google Maps: Hans Amonn AG, Blümlisalpstrasse 4, 3074 Muri bei Bern"
                src="https://www.google.com/maps/embed?pb=!1m3!2m1!1sHans+Amonn+AG,+Bl%C3%BCmlisalpstrasse+4,+3074+Muri+bei+Bern!6i16!3m1!1sde!5m1!1sde"
                className="block w-full h-[420px] border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </ConsentEmbed>

            {/* Address, directions and route */}
            <div className="grid gap-6 p-6 md:p-8 md:grid-cols-3 md:items-center">
              <div>
                <h3 className="font-display font-semibold text-[#121D2B] text-lg leading-tight">Hans Amonn AG</h3>
                <p className="text-gray-700 mt-1 leading-relaxed">Blümlisalpstrasse 4<br />3074 Muri bei Bern</p>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-1">{tr('Anfahrt')}</h3>
                <p className="text-gray-700 leading-relaxed">{tr('Parkplätze vorhanden')}<br />{tr('ÖV: Bus Linie 21')}</p>
              </div>
              <div className="md:text-right">
                <a
                  href="https://www.google.com/maps/dir//Bl%C3%BCmlisalpstrasse+4,+3074+Muri+bei+Bern,+Switzerland"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm text-white font-semibold transition-colors bg-[#1F497D] hover:bg-[#173963]"
                >
                  <MapPin className="w-4 h-4" />
                  {tr('Route planen')}
                </a>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Additional Contact CTA */}
      <section className="bg-[#0D1B2B] text-white py-20 md:py-24">
        <motion.div
          {...fadeUp}
          className="container mx-auto px-6 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-10"
        >
          <div className="max-w-2xl">
            <h2 className="font-display font-semibold text-3xl md:text-4xl leading-tight mb-5">
              {tr('Bereit für Ihr nächstes Projekt?')}
            </h2>
            <p className="text-white/70 leading-relaxed text-lg">
              {tr('Architekturplanung, Neubau, Sanierung oder Immobilienvermittlung: Wir begleiten Bau- und Immobilienprojekte in der Region Bern.')}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <a
              href="tel:+41319518554"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-white text-gray-900 text-sm font-semibold hover:bg-gray-100 transition-colors"
            >
              <Phone className="w-4 h-4" />
              {tr('Jetzt anrufen')}
            </a>
            <a
              href="mailto:office@reto-amonn.ch"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 border border-white/40 text-white text-sm font-semibold hover:bg-white/10 transition-colors"
            >
              <Mail className="w-4 h-4" />
              {tr('E-Mail senden')}
            </a>
          </div>
        </motion.div>
      </section>
    </>
  );
};

export default Contact;
