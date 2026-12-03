import React from 'react';
import { ReactCompareSlider, ReactCompareSliderImage } from 'react-compare-slider';
import { useTranslation } from '@/i18n';

const Chip = ({ children, side }) => (
  <span
    className={`pointer-events-none absolute top-3 ${side === 'left' ? 'left-3' : 'right-3'} bg-[#0D1B2B]/75 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-white`}
  >
    {children}
  </span>
);

/** `position`: where the divider starts, in percent from the left (e.g. through the gable when the two photos line up there). */
const ImageCompare = ({ before, after, beforeAlt, afterAlt, beforeLabel, afterLabel, caption, position = 50 }) => {
  const { tr } = useTranslation();
  return (
    <figure className="m-0">
      <div className="relative aspect-[3/2] overflow-hidden bg-gray-200">
        <ReactCompareSlider
          itemOne={<ReactCompareSliderImage src={before} alt={beforeAlt} />}
          itemTwo={<ReactCompareSliderImage src={after} alt={afterAlt} />}
          position={position}
          style={{ height: '100%', width: '100%' }}
        />
        <Chip side="left">{beforeLabel ?? tr('Vorher')}</Chip>
        <Chip side="right">{afterLabel ?? tr('Nachher')}</Chip>
      </div>
      {caption && <figcaption className="mt-2 text-xs text-gray-600">{caption}</figcaption>}
    </figure>
  );
};

export default ImageCompare;
