import React, { lazy, Suspense, useCallback, useEffect, useId, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Loader2, MessageCircle, X } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from '@/i18n';

/**
 * Launcher of the website assistant. The chat panel with its answers and knowledge is a
 * separate chunk that loads when someone points at or opens the button, not with every page.
 */
const loadPanel = () => import('@/components/assistant/AssistantPanel');
const AssistantPanel = lazy(loadPanel);

const LABELS = {
  de: ['Fragen?', 'Fragen? Chat öffnen', 'Chat schliessen', 'Hinweis schliessen'],
  en: ['Questions?', 'Questions? Open chat', 'Close chat', 'Close hint'],
  fr: ['Des questions ?', 'Des questions ? Ouvrir le chat', 'Fermer le chat', 'Fermer l’indication'],
  it: ['Domande?', 'Domande? Apri la chat', 'Chiudi la chat', 'Chiudi il suggerimento'],
  es: ['¿Preguntas?', '¿Preguntas? Abrir el chat', 'Cerrar el chat', 'Cerrar el aviso'],
  pt: ['Dúvidas?', 'Dúvidas? Abrir o chat', 'Fechar o chat', 'Fechar o aviso'],
};

// A one-time hint on the pages where a quick answer helps most (desktop only)
const HINTS = {
  cr: {
    de: 'Freie Daten der Casa Reto? Ich prüfe den Kalender für Sie.', en: 'Free dates at Casa Reto? I can check the calendar for you.',
    fr: 'Dates libres à la Casa Reto ? Je vérifie le calendrier pour vous.', it: 'Date libere alla Casa Reto? Controllo il calendario per lei.',
    es: '¿Fechas libres en la Casa Reto? Compruebo el calendario por usted.', pt: 'Datas livres na Casa Reto? Verifico o calendário por si.',
  },
  ls: {
    de: 'Fragen zu Preisen oder freien Zimmern? Fragen Sie hier.', en: 'Questions about prices or free rooms? Ask here.',
    fr: 'Questions sur les prix ou les chambres libres ? Demandez ici.', it: 'Domande su prezzi o camere libere? Chieda qui.',
    es: '¿Preguntas sobre precios o habitaciones libres? Pregunte aquí.', pt: 'Dúvidas sobre preços ou quartos livres? Pergunte aqui.',
  },
  hotel: {
    de: "Fragen zum N's Hotel? Fragen Sie hier.", en: "Questions about N's Hotel? Ask here.",
    fr: "Des questions sur le N's Hotel ? Demandez ici.", it: "Domande sul N's Hotel? Chieda qui.",
    es: "¿Preguntas sobre el N's Hotel? Pregunte aquí.", pt: "Dúvidas sobre o N's Hotel? Pergunte aqui.",
  },
};
const HINT_KEY = 'ha_assistant_hint';
const HINT_DELAY = 15_000;
const HINT_DURATION = 15_000;
const hintFor = (path) => (/casa-reto/.test(path) ? 'cr' : /ns-hotel|short-stay/.test(path) ? 'hotel' : /long-stay|-ls$|vermietung/.test(path) ? 'ls' : null);
const storage = {
  get: (k) => { try { return sessionStorage.getItem(k); } catch { return '1'; } },
  set: (k) => { try { sessionStorage.setItem(k, '1'); } catch { /* ignore */ } },
};

export default function VirtualAgent() {
  const { lang } = useTranslation();
  const { pathname } = useLocation();
  const reduceMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [ready, setReady] = useState(false);
  const [hint, setHint] = useState(null);
  const launcherRef = useRef(null);
  const panelId = useId();
  const [label, openLabel, closeLabel, hintCloseLabel] = LABELS[lang] || LABELS.de;

  const prefetch = useCallback(() => { loadPanel().then(() => setReady(true), () => {}); }, []);
  const close = useCallback(() => {
    setOpen(false);
    setTimeout(() => launcherRef.current?.focus(), 0);
  }, []);
  const openChat = () => {
    prefetch();
    setMounted(true);
    setOpen(true);
    setHint(null);
    storage.set(HINT_KEY);
  };
  const toggle = () => (open ? close() : openChat());

  // The hint: once per visit, only after a while on the page, never over the cookie banner
  useEffect(() => {
    setHint(null);
    const kind = hintFor(pathname);
    if (!kind || mounted || storage.get(HINT_KEY)) return undefined;
    if (!window.matchMedia?.('(min-width: 1024px)').matches) return undefined;
    let hideTimer;
    const showTimer = setTimeout(() => {
      let consent = null;
      try { consent = localStorage.getItem('ha_cookie_consent'); } catch { /* ignore */ }
      if (!consent || storage.get(HINT_KEY)) return;
      storage.set(HINT_KEY);
      setHint(kind);
      hideTimer = setTimeout(() => setHint(null), HINT_DURATION);
    }, HINT_DELAY);
    return () => { clearTimeout(showTimer); clearTimeout(hideTimer); };
  }, [pathname, mounted]);

  const hintText = hint && (HINTS[hint][lang] || HINTS[hint].de);

  return (
    <>
      <div className="floating-raise pointer-events-none fixed bottom-6 right-6 z-50 flex items-center gap-3">
        <AnimatePresence>
          {hintText && !open && (
            <motion.div
              key="hint"
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="pointer-events-auto flex max-w-[300px] items-start border border-gray-200 bg-white shadow-[0_12px_32px_-12px_rgba(18,29,43,0.35)]"
            >
              <button type="button" onClick={openChat} className="py-3 pl-4 pr-1 text-left text-sm leading-snug text-[#121D2B] hover:text-[#1F497D]">
                {hintText}
              </button>
              <button
                type="button"
                onClick={() => setHint(null)}
                aria-label={hintCloseLabel}
                className="flex h-10 w-10 shrink-0 items-center justify-center text-gray-500 hover:text-[#121D2B]"
              >
                <X size={15} aria-hidden="true" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
        <button
          ref={launcherRef}
          type="button"
          onClick={toggle}
          onPointerEnter={prefetch}
          onFocus={prefetch}
          aria-expanded={open}
          aria-controls={mounted ? panelId : undefined}
          aria-label={open ? closeLabel : openLabel}
          className={`pointer-events-auto h-12 shrink-0 items-center justify-center gap-2 bg-[#1F497D] text-white shadow-[0_10px_30px_-8px_rgba(18,29,43,0.55)] transition-colors hover:bg-[#173963] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F497D] ${open ? 'hidden w-12 sm:inline-flex' : 'inline-flex w-12 sm:w-auto sm:px-4'}`}
        >
          {open && !ready && <Loader2 size={20} className="animate-spin" aria-hidden="true" />}
          {open && ready && <X size={20} aria-hidden="true" />}
          {!open && (
            <>
              <MessageCircle size={20} aria-hidden="true" />
              <span className="hidden text-sm font-semibold sm:inline">{label}</span>
            </>
          )}
        </button>
      </div>
      {mounted && (
        <Suspense fallback={null}>
          <AssistantPanel open={open} onClose={close} panelId={panelId} />
        </Suspense>
      )}
    </>
  );
}
