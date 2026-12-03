import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Calculator, TrendingUp, Info } from 'lucide-react';
import { useTranslation } from '@/i18n';

/** Format number as Swiss-style CHF string: CHF 1'234'567 */
function chf(value) {
  if (!isFinite(value) || isNaN(value)) return '–';
  return (
    'CHF\u00a0' +
    Math.round(value)
      .toString()
      .replace(/\B(?=(\d{3})+(?!\d))/g, "'")
  );
}

/** Standard annuity monthly payment */
function annuity(principal, annualRate, years) {
  if (principal <= 0) return 0;
  if (annualRate === 0) return principal / (years * 12);
  const r = annualRate / 100 / 12;
  const n = years * 12;
  return (principal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
}

const LAUFZEIT_OPTIONS = [10, 15, 20, 25];

const MortgageCalculator = () => {
  const { tr } = useTranslation();
  const [kaufpreis, setKaufpreis] = useState(600000);
  const [ekPct, setEkPct] = useState(20);
  const [zinssatz, setZinssatz] = useState(2.5);
  const [laufzeit, setLaufzeit] = useState(20);
  const [monatseinkommen, setMonatseinkommen] = useState(8000);

  const eigenkapital = Math.round((kaufpreis * ekPct) / 100);
  const hypothek = kaufpreis - eigenkapital;

  const { monatsrate, jahresZinsen, tragbarkeit } = useMemo(() => {
    const rate = annuity(hypothek, zinssatz, laufzeit);
    const zinsen = (hypothek * zinssatz) / 100;
    const tb = monatseinkommen > 0 ? (rate / monatseinkommen) * 100 : null;
    return { monatsrate: rate, jahresZinsen: zinsen, tragbarkeit: tb };
  }, [hypothek, zinssatz, laufzeit, monatseinkommen]);

  const ltvPct = kaufpreis > 0 ? (hypothek / kaufpreis) * 100 : 0;
  const ltvOk = ltvPct <= 80;
  const tragbarkeitOk = tragbarkeit !== null ? tragbarkeit <= 33 : null;

  return (
    <div className="bg-white border border-gray-100 overflow-hidden">
      {/* Header */}
      <div className="bg-[#0D1B2B] px-6 py-5 flex items-center gap-3">
        <div className="w-9 h-9 bg-white/10 flex items-center justify-center flex-shrink-0">
          <Calculator size={18} className="text-white" />
        </div>
        <div>
          <h2 className="font-display text-white text-xl font-semibold leading-tight">{tr('Hypothekenrechner')}</h2>
          <p className="text-gray-300 text-xs mt-0.5">{tr('Annuitätenmodell · Schweizer Standard')}</p>
        </div>
      </div>

      <div className="p-6 md:p-8 grid md:grid-cols-2 gap-8">
        {/* ── LEFT: Inputs ─────────────────────────────────────────── */}
        <div className="space-y-6">

          {/* Kaufpreis */}
          <div>
            <div className="flex justify-between items-baseline mb-2">
              <label className="text-sm font-semibold text-gray-700">{tr('Kaufpreis')}</label>
              <span className="text-sm font-bold text-gray-900">{chf(kaufpreis)}</span>
            </div>
            <input aria-label={tr('Kaufpreis')}
              type="range"
              min={100000}
              max={2000000}
              step={10000}
              value={kaufpreis}
              onChange={e => setKaufpreis(Number(e.target.value))}
              className="w-full accent-[#1F497D] h-1.5 cursor-pointer"
            />
            <div className="flex justify-between text-xs text-gray-400 mt-1">
              <span>CHF 100'000</span>
              <span>CHF 2'000'000</span>
            </div>
          </div>

          {/* Eigenkapital */}
          <div>
            <div className="flex justify-between items-baseline mb-2">
              <label className="text-sm font-semibold text-gray-700">{tr('Eigenkapital')}</label>
              <span className="text-sm font-bold text-gray-900">
                {ekPct}% &nbsp;
                <span className="text-gray-500 font-normal">({chf(eigenkapital)})</span>
              </span>
            </div>
            <input aria-label={tr('Eigenkapital')}
              type="range"
              min={10}
              max={50}
              step={1}
              value={ekPct}
              onChange={e => setEkPct(Number(e.target.value))}
              className="w-full accent-[#1F497D] h-1.5 cursor-pointer"
            />
            <div className="flex justify-between text-xs text-gray-400 mt-1">
              <span>10%</span>
              <span>50%</span>
            </div>
          </div>

          {/* Zinssatz */}
          <div>
            <div className="flex justify-between items-baseline mb-2">
              <label className="text-sm font-semibold text-gray-700">{tr('Zinssatz (p.a.)')}</label>
              <span className="text-sm font-bold text-gray-900">{zinssatz.toFixed(1)}%</span>
            </div>
            <input aria-label={tr('Zinssatz (p.a.)')}
              type="number"
              min={0.1}
              max={10}
              step={0.1}
              value={zinssatz}
              onChange={e => setZinssatz(Math.max(0.1, Math.min(10, Number(e.target.value))))}
              className="w-full border border-gray-300 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1F497D]/20 focus:border-[#1F497D]"
            />
          </div>

          {/* Laufzeit */}
          <div>
            <label className="text-sm font-semibold text-gray-700 block mb-2">{tr('Laufzeit')}</label>
            <div className="grid grid-cols-4 gap-2">
              {LAUFZEIT_OPTIONS.map(y => (
                <button
                  key={y}
                  onClick={() => setLaufzeit(y)}
                  className={`py-2 text-sm font-semibold border transition-colors ${
                    laufzeit === y
                      ? 'bg-[#1F497D] text-white border-[#1F497D]'
                      : 'bg-white text-gray-700 border-gray-200 hover:border-gray-400'
                  }`}
                >
                  {tr('{years}J', { years: y })}
                </button>
              ))}
            </div>
          </div>

          {/* Monatliches Haushaltseinkommen */}
          <div>
            <div className="flex justify-between items-baseline mb-2">
              <label className="text-sm font-semibold text-gray-700">{tr('Brutto-Monatseinkommen')}</label>
              <span className="text-sm font-bold text-gray-900">{chf(monatseinkommen)}</span>
            </div>
            <input aria-label={tr('Brutto-Monatseinkommen')}
              type="number"
              min={1000}
              max={100000}
              step={500}
              value={monatseinkommen}
              onChange={e => setMonatseinkommen(Math.max(0, Number(e.target.value)))}
              className="w-full border border-gray-300 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1F497D]/20 focus:border-[#1F497D]"
            />
          </div>
        </div>

        {/* ── RIGHT: Results ───────────────────────────────────────── */}
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-gray-700">{tr('Ergebnis')}</h3>

          {/* Hypothek */}
          <div className="surface-warm p-4">
            <p className="text-xs text-gray-500 mb-0.5">{tr('Hypothek (Finanzierungsbedarf)')}</p>
            <p className="font-display text-3xl font-semibold text-[#121D2B] leading-none mt-1">{chf(hypothek)}</p>
          </div>

          {/* Monatsrate */}
          <div className="bg-[#0D1B2B] p-4 text-white">
            <p className="text-xs text-white/70 mb-0.5">{tr('Monatliche Rate')}</p>
            <p className="font-display text-4xl font-semibold leading-none mt-1">{chf(monatsrate)}</p>
            <p className="text-xs text-white/70 mt-1">{tr('Annuität · {years} Jahre · {rate}% p.a.', { years: laufzeit, rate: zinssatz.toFixed(1) })}</p>
          </div>

          {/* Jährliche Zinsen Jahr 1 */}
          <div className="surface-warm p-4">
            <p className="text-xs text-gray-500 mb-0.5">{tr('Jährliche Zinsen (1. Jahr)')}</p>
            <p className="text-xl font-bold text-gray-900">{chf(jahresZinsen)}</p>
          </div>

          {/* Tragbarkeit */}
          <div className={`p-4 ${
            tragbarkeitOk === null
              ? 'surface-warm'
              : tragbarkeitOk
              ? 'surface-warm border border-gray-200'
              : 'bg-red-50 border border-red-100'
          }`}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs text-gray-500 mb-0.5">{tr('Tragbarkeit (Rate / Einkommen)')}</p>
                <p className={`text-xl font-bold ${
                  tragbarkeitOk === null ? 'text-gray-900' : tragbarkeitOk ? 'text-gray-900' : 'text-red-700'
                }`}>
                  {tragbarkeit !== null ? `${tragbarkeit.toFixed(1)}%` : '–'}
                </p>
              </div>
              {tragbarkeitOk !== null && (
                <span className={`text-xs font-semibold px-2.5 py-1 mt-1 ${
                  tragbarkeitOk ? 'bg-gray-200 text-gray-700' : 'bg-red-100 text-red-700'
                }`}>
                  {tr(tragbarkeitOk ? 'Erfüllt' : 'Nicht erfüllt')}
                </span>
              )}
            </div>
            <p className="text-xs text-gray-400 mt-1">{tr('Schweizer Richtwert: max. 33% des Einkommens')}</p>
          </div>

          {/* LTV indicator */}
          <div className={`flex items-center gap-3 px-4 py-3 text-sm ${
            ltvOk ? 'surface-warm text-gray-700' : 'bg-red-50 text-red-700'
          }`}>
            <TrendingUp size={15} className="flex-shrink-0" />
            <span>
              {tr('Belehnungsgrad:')} <strong>{ltvPct.toFixed(0)}%</strong>
              {tr(ltvOk ? ', innerhalb der 80%-Grenze' : ', über der 80%-Grenze')}
            </span>
          </div>
        </div>
      </div>

      {/* Disclaimer + CTA */}
      <div className="border-t border-gray-100 px-6 md:px-8 py-5 surface-warm flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex items-start gap-2 flex-1 min-w-0">
          <Info size={14} className="text-gray-400 mt-0.5 flex-shrink-0" />
          <p className="text-xs text-gray-500 leading-relaxed">
            {tr('Diese Berechnung ist unverbindlich und dient nur zur Orientierung. Kontaktieren Sie uns für eine persönliche Beratung.')}
          </p>
        </div>
        <Link
          to="/kontakt"
          className="flex-shrink-0 inline-flex items-center justify-center gap-2 text-white text-sm font-semibold px-5 py-2.5 transition-colors"
          style={{ backgroundColor: 'var(--brand-color, #1F497D)' }}
          onMouseOver={e => e.currentTarget.style.setProperty('background-color', 'var(--brand-color-dark, #173963)')}
          onMouseOut={e => e.currentTarget.style.setProperty('background-color', 'var(--brand-color, #1F497D)')}
        >
          {tr('Beratung anfragen')}
        </Link>
      </div>
    </div>
  );
};

export default MortgageCalculator;
