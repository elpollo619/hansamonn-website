import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import FormPrivacyNote from '@/components/FormPrivacyNote';
import { Calendar, Users, User, Mail, Phone, MessageSquare, Check, Loader2, AlertCircle } from 'lucide-react';
import { getSupabase } from '@/lib/db';
import { useTranslation, msg } from '@/i18n';
import { escapeHtml as esc } from '@/lib/escapeHtml';
import { useSpamGuard } from '@/lib/spamGuard';

const inp = 'w-full border border-gray-300 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gray-400 focus:border-transparent transition';
const lbl = 'block text-sm font-semibold text-gray-700 mb-1.5';

const INIT = { ankunft: '', abreise: '', gaeste: 2, vorname: '', nachname: '', email: '', telefon: '', nachricht: '' };

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export default function CasaRetoAnfrageForm() {
  const { tr } = useTranslation();
  const [searchParams] = useSearchParams();
  const [form, setForm]   = useState(INIT);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [done, setDone]   = useState(false);

  const set = (k, v) => { setForm(f => ({ ...f, [k]: v })); setErrors(e => ({ ...e, [k]: '' })); };

  // Dates handed over by a link, e.g. from the chat: ?anreise=2027-07-10&abreise=2027-07-17
  useEffect(() => {
    const anreise = searchParams.get('anreise');
    const abreise = searchParams.get('abreise');
    const gaeste = Number(searchParams.get('gaeste'));
    if (!ISO_DATE.test(anreise || '') || !ISO_DATE.test(abreise || '') || abreise <= anreise) return;
    setForm((f) => ({ ...f, ankunft: anreise, abreise, ...(gaeste >= 1 && gaeste <= 8 ? { gaeste } : {}) }));
  }, [searchParams]);

  const spam = useSpamGuard();

  function validate() {
    const e = {};
    if (!form.ankunft)  e.ankunft  = msg('Ankunftsdatum erforderlich');
    if (!form.abreise)  e.abreise  = msg('Abreisedatum erforderlich');
    if (form.ankunft && form.abreise && form.abreise <= form.ankunft) e.abreise = msg('Abreise muss nach Ankunft sein');
    if (!form.vorname.trim())  e.vorname  = msg('Vorname erforderlich');
    if (!form.nachname.trim()) e.nachname = msg('Nachname erforderlich');
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = msg('Gültige E-Mail erforderlich');
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;
    if (spam.isSpam()) { setDone(true); return; }
    setLoading(true);
    try {
      // Save to mietanfragen (visible in admin dashboard)
      const supabase = await getSupabase();
      const { error: insertError } = await supabase.from('mietanfragen').insert([{
        vorname:  form.vorname,
        nachname: form.nachname,
        email:    form.email,
        telefon:  form.telefon,
        objekt:   'Casa Reto',
        nachricht: JSON.stringify({
          ankunft:   form.ankunft,
          abreise:   form.abreise,
          gaeste:    Number(form.gaeste),
          nachricht: form.nachricht,
          quelle:    'Casa Reto Anfrage',
        }),
        status: 'neu',
      }]);
      if (insertError) throw insertError;

      // Company notification email (fire-and-forget)
      const nights = Math.ceil((new Date(form.abreise) - new Date(form.ankunft)) / 86400000);
      supabase.functions.invoke('send-email', {
        body: {
          subject: `Neue Casa Reto Anfrage: ${form.vorname} ${form.nachname}`,
          html: `<h2 style="color:#1F497D">Neue Anfrage für Casa Reto</h2>
<table style="border-collapse:collapse;font-family:sans-serif;font-size:14px">
<tr><td style="padding:4px 12px 4px 0;color:#666">Name</td><td><strong>${esc(form.vorname)} ${esc(form.nachname)}</strong></td></tr>
<tr><td style="padding:4px 12px 4px 0;color:#666">E-Mail</td><td>${esc(form.email)}</td></tr>
<tr><td style="padding:4px 12px 4px 0;color:#666">Telefon</td><td>${esc(form.telefon || '–')}</td></tr>
<tr><td style="padding:4px 12px 4px 0;color:#666">Ankunft</td><td>${new Date(form.ankunft).toLocaleDateString('de-CH')}</td></tr>
<tr><td style="padding:4px 12px 4px 0;color:#666">Abreise</td><td>${new Date(form.abreise).toLocaleDateString('de-CH')}</td></tr>
<tr><td style="padding:4px 12px 4px 0;color:#666">Nächte</td><td>${nights}</td></tr>
<tr><td style="padding:4px 12px 4px 0;color:#666">Gäste</td><td>${esc(form.gaeste)}</td></tr>
${form.nachricht ? `<tr><td style="padding:4px 12px 4px 0;color:#666;vertical-align:top">Nachricht</td><td>${esc(form.nachricht)}</td></tr>` : ''}
</table>`,
          replyTo: form.email,
        },
      }).catch(() => {});

      // Client confirmation email (fire-and-forget)
      supabase.functions.invoke('send-email', {
        body: {
          to: form.email,
          // What the e-mail function uses for visitors (it sends its own fixed confirmation)
          confirmation: { name: `${form.vorname} ${form.nachname}`, object: 'Casa Reto' },
          subject: 'Ihre Casa Reto Anfrage – Hans Amonn AG',
          html: `<div style="font-family:sans-serif;max-width:600px;margin:0 auto">
<div style="background:#1F497D;padding:24px 32px;color:white">
  <h1 style="margin:0;font-size:22px;font-weight:700">Hans Amonn AG</h1>
  <p style="margin:6px 0 0;opacity:.8;font-size:14px">Casa Reto – Ferienhaus am Lago Maggiore</p>
</div>
<div style="padding:32px;background:#F6F8FA;border:1px solid #DFE3E8">
  <h2 style="color:#1F497D;font-size:18px;margin-top:0">Ihre Buchungsanfrage ist eingegangen!</h2>
  <p style="color:#343C47">Guten Tag ${esc(form.vorname)} ${esc(form.nachname)},</p>
  <p style="color:#343C47">vielen Dank für Ihre Anfrage für <strong>Casa Reto</strong>. Wir prüfen die Verfügbarkeit und melden uns innerhalb von 24 Stunden.</p>
  <div style="background:white;border:1px solid #DFE3E8;border-radius:8px;padding:16px;margin:20px 0">
    <p style="margin:0 0 8px;font-size:12px;font-weight:600;color:#56606C;text-transform:uppercase;letter-spacing:.05em">Ihre Buchungsdetails</p>
    <p style="margin:4px 0;color:#343C47"><strong>Ankunft:</strong> ${new Date(form.ankunft).toLocaleDateString('de-CH')}</p>
    <p style="margin:4px 0;color:#343C47"><strong>Abreise:</strong> ${new Date(form.abreise).toLocaleDateString('de-CH')}</p>
    <p style="margin:4px 0;color:#343C47"><strong>Nächte:</strong> ${nights}</p>
    <p style="margin:4px 0;color:#343C47"><strong>Gäste:</strong> ${esc(form.gaeste)} Person${form.gaeste > 1 ? 'en' : ''}</p>
    ${form.nachricht ? `<p style="margin:8px 0 0;color:#343C47"><strong>Ihre Nachricht:</strong> ${esc(form.nachricht)}</p>` : ''}
  </div>
  <p style="color:#343C47">Bei Fragen erreichen Sie uns direkt:</p>
  <p style="margin:4px 0;color:#1F497D"><strong>Tel:</strong> +41 31 951 85 54</p>
  <p style="margin:4px 0;color:#1F497D"><strong>E-Mail:</strong> office@reto-amonn.ch</p>
  <hr style="border:none;border-top:1px solid #DFE3E8;margin:24px 0">
  <p style="color:#8C96A2;font-size:12px;margin:0">Hans Amonn AG · Blümlisalpstrasse 4, 3074 Muri bei Bern · hansamonn.ch</p>
</div>
</div>`,
        },
      }).catch(() => {});

      setDone(true);
    } catch (err) {
      void err;
      setErrors({ submit: msg('Fehler beim Senden. Bitte versuchen Sie es erneut.') });
    } finally {
      setLoading(false);
    }
  }

  if (done) return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="w-16 h-16 bg-gray-100 flex items-center justify-center mb-4">
        <Check size={28} className="text-gray-600" />
      </div>
      <h3 className="text-xl font-bold text-gray-900 mb-2">{tr('Anfrage gesendet!')}</h3>
      <p className="text-gray-500 max-w-sm">{tr('Wir melden uns innerhalb von 24 Stunden. Eine Bestätigung wurde an Ihre E-Mail gesendet.')}</p>
    </div>
  );

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {/* Dates + guests */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className={lbl} htmlFor="cr-ankunft"><Calendar size={11} className="inline mr-1" />{tr('Ankunft')} *</label>
          <input id="cr-ankunft" type="date" value={form.ankunft} onChange={e => set('ankunft', e.target.value)}
            min={new Date().toISOString().split('T')[0]} className={inp} />
          {errors.ankunft && <p className="text-xs text-red-500 mt-1">{tr(errors.ankunft)}</p>}
        </div>
        <div>
          <label className={lbl} htmlFor="cr-abreise"><Calendar size={11} className="inline mr-1" />{tr('Abreise')} *</label>
          <input id="cr-abreise" type="date" value={form.abreise} onChange={e => set('abreise', e.target.value)}
            min={form.ankunft || new Date().toISOString().split('T')[0]} className={inp} />
          {errors.abreise && <p className="text-xs text-red-500 mt-1">{tr(errors.abreise)}</p>}
        </div>
      </div>

      <div>
        <label className={lbl} htmlFor="cr-gaeste"><Users size={11} className="inline mr-1" />{tr('Anzahl Gäste')}</label>
        <select id="cr-gaeste" value={form.gaeste} onChange={e => set('gaeste', e.target.value)} className={inp}>
          {[1,2,3,4,5,6,7,8,9,10].map(n => <option key={n} value={n}>{n} {tr(n === 1 ? 'Person' : 'Personen')}</option>)}
        </select>
      </div>

      {/* Name */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className={lbl} htmlFor="cr-vorname"><User size={11} className="inline mr-1" />{tr('Vorname')} *</label>
          <input id="cr-vorname" type="text" value={form.vorname} onChange={e => set('vorname', e.target.value)} placeholder="Max" className={inp} />
          {errors.vorname && <p className="text-xs text-red-500 mt-1">{tr(errors.vorname)}</p>}
        </div>
        <div>
          <label className={lbl} htmlFor="cr-nachname">{tr('Nachname')} *</label>
          <input id="cr-nachname" type="text" value={form.nachname} onChange={e => set('nachname', e.target.value)} placeholder="Mustermann" className={inp} />
          {errors.nachname && <p className="text-xs text-red-500 mt-1">{tr(errors.nachname)}</p>}
        </div>
      </div>

      <div>
        <label className={lbl} htmlFor="cr-email"><Mail size={11} className="inline mr-1" />{tr('E-Mail')} *</label>
        <input id="cr-email" type="email" value={form.email} onChange={e => set('email', e.target.value)} placeholder="max@beispiel.ch" className={inp} />
        {errors.email && <p className="text-xs text-red-500 mt-1">{tr(errors.email)}</p>}
      </div>

      <div>
        <label className={lbl} htmlFor="cr-telefon"><Phone size={11} className="inline mr-1" />{tr('Telefon')}</label>
        <input id="cr-telefon" type="tel" value={form.telefon} onChange={e => set('telefon', e.target.value)} placeholder="+41 79 123 45 67" className={inp} />
      </div>

      <div>
        <label className={lbl} htmlFor="cr-nachricht"><MessageSquare size={11} className="inline mr-1" />{tr('Nachricht')}</label>
        <textarea id="cr-nachricht" rows={3} value={form.nachricht} onChange={e => set('nachricht', e.target.value)}
          placeholder={tr('Besondere Wünsche, Fragen…')} className={inp + ' resize-none'} />
      </div>

      {errors.submit && (
        <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 px-4 py-3">
          <AlertCircle size={14} /> {tr(errors.submit)}
        </div>
      )}

      <FormPrivacyNote className="mb-3" />
      <button
        type="submit"
        disabled={loading}
        className="w-full flex items-center justify-center gap-2 text-white font-semibold py-4 transition-colors disabled:opacity-50"
        style={{ backgroundColor: 'var(--brand-color, #1F497D)' }}
        onMouseOver={e => { if (!e.currentTarget.disabled) e.currentTarget.style.setProperty('background-color', 'var(--brand-color-dark, #173963)'); }}
        onMouseOut={e => e.currentTarget.style.setProperty('background-color', 'var(--brand-color, #1F497D)')}
      >
        {loading ? <><Loader2 size={16} className="animate-spin" /> {tr('Senden…')}</> : <><Check size={16} /> {tr('Anfrage senden')}</>}
      </button>
      <p className="text-xs text-gray-400 text-center">{tr('Wir antworten innerhalb von 24 Stunden.')}</p>
      {spam.trap}
    </form>
  );
}
