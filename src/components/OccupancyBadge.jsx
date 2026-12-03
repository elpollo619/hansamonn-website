import React from 'react';
import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import { useTranslation, msg } from '@/i18n';

const BADGE_CONFIG = {
  frei: {
    label: msg('Verfügbar'),
    icon: CheckCircle2,
    cls: 'bg-gray-100 text-gray-700 border-gray-200',
  },
  reserviert: {
    label: msg('Reserviert'),
    icon: Clock,
    cls: 'bg-gray-100 text-gray-600 border-gray-200',
  },
  vermietet: {
    label: msg('Vermietet'),
    icon: XCircle,
    cls: 'bg-gray-100 text-gray-500 border-gray-200',
  },
};

/**
 * OccupancyBadge
 * Props:
 *   status: 'frei' | 'reserviert' | 'vermietet'
 */
export default function OccupancyBadge({ status }) {
  const { tr } = useTranslation();
  const cfg = BADGE_CONFIG[status] ?? BADGE_CONFIG.frei;
  const Icon = cfg.icon;
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold border ${cfg.cls}`}
    >
      <Icon size={11} />
      {tr(cfg.label)}
    </span>
  );
}
