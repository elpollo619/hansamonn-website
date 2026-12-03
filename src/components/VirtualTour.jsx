import React from 'react';
import { Compass } from 'lucide-react';
import ConsentEmbed from '@/components/ConsentEmbed';
import { useTranslation, msg } from '@/i18n';

/**
 * VirtualTour — renders an embedded virtual tour (Matterport, 360°, etc.).
 * Returns null when no URL is provided.
 */
export default function VirtualTour({ tourUrl }) {
  const { tr } = useTranslation();
  if (!tourUrl || typeof tourUrl !== 'string' || !tourUrl.trim()) return null;

  return (
    <div>
      <h2 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
        <Compass size={18} className="text-teal-500" />
        {tr('Virtueller Rundgang')}
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-teal-100 text-teal-700 border border-teal-200 ml-1">
          {tr('360° Tour')}
        </span>
      </h2>
      <div className="relative w-full rounded-xl overflow-hidden" style={{ paddingTop: '56.25%' }}>
        <ConsentEmbed provider={msg('dem Anbieter des Rundgangs (z. B. Matterport)')} label={msg('Rundgang laden')} className="absolute inset-0">
          <iframe
            src={tourUrl.trim()}
            title={tr('Virtueller Rundgang')}
            allow="xr-spatial-tracking; gyroscope; accelerometer; fullscreen"
            allowFullScreen
            className="absolute inset-0 w-full h-full rounded-xl"
            loading="lazy"
          />
        </ConsentEmbed>
      </div>
    </div>
  );
}
