// Makes the light WebP versions of the photos that the website loads on phones and laptops.
//
//   node scripts/optimize-images.mjs                 every JPG in public/images/casa-reto
//   node scripts/optimize-images.mjs <folder>        every JPG in another folder under public/images
//   node scripts/optimize-images.mjs --hero <photo> [folder]
//                                                    a new title photo from an original (at least 2400 px wide):
//                                                    writes titel.jpg and titel-<width>.webp
//
// For photo.jpg it writes photo-700.webp next to it: the size for phones and for small pictures.
// Large screens keep the JPG (a WebP made from an already compressed JPG of the same size is no
// lighter). The website picks between them in src/components/Photo.jsx.
// The results are committed; the build does not run this script.

import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const WIDTHS = [700];
const HERO_WIDTHS = [800, 1400, 2000, 2800];
const args = process.argv.slice(2);
const heroAt = args.indexOf('--hero');
const hero = heroAt >= 0 ? args.splice(heroAt, 2)[1] : null;
const dir = path.resolve(args[0] ?? 'public/images/casa-reto');

const webp = (input, width, out, quality = 72) =>
  sharp(input).rotate().resize({ width, withoutEnlargement: true }).webp({ quality }).toFile(out);

if (hero) {
  const { width } = await sharp(hero).metadata();
  if (width < 2400) console.warn(`Warning: ${hero} is only ${width} px wide, it will look soft on large screens`);
  // The JPG is the fallback and the preview image for shared links
  await sharp(hero).rotate().resize({ width: 1600 }).jpeg({ quality: 82, mozjpeg: true }).toFile(path.join(dir, 'titel.jpg'));
  for (const w of HERO_WIDTHS) await webp(hero, w, path.join(dir, `titel-${w}.webp`), 78);
  console.log(`titel.jpg and ${HERO_WIDTHS.length} WebP sizes written to ${dir}`);
} else {
  const photos = fs.readdirSync(dir).filter((f) => /\.jpe?g$/i.test(f) && f !== 'titel.jpg');
  for (const f of photos) {
    const base = path.join(dir, f.replace(/\.jpe?g$/i, ''));
    for (const w of WIDTHS) await webp(path.join(dir, f), w, `${base}-${w}.webp`);
  }
  console.log(`${photos.length} photos made lighter in ${dir}`);
}
