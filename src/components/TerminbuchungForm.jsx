import React, { useState } from 'react';
import FormPrivacyNote from '@/components/FormPrivacyNote';
import { Calendar, Clock, User, Mail, Phone, MessageSquare, CheckCircle2, Loader2 } from 'lucide-react';
import { getSupabase } from '@/lib/db';
import { useTranslation, msg } from '@/i18n';
import { useSpamGuard } from '@/lib/spamGuard';

const ART_OPTIONS = [msg('Besichtigung'), msg('Beratungsgespräch'), msg('Online-Meeting')];
const UHRZEIT_OPTIONS = ['08:00–10:00', '10:00–12:00', '13:00–15:00', '15:00–17:00'];

const TODAY = new Date().toISOString().split('T')[0];

const EMPTY = {
  name: '',
  email: '',
  telefon: '',
  art: 'Besichtigung',
  wunschtermin: '',
  uhrzeit: '10:00–12:00',
  nachricht: '',
};

export default function TerminbuchungForm({ propertyId = '', propertyName = '' }) {
  const { tr } = useTranslation();
  const [form, setForm] = useState({ ...EMPTY });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const set = (field, value) => setForm((f) => ({ ...f, [field]: value }));

  const spam = useSpamGuard();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (spam.isSpam()) { setSuccess(true); setForm({ ...EMPTY }); return; }
    setSubmitting(true);
    setError('');

    try {
      const supabase = await getSupabase();
      const { error: dbError } = await supabase.from('termine').insert([
        {
          property_id: propertyId || null,
          property_name: propertyName || null,
          name: form.name,
          email: form.email,
          telefon: form.telefon || null,
          wunschtermin: form.wunschtermin,
          uhrzeit: form.uhrzeit,
          art: form.art,
          nachricht: form.nachricht || null,
          status: 'neu',
        },
      ]);

      if (dbError) throw dbError;

      // Fire-and-forget email notification (no blocking)
      supabase.functions.invoke('send-email', {
        body: {
          to: 'office@reto-amonn.ch',
          subject: `Neuer Terminwunsch – ${form.art}${propertyName ? ` – ${propertyName}` : ''}`,
          text: `Name: ${form.name}\nE-Mail: ${form.email}\nTelefon: ${form.telefon || '—'}\nArt: ${form.art}\nDatum: ${form.wunschtermin}\nZeit: ${form.uhrzeit}\nObjekt: ${propertyName || '—'}\nNachricht: ${form.nachricht || '—'}`,
        },
      }).catch(() => {});

      setSuccess(true);
      setForm({ ...EMPTY });
    } catch (err) {
      setError(tr('Es ist ein Fehler aufgetreten. Bitte versuchen Sie es erneut.'));
    } finally {
      setSubmitting(false);
    }
  };

  const inputCls =
    'w-full border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#1F497D] transition';
  const labelCls = 'block text-xs font-semibold text-gray-600 mb-1.5';

  if (success) {
    return (
      <div className="bg-gray-50 border border-gray-200 p-6 text-center">
        <CheckCircle2 size={40} className="mx-auto mb-3" style={{ color: 'var(--brand-color, #1F497D)' }} />
        <p className="font-semibold text-gray-900 text-base">
          {tr('Ihr Terminwunsch wurde übermittelt. Wir melden uns in Kürze.')}
        </p>
        <button
          onClick={() => setSuccess(false)}
          className="mt-4 text-sm text-gray-600 hover:underline"
        >
          {tr('Weiteren Termin anfragen')}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {propertyName && (
        <div className="bg-gray-50 border border-gray-100 px-4 py-3 text-sm text-gray-700">
          {tr('Termin anfragen für:')} <strong>{propertyName}</strong>
        </div>
      )}

      {/* Name + Email */}
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className={labelCls} htmlFor="tb-name">
            <span className="flex items-center gap-1.5"><User size={12} />{tr('Name')} *</span>
          </label>
          <input id="tb-name"
            className={inputCls}
            required
            value={form.name}
            onChange={(e) => set('name', e.target.value)}
            placeholder={tr('Ihr vollständiger Name')}
          />
        </div>
        <div>
          <label className={labelCls} htmlFor="tb-email">
            <span className="flex items-center gap-1.5"><Mail size={12} />{tr('E-Mail')} *</span>
          </label>
          <input id="tb-email"
            className={inputCls}
            type="email"
            required
            value={form.email}
            onChange={(e) => set('email', e.target.value)}
            placeholder={tr('ihre@email.ch')}
          />
        </div>
      </div>

      {/* Telefon + Art */}
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className={labelCls} htmlFor="tb-telefon">
            <span className="flex items-center gap-1.5"><Phone size={12} />{tr('Telefon')}</span>
          </label>
          <input id="tb-telefon"
            className={inputCls}
            type="tel"
            value={form.telefon}
            onChange={(e) => set('telefon', e.target.value)}
            placeholder="+41 ..."
          />
        </div>
        <div>
          <label className={labelCls} htmlFor="tb-art">{tr('Art der Besichtigung')}</label>
          <select id="tb-art"
            className={inputCls}
            value={form.art}
            onChange={(e) => set('art', e.target.value)}
          >
            {ART_OPTIONS.map((o) => (
              <option key={o} value={o}>{tr(o)}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Datum + Uhrzeit */}
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className={labelCls} htmlFor="tb-wunschtermin">
            <span className="flex items-center gap-1.5"><Calendar size={12} />{tr('Wunschdatum')} *</span>
          </label>
          <input id="tb-wunschtermin"
            className={inputCls}
            type="date"
            required
            min={TODAY}
            value={form.wunschtermin}
            onChange={(e) => set('wunschtermin', e.target.value)}
          />
        </div>
        <div>
          <label className={labelCls} htmlFor="tb-uhrzeit">
            <span className="flex items-center gap-1.5"><Clock size={12} />{tr('Wunschzeit')}</span>
          </label>
          <select id="tb-uhrzeit"
            className={inputCls}
            value={form.uhrzeit}
            onChange={(e) => set('uhrzeit', e.target.value)}
          >
            {UHRZEIT_OPTIONS.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Nachricht */}
      <div>
        <label className={labelCls} htmlFor="tb-nachricht">
          <span className="flex items-center gap-1.5"><MessageSquare size={12} />{tr('Nachricht (optional)')}</span>
        </label>
        <textarea id="tb-nachricht"
          className={`${inputCls} resize-none`}
          rows={3}
          value={form.nachricht}
          onChange={(e) => set('nachricht', e.target.value)}
          placeholder={tr('Weitere Angaben oder Wünsche...')}
        />
      </div>

      {error && (
        <p className="text-sm text-gray-700 bg-gray-50 border border-gray-200 px-4 py-3">
          {error}
        </p>
      )}

      <FormPrivacyNote className="mb-3" />
      <button
        type="submit"
        disabled={submitting}
        className="w-full flex items-center justify-center gap-2 disabled:opacity-60 text-white font-semibold py-3.5 px-4 transition-colors"
        style={{ backgroundColor: 'var(--brand-color, #1F497D)' }}
        onMouseOver={e => !submitting && e.currentTarget.style.setProperty('background-color', 'var(--brand-color-dark, #173963)')}
        onMouseOut={e => e.currentTarget.style.setProperty('background-color', 'var(--brand-color, #1F497D)')}
      >
        {submitting ? (
          <><Loader2 size={16} className="animate-spin" /> {tr('Wird gesendet…')}</>
        ) : (
          <><Calendar size={16} /> {tr('Terminwunsch absenden')}</>
        )}
      </button>

      <p className="text-xs text-gray-400 text-center">
        {tr('Wir bestätigen Ihren Terminwunsch in der Regel innerhalb von 1 Werktag.')}
      </p>
      {spam.trap}
    </form>
  );
}
