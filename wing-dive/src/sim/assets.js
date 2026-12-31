import { gunzipSync } from 'three/examples/jsm/libs/fflate.module.js';
import { MATERIALS, BIOMES, source, reliefFile } from './biomes.js';
import { bindRelief, Relief, decode } from './dem.js';
import { settlement, installContacts } from './settlement.js';
import { orthophoto } from './fields.js';
import { World } from './world.js';

const bitmap = new Map();
// Reuse the common materials without keeping the other seven panoramas or
// twelve decoded pilot sheets alive on a phone after repeated site changes.
export function selectImages(sky, sprites) {
  for (const file of bitmap.keys())
    if (file !== sky && !MATERIALS.includes(file) && !sprites.includes(file)) bitmap.delete(file);
}
export function picture(name) {
  if (!bitmap.has(name)) {
    const promise = new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = async () => {
        if (img.decode) await img.decode().catch(() => {});
        resolve(img);
      };
      img.onerror = () => {
        if (bitmap.get(name) === promise) bitmap.delete(name);
        reject(Error('Could not load ' + name));
      };
      img.src = source(name);
    });
    bitmap.set(name, promise);
  }
  return bitmap.get(name);
}
export async function reliefBytes(name) {
  if (globalThis.packed?.[name]) {
    const text = atob(globalThis.packed[name].split(',')[1]);
    const data = new Uint8Array(text.length);
    for (let i = 0; i < text.length; i++) data[i] = text.charCodeAt(i);
    return data;
  }
  const response = await fetch(source(name));
  if (!response.ok) throw Error('Site data ' + response.status);
  return new Uint8Array(await response.arrayBuffer());
}
export async function unpack(id) {
  const data = await reliefBytes(reliefFile(id));
  let bytes;
  if (data[0] === 87) bytes = data;
  else if (typeof DecompressionStream === 'function') {
    const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'));
    bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  } else bytes = gunzipSync(data);
  const { dem, shade, guide } = decode(bytes, id);
  const world = bindRelief(new World(id), new Relief(dem));
  world.guide = guide;
  return { world, shade };
}
export async function loadSite(id) {
  const info = BIOMES[id];
  const [earth, sky, maps] = await Promise.all([unpack(id), picture(info.sky), Promise.all(MATERIALS.map(picture))]);
  const { features, paths } = settlement(earth.world, earth.shade);
  installContacts(earth.world, features);
  const photo = orthophoto(earth.world, features, paths, info);
  return { ...earth, info, sky, maps, features, photo };
}
