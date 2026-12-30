// Same sky, clipping distances, lighting and course for every renderer.
export const regions = [
  ['빙하 협곡', 'peak', 'slipstream', 0x11569b, 0.52],
  ['붉은 사암', 'wing-canyon', 'redshift', 0x404477, 0.41],
  ['폭포의 만', 'wing-fjord', 'polarlight', 0x00579f, 0.5],
  ['마천루', 'newyork', 'redshift', 0x6531a5, 0.57],
  ['히말라야', 'himalaya', 'slipstream', 0x0570b9, 0.54],
  ['하버 브리지', 'sydney', 'redshift', 0x2283de, 0.54],
  ['단풍 고개', 'wing-maple', 'slipstream', 0x243e66, 0.49],
  ['오로라', 'night', 'polarlight', 0x070940, 0.55],
].map(([title, sky, song, zenith, horizon], i) => ({
  title,
  file: sky + '.webp',
  song: 'wing-' + song + '.mp3',
  zenith,
  horizon,
  number: String(i + 1).padStart(2, '0'),
}));

export const source = (file) => window.packed?.[file] || 'assets/' + file;
export async function pictures(names) {
  const assets = {};
  await Promise.all(
    names.map(async (name) => {
      const img = new Image();
      await new Promise((ok, fail) => {
        img.onload = ok;
        img.onerror = () => fail(Error('Could not load ' + name));
        img.src = source(name);
      });
      if (img.decode) await img.decode().catch(() => {});
      assets[name] = img;
    }),
  );
  return assets;
}
