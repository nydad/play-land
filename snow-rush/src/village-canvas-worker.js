import { VillageCanvas } from './village-canvas.js';

let village;
self.onmessage = ({ data }) => {
  if (data.type === 'init') {
    village = new VillageCanvas(data.canvas, data.theme, data.sky, data.trees, data.riders);
    data.sky.close();
    data.trees.close();
    self.postMessage({ type: 'ready' });
  } else if (data.type === 'draw') {
    const begin = performance.now();
    village.render(data);
    self.postMessage({ type: 'present', ms: performance.now() - begin, generation: data.generation });
  }
};
