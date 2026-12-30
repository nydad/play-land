import { SoftScene } from './soft-scene.js';
import { FlightWorld } from './world.js';
let scene;
self.onmessage = async ({ data }) => {
  try {
    if (data.screen) {
      scene = await SoftScene.create(data.screen, new FlightWorld(data.course), data.kit, data.files, (progress) =>
        self.postMessage({ progress }),
      );
      self.postMessage({ ready: true });
    } else if (data.resize) scene.resize(...data.resize);
    else if (data.hands) Object.assign(scene.assets, data.hands);
    else if (data.f) {
      const t = performance.now();
      scene.draw(data.f);
      self.postMessage({ frame: true, gloves: !!scene.assets.leftHand, ms: performance.now() - t });
    }
  } catch (err) {
    self.postMessage({ error: err.message });
  }
};
