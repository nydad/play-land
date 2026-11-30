// The world tags (plot tags, hill signs, alert bubbles) ride one panning layer. The camera follows the hero, so every
// tag on the field moves about the same few pixels a frame: one write of the layer's translate carries them all, and a
// tag is rewritten only once it has drifted more than a pixel from where it should stand (the depth of the field
// moves the near ones a little faster than the far ones). Before this each tag wrote its own translate every frame: at
// stage 20 on a phone that was about 100 style writes a second, and each is a style recalculation.
//
// put(node, x, y) queues a tag at the screen position it should show; flush() writes what changed, once per frame.
// A tag that was not queued last frame (hidden, or new) is written outright and does not steer the layer.
export function makePan(layer, pixels = []) {
  let panX = 0, panY = 0, frame = 0, count = 0, dx = new Float64Array(64), dy = new Float64Array(64);
  const nodes = [], xs = [], ys = [];
  const px = v => pixels[v] ?? v + 'px';
  // The lower middle of a few numbers.
  function median(values, n) {
    for (let i = 1; i < n; i++) { const v = values[i]; let j = i - 1; for (; j >= 0 && values[j] > v; j--) values[j + 1] = values[j]; values[j + 1] = v; }
    return values[(n - 1) >> 1];
  }
  return {
    put(node, x, y) {
      node._agSX = xs[count] = Math.round(x);
      node._agSY = ys[count] = Math.round(y);
      nodes[count++] = node;
    },
    flush() {
      frame++;
      if (count > dx.length) { dx = new Float64Array(count * 2); dy = new Float64Array(count * 2); }
      let fresh = 0;
      for (let i = 0; i < count; i++) {
        const n = nodes[i];
        if (n._agFrame === frame - 1) { dx[fresh] = xs[i] - n._agX - panX; dy[fresh++] = ys[i] - n._agY - panY; }
      }
      if (fresh) {
        const x = panX + median(dx, fresh), y = panY + median(dy, fresh);
        if (x !== panX || y !== panY) { panX = x; panY = y; layer.style.translate = px(x) + ' ' + px(y); }
      }
      let writes = 0;
      for (let i = 0; i < count; i++) {
        const n = nodes[i], x = xs[i] - panX, y = ys[i] - panY;
        if (n._agFrame !== frame - 1 || Math.abs(x - n._agX) > 1 || Math.abs(y - n._agY) > 1) {
          n._agX = x; n._agY = y; n.style.translate = px(x) + ' ' + px(y); writes++;
        }
        n._agFrame = frame;
        nodes[i] = null;
      }
      count = 0;
      return writes;
    },
  };
}
