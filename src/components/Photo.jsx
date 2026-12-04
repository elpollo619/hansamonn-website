import React from 'react';

/**
 * A photo that loads a lighter WebP where the full JPG is not needed.
 * Only for photos that have a "-700.webp" next to them (scripts/optimize-images.mjs makes them;
 * today: public/images/casa-reto).
 *
 * small: the photo is always shown small (a thumbnail), so the light version is enough on any
 * screen. Without it, only narrow screens get the light version.
 *
 * All other props go to the <img>. The <picture> takes no space of its own, so the <img> is
 * laid out as if it stood alone.
 */
export default function Photo({ src, small = false, ...img }) {
  const light = src.replace(/\.jpe?g$/i, '-700.webp');
  return (
    <picture style={{ display: 'contents' }}>
      <source type="image/webp" srcSet={light} media={small ? undefined : '(max-width: 700px)'} />
      <img src={src} {...img} />
    </picture>
  );
}
