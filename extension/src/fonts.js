// The app's fonts (Silver for English words, IBM Plex Sans Thai for text), bundled as bytes by esbuild so they load
// with no network request: a streaming site's CSP can't block them, and no web_accessible_resources are needed.
// Shadow DOM can't declare @font-face, so they are added to the page's own font set under private names.
import silver from '../../public/fonts/silver-latin.woff2';
import thai400 from '../../node_modules/@fontsource/ibm-plex-sans-thai/files/ibm-plex-sans-thai-thai-400-normal.woff2';
import thai600 from '../../node_modules/@fontsource/ibm-plex-sans-thai/files/ibm-plex-sans-thai-thai-600-normal.woff2';
import latin400 from '../../node_modules/@fontsource/ibm-plex-sans-thai/files/ibm-plex-sans-thai-latin-400-normal.woff2';
import latin600 from '../../node_modules/@fontsource/ibm-plex-sans-thai/files/ibm-plex-sans-thai-latin-600-normal.woff2';

const THAI = 'U+0E01-0E5B, U+200B-200D, U+25CC';
const LATIN = 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+2074, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD';
const SILVER = 'U+0020-007E, U+00B7, U+00D7, U+2013-2014, U+2018-201D, U+2026, U+2190-2193, U+2605, U+266A';

export const PIXEL = '"SubBricks Silver", "SubBricks Plex", system-ui, sans-serif';
export const TEXT = '"SubBricks Plex", system-ui, sans-serif';

export function loadFonts(doc = document) {
  const add = (family, bytes, weight, unicodeRange) =>
    new FontFace(family, bytes, { weight, unicodeRange, display: 'swap' }).load().then(f => doc.fonts.add(f)).catch(() => {});
  add('SubBricks Silver', silver, '400', SILVER);
  add('SubBricks Plex', thai400, '400', THAI); add('SubBricks Plex', thai600, '600', THAI);
  add('SubBricks Plex', latin400, '400', LATIN); add('SubBricks Plex', latin600, '600', LATIN);
}
