import { DescentCanvas } from './descent-canvas.js';

let city;
self.onmessage = ({ data }) => {
  if (data.type === 'init') {
    city = new DescentCanvas(data.canvas, data.theme, data.sky, data.trees, data.riders);
    data.sky.close();
    data.trees.close();
    self.postMessage({ type: 'ready' });
  } else if (data.type === 'draw') {
    const begin = performance.now();
    city.render(data);
    self.postMessage({ type: 'present', ms: performance.now() - begin, generation: data.generation });
  }
};
