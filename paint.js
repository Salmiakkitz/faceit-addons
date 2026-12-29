// How the maps in maps.js are painted: materials, light, haze and the things several maps have.
// Everything is measured from the bottom left of the window, up is negative, and a window 900
// high is 900 units.
Object.assign(faceitBg, (() => {
  'use strict';

  const { random, pick, glow } = faceitBg.parts;

  const SOLID = 0.75;        // how much of the page a painting covers
  const RESIZE_MS = 250;     // it is painted again when the window has kept its size this long

  const unitOf = size => Math.max(0.55, Math.min(1.5, size.height / 900));

  function makeCanvas(wide, high) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(wide));
    canvas.height = Math.max(1, Math.round(high));
    return canvas;
  }

  // Paints a scene once and then only shows it. paint gets a context and { w, h, u, W, H, jobs }:
  // the window's size, pixels per unit, its size in units, and what is left to paint. One job
  // is done per frame, so the page never stops for it.
  function backdrop(context, size, paint) {
    let picture = null;
    let next = null; // { picture, jobs } while it is being painted
    let changedAt = -RESIZE_MS;
    let shown = 0;
    const fits = canvas => canvas?.width === size.width && canvas.height === size.height;
    const step = seconds => {
      const { width: w, height: h } = size;
      if (!w || !h) return;
      if (next && !fits(next.picture)) next = null;
      if (!next && !fits(picture)) {
        if (`${w} ${h}` !== step.wanted) {
          if (step.wanted) changedAt = performance.now();
          step.wanted = `${w} ${h}`;
        }
        if (performance.now() - changedAt >= RESIZE_MS) {
          const u = unitOf(size);
          next = { picture: makeCanvas(w, h), jobs: [] };
          paint(next.picture.getContext('2d'), { w, h, u, W: w / u, H: h / u, jobs: next.jobs });
        }
      }
      next?.jobs.shift()?.();
      if (next && !next.jobs.length) {
        picture = next.picture;
        next = null;
      }
      if (!picture) return;
      shown = Math.min(1, shown + seconds * 3);
      size.cover = { picture, shown };
      context.globalAlpha = SOLID * shown;
      context.drawImage(picture, 0, 0, w, h);
      context.globalAlpha = 1;
    };
    step.picture = () => picture;
    return step;
  }

  // Runs draw in units from the bottom left.
  function inUnits(c, h, u, draw) {
    c.save();
    c.translate(0, h);
    c.scale(u, u);
    draw(c);
    c.restore();
  }

  // Paints straight on the picture, when it is its turn.
  const direct = (c, { h, u, jobs }, draw) => jobs.push(() => inUnits(c, h, u, draw));

  // A small picture for something that moves; draw is in units from its bottom left.
  function sprite(u, wide, high, draw) {
    const canvas = makeCanvas(wide * u, high * u);
    inUnits(canvas.getContext('2d'), canvas.height, u, draw);
    return canvas;
  }

  let speckles = null;
  function getSpeckles() {
    if (speckles) return speckles;
    speckles = makeCanvas(256, 256);
    const c = speckles.getContext('2d');
    const data = c.createImageData(256, 256);
    for (let i = 0; i < data.data.length; i += 4) {
      data.data.fill(Math.random() < 0.5 ? 0 : 255, i, i + 3);
      data.data[i + 3] = Math.random() * 34;
    }
    c.putImageData(data, 0, 0);
    return speckles;
  }

  // One layer of a painting. After draw it gets weathered, darker toward the ground, lit by
  // sun: { x, y, color, strength, reach }, and covered with haze, a color, for distance.
  const layer = (target, e, draw, options) => e.jobs.push(() => paintLayer(target, e, draw, options));

  function paintLayer(target, { w, h, u, W }, draw, { haze = '', blur = 0, sun = null, ground = 0.5 } = {}) {
    const canvas = makeCanvas(w, h);
    const c = canvas.getContext('2d');
    inUnits(c, h, u, draw);
    c.globalCompositeOperation = 'source-atop';
    for (const scale of [1, 9]) {
      c.save();
      c.scale(scale, scale);
      c.fillStyle = c.createPattern(getSpeckles(), 'repeat');
      c.fillRect(0, 0, w / scale + 1, h / scale + 1);
      c.restore();
    }
    inUnits(c, h, u, () => {
      c.fillStyle = fade(c, 0, -170, 0, 0, ['rgba(0, 0, 0, 0)', `rgba(0, 0, 0, ${ground})`]);
      c.fillRect(0, -170, W, 170);
      if (sun) glow(c, sun.x * W, sun.y, sun.reach, sun.color, sun.strength);
      if (haze) box(c, haze, 0, -h / u, W, h / u);
    });
    target.save();
    if (blur) target.filter = `blur(${blur * u}px)`;
    target.drawImage(canvas, 0, 0);
    target.restore();
  }

  // ---- Shapes ----

  function fade(c, x0, y0, x1, y1, colors) {
    const gradient = c.createLinearGradient(x0, y0, x1, y1);
    colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color));
    return gradient;
  }

  // x and y are the top left here; everywhere else y is the bottom.
  function box(c, color, x, y, wide, high) {
    c.fillStyle = color;
    c.fillRect(x, y, wide, high);
  }

  function trace(c, points) {
    c.beginPath();
    for (const [x, y] of points) c.lineTo(x, y);
    c.closePath();
  }

  function shape(c, color, points) {
    c.fillStyle = color;
    trace(c, points);
    c.fill();
  }

  function line(c, color, width, points) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    for (const [x, y] of points) c.lineTo(x, y);
    c.stroke();
  }

  function disc(c, color, x, y, radius, high = radius, turn = 0) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, radius, high, turn, 0, Math.PI * 2);
    c.fill();
  }

  const rect = (x, y, wide, high) => [[x, y], [x + wide, y], [x + wide, y - high], [x, y - high]];

  // ---- Materials: each fills the area it is given, over its color ----

  const tone = amount => (amount > 0 ? `rgba(255, 238, 208, ${amount})` : `rgba(18, 10, 4, ${-amount})`);

  const bricks = (wide, high, contrast = 0.15) => (c, x, y, W, H) => {
    let row = 0;
    for (let top = y; top < y + H; top += high, row++) {
      for (let left = x - (row % 2) * wide / 2; left < x + W; left += wide) {
        box(c, tone(random(-contrast, contrast)), left, top, wide, high);
        box(c, 'rgba(255, 242, 220, 0.14)', left + 1, top + 1, wide - 2, 1.2);
        box(c, 'rgba(0, 0, 0, 0.3)', left, top + high - 1.3, wide, 1.3);
        box(c, 'rgba(0, 0, 0, 0.24)', left + wide - 1.2, top, 1.2, high);
      }
    }
  };

  // Water marks that run down from the top.
  function streaks(c, x, y, W, H, count, color = '20, 12, 5', strength = 0.24) {
    for (let i = 0; i < count; i++) {
      const [left, long] = [x + random(0, W), H * random(0.15, 0.75)];
      box(c, fade(c, 0, y, 0, y + long, [`rgba(${color}, ${random(0.3, 1) * strength})`, `rgba(${color}, 0)`]), left, y, random(2, 13), long);
    }
  }

  // Plaster that has come off here and there, with the bricks behind it.
  const plaster = (behind = '#8a5f42') => (c, x, y, W, H) => {
    for (let i = 0; i < Math.max(2, W * H / 16000); i++) {
      const [left, top, radius] = [x + random(0, W), y + H * random(0.15, 1), random(12, 34)];
      const edge = Array.from({ length: 11 }, (_, n) => {
        const [angle, far] = [n / 11 * Math.PI * 2, radius * random(0.6, 1.1)];
        return [left + Math.cos(angle) * far * 1.4, top + Math.sin(angle) * far];
      });
      c.save();
      trace(c, edge.map(([a, b]) => [a - 1.5, b - 1.5]));
      c.fillStyle = 'rgba(0, 0, 0, 0.4)';
      c.fill();
      shape(c, behind, edge);
      c.clip();
      bricks(15, 7, 0.2)(c, left - radius * 1.7, top - radius * 1.2, radius * 3.4, radius * 2.4);
      c.restore();
    }
    for (let i = 0; i < W / 70; i++) { // cracks
      let [a, b] = [x + random(0, W), y + random(0, H * 0.6)];
      const points = Array.from({ length: 7 }, () => [a += random(-7, 7), b += random(4, 13)]);
      line(c, 'rgba(30, 18, 8, 0.4)', 0.9, points);
    }
    streaks(c, x, y, W, H, W / 14);
  };

  const planks = wide => (c, x, y, W, H) => {
    for (let left = x; left < x + W; left += wide) {
      box(c, tone(random(-0.2, 0.14)), left, y, wide, H);
      for (let i = 0; i < 4; i++) box(c, `rgba(25, 12, 4, ${random(0.08, 0.25)})`, left + random(1, wide - 1), y, random(0.5, 1.3), H);
      box(c, 'rgba(0, 0, 0, 0.55)', left + wide - 1.4, y, 1.4, H);
      box(c, 'rgba(255, 230, 190, 0.15)', left, y, 1, H);
    }
  };

  // Rows of round roof tiles.
  const tiles = (wide = 11, high = 10) => (c, x, y, W, H) => {
    let row = 0;
    for (let top = y; top < y + H; top += high, row++) {
      for (let left = x - (row % 2) * wide / 2; left < x + W; left += wide) {
        box(c, tone(random(-0.22, 0.16)), left, top, wide, high);
        box(c, fade(c, left, 0, left + wide, 0, ['rgba(0, 0, 0, 0.45)', 'rgba(255, 220, 180, 0.22)', 'rgba(0, 0, 0, 0.35)']), left, top, wide, high);
      }
      box(c, 'rgba(0, 0, 0, 0.4)', x, top + high - 2, W, 2);
    }
  };

  // Corrugated metal with rust that runs down.
  const metal = (wide = 10, rust = 0.5) => (c, x, y, W, H) => {
    for (let left = x; left < x + W; left += wide) {
      box(c, fade(c, left, 0, left + wide, 0, ['rgba(255, 255, 255, 0.16)', 'rgba(0, 0, 0, 0.05)', 'rgba(0, 0, 0, 0.32)']), left, y, wide, H);
    }
    streaks(c, x, y, W, H, W / 16, '150, 72, 24', rust);
    for (let i = 0; i < W * H / 5000 * rust; i++) disc(c, `rgba(135, 65, 25, ${random(0.15, 0.4)})`, x + random(0, W), y + random(0, H), random(2, 9), random(2, 7));
  };

  const concrete = (wide = 90, high = 62) => (c, x, y, W, H) => {
    for (let top = y; top < y + H; top += high) {
      for (let left = x; left < x + W; left += wide) {
        box(c, tone(random(-0.09, 0.07)), left, top, wide, high);
        for (const [dx, dy] of [[8, 8], [wide - 10, 8], [8, high - 10], [wide - 10, high - 10]]) disc(c, 'rgba(0, 0, 0, 0.35)', left + dx, top + dy, 1.6);
        box(c, 'rgba(0, 0, 0, 0.3)', left, top + high - 1.4, wide, 1.4);
        box(c, 'rgba(0, 0, 0, 0.25)', left + wide - 1.2, top, 1.2, high);
      }
    }
    streaks(c, x, y, W, H, W / 16);
  };

  // A shape of some material, lit from the left (or the right).
  function solid(c, points, color, material = null, isFromRight = false) {
    const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)];
    const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    c.save();
    shape(c, color, points);
    c.clip();
    material?.(c, left, top, right - left, bottom - top);
    const colors = ['rgba(255, 236, 200, 0.2)', 'rgba(0, 0, 0, 0)', 'rgba(0, 0, 0, 0.42)'];
    box(c, fade(c, left, 0, right, 0, isFromRight ? colors.reverse() : colors), left, top, right - left, bottom - top);
    c.restore();
  }

  // Something round, such as a tank or a chimney; x is its middle.
  function round(c, points, color, material = null) {
    solid(c, points, color, material);
    const xs = points.map(([x]) => x);
    const [left, right] = [Math.min(...xs), Math.max(...xs)];
    c.save();
    shape(c, fade(c, left, 0, right, 0, ['rgba(0, 0, 0, 0.45)', 'rgba(255, 255, 255, 0.22)', 'rgba(0, 0, 0, 0.1)', 'rgba(0, 0, 0, 0.5)']), points);
    c.restore();
  }

  // Draws with a shadow under it.
  function raised(c, depth, draw) {
    c.save();
    c.shadowColor = 'rgba(0, 0, 0, 0.75)';
    c.shadowBlur = depth * 1.6;
    c.shadowOffsetY = depth;
    c.shadowOffsetX = depth * 0.5;
    draw();
    c.restore();
  }

  // A stone edge along a wall.
  function ledge(c, x, y, wide, high, color) {
    raised(c, 6, () => box(c, color, x, y - high, wide, high));
    box(c, 'rgba(255, 245, 220, 0.35)', x, y - high, wide, high * 0.22);
    box(c, 'rgba(0, 0, 0, 0.3)', x, y - high * 0.25, wide, high * 0.25);
  }

  function archPath(c, x, y, wide, high) {
    c.beginPath();
    c.moveTo(x - wide / 2, y);
    c.lineTo(x - wide / 2, y - high + wide / 2);
    c.arc(x, y - high + wide / 2, wide / 2, Math.PI, 0);
    c.lineTo(x + wide / 2, y);
    c.closePath();
  }

  // A doorway with a round top, a stone frame and depth; x is its middle.
  function archway(c, x, y, wide, high, { frame = 14, stone = '#d8b888', inside = ['#0d0805', '#3a2414'] } = {}) {
    raised(c, 5, () => {
      archPath(c, x, y, wide + frame * 2, high + frame);
      c.fillStyle = stone;
      c.fill();
    });
    c.save();
    archPath(c, x, y, wide + frame * 2, high + frame);
    c.clip();
    const [middle, radius] = [y - high + wide / 2, wide / 2 + frame];
    const count = Math.max(7, Math.round(radius / 7));
    for (let i = 0; i < count; i++) { // the stones of the round part
      const [from, to] = [Math.PI + i / count * Math.PI, Math.PI + (i + 1) / count * Math.PI];
      c.fillStyle = tone(random(-0.2, 0.15));
      c.beginPath();
      c.moveTo(x, middle);
      c.arc(x, middle, radius + 2, from, to);
      c.fill();
      line(c, 'rgba(0, 0, 0, 0.4)', 1.2, [[x, middle], [x + Math.cos(from) * radius, middle + Math.sin(from) * radius]]);
    }
    for (let top = middle; top < y; top += 19) {
      for (const left of [x - radius, x + wide / 2]) {
        box(c, tone(random(-0.18, 0.13)), left, top, frame, 19);
        box(c, 'rgba(0, 0, 0, 0.4)', left, top, frame, 1.2);
      }
    }
    archPath(c, x, y, wide, high);
    c.clip();
    box(c, fade(c, 0, y - high, 0, y, inside), x - wide / 2, y - high, wide, high);
    box(c, fade(c, x + wide / 2 - 14, 0, x + wide / 2, 0, ['rgba(0, 0, 0, 0)', 'rgba(255, 225, 175, 0.4)']), x + wide / 2 - 14, y - high, 14, high);
    c.restore();
  }

  // A window with frame, sill and, if wanted, shutters; x and y are its bottom left.
  function pane(c, x, y, wide, high, { isLit = Math.random() < 0.45, shutter = '' } = {}) {
    box(c, 'rgba(0, 0, 0, 0.5)', x - 2, y - high - 2, wide + 3, high + 3);
    box(c, isLit ? fade(c, 0, y - high, 0, y, ['#ffe9a8', '#f2a33c']) : fade(c, x, y - high, x + wide, y, ['#4a5f70', '#0f161c', '#22303a']), x, y - high, wide, high);
    if (isLit) glow(c, x + wide / 2, y - high / 2, high * 1.5, '255, 190, 90', 0.35);
    const bar = Math.max(1.2, wide * 0.07);
    for (const [a, b, dx, dy] of [[x + wide / 2 - bar / 2, y - high, bar, high], [x, y - high * 0.62, wide, bar]]) box(c, '#3b2a1c', a, b, dx, dy);
    box(c, 'rgba(0, 0, 0, 0.35)', x, y - high, wide, high * 0.1);
    ledge(c, x - 4, y + 5, wide + 8, 5, '#cbb596');
    if (!shutter) return;
    for (const left of [x - wide * 0.55, x + wide * 1.05]) {
      raised(c, 3, () => box(c, shutter, left, y - high, wide * 0.5, high));
      for (let top = y - high + 3; top < y - 3; top += 4) box(c, 'rgba(0, 0, 0, 0.35)', left + 2, top, wide * 0.5 - 4, 1.6);
    }
  }

  // Many small windows of an office or a block of flats.
  function manyPanes(c, x, y, wide, high, step, chance = 0.35, colors = ['#ffdc8f', '#ffc766', '#fff0c4', '#cfe3ff']) {
    for (let top = y - high + step * 0.6; top < y - step * 0.8; top += step) {
      for (let left = x + step * 0.4; left < x + wide - step * 0.7; left += step) {
        const isLit = Math.random() < chance;
        box(c, isLit ? pick(colors) : 'rgba(8, 14, 22, 0.55)', left, top, step * 0.5, step * 0.55);
        if (!isLit) box(c, 'rgba(170, 205, 235, 0.16)', left, top, step * 0.5, step * 0.16);
      }
    }
  }

  // ---- Things several maps have ----

  function palm(c, x, y, high) {
    const at = part => [x + high * 0.17 * part * part, y - high * part];
    for (let i = 0; i < 34; i++) {
      const [[a, b], [a2, b2]] = [at(i / 34), at((i + 1) / 34)];
      const wide = high * (0.036 - 0.014 * i / 34) + (i % 2) * 1.3;
      shape(c, i % 2 ? '#7e6140' : '#6a5034', [[a - wide, b], [a + wide, b], [a2 + wide * 0.9, b2], [a2 - wide * 0.9, b2]]);
      shape(c, 'rgba(0, 0, 0, 0.35)', [[a + wide * 0.2, b], [a + wide, b], [a2 + wide * 0.9, b2], [a2 + wide * 0.3, b2]]);
    }
    const [topX, topY] = at(1);
    const fronds = Array.from({ length: 17 }, (_, i) => -Math.PI * 1.12 + (i * 0.618 % 1) * Math.PI * 1.24);
    fronds.forEach((angle, i) => {
      const long = high * random(0.36, 0.46);
      const [endX, endY] = [topX + Math.cos(angle) * long, topY + Math.sin(angle) * long * 0.55 + long * 0.38];
      const [bendX, bendY] = [topX + Math.cos(angle) * long * 0.55, topY + Math.sin(angle) * long * 0.8 - long * 0.12];
      const on = t => [(1 - t) ** 2 * topX + 2 * t * (1 - t) * bendX + t * t * endX, (1 - t) ** 2 * topY + 2 * t * (1 - t) * bendY + t * t * endY];
      const light = 24 + i * 1.5;
      for (let t = 0.1; t <= 1; t += 0.035) {
        const [a, b] = on(t);
        const leaf = long * 0.3 * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.86 + 0.25);
        for (const side of [-1, 1]) {
          line(c, `hsl(${88 + random(-12, 12)}, 38%, ${light + random(-5, 6)}%)`, high * 0.008,
            [[a, b], [a + Math.cos(angle) * leaf * 0.5 + side * leaf * 0.22, b + leaf * (0.42 + side * 0.2)]]);
        }
      }
      line(c, `hsl(75, 35%, ${light + 10}%)`, high * 0.007, Array.from({ length: 9 }, (_, n) => on(n / 8)));
    });
    for (let i = 0; i < 6; i++) disc(c, i % 2 ? '#8d5a2a' : '#6b421d', topX + random(-7, 7), topY + random(0, 9), high * 0.018);
  }

  // Leaves in the shape of a bush or a treetop, darker below; hue and spread give the color.
  function foliage(c, x, y, wide, high, { hue = 110, spread = 18, strong = 35, light = 26, leaf = 6, count = 260 } = {}) {
    for (let i = 0; i < count; i++) {
      const [angle, far] = [random(0, Math.PI * 2), Math.sqrt(Math.random())];
      const [dx, dy] = [Math.cos(angle) * far, Math.sin(angle) * far];
      const bright = light * (0.55 + 0.75 * i / count) * (1 - dy * 0.38 - dx * 0.16) + random(-3, 3);
      disc(c, `hsl(${hue + random(-spread, spread)}, ${strong}%, ${bright}%)`, x + dx * wide / 2, y - high / 2 + dy * high / 2, leaf * random(0.6, 1.3), leaf * random(0.3, 0.6), random(0, 3));
    }
  }

  function tree(c, x, y, high, options = {}) {
    const wide = high * 0.045;
    solid(c, [[x - wide, y], [x + wide, y], [x + wide * 0.5, y - high * 0.6], [x - wide * 0.5, y - high * 0.6]], '#4a3626', planks(4));
    for (const [dx, dy] of [[-0.2, 0.62], [0.2, 0.66], [0, 0.78]]) line(c, '#3f2d1f', wide * 0.6, [[x, y - high * 0.4], [x + dx * high, y - high * dy]]);
    for (const [dx, dy, part] of [[-0.2, 0.42, 0.46], [0.2, 0.44, 0.46], [0, 0.56, 0.56]]) {
      foliage(c, x + dx * high, y - high * dy, high * part, high * part * 0.8, { leaf: high * 0.02, ...options });
    }
  }

  function pine(c, x, y, high, light = 14) {
    box(c, '#2c2119', x - high * 0.015, y - high * 0.2, high * 0.03, high * 0.2);
    for (let i = 0; i < 9; i++) {
      const [wide, top] = [high * 0.24 * (1 - i / 9.5), y - high * (0.12 + i * 0.1)];
      const edge = Array.from({ length: 9 }, (_, n) => [x - wide + n / 8 * wide * 2, top + (n % 2 ? 0 : high * 0.03) + random(-1, 2)]);
      shape(c, `hsl(${135 + random(-8, 8)}, 24%, ${light * (0.75 + i * 0.05)}%)`, [...edge, [x, top - high * 0.17]]);
      shape(c, 'rgba(0, 0, 0, 0.25)', [[x, top], ...edge.slice(5), [x, top - high * 0.17]]);
    }
  }

  function crate(c, x, y, side) {
    raised(c, 8, () => box(c, '#8a6137', x, y - side, side, side));
    solid(c, rect(x, y, side, side), '#a0713f', planks(side / 6));
    c.save();
    trace(c, rect(x, y, side, side));
    c.clip();
    const edge = side * 0.13;
    raised(c, 2, () => line(c, '#7c5530', edge, [[x, y - side], [x + side, y]]));
    for (const [a, b, wide, high] of [[x, y - side, side, edge], [x, y - edge, side, edge], [x, y - side, edge, side], [x + side - edge, y - side, edge, side]]) {
      raised(c, 2, () => box(c, '#b0824d', a, b, wide, high));
      box(c, 'rgba(255, 235, 200, 0.18)', a, b, wide, 1.5);
    }
    for (const dx of [0.06, 0.94]) for (const dy of [0.06, 0.94]) disc(c, '#3a2a1a', x + side * dx, y - side * dy, 1.8);
    c.restore();
  }

  function barrel(c, x, y, wide, high, color, sign = false) {
    round(c, rect(x, y, wide, high), color, metal(wide * 2, 0.7));
    for (const part of [0.02, 0.34, 0.66, 0.97]) {
      box(c, 'rgba(255, 255, 255, 0.2)', x - 1, y - high * part - 2, wide + 2, 1.4);
      box(c, 'rgba(0, 0, 0, 0.45)', x - 1, y - high * part - 0.6, wide + 2, 2);
    }
    if (sign) trefoil(c, x + wide / 2, y - high / 2, wide * 0.26, '#1c1a10');
  }

  // The sign for radiation.
  function trefoil(c, x, y, radius, color) {
    c.fillStyle = color;
    for (let i = 0; i < 3; i++) {
      const angle = -Math.PI / 6 + i * Math.PI * 2 / 3;
      c.beginPath();
      c.arc(x, y, radius, angle - Math.PI / 6, angle + Math.PI / 6);
      c.arc(x, y, radius * 0.32, angle + Math.PI / 6, angle - Math.PI / 6, true);
      c.fill();
    }
    disc(c, color, x, y, radius * 0.19);
  }

  // Loose stones, sand or gravel along the ground.
  function pebbles(c, x, y, wide, high, count, colors) {
    for (let i = 0; i < count; i++) {
      const [left, top, radius] = [x + random(0, wide), y - random(0, high), random(1, 3.6)];
      disc(c, 'rgba(0, 0, 0, 0.45)', left + 1, top + 1.2, radius, radius * 0.7);
      disc(c, pick(colors), left, top, radius, radius * 0.7);
    }
  }

  // Lines of carved signs.
  function carvings(c, x, y, wide, high, step, color = 'rgba(30, 18, 6, 0.6)') {
    c.strokeStyle = color;
    c.lineWidth = Math.max(1, step * 0.1);
    const s = step * 0.3;
    const SIGNS = [
      () => c.arc(0, 0, s * 0.7, 0, Math.PI * 2),
      () => { c.moveTo(-s, 0); c.quadraticCurveTo(0, -s * 1.3, s, 0); c.quadraticCurveTo(0, s * 0.9, -s, 0); c.moveTo(s * 0.2, 0); c.lineTo(s * 0.6, s * 1.2); },
      () => { c.moveTo(-s, 0); for (let i = 1; i < 6; i++) c.lineTo(-s + i * s * 0.4, i % 2 ? -s * 0.6 : s * 0.3); },
      () => { c.moveTo(0, s); c.lineTo(0, -s * 0.2); c.moveTo(-s * 0.7, s * 0.1); c.lineTo(s * 0.7, s * 0.1); c.ellipse(0, -s * 0.7, s * 0.35, s * 0.5, 0, Math.PI / 2, Math.PI * 2.5); },
      () => { c.moveTo(-s, s * 0.8); c.quadraticCurveTo(-s, -s, 0, -s * 0.7); c.lineTo(s * 0.7, -s * 0.4); c.moveTo(0, -s * 0.7); c.lineTo(s * 0.3, s * 0.9); },
      () => c.rect(-s * 0.7, -s * 0.7, s * 1.4, s * 1.3),
    ];
    for (let top = y - high + step / 2; top < y; top += step) {
      for (let left = x + step / 2; left < x + wide; left += step) {
        c.save();
        c.translate(left, top);
        c.beginPath();
        pick(SIGNS)();
        c.stroke();
        c.restore();
      }
    }
  }

  return {
    paint: {
      unitOf, backdrop, inUnits, direct, sprite, layer, fade, box, trace, shape, line, disc, rect, tone, bricks, streaks, plaster, planks, tiles,
      metal, concrete, solid, round, raised, ledge, archPath, archway, pane, manyPanes, palm, foliage, tree, pine, crate, barrel,
      trefoil, pebbles, carvings, speckles: getSpeckles,
    },
  };
})());
