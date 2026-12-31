import { surveySite } from './prepare.js';
import { packFeatures } from './features.js';
import { RasterView, startCpu } from './raster-view.js';

// Acknowledge startup before the main thread releases the blob URL.
postMessage({ kind: 'ready' });
let cpu = null,
  output = null;
let generation = 0;
let sprites = null;
const free = (obj) => {
  if (obj) for (const img of Object.values(obj)) img?.close?.();
};
onmessage = async (evt) => {
  const m = evt.data;
  const { gen, kind } = m;
  try {
    if (kind === 'setup') {
      generation = gen;
      const data = surveySite(m.id, m.dem, m.shade);
      const rows = packFeatures(data.features);
      data.world.guide = m.guide;
      data.world.slot = m.id === 1 && !!m.slot;
      const payload = { gen, kind: 'data', rows };
      const transfer = [rows.buffer];
      if (m.raster) {
        const api = cpu?.api || (await startCpu());
        if (gen !== generation) return;
        cpu?.sky?.close?.();
        cpu?.dispose();
        output ??= new OffscreenCanvas(1, 1);
        free(sprites);
        sprites = m.sprites;
        const r = (cpu = new RasterView(output, api));
        r.init({ ...data, maps: m.maps, sky: m.sky }, m.kit, sprites);
        free(m.maps);
      } else {
        payload.photo = data.photo;
        payload.mesh = data.mesh;
        transfer.push(data.photo.buffer, data.mesh.xyz.buffer, data.mesh.attrs.buffer);
      }
      postMessage(payload, transfer);
    } else if (kind === 'track' && gen === generation && cpu) {
      cpu.track = m.track;
    } else if (kind === 'frame' && gen === generation) {
      const t = performance.now();
      cpu.draw(m.p, m.c, m.w, m.h, m.t, m.first, m.guide);
      const image = output.transferToImageBitmap();
      postMessage({ kind: 'frame', gen, image, number: m.number, ms: performance.now() - t }, [image]);
    }
  } catch (error) {
    postMessage({ kind: 'error', gen, message: error.message, stack: error.stack });
  }
};
