// A scene for each map, with something it is known for. The buildings are painted once, with the
// materials and light in paint.js; what moves is drawn on top.
(() => {
  'use strict';

  const { hit, poke } = faceitBg;
  const { random, pick, glow, clouds, stars, together, molotov, sand, drizzle, fireflies, leaves, reactor } = faceitBg.parts;
  const {
    unitOf, backdrop, inUnits, direct, sprite, layer, fade, box, trace, shape, line, disc, rect, tone, bricks, streaks, plaster, planks, tiles,
    metal, concrete, solid, round, raised, ledge, archPath, archway, pane, manyPanes, palm, foliage, tree, pine, crate, barrel,
    trefoil, pebbles, carvings,
  } = faceitBg.paint;

  // A light sky that ends some way up, so the page above stays as it is.
  const sky = (c, e, color, strength, usual) => direct(c, e, () => {
    const high = rowsOf(e) ? usual * 1.25 * e.H / 900 : usual;
    box(c, fade(c, 0, 0, 0, -high, [`rgba(${color}, ${strength})`, `rgba(${color}, ${strength * 0.45})`, `rgba(${color}, 0)`]), 0, -high, e.W, high);
  });

  // ---- Windows that aren't wide: 4:3, 3:4 and 9:16 ----
  // There is room above a map, so more of its scenery is stacked behind it, row above row, like
  // houses up a hill. A wide window has no rows.

  const ROW = 235; // from one row to the next
  const FIRST_ROW = 330;

  function rowsOf({ W, H }) {
    const wide = W / H;
    if (wide > 1.5) return 0;
    return Math.max(wide > 1.05 ? 1 : wide > 0.65 ? 2 : 3, Math.min(6, Math.floor((H - 450) / 270)));
  }
  const windowOf = size => ({ W: size.width / unitOf(size), H: size.height / unitOf(size) });

  // The ground of row i at x, and how large things are there.
  const rowTop = (i, x) => -FIRST_ROW - i * ROW - 15 * Math.sin(x / 130 + i * 2) - 7 * Math.sin(x / 47 + i);
  const rowScale = i => Math.max(0.42, 0.74 - i * 0.09);

  // draw(t, at, i, isLast, bury) fills a row, the farthest first. at(x, paint) paints something that
  // stands on its ground at x, and bury covers the lower edge of what is wide with ground. color is the ground, haze what the distance looks like.
  function stack(c, e, { color, haze, sun = null }, draw) {
    const { W } = e;
    const rows = rowsOf(e);
    for (let i = rows - 1; i >= 0; i--) {
      layer(c, e, t => {
        const ground = Array.from({ length: Math.ceil(W / 20) + 2 }, (_, n) => [n * 20, rowTop(i, n * 20)]);
        const top = -FIRST_ROW - i * ROW;
        const at = (x, paint) => {
          t.save();
          t.translate(x, rowTop(i, x) + 5);
          t.scale(rowScale(i), rowScale(i));
          paint(t);
          t.restore();
        };
        const fill = down => color && shape(t, fade(t, 0, top - 20, 0, top + ROW, [color, '#0b0a0a']), [[0, 0], ...ground.map(([x, y]) => [x, y + down]), [W + 20, 0]]);
        fill(0);
        draw(t, at, i, i === rows - 1, () => fill(20));
      }, { haze: `rgba(${haze}, ${Math.min(0.75, 0.3 + i * 0.12)})`, blur: 0.4 + i * 0.3, sun, ground: 0 });
    }
  }

  // Calls paint(x) along a row, with a random step between the two numbers.
  function along(W, [from, to], paint) {
    for (let x = random(-20, 30); x < W + 20; x += random(from, to)) paint(x);
  }

  // Draws in units on the page, for what moves.
  const live = (context, size, draw) => {
    const u = unitOf(size);
    inUnits(context, size.height, u, () => draw(size.width / u, u));
  };

  // A place in units as pixels of the page, for clicks: x, y and how far it reaches.
  const spot = (size, x, y, reach) => {
    const u = unitOf(size);
    return [x * u, size.height + y * u, reach * u];
  };
  const wideOf = size => size.width / unitOf(size);

  // Low houses with flat roofs, for the distance.
  function town(c, W, low, high, colors) {
    for (let x = -30; x < W;) {
      const [wide, tall] = [random(60, 130), random(low, high)];
      solid(c, rect(x, 0, wide, tall), pick(colors), plaster());
      ledge(c, x - 3, -tall + 7, wide + 6, 7, pick(colors));
      for (let left = x + 14; left < x + wide - 20; left += 28) if (Math.random() < 0.6) pane(c, left, -tall + 56, 11, 19);
      x += wide * random(0.8, 1.05);
    }
  }

  // ---- Dust 2: the big doors with light between them, in a sandstorm ----

  function dust2(context, size) {
    let time = 0;
    const paint = (c, e) => {
      const { W } = e;
      const sun = { x: 0.9, y: -760, color: '255, 216, 140', strength: 0.45, reach: 1000 };
      sky(c, e, '226, 172, 98', 0.55, 620);
      const TOWN = ['#b08a5c', '#c19a68', '#a37d50', '#cba36c'];
      stack(c, e, { color: '#a07c4c', haze: '128, 96, 58', sun }, (t, at, i, isLast) => {
        along(W, [80, 150], x => at(x, () => {
          const [wide, high] = [random(90, 170), random(90, 210)];
          solid(t, rect(0, 30, wide, high + 30), pick(TOWN), plaster('#94683f'));
          ledge(t, -5, -high + 9, wide + 10, 10, '#dcb983');
          for (let a = 18; a < wide - 26; a += 42) pane(t, a, -high + 66, 18, 30);
        }));
        along(W, [190, 330], x => at(x, () => palm(t, 0, 20, random(170, 240))));
        if (!isLast) return;
        at(W * 0.42, () => { // the fort on the top
          solid(t, rect(-170, 40, 340, 220), '#bd905a', bricks(30, 15));
          for (let a = -170; a < 165; a += 38) solid(t, rect(a, -178, 24, 24), '#cfa56e', bricks(12, 8));
          for (const a of [-196, 142]) {
            solid(t, rect(a, 40, 54, 300), '#c89c64', bricks(27, 14));
            ledge(t, a - 6, -252, 66, 11, '#e0bd88');
          }
          archway(t, 0, 0, 62, 104, { frame: 12, stone: '#d8b27a', inside: ['#0a0603', '#6b4a26'] });
          disc(t, '#8f7a4e', 0, -182, 58, 62);
          box(t, '#bd905a', -60, -182, 120, 20);
        });
      });
      layer(c, e, t => {
        town(t, W, 130, 260, ['#b08a5c', '#c19a68', '#a37d50']);
        round(t, rect(W * 0.3, 0, 34, 390), '#c8a472', bricks(17, 9));
        ledge(t, W * 0.3 - 7, -330, 48, 9, '#dcbb8a');
        disc(t, '#8f7a4e', W * 0.3 + 17, -390, 19, 24);
      }, { haze: 'rgba(222, 176, 112, 0.5)', blur: 1.3, sun });
      layer(c, e, t => {
        palm(t, W * 0.47, -60, 300);
        palm(t, W * 0.97, -60, 250);
        solid(t, rect(0, 0, W, 138), '#b38650', bricks(36, 18));
        ledge(t, 0, -132, W, 13, '#d5b07a');
        // the house on the left
        solid(t, rect(-20, 0, W * 0.24, 232), '#c39a66', plaster('#94683f'));
        ledge(t, -20, -222, W * 0.24 + 10, 13, '#dcb983');
        for (const x of [0.03, 0.1, 0.17]) pane(t, W * x, -140, 26, 44, { shutter: '#4f7470' });
        // the gate
        const x = W * 0.75;
        solid(t, rect(x - 250, 0, 500, 330), '#c0935a', bricks(40, 20));
        solid(t, rect(x - 250, -190, 500, 140), '#cba36c', plaster('#a0713f'));
        for (const dx of [-250, 206]) solid(t, rect(x + dx, 0, 44, 345), '#cda56e', bricks(44, 24, 0.12));
        ledge(t, x - 262, -318, 524, 16, '#e0bd88');
        ledge(t, x - 256, -186, 512, 11, '#dab47c');
        for (let left = x - 260; left < x + 250; left += 56) solid(t, rect(left, -332, 36, 32), '#d3aa72', bricks(18, 10));
        for (const dx of [-178, 142]) pane(t, x + dx, -222, 32, 52, { shutter: '#6d4b2c' });
        archway(t, x, 0, 196, 262, { frame: 21, stone: '#d8b27a', inside: ['#0a0603', '#1d1209', '#6b4a26'] });
        const door = (points, dark) => {
          raised(t, 7, () => shape(t, '#5b3b20', points));
          solid(t, points, '#7d5530', planks(13), dark);
        };
        door([[x - 94, 0], [x - 16, 0], [x - 16, -186], [x - 94, -190]], false);
        door([[x + 24, 6], [x + 94, 0], [x + 94, -190], [x + 24, -178]], true); // this one is open a little
        for (const y of [-38, -96, -154]) {
          for (const [left, wide] of [[x - 92, 74], [x + 25, 68]]) {
            box(t, '#2f241a', left, y, wide, 9);
            box(t, 'rgba(255, 225, 180, 0.2)', left, y, wide, 1.5);
            for (let i = 6; i < wide; i += 15) disc(t, '#8b7355', left + i, y + 4.5, 1.9);
          }
        }
        line(t, 'rgba(25, 16, 8, 0.8)', 1.6, Array.from({ length: 20 }, (_, i) => [W * 0.22 + i / 19 * (x - 250 - W * 0.22), -225 - 85 * i / 19 + 42 * Math.sin(i / 19 * Math.PI)]));
      }, { sun });
      layer(c, e, t => {
        shape(t, fade(t, 0, -40, 0, 0, ['#d2a868', '#8d6a3c']), [[0, 0], [0, -34], [W * 0.2, -20], [W * 0.45, -30], [W * 0.62, -14], [W * 0.85, -16], [W, -32], [W, 0]]);
        pebbles(t, 0, 0, W, 24, 260, ['#c99d61', '#a47a46', '#8b6538']);
        crate(t, W * 0.07, -8, 96);
        crate(t, W * 0.085, -104, 70);
        crate(t, W * 0.07 + 108, -4, 72);
        barrel(t, W * 0.53, -5, 44, 66, '#5d7a76');
        barrel(t, W * 0.53 + 50, -2, 44, 66, '#9a4f32');
      }, { sun, ground: 0.35 });
    };
    const knock = poke(size, 'dust2');
    const drawLight = seconds => {
      time += seconds;
      const open = knock(seconds, ...spot(size, wideOf(size) * 0.75 + 4, -95, 110));
      live(context, size, W => {
        const light = 0.8 + 0.12 * Math.sin(time * 1.3);
        if (open) glow(context, W * 0.75 + 4, -95, 170 + 240 * open, '255, 226, 160', open * 0.7);
        glow(context, W * 0.9, -800, 300, '255, 220, 145', 0.3);
        shape(context, fade(context, 0, -186, 0, 0, [`rgba(255, 238, 190, ${light})`, `rgba(255, 205, 120, ${light})`]), [[W * 0.75 - 15, 0], [W * 0.75 + 23, 5], [W * 0.75 + 23, -178], [W * 0.75 - 15, -186]]);
        glow(context, W * 0.75 + 4, -95, 170, '255, 214, 135', light * 0.5);
        shape(context, fade(context, 0, -10, 0, 20, [`rgba(255, 225, 150, ${light * 0.5})`, 'rgba(255, 225, 150, 0)']), [[W * 0.75 - 15, -6], [W * 0.75 + 23, -6], [W * 0.75 + 70, 20], [W * 0.75 - 90, 20]]);
      });
    };
    return together(backdrop(context, size, paint), drawLight, sand(context, size));
  }

  // ---- Mirage: the palace at sunset, and the market ----

  function mirage(context, size) {
    let time = 0;
    const MOSAIC = ['#2f7f86', '#e3c98f', '#1f4f6b', '#b8542f', '#e9dfc6'];
    const mosaic = (c, x, y, wide, high, step) => {
      for (let top = y - high; top < y; top += step) {
        for (let left = x; left < x + wide; left += step) {
          const n = Math.round((left - x) / step) + Math.round((top - y) / step);
          shape(c, MOSAIC[((n % 5) + 5) % 5], [[left + step / 2, top], [left + step, top + step / 2], [left + step / 2, top + step], [left, top + step / 2]]);
        }
      }
      box(c, 'rgba(0, 0, 0, 0.25)', x, y - 2, wide, 2);
    };
    const dome = (c, x, y, radius) => {
      c.save();
      c.beginPath();
      c.moveTo(x - radius, y);
      c.bezierCurveTo(x - radius * 1.25, y - radius * 0.9, x - radius * 0.35, y - radius * 1.25, x, y - radius * 1.6);
      c.bezierCurveTo(x + radius * 0.35, y - radius * 1.25, x + radius * 1.25, y - radius * 0.9, x + radius, y);
      c.fillStyle = '#2f8287';
      c.fill();
      c.clip();
      tiles(9, 7)(c, x - radius * 1.2, y - radius * 1.6, radius * 2.4, radius * 1.6);
      const light = c.createRadialGradient(x - radius * 0.4, y - radius * 0.8, 0, x, y - radius * 0.5, radius * 1.4);
      light.addColorStop(0, 'rgba(255, 225, 180, 0.55)');
      light.addColorStop(0.5, 'rgba(0, 0, 0, 0)');
      light.addColorStop(1, 'rgba(5, 10, 25, 0.75)');
      box(c, light, x - radius * 1.3, y - radius * 1.7, radius * 2.6, radius * 1.7);
      c.restore();
      line(c, '#e8bf58', 3, [[x, y - radius * 1.55], [x, y - radius * 1.55 - 34]]);
      for (const [dy, r] of [[8, 5], [19, 3.6], [28, 2.4]]) disc(c, '#f0cd70', x, y - radius * 1.55 - dy, r);
    };
    const stall = (c, x, colors) => {
      for (const dx of [6, 176]) solid(c, rect(x + dx, 0, 8, 150), '#6b4a30', planks(4));
      box(c, 'rgba(0, 0, 0, 0.45)', x + 14, -120, 162, 66);
      solid(c, rect(x - 2, 0, 194, 54), '#8a6038', planks(16));
      ledge(c, x - 8, -52, 206, 8, '#a97a4a');
      for (let i = 0; i < 5; i++) { // baskets of fruit
        const [left, color] = [x + 8 + i * 37, pick(['#e08a2a', '#c23b2b', '#7f9b3a', '#e7c247', '#8a3b57'])];
        solid(c, [[left + 4, -58], [left + 28, -58], [left + 33, -74], [left - 1, -74]], '#a87843', bricks(6, 4, 0.25));
        for (let n = 0; n < 11; n++) {
          const [a, b] = [left + 3 + random(0, 26), -75 - random(0, 10)];
          disc(c, color, a, b, 4.6);
          disc(c, 'rgba(255, 255, 255, 0.35)', a - 1.4, b - 1.6, 1.4);
          disc(c, 'rgba(0, 0, 0, 0.2)', a + 1.4, b + 1.8, 3);
        }
      }
      raised(c, 9, () => shape(c, colors[0], [[x + 4, -176], [x + 186, -176], [x + 204, -128], [x - 14, -128]]));
      for (let i = 0; i < 9; i++) {
        const [a, b, a2, b2] = [x + 4 + i * 182 / 9, x + 4 + (i + 1) * 182 / 9, x - 14 + i * 218 / 9, x - 14 + (i + 1) * 218 / 9];
        const color = colors[i % 2];
        shape(c, color, [[a, -176], [b, -176], [b2, -128], [a2, -128]]);
        shape(c, fade(c, a2, 0, b2, 0, ['rgba(255, 240, 210, 0.2)', 'rgba(0, 0, 0, 0.3)']), [[a, -176], [b, -176], [b2, -128], [a2, -128]]);
        c.fillStyle = color;
        c.beginPath();
        c.arc((a2 + b2) / 2, -129, (b2 - a2) / 2, 0, Math.PI);
        c.fill();
        c.fillStyle = 'rgba(0, 0, 0, 0.28)';
        c.fill();
      }
    };
    const paint = (c, e) => {
      const { W } = e;
      const sun = { x: 0.52, y: -330, color: '255, 150, 80', strength: 0.5, reach: 950 };
      sky(c, e, '232, 104, 66', 0.75, 640);
      const rows = rowsOf(e);
      const set = rows ? FIRST_ROW + (rows - 1) * ROW + 165 : 290; // the sun, over the last row
      direct(c, e, () => {
        glow(c, W * 0.5, -set, 330, '255, 180, 100', 0.55);
        disc(c, fade(c, 0, -set - 46, 0, -set + 46, ['rgba(255, 226, 170, 0.95)', 'rgba(255, 150, 90, 0.35)']), W * 0.5, -set, 46);
      });
      stack(c, e, { color: '#8a5546', haze: '104, 46, 48', sun }, (t, at, i, isLast) => {
        along(W, [90, 160], x => at(x, () => {
          const [wide, high] = [random(100, 170), random(100, 200)];
          solid(t, rect(0, 30, wide, high + 30), pick(['#b98766', '#c9987a', '#a8705a', '#d0a07c']), plaster('#8f5a40'));
          ledge(t, -5, -high + 9, wide + 10, 10, '#ecc9a0');
          const kind = Math.random();
          if (kind < 0.35) dome(t, wide / 2, -high, wide * 0.27);
          else if (kind < 0.6) mosaic(t, 4, -high + 32, wide - 8, 20, 10);
          for (let a = 28; a < wide - 16; a += 46) archway(t, a, -high + 88, 20, 40, { frame: 5, stone: '#e6bf97', inside: Math.random() < 0.5 ? ['#ffe2a0', '#ffb04a'] : ['#160a08', '#4a2015'] });
        }));
        along(W, [230, 380], x => at(x, () => palm(t, 0, 20, random(170, 230))));
        if (!isLast) return;
        for (const place of [0.2, 0.84]) at(W * place, () => { // slim towers on the top
          solid(t, rect(-20, 30, 40, 330), '#c49170', bricks(20, 11, 0.13));
          ledge(t, -28, -206, 56, 10, '#ecc9a0');
          archway(t, 0, -232, 16, 38, { frame: 4, stone: '#ecc9a0', inside: ['#ffe2a0', '#ffb04a'] });
          dome(t, 0, -298, 20);
        });
      });
      layer(c, e, t => town(t, W, 120, 270, ['#a06a5c', '#b57d66', '#8f5b55']), { haze: 'rgba(196, 92, 84, 0.5)', blur: 1.4, sun });
      layer(c, e, t => {
        palm(t, W * 0.4, -40, 330);
        solid(t, rect(0, 0, W, 118), '#b98766', plaster('#8f5a40'));
        ledge(t, 0, -112, W, 11, '#dcb48e');
        const x = W * 0.735; // the palace
        dome(t, x - 165, -262, 48);
        dome(t, x + 165, -262, 48);
        solid(t, rect(x - 95, -250, 190, 50), '#c99a76', bricks(26, 13));
        ledge(t, x - 102, -296, 204, 9, '#ecc9a0');
        dome(t, x, -304, 82);
        solid(t, rect(x - 295, 0, 590, 262), '#c9987a', bricks(38, 19, 0.12));
        mosaic(t, x - 288, -206, 576, 26, 13);
        ledge(t, x - 303, -254, 606, 14, '#ecc9a0');
        ledge(t, x - 297, -200, 594, 8, '#e2ba92');
        for (let left = x - 300; left < x + 290; left += 27) shape(t, '#dcb08a', [[left, -266], [left + 18, -266], [left + 18, -278], [left + 9, -289], [left, -278]]);
        for (let i = 0; i < 5; i++) {
          const middle = x - 228 + i * 114;
          archway(t, middle, 0, 78, 170, { frame: 13, stone: '#e6bf97', inside: ['#160a08', '#4a2015', '#a5512a'] });
          line(t, '#2b1a10', 1.4, [[middle, -170], [middle, -122]]); // a lantern
          shape(t, '#ffd27a', [[middle - 6, -122], [middle + 6, -122], [middle + 9, -108], [middle, -96], [middle - 9, -108]]);
          glow(t, middle, -110, 74, '255, 180, 80', 0.6);
        }
        const left = Math.min(W * 0.965, W - 62); // the tower
        solid(t, rect(left - 36, 0, 72, 430), '#c49170', bricks(24, 12, 0.13));
        mosaic(t, left - 34, -372, 68, 24, 12);
        for (let y = -90; y > -330; y -= 40) for (const dx of [-18, 18]) line(t, 'rgba(90, 45, 30, 0.55)', 2, [[left + dx, y], [left + dx + 14, y - 20], [left + dx, y - 40], [left + dx - 14, y - 20], [left + dx, y]]);
        ledge(t, left - 44, -416, 88, 13, '#ecc9a0');
        solid(t, rect(left - 22, -428, 44, 66), '#cf9f7c', bricks(15, 10));
        archway(t, left, -430, 20, 46, { frame: 4, stone: '#ecc9a0', inside: ['#ffe2a0', '#ffb04a'] });
        dome(t, left, -494, 22);
      }, { sun });
      layer(c, e, t => {
        shape(t, fade(t, 0, -24, 0, 0, ['#a87456', '#5f3b2c']), [[0, 0], [0, -14], [W, -10], [W, 0]]);
        pebbles(t, 0, 0, W, 14, 200, ['#b98766', '#8a5d45', '#6d4635']);
        stall(t, W * 0.04, ['#b83a30', '#ecdcbc']);
        stall(t, W * 0.04 + 226, ['#2f6f94', '#ecdcbc']);
        crate(t, W * 0.04 + 440, -4, 56);
      }, { sun, ground: 0.35 });
    };
    const CLOTHES = ['200, 78, 62', '236, 222, 194', '62, 124, 160', '222, 160, 62', '236, 222, 194', '120, 70, 100'];
    const blow = poke(size, 'mirage');
    const drawWashing = seconds => {
      const between = W => [W * 0.45, W * 0.735 - 292];
      const [from, to] = between(wideOf(size));
      const gust = blow(seconds, ...spot(size, (from + to) / 2, -185, Math.max(0, (to - from) / 2)));
      time += seconds * (1 + gust * 4);
      live(context, size, W => {
        const [left, right] = between(W);
        if (right - left < 60) return;
        const sag = part => -236 + 34 * 4 * part * (1 - part);
        line(context, 'rgba(60, 35, 25, 0.9)', 1.5, Array.from({ length: 17 }, (_, i) => [left + (right - left) * i / 16, sag(i / 16)]));
        CLOTHES.forEach((color, i) => {
          const part = (i + 0.7) / (CLOTHES.length + 0.4);
          const [x, y, wide, high] = [left + (right - left) * part, sag(part), (right - left) / 8.5, 38 + (i * 7) % 14];
          const wind = Math.sin(time * 2 + i) * 6 + 5 + gust * 24;
          const curl = Math.sin(time * 3.1 + i * 2) * 4;
          context.beginPath();
          context.moveTo(x - wide / 2, y);
          context.lineTo(x + wide / 2, y);
          context.bezierCurveTo(x + wide / 2 + curl, y + high * 0.4, x + wide / 2 + wind - curl, y + high * 0.7, x + wide / 2 + wind, y + high);
          context.quadraticCurveTo(x + wind, y + high + curl, x - wide / 2 + wind, y + high - 2);
          context.bezierCurveTo(x - wide / 2 + wind - curl, y + high * 0.7, x - wide / 2 + curl, y + high * 0.4, x - wide / 2, y);
          context.fillStyle = `rgba(${color}, 0.85)`;
          context.fill();
          context.fillStyle = fade(context, x - wide / 2, 0, x + wide / 2, 0, ['rgba(255, 220, 180, 0.25)', 'rgba(0, 0, 0, 0.28)', 'rgba(255, 220, 180, 0.12)', 'rgba(0, 0, 0, 0.35)']);
          context.fill();
        });
      });
    };
    const dust = clouds(context, size, { count: 12, colors: ['255, 160, 100', '240, 120, 110'], strength: 0.11, radius: [90, 180], drift: [10, 40] });
    return together(backdrop(context, size, paint), drawWashing, dust);
  }

  // ---- Chickens, for Inferno and the theme "chickens". They run from a click. ----

  function flock(context, size, count) {
    const chickens = Array.from({ length: count }, () => ({
      x: Math.random(), way: pick([-1, 1]), speed: random(18, 34), step: random(0, 6), stay: random(0, 3), scared: 0, brown: Math.random() < 0.4,
    }));
    const drawChicken = (chicken, seconds) => {
      const [left, top, reach] = spot(size, chicken.x * wideOf(size), -40, 48);
      const tap = hit(size, left, top, reach);
      if (tap) {
        Object.assign(chicken, { scared: 2.5, stay: -0.01, way: tap.x > left ? -1 : 1 });
        faceitBg.onTap('chicken');
      }
      chicken.scared = Math.max(0, chicken.scared - seconds);
      chicken.stay -= seconds;
      const isWalking = chicken.stay < 0;
      if (isWalking) {
        const hurry = chicken.scared ? 9 : 1 + size.rush * 3;
        chicken.x += chicken.way * chicken.speed * hurry * seconds / size.width;
        chicken.step += (chicken.scared ? 22 : 9) * seconds;
        if (chicken.stay < -5) Object.assign(chicken, { stay: random(1, 3), way: pick([-1, 1]) });
      }
      if (chicken.x < 0.01) chicken.way = 1;
      if (chicken.x > 0.99) chicken.way = -1;
      const peck = isWalking ? Math.abs(Math.sin(chicken.step)) * 2 : Math.max(0, Math.sin(chicken.stay * 7)) * 13;
      const [light, middle, dark] = chicken.brown ? ['#d28a4e', '#a05c2c', '#5a2f14'] : ['#ffffff', '#e6dccb', '#a3917c'];
      live(context, size, W => {
        const c = context;
        c.save();
        c.translate(chicken.x * W, -8);
        disc(c, 'rgba(0, 0, 0, 0.45)', 0, 1, 24, 4);
        if (chicken.scared) c.translate(0, -Math.abs(Math.sin(chicken.step / 2)) * 20);
        c.scale(chicken.way * 1.3, 1.3);
        const swing = Math.sin(chicken.step) * 6;
        for (const [from, to] of [[-2, -2 + swing], [5, 5 - swing]]) {
          line(c, '#d99526', 2.2, [[from, -13], [(from + to) / 2 - 1, -7], [to, 0]]);
          line(c, '#d99526', 1.6, [[to - 3, 0], [to + 5, 0]]);
        }
        [[-31, -44, dark], [-30, -37, middle], [-27, -49, light]].forEach(([x, y, color]) => { // the tail
          c.fillStyle = color;
          c.beginPath();
          c.moveTo(-8, -26);
          c.quadraticCurveTo(-22, y - 2, x, y);
          c.quadraticCurveTo(-24, -26, -8, -16);
          c.fill();
        });
        c.fillStyle = fade(c, 0, -40, 0, -9, [light, middle, dark]);
        c.beginPath();
        c.moveTo(-17, -24);
        c.bezierCurveTo(-15, -6, 12, -6, 17, -20);
        c.bezierCurveTo(20, -28, 17, -36 + peck, 21, -42 + peck);
        c.bezierCurveTo(19, -52 + peck, 7, -51 + peck, 7, -42 + peck);
        c.bezierCurveTo(6, -34, -4, -33, -17, -24);
        c.fill();
        c.fillStyle = middle;
        c.beginPath(); // the wing
        c.moveTo(-14, -24);
        c.bezierCurveTo(-8, -33, 6, -31, 8, -23);
        c.bezierCurveTo(4, -13, -8, -12, -14, -24);
        c.fill();
        for (const x of [-7, -2, 3]) line(c, dark, 0.9, [[x - 4, -22], [x + 1, -17]]);
        c.fillStyle = '#d2301f';
        c.beginPath();
        for (const [x, y] of [[9, 51], [13, 54], [17, 52]]) c.arc(x, -y + peck, 3.3, 0, Math.PI * 2);
        c.fill();
        disc(c, '#d2301f', 20, -35 + peck, 2.2, 4.4);
        shape(c, '#f0ab2e', [[20, -45 + peck], [30, -41 + peck], [20, -39 + peck]]);
        disc(c, '#ffffff', 16, -44 + peck, 2.3);
        disc(c, '#111111', 16.6, -44 + peck, 1.4);
        c.restore();
      });
    };
    return seconds => chickens.forEach(chicken => drawChicken(chicken, seconds));
  }

  // A flock along the bottom, with feathers in the air.
  function chickens(context, size) {
    const make = y => ({ x: Math.random(), y, fall: random(14, 34), sway: random(0, 6), wide: random(18, 46), scale: random(0.7, 1.4) });
    const feathers = Array.from({ length: faceitBg.parts.few(size, 22) }, () => make(Math.random()));
    const drawFeathers = seconds => {
      for (const feather of feathers) {
        feather.y += feather.fall * seconds / size.height;
        feather.sway += 1.2 * seconds;
        if (feather.y > 1.03) Object.assign(feather, make(-0.03));
        const [x, y] = [feather.x * size.width + Math.sin(feather.sway) * feather.wide, feather.y * size.height];
        context.save();
        context.translate(...faceitBg.dodge(size, feather, x, y, 100, seconds));
        context.rotate(Math.cos(feather.sway) * 0.9 + 0.6);
        context.scale(feather.scale, feather.scale);
        context.fillStyle = 'rgba(250, 244, 232, 0.85)';
        context.beginPath();
        context.moveTo(0, -13);
        context.quadraticCurveTo(7, -3, 0, 11);
        context.quadraticCurveTo(-7, -3, 0, -13);
        context.fill();
        line(context, 'rgba(120, 105, 85, 0.8)', 1, [[0, -9], [0, 16]]);
        context.restore();
      }
    };
    return together(drawFeathers, flock(context, size, 11));
  }

  // ---- Inferno: the village with its church bell, fire, and the chickens ----

  function inferno(context, size) {
    let time = 0;
    const CHURCH = 0.75;
    const house = (c, x, wide, high, color) => {
      solid(c, rect(x, 0, wide, high), color, plaster('#9c6040'));
      for (let left = x + wide * 0.13; left < x + wide - 40; left += 66) pane(c, left + 10, -high + 74, 25, 42, { shutter: '#4c6648' });
      if (high > 170) for (let left = x + wide * 0.13; left < x + wide - 40; left += 66) if (Math.random() < 0.7) pane(c, left + 10, -high + 160, 25, 42, { shutter: '#4c6648' });
      raised(c, 9, () => shape(c, '#8d412a', [[x - 18, -high + 5], [x + wide + 18, -high + 5], [x + wide * 0.8, -high - 58], [x + wide * 0.2, -high - 58]]));
      solid(c, [[x - 18, -high + 5], [x + wide + 18, -high + 5], [x + wide * 0.8, -high - 58], [x + wide * 0.2, -high - 58]], '#b0573a', tiles());
      solid(c, rect(x + wide * 0.62, -high - 38, 22, 46), '#a5694a', bricks(11, 7)); // the chimney
      ledge(c, x + wide * 0.62 - 3, -high - 80, 28, 6, '#c08a68');
    };
    const paint = (c, e) => {
      const { W } = e;
      const fire = { x: 0.45, y: 0, color: '255, 130, 40', strength: 0.34, reach: W * 0.75 };
      sky(c, e, '150, 62, 40', 0.55, 560);
      stack(c, e, { color: '#5d5636', haze: '84, 42, 32' }, (t, at, i, isLast) => {
        for (let line2 = 0; line2 < 4; line2++) { // vineyards on the slope
          for (let x = random(0, 12); x < W; x += 15) foliage(t, x, rowTop(i, x) + 62 + line2 * 27, 13, 12, { hue: 88, light: 21, leaf: 3, count: 12 });
        }
        along(W, [26, 90], x => at(x, () => foliage(t, 0, 12, 24, random(80, 130), { hue: 105, light: 17, leaf: 5, count: 110 })));
        along(W, [170, 300], x => at(x, () => house(t, 0, random(130, 190), random(110, 200), pick(['#c9a06c', '#bd8a5c', '#d2a873', '#c68f5f']))));
        if (!isLast) return;
        at(W * 0.36, () => { // the castle on the top
          solid(t, rect(-150, 40, 300, 180), '#b9986c', bricks(30, 15));
          for (let a = -150; a < 140; a += 34) solid(t, rect(a, -138, 20, 22), '#cdac80', bricks(10, 8));
          for (const [a, high] of [[-176, 230], [70, 310]]) {
            solid(t, rect(a, 40, 74, high + 40), '#c8a878', bricks(26, 14, 0.13));
            ledge(t, a - 6, -high + 10, 86, 12, '#e5cca4');
            solid(t, [[a - 9, -high], [a + 83, -high], [a + 37, -high - 72]], '#a94f35', tiles(10, 9));
            pane(t, a + 26, -high + 74, 22, 38, { isLit: true });
          }
          archway(t, -30, 0, 50, 90, { frame: 10, stone: '#e5cca4', inside: ['#1a0e08', '#7a4520'] });
        });
      });
      layer(c, e, t => { // hills with cypresses
        for (const [height, color] of [[250, '#5b5a46'], [190, '#4d4d3a']]) {
          const top = x => -height - 34 * Math.sin(x / 210 + height) - 16 * Math.sin(x / 77);
          shape(t, color, [[0, 0], ...Array.from({ length: Math.ceil(W / 20) + 1 }, (_, i) => [i * 20, top(i * 20)]), [W, 0]]);
          for (let x = random(20, 80); x < W; x += random(34, 130)) foliage(t, x, top(x) + 8, 17, random(56, 92), { hue: 105, light: 15, leaf: 4, count: 120 });
        }
      }, { haze: 'rgba(150, 82, 58, 0.45)', blur: 1.2 });
      layer(c, e, t => {
        house(t, W * 0.12, 190, 218, '#c9a06c');
        house(t, W * 0.5, 170, 236, '#bd8a5c');
        house(t, W * 0.9, 220, 226, '#c79a68');
      }, { haze: 'rgba(110, 58, 40, 0.25)', sun: fire });
      layer(c, e, t => {
        house(t, W * 0.01, 210, 150, '#d2a873');
        house(t, W * 0.24, 196, 176, '#c68f5f');
        house(t, W * 0.57, 210, 146, '#d8b27e');
        const x = W * CHURCH;
        solid(t, rect(x, 0, 330, 196), '#cdac80', bricks(30, 15, 0.12)); // the church
        raised(t, 9, () => shape(t, '#8d412a', [[x + 60, -190], [x + 348, -190], [x + 312, -262], [x + 90, -262]]));
        solid(t, [[x + 60, -190], [x + 348, -190], [x + 312, -262], [x + 90, -262]], '#a94f35', tiles());
        for (const dx of [160, 230, 300]) archway(t, x + dx, -52, 26, 88, { frame: 7, stone: '#e5cca4', inside: ['#ffd98a', '#d9772e'] });
        solid(t, rect(x, 0, 124, 384), '#d5b78c', bricks(31, 15, 0.13)); // its tower
        for (const dx of [0, 106]) solid(t, rect(x + dx, 0, 18, 384), '#e2c8a0', bricks(18, 22, 0.1));
        ledge(t, x - 9, -244, 142, 12, '#efdcb8');
        ledge(t, x - 12, -376, 148, 15, '#efdcb8');
        archway(t, x + 62, -256, 70, 108, { frame: 9, stone: '#efdcb8', inside: ['#120a06', '#3b2012'] });
        raised(t, 8, () => shape(t, '#8d412a', [[x - 14, -388], [x + 138, -388], [x + 62, -482]]));
        solid(t, [[x - 14, -388], [x + 138, -388], [x + 62, -482]], '#a94f35', tiles(10, 9));
        solid(t, rect(x + 58, -478, 8, 48), '#c9b48c');
        solid(t, rect(x + 45, -505, 34, 8), '#c9b48c');
        t.save(); // the clock
        raised(t, 3, () => disc(t, '#e9d9b6', x + 62, -196, 25));
        disc(t, '#f6ecd2', x + 62, -196, 21);
        for (let i = 0; i < 12; i++) line(t, '#3b2a1c', 2, [[x + 62 + Math.cos(i * Math.PI / 6) * 15, -196 + Math.sin(i * Math.PI / 6) * 15], [x + 62 + Math.cos(i * Math.PI / 6) * 19, -196 + Math.sin(i * Math.PI / 6) * 19]]);
        line(t, '#2a1c12', 2.4, [[x + 62, -210], [x + 62, -196], [x + 71, -190]]);
        t.restore();
        archway(t, x + 62, 0, 54, 112, { frame: 11, stone: '#e5cca4', inside: ['#1a0e08', '#4a2a16'] });
        solid(t, [[x + 37, 0], [x + 87, 0], [x + 87, -84], [x + 62, -99], [x + 37, -84]], '#6a4426', planks(8));
      }, { sun: fire, ground: 0.4 });
      layer(c, e, t => { // the street
        shape(t, '#6d5644', rect(0, 0, W, 24));
        bricks(22, 8, 0.25)(t, 0, -24, W, 24);
        barrel(t, W * 0.45, -10, 50, 68, '#7b522f');
        crate(t, W * 0.45 + 58, -8, 54);
      }, { sun: fire, ground: 0.2 });
    };
    const pull = poke(size, 'inferno');
    const drawBell = seconds => {
      const ringing = pull(seconds, ...spot(size, wideOf(size) * CHURCH + 62, -320, 60));
      time += seconds * (1 + ringing * 1.4);
      live(context, size, W => {
        context.save();
        context.translate(W * CHURCH + 62, -352);
        context.rotate(Math.sin(time * 2.4) * (0.42 + ringing * 0.45));
        context.beginPath();
        context.moveTo(-9, 8);
        context.bezierCurveTo(-17, 18, -15, 42, -29, 56);
        context.lineTo(29, 56);
        context.bezierCurveTo(15, 42, 17, 18, 9, 8);
        context.closePath();
        context.fillStyle = fade(context, -28, 0, 28, 0, ['#6b4312', '#f7d983', '#c08a2c', '#4a2c0a']);
        context.fill();
        box(context, 'rgba(60, 34, 8, 0.6)', -24, 48, 48, 2.5);
        disc(context, '#3a240c', 0, 60, 6.5);
        line(context, '#4a3420', 5, [[-24, 5], [24, 5]]);
        context.restore();
      });
    };
    return together(backdrop(context, size, paint), drawBell, molotov(context, size), flock(context, size, 4));
  }

  // ---- Nuke: the theme "reactor" from themes.js, with cooling towers behind it ----

  function nuke(context, size) {
    let time = 0;
    const TOWERS = [[0.66, 1], [0.84, 0.78]].map(([x, scale]) => (
      { x, scale, puffs: Array.from({ length: 13 }, (_, i) => ({ age: i / 13, side: random(-1, 1) })) }));
    // A mast for power lines, and where its wires hang.
    const mast = t => {
      for (const side of [-1, 1]) line(t, '#8fa3b0', 4, [[side * 30, 10], [side * 9, -170], [side * 5, -270]]);
      for (let y = 0; y > -260; y -= 36) {
        const [a, b] = [30 + y * 0.095, 30 + (y - 36) * 0.095];
        line(t, '#7d919e', 2, [[-a, y], [b, y - 36]]);
        line(t, '#7d919e', 2, [[a, y], [-b, y - 36]]);
      }
      for (const [y, wide] of [[-170, 78], [-215, 60], [-255, 42]]) line(t, '#9bb0bd', 4, [[-wide, y], [0, y - 12], [wide, y]]);
    };
    const paintRows = (c, e) => stack(c, e, { color: '#33505f', haze: '16, 44, 70' }, (t, at, i, isLast) => {
      const { W } = e;
      const places = [0.1, 0.36, 0.62, 0.88].map(place => place * W + (i % 2) * 40);
      const s = rowScale(i);
      for (const [y, wide] of [[-170, 78], [-255, 42]]) for (const side of [-1, 1]) {
        places.concat(W + 160).reduce((from, to) => {
          const at2 = x => [x + side * wide * s, rowTop(i, x) + y * s];
          const [[a, b], [a2, b2]] = [at2(from), at2(to)];
          line(t, 'rgba(150, 175, 195, 0.75)', 1.3, Array.from({ length: 13 }, (_, n) => [a + (a2 - a) * n / 12, b + (b2 - b) * n / 12 + 30 * Math.sin(n / 12 * Math.PI)]));
          return to;
        }, -160);
      }
      for (const x of places) at(x, () => mast(t));
      if (isLast) at(W * 0.3, () => { // another plant far away
        solid(t, rect(-140, 40, 280, 130), '#8d9ca6', concrete(56, 40));
        manyPanes(t, -130, -6, 260, 60, 22, 0.5);
        round(t, rect(-104, -80, 116, 50), '#a3b1ba', concrete(29, 25));
        t.save();
        t.beginPath();
        t.rect(-110, -200, 128, 70);
        t.clip();
        disc(t, fade(t, -104, 0, 12, 0, ['#5f727f', '#c5d3dc', '#4a5b66']), -46, -128, 58, 62);
        t.restore();
        for (let n = 0; n < 7; n++) round(t, rect(76, -80 - n * 32, 26, 32), n % 2 ? '#d5d9da' : '#a8463a', concrete(26, 32));
      });
      along(W, [16, 40], x => at(x, () => pine(t, 0, 34, random(60, 130), 20)));
    });
    const paint = (c, e) => {
      paintRows(c, e);
      layer(c, e, t => {
      for (const { x, scale } of TOWERS) {
        t.save();
        t.translate(e.W * x, 0);
        t.scale(scale, scale);
        const wide = y => 92 + 58 * ((y + 300) / 300) ** 2; // narrowest near the top
        const side = way => Array.from({ length: 22 }, (_, i) => [way * wide(-i * 390 / 21), -i * 390 / 21]);
        round(t, [...side(-1), ...side(1).reverse()], '#9aa6ae', concrete(26, 40));
        disc(t, '#59646c', 0, -390, wide(-390), 13);
        disc(t, '#20282e', 0, -389, wide(-390) - 7, 10);
        for (const y of [-318, -352]) shape(t, 'rgba(176, 58, 46, 0.75)', [[-wide(y), y], [wide(y), y], [wide(y - 17), y - 17], [-wide(y - 17), y - 17]]);
        t.restore();
      }
    }, { haze: 'rgba(40, 72, 98, 0.25)', sun: { x: 0.75, y: 0, color: '70, 170, 255', strength: 0.4, reach: 700 } });
    };
    const alarms = TOWERS.map(() => poke(size, 'reactor', 4));
    const drawSteam = seconds => {
      time += seconds;
      live(context, size, W => TOWERS.forEach(({ x, scale, puffs }, i) => {
        const alarm = alarms[i](seconds, ...spot(size, W * x, -200 * scale, 190 * scale));
        if (alarm) glow(context, W * x, -388 * scale, 260 * scale, '255, 60, 45', alarm * (0.3 + 0.25 * Math.sin(alarm * 25)));
        for (const puff of puffs) {
          puff.age += 0.055 * (1 + alarm * 6) * seconds;
          if (puff.age > 1) Object.assign(puff, { age: 0, side: random(-1, 1) });
          const { age, side } = puff;
          glow(context, W * x + (side * 42 + age * 120) * scale, (-385 - age * 260) * scale, (48 + age * 120) * scale,
            '205, 220, 232', 0.34 * Math.sin(Math.min(1, age * 1.15 + 0.12) * Math.PI));
        }
        for (const side of [-1, 1]) glow(context, W * x + side * 98 * scale, -388 * scale, 17, '255, 55, 45', 0.5 + 0.5 * Math.sin(time * 1.7 + i));
      }));
    };
    return together(backdrop(context, size, paint), drawSteam, reactor(context, size));
  }

  // ---- Overpass: the bridge with cars, Berlin's TV tower, and the canal ----

  function overpass(context, size) {
    let time = 0;
    const DECK = 196; // height of the road
    const WATER = 64;
    const cars = Array.from({ length: 8 }, (_, i) => ({
      x: Math.random(), way: i % 2 ? 1 : -1, speed: random(110, 210), color: pick(['#7d868f', '#4f7296', '#9c4238', '#c9c9c0', '#3c4147']),
    }));
    const paint = (c, e) => {
      const { W } = e;
      const lamps = { x: 0.5, y: -DECK, color: '255, 205, 130', strength: 0.16, reach: W * 0.7 };
      sky(c, e, '64, 80, 108', 0.6, 640);
      stack(c, e, { color: '', haze: '46, 58, 82' }, (t, at, i) => { // the city, higher and higher
        const top = FIRST_ROW + i * ROW;
        for (let x = -30; x < W;) {
          const [wide, high] = [random(60, 120), top + random(10, 190)];
          solid(t, rect(x, 0, wide, high), pick(['#5a6672', '#6a6f73', '#50606e', '#6d6660']), concrete(22, 22));
          manyPanes(t, x, -top + ROW + 60, wide, high - top + ROW + 60, 14, 0.32);
          ledge(t, x - 2, -high + 6, wide + 4, 7, '#7e8890');
          if (Math.random() < 0.4) line(t, '#8d99a3', 2, [[x + wide * 0.7, -high], [x + wide * 0.7, -high - random(30, 70)]]);
          x += wide + random(0, 12);
        }
        if (i) return;
        const [deck, arch] = [-FIRST_ROW - 66, 92]; // the railway above the streets
        solid(t, rect(0, 0, W, -deck), '#80503f', bricks(20, 10, 0.18));
        for (let x = 46; x < W + 40; x += arch) archway(t, x, deck + 118, 62, 88, { frame: 8, stone: '#a87a62', inside: ['#0c0e14', '#2a2f3c'] });
        ledge(t, 0, deck + 10, W, 11, '#b09a8c');
        for (let n = 0; n < 4; n++) { // the yellow and red train
          const x = W * 0.1 + n * 128;
          solid(t, rect(x, deck - 5, 124, 48), '#d9a92e');
          solid(t, rect(x, deck - 5, 124, 17), '#9c3328');
          box(t, 'rgba(20, 24, 32, 0.9)', x + 5, deck - 46, 114, 20);
          for (let a = x + 9; a < x + 110; a += 19) box(t, '#ffe7ab', a, deck - 44, 14, 16);
        }
      });
      layer(c, e, t => {
        for (let x = -20; x < W;) {
          const [wide, high] = [random(70, 140), random(230, 350)];
          solid(t, rect(x, 0, wide, high), pick(['#5a6672', '#6a6f73', '#50606e']), concrete(24, 24));
          manyPanes(t, x, 0, wide, high, 17, 0.3);
          x += wide + random(0, 26);
        }
        const x = W * 0.83; // the tower
        round(t, [[x - 17, 0], [x + 17, 0], [x + 6, -560], [x - 6, -560]], '#aab4ba', concrete(40, 40));
        round(t, [[x - 5, -560], [x + 5, -560], [x + 2, -690], [x - 2, -690]], '#c65a4a');
        for (let y = -575; y > -690; y -= 34) box(t, '#ece9e2', x - 5, y - 15, 10, 15);
      }, { haze: 'rgba(72, 88, 116, 0.42)', blur: 0.9 });
      layer(c, e, t => {
        const x = W * 0.83; // the ball on it
        t.save();
        t.beginPath();
        t.arc(x, -540, 43, 0, Math.PI * 2);
        const steel = t.createRadialGradient(x - 15, -556, 0, x, -540, 46);
        ['#f4f7f8', '#a3b0b8', '#3e4a52'].forEach((color, i) => steel.addColorStop(i / 2, color));
        t.fillStyle = steel;
        t.fill();
        t.clip();
        for (let y = -580; y < -500; y += 9) for (let a = x - 45; a < x + 45; a += 11) shape(t, tone(random(-0.18, 0.2)), [[a, y + 9], [a + 5.5, y], [a + 11, y + 9]]);
        box(t, '#1d262c', x - 44, -545, 88, 11);
        for (let a = x - 40; a < x + 40; a += 8) box(t, '#ffd987', a, -543, 4.5, 6);
        t.restore();
      });
      layer(c, e, t => {
        for (let x = -20; x < W; x += random(70, 130)) tree(t, x, -30, random(190, 270), { hue: pick([22, 34, 44, 16]), spread: 9, strong: 62, light: 36, count: 330 });
      }, { haze: 'rgba(50, 50, 62, 0.22)' });
      layer(c, e, t => {
        solid(t, rect(0, 0, W, WATER + 34), '#7c6353', bricks(28, 13, 0.18)); // the canal's wall
        ledge(t, 0, -WATER - 26, W, 11, '#a7a099');
        for (let x = W * 0.05; x < W; x += 400) { // pillars
          solid(t, rect(x, 0, 74, DECK), '#8e9290', concrete(74, 46));
          raised(t, 9, () => shape(t, '#7c807e', [[x - 34, -DECK + 6], [x + 108, -DECK + 6], [x + 76, -DECK + 42], [x - 2, -DECK + 42]]));
          solid(t, [[x - 34, -DECK + 6], [x + 108, -DECK + 6], [x + 76, -DECK + 42], [x - 2, -DECK + 42]], '#9a9e9b', concrete(60, 40));
        }
        // graffiti on the wall
        [['RUSH B', W * 0.05 + 100, '#e8c53a', '#b0342b'], ['GG', W * 0.05 + 505, '#58c0d8', '#26326e'], ['ECO?', W * 0.05 + 900, '#ef7fb0', '#4b2468']].forEach(([text, x, light, dark]) => {
          t.save();
          t.translate(x, -WATER - 42);
          t.rotate(-0.04);
          t.font = '900 italic 54px Impact, "Arial Black", sans-serif';
          t.lineJoin = 'round';
          for (const [color, width] of [['rgba(245, 245, 240, 0.9)', 13], [dark, 8]]) {
            t.strokeStyle = color;
            t.lineWidth = width;
            t.strokeText(text, 0, 0);
          }
          t.fillStyle = fade(t, 0, -44, 0, 0, ['#fff6d8', light, dark]);
          t.fillText(text, 0, 0);
          t.restore();
        });
      }, { sun: lamps });
      layer(c, e, t => {
        solid(t, rect(0, -DECK, W, 34), '#9a9e9c', concrete(130, 34));
        streaks(t, 0, -DECK - 30, W, 30, W / 20, '20, 16, 12', 0.4);
        ledge(t, 0, -DECK - 30, W, 9, '#b9bdbb');
        for (let x = 6; x < W; x += 26) solid(t, rect(x, -DECK - 38, 3, 27), '#77807f');
        for (const y of [-64, -50]) solid(t, rect(0, -DECK + y + 4, W, 4), '#8d9695');
        for (let x = W * 0.11; x < W; x += 330) { // street lamps
          solid(t, rect(x, -DECK - 36, 6, 150), '#4a5254');
          line(t, '#4a5254', 5, [[x + 3, -DECK - 184], [x + 20, -DECK - 196], [x + 52, -DECK - 196]]);
          box(t, '#ffe9b8', x + 34, -DECK - 194, 24, 5);
        }
      }, { ground: 0 });
      direct(c, e, () => {
        for (let x = W * 0.11; x < W; x += 330) {
          glow(c, x + 46, -DECK - 190, 90, '255, 214, 140', 0.6);
          shape(c, fade(c, 0, -DECK - 190, 0, -DECK - 36, ['rgba(255, 220, 150, 0.32)', 'rgba(255, 220, 150, 0.02)']), [[x + 36, -DECK - 190], [x + 56, -DECK - 190], [x + 118, -DECK - 36], [x - 26, -DECK - 36]]);
        }
        box(c, fade(c, 0, -WATER, 0, 0, ['#1d3f49', '#0d2029']), 0, -WATER, W, WATER);
      });
    };
    const scene = backdrop(context, size, paint);
    let sprites = null; // car pictures: { u, list }
    const makeCar = (u, color) => sprite(u, 88, 36, c => {
      c.beginPath();
      c.moveTo(3, -9);
      c.bezierCurveTo(2, -19, 8, -21, 20, -22);
      c.bezierCurveTo(28, -34, 36, -34, 46, -34);
      c.bezierCurveTo(58, -34, 62, -27, 67, -22);
      c.bezierCurveTo(80, -20, 86, -18, 85, -8);
      c.lineTo(3, -7);
      c.fillStyle = color;
      c.fill();
      c.fillStyle = fade(c, 0, -34, 0, -7, ['rgba(255, 255, 255, 0.5)', 'rgba(255, 255, 255, 0.05)', 'rgba(0, 0, 0, 0.5)']);
      c.fill();
      shape(c, fade(c, 0, -32, 0, -22, ['#a9c3d2', '#16222a']), [[25, -22], [32, -31], [43, -31], [43, -22]]);
      shape(c, fade(c, 0, -32, 0, -22, ['#a9c3d2', '#16222a']), [[46, -22], [46, -31], [55, -30], [62, -22]]);
      for (const x of [19, 68]) {
        disc(c, '#0d0f11', x, -7, 7.4);
        disc(c, '#9aa3a8', x, -7, 3.8);
        disc(c, '#30363a', x, -7, 1.6);
      }
    });
    const drawWater = () => {
      const picture = scene.picture();
      if (!picture) return;
      const u = unitOf(size);
      const [top, slices] = [size.height - WATER * u, 24];
      for (let i = 0; i < slices; i++) {
        const [y, high] = [top + i * WATER * u / slices, WATER * u / slices + 1];
        const from = (top - (i + 1) * WATER * u / slices * 2.6) * picture.height / size.height; // a flat view, so it is squeezed
        context.globalAlpha = 0.42 * (1 - i / slices * 0.6);
        context.save();
        context.translate(Math.sin(time * 1.7 + i * 0.75) * (1 + i * 0.32) * u, y + high);
        context.scale(1, -1);
        context.drawImage(picture, 0, Math.max(0, from), picture.width, Math.max(1, high * 2.6), 0, 0, size.width, high);
        context.restore();
      }
      context.globalAlpha = 1;
    };
    const drawCars = seconds => {
      time += seconds;
      const u = unitOf(size);
      if (sprites?.u !== u) sprites = { u, list: cars.map(({ color }) => makeCar(u, color)) };
      live(context, size, W => cars.forEach((car, i) => {
        car.honk ??= poke(size, 'overpass', 2.5);
        const hurry = car.honk(seconds, ...spot(size, car.x * W, -DECK - 54, 52));
        car.x += car.way * car.speed * (1 + hurry * 4) * seconds / size.width;
        if (car.x > 1.1 || car.x < -0.1) car.x = car.way > 0 ? -0.1 : 1.1;
        const [x, y] = [car.x * W, -DECK - 38];
        context.save();
        context.translate(x, y);
        context.scale(car.way, 1);
        context.drawImage(sprites.list[i], -44, -36, 88, 36);
        shape(context, fade(context, 40, 0, 170, 0, ['rgba(255, 244, 205, 0.4)', 'rgba(255, 244, 205, 0)']), [[41, -15], [170, -32], [170, 2], [41, -10]]);
        glow(context, 41, -13, 20, '255, 246, 214', 0.95);
        glow(context, -42, -14, 14, '255, 45, 35', 0.95);
        context.restore();
      }));
    };
    const drawShine = () => live(context, size, W => {
      for (let i = 0; i < 34; i++) {
        const [x, y] = [((i * 0.381 + 0.004 * Math.sin(time * 0.7 + i)) % 1) * W, -4 - (i * 23) % (WATER - 8)];
        box(context, `rgba(255, 224, 165, ${0.13 + 0.12 * Math.sin(time * 1.9 + i * 1.7)})`, x, y, 30 + (i * 13) % 44, 1.4);
      }
    });
    return together(scene, drawCars, drawWater, drawShine, leaves(context, size));
  }

  // ---- Train: a freight train that rolls through the rain ----

  function train(context, size, settings) {
    const COLORS = ['#41698a', '#8f4631', '#5f7049', '#9a7f38', '#41698a', '#8f4631', '#5f7049'];
    const WAGON = 280;
    const ENGINE = 300;
    const LENGTH = WAGON * COLORS.length + ENGINE;
    let x = 260; // the front of the engine
    let hurry = 0; // right after a click on it
    let time = 0;
    let sprites = null;

    const wheels = (c, from, to) => {
      for (const at of [from + 34, from + 68, to - 68, to - 34]) {
        disc(c, '#14181b', at, -14, 14);
        disc(c, '#59646b', at, -14, 10.5);
        disc(c, '#262c30', at, -14, 8);
        disc(c, '#8b979d', at, -14, 3);
      }
      for (const at of [from + 51, to - 51]) box(c, '#2b3236', at - 40, -24, 80, 8);
    };
    const makeWagon = (u, color, i) => sprite(u, WAGON, 150, c => {
      box(c, '#23292d', 0, -36, WAGON, 10);
      box(c, 'rgba(255, 255, 255, 0.18)', 0, -36, WAGON, 1.5);
      if (i % 3 === 1) {
        c.save();
        c.beginPath();
        c.roundRect(12, -132, WAGON - 24, 96, 42);
        c.fillStyle = '#8f9a9e';
        c.fill();
        c.clip();
        box(c, color, 12, -96, WAGON - 24, 22);
        streaks(c, 12, -132, WAGON - 24, 96, 30, '60, 40, 25', 0.4);
        for (let a = 60; a < WAGON - 30; a += 52) box(c, 'rgba(0, 0, 0, 0.35)', a, -132, 1.6, 96);
        box(c, fade(c, 0, -132, 0, -36, ['rgba(255, 255, 255, 0.1)', 'rgba(255, 255, 255, 0.5)', 'rgba(0, 0, 0, 0.1)', 'rgba(0, 0, 0, 0.7)']), 12, -132, WAGON - 24, 96);
        c.restore();
        box(c, '#4b565b', WAGON / 2 - 16, -141, 32, 11);
        for (const a of [WAGON / 2 + 24, WAGON / 2 + 38]) box(c, '#2a3135', a, -134, 2.4, 98); // a ladder
        for (let y = -128; y < -40; y += 9) box(c, '#2a3135', WAGON / 2 + 24, y, 16, 2);
        shape(c, '#17150c', [[92, -58], [132, -58], [112, -92]]);
        shape(c, '#edbd29', [[96, -60.5], [128, -60.5], [112, -88]]);
        trefoil(c, 112, -69, 8.5, '#17150c');
      } else {
        solid(c, rect(8, -36, WAGON - 16, 104), color, metal(12, 0.6));
        for (const [a, b, wide, high] of [[8, -140, WAGON - 16, 8], [8, -44, WAGON - 16, 8], [8, -140, 8, 104], [WAGON - 16, -140, 8, 104]]) {
          box(c, 'rgba(0, 0, 0, 0.35)', a, b, wide, high);
          box(c, 'rgba(255, 255, 255, 0.2)', a, b, wide, 1.4);
        }
        c.fillStyle = 'rgba(240, 240, 232, 0.75)';
        c.font = '700 19px "Arial Narrow", Arial, sans-serif';
        c.fillText(['FCT 4128', '', 'DE 0713', 'NRG 2216'][i % 4] || 'CT 1604', 30, -106);
        c.font = '400 9px Arial, sans-serif';
        c.fillText('MAX 30 480 KG', 31, -94);
      }
      wheels(c, 6, WAGON - 6);
    });
    const makeEngine = u => sprite(u, ENGINE, 190, c => {
      box(c, '#23292d', 0, -38, ENGINE - 6, 14);
      solid(c, rect(6, -38, 196, 92), '#a33a2a', metal(400, 0.35)); // the long hood
      const cab = [[186, -38], [ENGINE - 6, -38], [ENGINE - 2, -88], [ENGINE - 34, -152], [186, -152]];
      raised(c, 4, () => shape(c, '#a33a2a', cab));
      solid(c, cab, '#b3412f', null);
      box(c, 'rgba(255, 255, 255, 0.35)', 6, -130, 180, 2);
      box(c, '#e6cd97', 6, -72, 290, 11);
      box(c, '#7d2a1e', 6, -60, 290, 3);
      for (let a = 22; a < 150; a += 44) { // vents
        box(c, '#1c1512', a, -122, 34, 38);
        for (let y = -119; y < -87; y += 5) box(c, '#6e3a30', a + 2, y, 30, 2);
      }
      box(c, '#3a3f42', 54, -142, 58, 13);
      disc(c, '#15181a', 83, -148, 13, 6);
      box(c, '#383d40', 182, -160, 90, 9);
      const glass = (points, lit) => {
        shape(c, '#17120f', points.map(([a, b]) => [a, b]));
        c.save();
        c.translate(0, 0);
        shape(c, fade(c, 0, -142, 0, -96, lit), points.map(([a, b], n) => [a + (n % 3 ? -2 : 2), b + (n > 1 ? 2 : -2)]));
        c.restore();
      };
      glass([[200, -96], [238, -96], [238, -142], [200, -142]], ['#fff0bd', '#eaa04a']);
      glass([[246, -96], [284, -96], [264, -142], [246, -142]], ['#fff6d6', '#f0b45e']);
      for (let a = 8; a < 190; a += 26) solid(c, rect(a, -52, 2.4, 26), '#e0c070'); // a railing
      box(c, '#e0c070', 8, -79, 180, 2.4);
      c.fillStyle = '#f0e2bd';
      c.font = '700 17px Arial, sans-serif';
      c.fillText('1337', 208, -44);
      disc(c, '#d8d3c4', ENGINE - 9, -76, 6, 9);
      disc(c, '#fff8dc', ENGINE - 8, -76, 4, 7);
      wheels(c, 8, ENGINE - 14);
      shape(c, '#2b3135', [[ENGINE - 30, -26], [ENGINE - 3, -26], [ENGINE, -4], [ENGINE - 24, -4]]);
    });
    const paint = (c, e) => {
      const { W } = e;
      sky(c, e, '64, 82, 98', 0.55, 600);
      stack(c, e, { color: '#464a48', haze: '46, 58, 70' }, (t, at, i, isLast) => {
        const chimney = high => {
          for (let n = 0; n < 6; n++) round(t, [[-17 + n, -n * high / 6], [17 - n, -n * high / 6], [16 - n, -(n + 1) * high / 6], [-16 + n, -(n + 1) * high / 6]], n > 3 && n % 2 ? '#c9c4ba' : '#8a5c48', bricks(12, 7));
        };
        const factory = (wide, high) => {
          solid(t, rect(0, 40, wide, high + 40), pick(['#7c5644', '#6b5a50', '#5d666c']), bricks(18, 9, 0.18));
          for (let a = 0; a < wide - 20; a += wide / 4) solid(t, [[a, -high], [a + wide / 4, -high], [a, -high - 44]], '#5a676f', metal(9, 0.4));
          ledge(t, -4, -high + 6, wide + 8, 9, '#8e8a84');
          manyPanes(t, 8, -14, wide - 16, high - 40, 26, 0.36, ['#ffdc92', '#f7c66c']);
        };
        if (i % 2 === 0) { // a yard with containers and the crane over them
          at(W * 0.04, () => factory(210, 130));
          for (let x = W * 0.34; x < W * 0.92; x += 74) at(x, () => {
            for (let n = 0; n < random(1, 3.6); n++) {
              solid(t, rect(0, -n * 44, 96, 43), pick(['#41698a', '#8f4631', '#5f7049', '#9a7f38', '#7d868c']), metal(8, 0.6));
              box(t, 'rgba(0, 0, 0, 0.4)', 0, -n * 44 - 3, 96, 3);
            }
          });
          at(W * 0.62, () => {
            for (const a of [-150, 138]) {
              solid(t, rect(a, 10, 12, 236), '#c98f2b', metal(12, 0.4));
              line(t, '#a87420', 4, [[a - 22, 10], [a + 6, -120], [a + 34, 10]]);
            }
            solid(t, rect(-200, -222, 400, 22), '#d59a30', metal(200, 0.4));
            for (let a = -200; a < 200; a += 22) line(t, 'rgba(60, 40, 10, 0.6)', 1.6, [[a, -222], [a + 11, -244], [a + 22, -222]]);
            box(t, '#e7e3d8', 10, -222, 36, 30);
            for (const a of [16, 40]) line(t, '#39434a', 1.6, [[a, -192], [a, -160]]);
            box(t, '#d8b23c', 4, -162, 48, 7);
          });
          if (isLast) at(W * 0.24, () => chimney(250));
        } else {
          along(W, [210, 300], x => at(x, () => factory(random(150, 230), random(100, 170))));
          for (const place of [0.22, 0.52, 0.6]) at(W * place, () => chimney(random(230, 300)));
          at(W * 0.84, () => { // the water tower
            for (const a of [-42, -14, 14, 42]) line(t, '#5a6367', 5, [[a * 1.2, 14], [a, -150]]);
            for (const y of [-40, -95]) line(t, '#5a6367', 3, [[-50, y], [50, y - 40]]);
            round(t, rect(-58, -148, 116, 74), '#7d8a90', metal(14, 0.8));
            solid(t, [[-66, -220], [66, -220], [0, -262]], '#5d4a40', metal(12, 0.7));
          });
        }
      });
      layer(c, e, t => { // factories and wires in the distance
        for (let a = -30; a < W;) {
          const [wide, high] = [random(130, 260), random(180, 280)];
          solid(t, rect(a, 0, wide, high), pick(['#5c5550', '#58616a', '#4d5359']), bricks(18, 9));
          manyPanes(t, a, -60, wide, high - 80, 24, 0.22);
          if (Math.random() < 0.6) round(t, [[a + 34, -high], [a + 62, -high], [a + 57, -high - 190], [a + 39, -high - 190]], '#8a5c48', bricks(12, 7));
          a += wide + random(0, 40);
        }
      }, { haze: 'rgba(78, 96, 112, 0.5)', blur: 1.4 });
      layer(c, e, t => {
        for (const [left, wide, high] of [[-20, W * 0.27, 246], [W * 0.66, W * 0.36, 272]]) { // sheds
          solid(t, rect(left, 0, wide, high), '#7c5644', bricks(24, 12, 0.18));
          const parts = Math.max(3, Math.round(wide / 125));
          for (let i = 0; i < parts; i++) {
            const [from, to] = [left + i * wide / parts, left + (i + 1) * wide / parts];
            solid(t, [[from, -high], [to, -high], [from, -high - 62]], '#5a676f', metal(9, 0.4));
            shape(t, 'rgba(200, 225, 235, 0.35)', [[from + 3, -high - 4], [from + 16, -high - 4], [from + 3, -high - 52]]);
          }
          ledge(t, left - 6, -high + 8, wide + 12, 12, '#8e8a84');
          for (let a = left + 34; a < left + wide - 60; a += 92) {
            const isLit = Math.random() < 0.55;
            box(t, '#2a211b', a - 4, -high + 44, 60, 86);
            for (let i = 0; i < 3; i++) for (let n = 0; n < 4; n++) box(t, isLit ? pick(['#ffdc92', '#f7c66c', '#ffe9b4']) : pick(['#2c3a44', '#3b4c57', '#1c262d']), a + i * 18, -high - -48 + n * 20, 16, 18);
            if (isLit) glow(t, a + 26, -high + 88, 92, '255, 200, 110', 0.3);
            ledge(t, a - 8, -high + 136, 68, 7, '#a39c92');
          }
          for (let a = left + 80; a < left + wide - 40; a += 184) archway(t, a, -26, 74, 96, { frame: 10, stone: '#94694f', inside: ['#0b0908', '#241a14'] });
        }
        for (let a = W * 0.29; a < W * 0.66; a += 190) { // poles for the wires
          solid(t, rect(a, 0, 8, 356), '#4b5357', metal(20, 0.6));
          for (const y of [-338, -314]) solid(t, rect(a - 34, y, 76, 6), '#5a6367');
          for (const dx of [-30, -14, 14, 34]) solid(t, rect(a + dx, -344, 5, 9), '#8fa3a8');
        }
      });
      layer(c, e, t => {
        solid(t, rect(W * 0.42, 0, 11, 340), '#4a5256', metal(20, 0.6)); // the signal
        raised(t, 5, () => box(t, '#14181a', W * 0.42 - 13, -394, 37, 90));
        for (const y of [-372, -328]) disc(t, '#2c3336', W * 0.42 + 5, y, 14);
        for (let y = -20; y > -300; y -= 15) box(t, '#6d777b', W * 0.42 + 11, y, 13, 2.4);
        shape(t, '#4f4a43', rect(0, 0, W, 34));
        pebbles(t, 0, -2, W, 32, 1900, ['#7d766c', '#5f5a52', '#918a80', '#4a463f']);
        for (let a = 0; a < W; a += 30) solid(t, rect(a, -18, 19, 9), '#5d4530', planks(5));
        box(t, '#2d3235', 0, -30, W, 7);
        box(t, '#cbd5da', 0, -31, W, 2.6);
      }, { ground: 0.35 });
    };
    const drawTrain = seconds => {
      time += seconds;
      const u = unitOf(size);
      if (sprites?.u !== u) sprites = { u, engine: makeEngine(u), wagons: COLORS.map((color, i) => makeWagon(u, color, i)) };
            const isHit = size.taps.some(tap => tap.x / u < x && tap.x / u > x - LENGTH && (tap.y - size.height) / u > -225 && (tap.y - size.height) / u < -25);
      if (isHit) {
        hurry = 1;
        faceitBg.onTap('train');
      }
      hurry = Math.max(0, hurry - seconds / 4);
      x += (150 + size.rush * 200 + hurry * 380) * seconds;
      if (x - LENGTH > size.width / u + 700) x = 0; // with a pause between two trains
      live(context, size, W => {
        const isPassing = x - LENGTH < W * 0.42 && x > W * 0.22;
        const [y, color, dot] = isPassing ? [-328, '70, 255, 130', '#b8ffd0'] : [-372, '255, 50, 40', '#ffc0b8'];
        glow(context, W * 0.42 + 5, y, 62, color, 0.75);
        disc(context, `rgb(${color})`, W * 0.42 + 5, y, 11);
        disc(context, dot, W * 0.42 + 4, y - 2, 5);
        const shake = Math.sin(time * 11) * 0.5;
        context.globalAlpha = 0.96;
        sprites.wagons.forEach((wagon, i) => {
          const left = x - ENGINE - (i + 1) * WAGON;
          if (left < W && left + WAGON > 0) context.drawImage(wagon, left, -180 + (i % 2 ? shake : -shake), WAGON, 150);
        });
        if (x - ENGINE < W) context.drawImage(sprites.engine, x - ENGINE, -220 + shake, ENGINE, 190);
        context.globalAlpha = 1;
        shape(context, fade(context, x, 0, x + 560, 0, ['rgba(255, 244, 205, 0.5)', 'rgba(255, 244, 205, 0)']), [[x - 8, -112], [x + 560, -210], [x + 560, 10], [x - 8, -100]]);
        glow(context, x - 7, -106, 52, '255, 248, 222', 1);
      });
    };
    return together(backdrop(context, size, paint), drawTrain, drizzle(context, size, settings));
  }

  // ---- Vertigo: on the unfinished roof, with the city far below ----

  function vertigo(context, size) {
    let time = 0;
    const YELLOW = '#e2a91e';
    const lattice = (c, x, y, x2, y2, wide, step) => { // a beam of steel bars
      const long = Math.hypot(x2 - x, y2 - y);
      c.save();
      c.translate(x, y);
      c.rotate(Math.atan2(y2 - y, x2 - x));
      for (let a = 0, i = 0; a < long; a += step, i++) {
        const b = Math.min(a + step, long);
        line(c, '#8f6510', 3, [[a, i % 2 ? wide : 0], [b, i % 2 ? 0 : wide]]);
        line(c, '#b98715', 2.4, [[a, 0], [a, wide]]);
      }
      for (const side of [0, wide]) {
        line(c, YELLOW, 5.5, [[0, side], [long, side]]);
        line(c, 'rgba(255, 245, 200, 0.55)', 1.4, [[0, side - 1.6], [long, side - 1.6]]);
        line(c, 'rgba(60, 35, 0, 0.5)', 1.4, [[0, side + 2], [long, side + 2]]);
      }
      c.restore();
    };
    const skyscrapers = (c, W, low, high, colors, chance) => {
      for (let x = -20; x < W;) {
        const [wide, tall, color] = [random(54, 112), random(low, high), pick(colors)];
        solid(c, rect(x, 0, wide, tall), color);
        manyPanes(c, x, 0, wide, tall, random(9, 13), chance);
        for (let a = x; a < x + wide; a += wide / 4) box(c, 'rgba(210, 230, 245, 0.13)', a, -tall, 2.4, tall);
        ledge(c, x - 2, -tall + 5, wide + 4, 6, color);
        const kind = Math.random();
        if (kind < 0.3) solid(c, rect(x + wide * 0.25, -tall, wide * 0.5, 30), color, concrete(20, 15));
        else if (kind < 0.5) {
          solid(c, [[x + wide * 0.2, -tall], [x + wide * 0.8, -tall], [x + wide * 0.5, -tall - 56]], color);
          line(c, '#aebcc6', 2, [[x + wide * 0.5, -tall - 50], [x + wide * 0.5, -tall - 104]]);
        }
        x += wide * random(0.75, 1.1);
      }
    };
    const paint = (c, e) => {
      const { W } = e;
      const sun = { x: 0.3, y: -500, color: '205, 230, 250', strength: 0.3, reach: 1000 };
      sky(c, e, '104, 156, 200', 0.75, 800);
      const rows = rowsOf(e);
      stack(c, e, { color: '', haze: '62, 96, 126', sun }, (t, at, i) => { // towers behind towers
        skyscrapers(t, W, FIRST_ROW + i * ROW - 60, FIRST_ROW + i * ROW + 150, ['#5f7d96', '#6e8ba3', '#4c6880'], 0.26);
      });
      if (rows) layer(c, e, t => { // more floors of the building you are in
        for (let i = 0; i < rows; i++) {
          const y = -376 - i * 250;
          for (const x of [W * 0.03, W * 0.2]) solid(t, rect(x + 5, y - 20, 36, 232), '#8f918d', concrete(36, 58));
          solid(t, rect(-10, y, W * 0.34, 24), '#9a9b97', concrete(110, 24));
          ledge(t, -10, y - 20, W * 0.34 + 6, 8, '#b9bab5');
          for (let x = 14; x < W * 0.32; x += 62) solid(t, rect(x, y - 24, 4, 52), '#d8d9d2');
          for (const dy of [-72, -48]) {
            solid(t, rect(-10, y + dy, W * 0.33, 4), '#d8d9d2');
            for (let x = 0; x < W * 0.32; x += 26) box(t, '#cf4a33', x, y + dy - 4, 13, 4);
          }
          if (i % 2) crate(t, W * 0.12, y - 24, 46);
          else barrel(t, W * 0.13, y - 24, 32, 46, '#c9a324');
          glow(t, W * 0.13, y - 170, 90, '255, 224, 160', 0.45); // a work lamp
        }
      }, { sun, haze: 'rgba(62, 96, 126, 0.18)', ground: 0 });
      layer(c, e, t => skyscrapers(t, W, 150, 300, ['#6e8ba3', '#7c97ac', '#5f7d96'], 0.2), { haze: 'rgba(140, 180, 210, 0.55)', blur: 1.5, sun });
      layer(c, e, t => skyscrapers(t, W, 90, 220, ['#3f5a72', '#4c6880', '#57707f', '#34495c'], 0.34), { haze: 'rgba(120, 160, 192, 0.2)', sun });
      layer(c, e, t => {
        const [mast, top] = [W * 0.86, -650]; // the crane
        lattice(t, mast - 20, 0, mast - 20, top, -40, 40);
        lattice(t, W * 0.46, top - 30, Math.min(W - 20, mast + 170), top - 30, 30, 34);
        lattice(t, mast - 13, top - 30, mast - 13, top - 128, -26, 28);
        for (const to of [W * 0.52, W * 0.66, Math.min(W - 30, mast + 150)]) line(t, '#c9d2d8', 2.4, [[mast, top - 126], [to, top - 30]]);
        solid(t, rect(Math.min(W - 110, mast + 82), top + 58, 82, 60), '#8f979b', concrete(27, 30));
        raised(t, 5, () => box(t, '#e9ebe6', mast - 62, top + 2, 44, 50)); // the cabin
        solid(t, rect(mast - 62, top + 52, 44, 50), '#e5e7e1');
        box(t, fade(t, 0, top + 8, 0, top + 34, ['#cfe6f2', '#2b4454']), mast - 58, top + 8, 34, 26);
      }, { sun, ground: 0.25 });
      layer(c, e, t => { // the floor you stand on
        solid(t, rect(-10, 0, W * 0.4, 46), '#9a9b97', concrete(110, 46));
        ledge(t, -10, -40, W * 0.4 + 8, 12, '#b9bab5');
        for (const x of [W * 0.03, W * 0.2]) {
          solid(t, rect(x, -46, 46, 330), '#a4a5a0', concrete(46, 58));
          for (let i = 0; i < 6; i++) line(t, '#8a4f2c', 2.6, [[x + 5 + i * 7, -374], [x + 5 + i * 7 + random(-5, 5), -374 - random(26, 58)]]); // steel bars
        }
        { // an I-beam between them
          const [y, high] = [-246, 22];
          solid(t, rect(-10, y, W * 0.31, high), '#a4482a', metal(300, 0.6));
          for (const dy of [0, -high + 5]) solid(t, rect(-10, y + dy, W * 0.31, 5), '#c05c38');
          for (let x = 12; x < W * 0.3; x += 26) disc(t, '#5e2614', x, y - high / 2, 2.4);
        }
        for (let x = 14; x < W * 0.38; x += 74) solid(t, rect(x, -46, 5, 74), '#d8d9d2');
        for (const y of [-112, -80]) {
          solid(t, rect(-10, y, W * 0.39, 6), '#d8d9d2');
          for (let x = 0; x < W * 0.38; x += 30) box(t, '#cf4a33', x, y - 6, 15, 6);
        }
        crate(t, W * 0.27, -46, 62);
        for (let i = 0; i < 5; i++) solid(t, rect(W * 0.095, -46 - i * 9, 128, 8), i % 2 ? '#b58a55' : '#a47844', planks(128));
      }, { sun, ground: 0.3 });
    };
    const shove = poke(size, 'vertigo', 5);
    const drawLoad = seconds => {
      time += seconds;
      const swing = shove(seconds, ...spot(size, wideOf(size) * (0.62 + 0.06 * Math.sin(time * 0.16)), -375, 125));
      live(context, size, W => {
        const mast = W * 0.86;
        context.save();
        context.translate(W * (0.62 + 0.06 * Math.sin(time * 0.16)), -650);
        box(context, '#4c555b', -17, -3, 34, 12);
        context.rotate(Math.sin(time * 0.9) * (0.045 + size.rush * 0.08) + Math.sin(swing * 14) * 0.3 * swing);
        for (const x of [-5, 5]) line(context, '#2b3338', 1.8, [[x, 6], [x * 0.6, 196]]);
        shape(context, YELLOW, [[-11, 192], [11, 192], [8, 218], [-8, 218]]);
        context.strokeStyle = '#30383c';
        context.lineWidth = 4;
        context.beginPath();
        context.arc(0, 226, 7, -Math.PI / 2, Math.PI * 0.8);
        context.stroke();
        for (const x of [-78, 78]) line(context, '#39434a', 2, [[0, 230], [x, 272]]);
        for (const [i, y] of [272, 287].entries()) { // steel beams
          box(context, fade(context, 0, y, 0, y + 14, ['#e07a4c', '#a84a2a', '#54200f']), -104 + i * 8, y, 208, 14);
          box(context, 'rgba(0, 0, 0, 0.4)', -104 + i * 8, y + 4, 208, 5);
          box(context, 'rgba(255, 215, 180, 0.6)', -104 + i * 8, y, 208, 1.4);
        }
        context.restore();
        glow(context, mast, -782, 32, '255, 50, 40', 0.55 + 0.45 * Math.sin(time * 1.8));
      });
    };
    const wind = clouds(context, size, {
      count: 20, colors: ['232, 241, 248', '205, 222, 236'], strength: 0.17, radius: [80, 200],
      from: () => random(size.height * 0.35, size.height), rise: [-4, 6], drift: [40, 120],
    });
    return together(backdrop(context, size, paint), drawLoad, wind);
  }

  // ---- Ancient: the temple in the jungle ----

  function ancient(context, size) {
    let time = 0;
    const TEMPLE = 0.72;
    const FALL = 0.4; // the waterfall, when there are rows
    const vines = Array.from({ length: 20 }, (_, i) => ({
      x: (i + random(0.1, 0.9)) / 20, long: random(50, 230), sway: random(0, 6), hue: random(90, 125), light: random(20, 34),
    }));
    const paint = (c, e) => {
      const { W } = e;
      const door = { x: TEMPLE, y: -420, color: '70, 235, 205', strength: 0.3, reach: 420 };
      sky(c, e, '34, 84, 70', 0.6, 640);
      stack(c, e, { color: '#34513f', haze: '22, 62, 52' }, (t, at, i, isLast) => {
        for (let n = 0; n < W / 9; n++) { // rock between the plants
          const [x, y] = [random(0, W), rowTop(i, 0) + random(30, ROW)];
          line(t, 'rgba(10, 20, 14, 0.5)', random(1, 3), [[x, y], [x + random(-8, 8), y + random(14, 46)]]);
        }
        if (isLast) at(W * 0.18, () => { // a temple on the top
          for (let n = 0; n < 5; n++) {
            solid(t, rect(-170 + n * 28, 20 - n * 40, 340 - n * 56, 41), '#7f876c', bricks(26, 14, 0.17));
            ledge(t, -174 + n * 28, -14 - n * 40, 348 - n * 56, 8, '#a7ac92');
          }
          box(t, fade(t, 0, -170, 0, 20, ['#a9af94', '#4c5340']), -26, -178, 52, 198);
          solid(t, rect(-50, -178, 100, 62), '#8a907a', bricks(20, 14));
          ledge(t, -60, -236, 120, 11, '#b2b79b');
          box(t, '#8dffe0', -13, -222, 26, 44);
          glow(t, 0, -200, 130, '80, 245, 205', 0.6);
        });
        along(W, [60, 120], x => Math.abs(x - W * FALL) > 52 && at(x, () => tree(t, 0, 16, random(150, 250), { hue: random(98, 128), light: 22, count: 210 })));
        along(W, [26, 50], x => Math.abs(x - W * FALL) > 40 && at(x, () => foliage(t, 0, 38, 92, 66, { hue: random(98, 128), light: 21, leaf: 7, count: 90 })));
        for (let x = 6; x < W; x += random(20, 60)) { // plants that hang down
          const long = random(30, 110);
          for (let y = 0; y < long; y += 7) disc(t, `hsl(${random(95, 120)}, 36%, ${random(14, 24)}%)`, x + random(-4, 4), rowTop(i, x) + 14 + y, 5, 3, random(0, 3));
        }
      });
      layer(c, e, t => {
        shape(t, '#3a5a4d', [[0, 0], [0, -210], [W * 0.14, -330], [W * 0.27, -220], [W * 0.42, -300], [W * 0.6, -200], [W, -290], [W, 0]]);
        for (let x = 0; x < W; x += random(26, 50)) foliage(t, x, -random(120, 190), 100, 84, { hue: 125, light: 22, leaf: 8, count: 90 });
      }, { haze: 'rgba(62, 112, 96, 0.5)', blur: 2 });
      layer(c, e, t => {
        for (let x = -10; x < W; x += random(80, 150)) tree(t, x, -20, random(260, 390), { hue: random(98, 128), light: 21, count: 330 });
      }, { haze: 'rgba(30, 72, 60, 0.34)', blur: 0.5 });
      layer(c, e, t => {
        const x = W * TEMPLE;
        for (let i = 0; i < 6; i++) {
          const [wide, y] = [700 - i * 100, -i * 56];
          solid(t, rect(x - wide / 2, y, wide, 56), '#8a8f78', bricks(33, 18.7, 0.17));
          if (i % 2) carvings(t, x - wide / 2 + 10, y - 13, wide - 20, 30, 30, 'rgba(25, 30, 15, 0.5)');
          ledge(t, x - wide / 2 - 8, y - 45, wide + 16, 12, '#a7ac92');
          for (let n = 0; n < 9; n++) foliage(t, x - wide / 2 + random(0, 1) * wide, y - 46, random(26, 70), random(8, 19), { hue: 95, light: 27, leaf: 3.4, count: 60 });
        }
        for (const side of [-1, 1]) { // beside the stairs
          solid(t, [[x + side * 92, 0], [x + side * 72, 0], [x + side * 46, -338], [x + side * 60, -338]], '#9da388', bricks(20, 16));
          raised(t, 5, () => box(t, '#8d9378', x + side * 88 - 20, -46, 40, 46)); // a stone head
          solid(t, rect(x + side * 88 - 20, 0, 40, 46), '#969c80', bricks(40, 46, 0.05));
          for (const dx of [-9, 9]) disc(t, '#23281a', x + side * 88 + dx, -30, 4.6);
          for (let i = -2; i < 3; i++) shape(t, '#dcdcc4', [[x + side * 88 + i * 7 - 3, -17], [x + side * 88 + i * 7 + 3, -17], [x + side * 88 + i * 7, -9]]);
        }
        for (let i = 0; i < 26; i++) {
          const [y, wide] = [-i * 13, 144 - i * 2];
          box(t, fade(t, 0, y - 13, 0, y, ['#b9bea2', '#6d735c', '#3a3f2f']), x - wide / 2, y - 13, wide, 13);
        }
        solid(t, rect(x - 108, -336, 216, 116), '#949a80', bricks(27, 19, 0.16)); // the shrine
        carvings(t, x - 104, -350, 56, 84, 28, 'rgba(25, 30, 15, 0.6)');
        carvings(t, x + 48, -350, 56, 84, 28, 'rgba(25, 30, 15, 0.6)');
        ledge(t, x - 124, -442, 248, 18, '#b2b79b');
        solid(t, rect(x - 84, -458, 168, 38), '#8a907a', bricks(28, 19));
        carvings(t, x - 80, -460, 160, 32, 32, 'rgba(25, 30, 15, 0.55)');
        ledge(t, x - 92, -488, 184, 11, '#b2b79b');
        raised(t, 6, () => box(t, '#a9af94', x - 42, -434, 84, 98));
        solid(t, rect(x - 42, -336, 84, 98), '#a9af94', bricks(14, 14));
        box(t, '#05211c', x - 28, -422, 56, 86);
        for (const dx of [-106, 86, -60, 40]) foliage(t, x + dx, -430, 44, 34, { hue: 95, light: 26, leaf: 4, count: 80 });
      }, { sun: door });
      layer(c, e, t => {
        for (let x = -20; x < W * 0.52; x += random(44, 80)) foliage(t, x, 24, random(120, 190), random(90, 150), { hue: random(98, 130), light: 21, leaf: 9, count: 260 });
        for (let x = W * 0.93; x < W + 40; x += 52) foliage(t, x, 24, 150, random(110, 160), { hue: 112, light: 20, leaf: 9, count: 260 });
        for (let i = 0; i < 26; i++) { // ferns
          const [x, way] = [random(0, 1) * W, pick([-1, 1])];
          for (let n = 0; n < 6; n++) {
            const [dx, dy] = [way * (n * 15 - 36), -random(50, 92)];
            for (let part = 0.15; part < 1; part += 0.09) {
              const [a, b] = [x + dx * part, dy * part + dx * dx * 0.012 * part];
              for (const side of [-1, 1]) disc(t, `hsl(${random(92, 118)}, 38%, ${15 + n * 2.4}%)`, a + side * 7 * (1 - part), b, 8 * (1.1 - part), 2.2, side * 0.6);
            }
          }
        }
      }, { ground: 0.65 });
    };
    const wake = poke(size, 'ancient');
    const drawLight = seconds => {
      time += seconds;
      const woken = wake(seconds, ...spot(size, wideOf(size) * TEMPLE, -376, 95));
      live(context, size, (W, u) => {
        const x = W * TEMPLE;
        const light = Math.min(1, 0.7 + 0.2 * Math.sin(time * 1.1) + size.rush * 0.2 + woken * 0.3);
        if (woken) glow(context, x, -376, 190 + 330 * woken, '110, 255, 220', woken * 0.6);
        box(context, fade(context, 0, -422, 0, -336, [`rgba(35, 170, 145, ${light})`, `rgba(165, 255, 232, ${light})`]), x - 28, -422, 56, 86);
        glow(context, x, -376, 190, '60, 235, 200', light * 0.5);
        shape(context, fade(context, 0, -336, 0, -150, [`rgba(110, 255, 225, ${light * 0.4})`, 'rgba(110, 255, 225, 0)']), [[x - 28, -336], [x + 28, -336], [x + 62, -150], [x - 62, -150]]);
        context.translate(0, -size.height / u);
        for (const vine of vines) {
          const [left, long] = [vine.x * W, vine.long];
          const sway = Math.sin(time * 0.8 + vine.sway) * 13;
          context.strokeStyle = `hsla(${vine.hue}, 30%, ${vine.light * 0.7}%, 0.85)`;
          context.lineWidth = 2.6;
          context.beginPath();
          context.moveTo(left, 0);
          context.quadraticCurveTo(left, long * 0.6, left + sway, long);
          context.stroke();
          for (let y = 9, i = 0; y <= long; y += 10, i++) {
            const part = y / long;
            const side = i % 2 ? 1 : -1;
            const size2 = 8.5 * (1.15 - part * 0.55);
            disc(context, `hsla(${vine.hue + i % 5 * 3}, 42%, ${vine.light + (i % 3) * 5}%, 0.85)`, left + sway * part * part + side * size2 * 0.75, y, size2, size2 * 0.45, side * 0.65);
          }
        }
      });
    };
    // Water from each row down to the one in front of it.
    const drawFalls = () => {
      const rows = rowsOf(windowOf(size));
      if (rows) live(context, size, W => {
        for (let i = rows - 1; i > 0; i--) {
          const [x, top, bottom, wide] = [W * FALL, rowTop(i, W * FALL), rowTop(i - 1, W * FALL) + 12, 46 * rowScale(i)];
          box(context, fade(context, 0, top, 0, bottom, ['rgba(120, 190, 180, 0.35)', 'rgba(185, 235, 225, 0.5)']), x - wide / 2, top, wide, bottom - top);
          for (let n = 0; n < 16; n++) {
            const part = (time * (0.32 + n % 4 * 0.05) + n * 0.381) % 1;
            const long = Math.min(46, (1 - part) * (bottom - top));
            box(context, `rgba(230, 255, 248, ${0.2 + n % 3 * 0.12})`, x - wide / 2 + (n * 0.618 % 1) * wide, top + part * (bottom - top), 2.2, long);
          }
          glow(context, x, bottom, wide * (1.1 + 0.1 * Math.sin(time * 3 + i)), '200, 245, 235', 0.4);
        }
      });
    };
    const mist = clouds(context, size, { count: 14, colors: ['130, 200, 175', '100, 170, 140'], strength: 0.13, radius: [90, 180], rise: [4, 14] });
    return together(backdrop(context, size, paint), drawFalls, drawLight, mist, fireflies(context, size));
  }

  // ---- Anubis: two statues with glowing eyes in front of the pyramids ----

  function anubis(context, size) {
    let time = 0;
    const STATUES = [[105, 1], [-105, -1]]; // from the left or right edge, and which way it looks
    const BASE = -150;
    const statue = (c, W, [place, way], draw) => {
      c.save();
      c.translate(place > 0 ? place : W + place, BASE);
      c.scale(way * 1.45, 1.45);
      c.translate(-48, 0);
      draw();
      c.restore();
    };
    const headPath = c => {
      c.beginPath();
      c.moveTo(-14, 0);
      c.bezierCurveTo(-10, -60, 2, -100, 14, -128);
      c.bezierCurveTo(8, -160, 6, -195, 14, -226);
      c.bezierCurveTo(28, -198, 37, -172, 41, -150);
      c.bezierCurveTo(41, -176, 43, -206, 55, -230);
      c.bezierCurveTo(67, -198, 71, -168, 68, -142);
      c.bezierCurveTo(84, -134, 98, -124, 112, -118);
      c.bezierCurveTo(130, -113, 148, -111, 151, -103);
      c.bezierCurveTo(153, -94, 146, -90, 136, -89);
      c.bezierCurveTo(118, -87, 104, -84, 94, -75);
      c.bezierCurveTo(84, -64, 88, -34, 114, 0);
      c.closePath();
    };
    const paintHead = c => {
      raised(c, 8, () => {
        headPath(c);
        c.fillStyle = '#2b3040';
        c.fill();
      });
      c.save();
      headPath(c);
      c.clip();
      box(c, fade(c, -10, -230, 130, 0, ['#5d677f', '#2c3346', '#10131d']), -20, -232, 180, 234);
      const shine = c.createRadialGradient(62, -128, 0, 62, -120, 74); // the forehead and cheek
      shine.addColorStop(0, 'rgba(190, 205, 235, 0.55)');
      shine.addColorStop(1, 'rgba(190, 205, 235, 0)');
      box(c, shine, -12, -200, 180, 160);
      line(c, 'rgba(200, 215, 245, 0.35)', 2.6, [[70, -140], [112, -117], [148, -108]]);
      line(c, 'rgba(0, 0, 0, 0.6)', 1.8, [[150, -98], [126, -99], [104, -93]]);
      disc(c, '#07080c', 146, -106, 4.4, 3);
      for (const points of [[[17, -140], [15, -208], [33, -152]], [[47, -146], [54, -210], [63, -144]]]) shape(c, fade(c, 0, -210, 0, -140, ['#d9a93e', '#4a3210']), points);
      for (let i = 0; i < 13; i++) { // the striped headcloth
        const y = -112 + i * 9.4;
        line(c, i % 2 ? '#d7a840' : '#23446e', 6.6, [[-22, y], [10 + i * 1.5, y + 4], [44 + i * 1.2, y + 15]]);
        if (i % 2) line(c, 'rgba(255, 240, 190, 0.5)', 1.2, [[-22, y - 2], [10 + i * 1.5, y + 2], [44 + i * 1.2, y + 13]]);
      }
      for (const [y, color] of [[-34, '#d9a93e'], [-24, '#2b7f86'], [-14, '#b0432f'], [-4, '#d9a93e']]) { // the collar
        line(c, color, 8, [[-20, y - 8], [46, y + 2], [120, y - 6]]);
        line(c, 'rgba(255, 245, 210, 0.45)', 1.3, [[-20, y - 11], [46, y - 1], [120, y - 9]]);
      }
      box(c, fade(c, -20, 0, 120, 0, ['rgba(255, 230, 180, 0.12)', 'rgba(0, 0, 0, 0)', 'rgba(0, 0, 0, 0.45)']), -20, -232, 180, 234);
      c.restore();
      c.strokeStyle = '#d9a93e';
      c.lineWidth = 2.6;
      c.beginPath(); // gold around the eye
      c.moveTo(64, -114);
      c.quadraticCurveTo(76, -128, 92, -114);
      c.quadraticCurveTo(78, -108, 64, -114);
      c.lineTo(50, -110);
      c.stroke();
    };
    const pyramid = (c, x, wide, high) => {
      const [left, right, ridge] = [x - wide / 2, x + wide / 2, x + wide * 0.14];
      solid(c, [[left, 0], [ridge, 0], [x, -high]], '#cf9f58', bricks(15, 7.5, 0.13));
      solid(c, [[ridge, 0], [right, 0], [x, -high]], '#7f5d31', bricks(15, 7.5, 0.13));
      shape(c, 'rgba(255, 232, 180, 0.35)', [[x - wide * 0.045, -high * 0.91], [x + wide * 0.012, -high * 0.91], [x, -high]]);
    };
    const paint = (c, e) => {
      const { W } = e;
      const up = rowsOf(e) ? e.H - 130 : 690; // the moon
      const moon = { x: 0.58, y: -up - 10, color: '190, 205, 240', strength: 0.3, reach: 900 };
      sky(c, e, '96, 74, 92', 0.55, 620);
      direct(c, e, () => {
        glow(c, W * 0.58, -up, 190, '200, 215, 250', 0.35);
        disc(c, fade(c, W * 0.58 - 30, -up - 30, W * 0.58 + 30, -up + 30, ['#f7f4e6', '#b9b9c4']), W * 0.58, -up, 34);
        for (const [x, y, r] of [[-10, -8, 7], [9, 5, 9], [-4, 14, 5], [13, -14, 4]]) disc(c, 'rgba(120, 120, 140, 0.35)', W * 0.58 + x, -up + y, r);
      });
      stack(c, e, { color: '#9a7443', haze: '66, 48, 56', sun: moon }, (t, at, i, isLast, bury) => {
        const build = (place, wide, high) => at(W * place, () => {
          t.translate(0, 42);
          pyramid(t, 0, wide, high);
          if (wide > 400) solid(t, [[-39, -250], [39, -250], [0, -301]], '#f0c552'); // a golden tip
        });
        const temple = place => at(W * place, () => { // a hall with pillars
          solid(t, rect(-170, 20, 340, 24), '#b58a52', bricks(34, 12));
          box(t, '#1c120a', -146, -120, 292, 118);
          for (let a = -142; a < 140; a += 47) {
            round(t, rect(a, -2, 24, 122), '#cda364', bricks(24, 20, 0.08));
            solid(t, [[a - 5, -124], [a + 29, -124], [a + 22, -106], [a + 2, -106]], '#e0bb7c');
          }
          solid(t, rect(-162, -122, 324, 40), '#c49a60', bricks(54, 40, 0.08));
          carvings(t, -154, -126, 308, 30, 30);
          ledge(t, -170, -158, 340, 11, '#e4c38a');
        });
        const needle = place => at(W * place, () => {
          solid(t, [[-19, 14], [19, 14], [12, -230], [-12, -230]], '#c49a60', bricks(60, 48, 0.08));
          carvings(t, -11, 0, 22, 210, 22);
          solid(t, [[-12, -230], [12, -230], [0, -260]], '#e4b84c');
        });
        if (isLast) {
          build(0.2, 300, 190);
          build(0.72, 470, 300);
        } else if (i % 2) build(0.75, 330, 210);
        else build(0.12, 300, 190);
        bury();
        for (let n = 0; n < W / 24; n++) { // wind in the sand
          const x = random(-40, W);
          const y = rowTop(i, x) + random(34, 150);
          line(t, 'rgba(255, 226, 168, 0.2)', 1.2, [[x, y], [x + 30, y - 4], [x + 70, y + 1], [x + 104, y - 3]]);
        }
        if (!isLast && i % 2) {
          temple(0.27);
          needle(0.55);
        } else if (!isLast) {
          temple(0.52);
          for (const place of [0.24, 0.8]) needle(place);
        }
        along(W, [150, 280], x => at(x, () => palm(t, 0, 16, random(110, 170))));
      });
      layer(c, e, t => {
        pyramid(t, W * 0.56, 330, 220);
        pyramid(t, W * 0.41, 470, 320);
      }, { haze: 'rgba(110, 84, 92, 0.45)', blur: 0.9, sun: moon });
      layer(c, e, t => pyramid(t, W * 0.67, 640, 420), { haze: 'rgba(110, 84, 92, 0.16)', sun: moon });
      layer(c, e, t => {
        shape(t, fade(t, 0, -110, 0, 0, ['#c69a58', '#7a5a30']), [[0, 0], [0, -96], [W * 0.16, -70], [W * 0.36, -88], [W * 0.55, -56], [W * 0.78, -84], [W, -92], [W, 0]]);
        for (let i = 0; i < 46; i++) { // wind in the sand
          const [x, y] = [random(0, 1) * W, -random(8, 74)];
          line(t, 'rgba(255, 226, 168, 0.22)', 1.4, [[x, y], [x + 34, y - 4], [x + 78, y + 1], [x + 120, y - 3]]);
        }
        palm(t, W * 0.27, -62, 220);
        palm(t, W * 0.3, -54, 170);
        for (const x of [W * 0.225, W * 0.775]) { // obelisks
          solid(t, [[x - 24, -40], [x + 24, -40], [x + 17, -330], [x - 17, -330]], '#c49a60', bricks(60, 48, 0.08));
          carvings(t, x - 16, -52, 32, 262, 26);
          solid(t, [[x - 17, -330], [x + 17, -330], [x, -366]], '#e4b84c');
          solid(t, rect(x - 34, -30, 68, 18), '#b58a52', bricks(23, 9));
        }
      }, { sun: moon });
      layer(c, e, t => {
        for (const place of STATUES) {
          const x = place[0] > 0 ? place[0] : W + place[0];
          solid(t, rect(x - 118, 0, 236, 140), '#b28951', bricks(47, 28, 0.12));
          carvings(t, x - 104, -16, 208, 96, 32);
          ledge(t, x - 130, -134, 260, 18, '#dbb377');
          ledge(t, x - 126, 0, 252, 12, '#c49a5e');
          statue(t, W, place, () => paintHead(t));
        }
        shape(t, fade(t, 0, -26, 0, 0, ['#b98d4e', '#5f4524']), [[0, 0], [0, -10], [W * 0.3, -20], [W * 0.6, -12], [W, -18], [W, 0]]);
        pebbles(t, 0, 0, W, 16, 240, ['#c79a58', '#94703d', '#745429']);
      }, { sun: { x: 0.5, y: -120, color: '255, 200, 110', strength: 0.16, reach: W * 0.6 }, ground: 0.4 });
    };
    const calls = STATUES.map(() => poke(size, 'anubis'));
    const drawEyes = seconds => {
      time += seconds;
      live(context, size, W => {
        STATUES.forEach((place, i) => {
          const awake = calls[i](seconds, ...spot(size, place[0] > 0 ? place[0] : W + place[0], BASE - 140, 165));
          const light = Math.min(1, 0.72 + 0.25 * Math.sin(time * 1.2) + size.rush * 0.3 + awake * 0.4);
          statue(context, W, place, () => {
            if (awake) glow(context, 79, -116, 44 + 130 * awake, '255, 205, 80', awake * 0.8);
            glow(context, 79, -116, 44, '255, 196, 60', light * 0.75);
            context.fillStyle = `rgba(255, 240, 175, ${light})`;
            context.beginPath();
            context.moveTo(68, -115);
            context.quadraticCurveTo(77, -123, 88, -114);
            context.quadraticCurveTo(78, -110, 68, -115);
            context.fill();
          });
        });
      });
    };
    const dust = clouds(context, size, {
      count: 12, colors: ['215, 170, 100', '180, 135, 80'], strength: 0.12, radius: [80, 170],
      from: () => random(size.height * 0.75, size.height + 30), rise: [2, 8], drift: [20, 60],
    });
    return together(stars(context, size, 130, 0.7), backdrop(context, size, paint), drawEyes, dust);
  }

  // ---- Cache: the plant with its chimney, the warehouse with the radiation sign, and fallout ----

  function cache(context, size) {
    let time = 0;
    const SIGN = [0.19, -150];
    const specks = Array.from({ length: faceitBg.parts.few(size, 60) }, () => ({ x: Math.random(), y: Math.random(), fall: random(12, 34), sway: random(0, 6), radius: random(1, 2.6) }));
    const paint = (c, e) => {
      const { W } = e;
      const sign = { x: SIGN[0], y: SIGN[1], color: '190, 240, 70', strength: 0.3, reach: 300 };
      sky(c, e, '92, 108, 72', 0.6, 640);
      stack(c, e, { color: '#3a4632', haze: '50, 62, 42' }, (t, at, i, isLast) => {
        along(W, [14, 30], x => at(x, () => pine(t, 0, 20, random(110, 200), 19)));
        if (isLast && i) at(W * 0.42, () => { // the big radar in the forest
          for (let a = -270; a <= 270; a += 60) line(t, '#a3aea0', 5, [[a, 30], [a, -250 + (Math.abs(a) > 200 ? 60 : 0)]]);
          for (let y = -20; y > -250; y -= 26) line(t, '#8d998b', 2.2, [[y < -190 ? -210 : -270, y], [y < -190 ? 210 : 270, y]]);
          for (let a = -270; a < 270; a += 60) for (let y = -20; y > -170; y -= 52) line(t, '#7b887a', 1.6, [[a, y], [a + 60, y - 52]]);
          for (let a = -255; a <= 255; a += 30) for (let y = -46; y > -190; y -= 52) round(t, rect(a - 4, y, 8, 26), '#b3bdaf');
        });
        else for (const place of i % 2 ? [0.08, 0.62] : [0.02, 0.62]) at(W * place, () => { // empty flats
          for (const [a, wide, high] of [[0, 130, 230], [136, 190, 160]]) {
            solid(t, rect(a, 40, wide, high + 40), '#8d958e', concrete(32, 32));
            for (let y = -high + 34; y < 10; y += 32) for (let x = a + 9; x < a + wide - 18; x += 26) {
              box(t, Math.random() < 0.16 ? '#d8ec94' : '#1c231d', x, y - 18, 16, 19);
              box(t, 'rgba(210, 220, 205, 0.35)', x - 2, y + 2, 20, 4);
            }
            ledge(t, a - 4, -high + 8, wide + 8, 9, '#b1b9b1');
          }
        });
        along(W, [22, 60], x => at(x, () => pine(t, 0, 44, random(80, 140), 15)));
      });
      layer(c, e, t => {
        for (let x = 0; x < W; x += random(12, 26)) pine(t, x, -random(60, 100), random(120, 210), 18);
        const x = W * 0.8; // the chimney
        const wide = y => 30 - 13 * -y / 620;
        for (let i = 0; i < 12; i++) {
          const [y, y2] = [-i * 52, -(i + 1) * 52];
          round(t, [[x - wide(y), y], [x + wide(y), y], [x + wide(y2), y2], [x - wide(y2), y2]], i % 2 ? '#d9d4c8' : '#ad3f31', concrete(20, 26));
        }
        for (const side of [-1, 1]) for (let y = -150; y > -560; y -= 58) line(t, '#7f8784', 2.4, [[x + side * 46, y], [x + side * wide(y), y - 29], [x + side * 46, y - 58]]); // the frame around it
        for (const side of [-46, 46]) line(t, '#8a928f', 3.4, [[x + side, -100], [x + side, -560]]);
        for (const y of [-560, -380]) ledge(t, x - 54, y, 108, 8, '#97a09c');
      }, { haze: 'rgba(98, 114, 82, 0.4)', blur: 0.8 });
      layer(c, e, t => {
        const x = W * 0.6; // the plant
        solid(t, rect(x + W * 0.08, 0, W * 0.13, 300), '#7f8781', concrete(48, 44));
        ledge(t, x + W * 0.08 - 6, -292, W * 0.13 + 12, 11, '#a5ada6');
        solid(t, rect(x, 0, W * 0.38, 206), '#8d958e', concrete(76, 52));
        ledge(t, x - 8, -198, W * 0.38 + 16, 13, '#b1b9b1');
        for (let a = x + 22; a < x + W * 0.38 - 50; a += 60) {
          for (const y of [-126, -58]) {
            box(t, '#262b26', a - 3, y - 45, 46, 48);
            for (let i = 0; i < 4; i++) { // some panes are broken
              const kind = Math.random();
              box(t, kind < 0.22 ? '#0a0d0a' : kind < 0.45 ? '#d8ec94' : pick(['#4a5a50', '#5b6d60', '#37453d']), a + (i % 2) * 21, y - 43 + Math.floor(i / 2) * 22, 19, 20);
            }
          }
        }
        for (const y of [-214, -230]) round(t, rect(x + 10, y, W * 0.2, 11), '#9a5a34', metal(200, 0.8));
        for (let a = x + 30; a < x + W * 0.2; a += 74) solid(t, rect(a, -200, 6, 42), '#5b625d');
      });
      layer(c, e, t => {
        const wide = W * 0.36; // the warehouse
        const roof = [[-24, -252], [wide * 0.53, -334], [wide + 22, -252]];
        solid(t, rect(0, 0, wide, 256), '#76877a', metal(13, 0.75));
        raised(t, 10, () => shape(t, '#54615a', roof));
        solid(t, roof, '#66766d', metal(15, 0.9));
        ledge(t, -20, -246, wide + 38, 11, '#93a096');
        for (const x of [wide * 0.06, wide * 0.82]) pane(t, x, -168, 46, 40, { isLit: false });
        const [x, y] = [W * SIGN[0], SIGN[1]];
        raised(t, 5, () => disc(t, '#2c3322', x, y, 94));
        disc(t, '#3b4430', x, y, 88);
        t.save();
        t.beginPath();
        t.arc(x, y, 88, 0, Math.PI * 2);
        t.clip();
        streaks(t, x - 90, y - 90, 180, 180, 26, '140, 70, 25', 0.5);
        t.restore();
        for (const [left, y2, color] of [[wide + 24, 0, '#a5582f'], [wide + 208, 0, '#3f6f80'], [wide + 60, -82, '#a8963a']]) { // containers
          solid(t, rect(left, y2, 178, 82), color, metal(11, 0.75));
          for (const dy of [0, -76]) box(t, 'rgba(0, 0, 0, 0.35)', left, y2 + dy - 6, 178, 6);
          for (const dx of [0, 172]) box(t, 'rgba(0, 0, 0, 0.35)', left + dx, y2 - 82, 6, 82);
        }
      }, { sun: sign });
      layer(c, e, t => {
        shape(t, '#4c5048', rect(0, 0, W, 20));
        pebbles(t, 0, 0, W, 18, 500, ['#6a6e62', '#3f433b', '#7f8374']);
        for (let x = 0; x < W; x += random(30, 90)) foliage(t, x, -6, random(24, 60), random(16, 34), { hue: 78, spread: 14, strong: 36, light: 24, leaf: 4, count: 60 });
        for (const [dx, high] of [[0, 62], [44, 62], [90, 58]]) barrel(t, W * 0.58 + dx, -5, 40, high, '#c9a324', true);
      }, { sun: sign, ground: 0.3 });
    };
    const touch = poke(size, 'cache');
    const drawSign = seconds => {
      time += seconds;
      const leak = touch(seconds, ...spot(size, wideOf(size) * SIGN[0], SIGN[1], 85));
      live(context, size, W => {
        const [x, y] = [W * SIGN[0], SIGN[1]];
        const light = Math.min(1, 0.68 + 0.2 * Math.sin(time * 1.4) + size.rush * 0.3 + leak * 0.3);
        if (leak) glow(context, x, y, 230 + 300 * leak, '190, 255, 60', leak * 0.65);
        glow(context, x, y, 230, '185, 240, 55', light * 0.42);
        trefoil(context, x, y, 74, `rgba(150, 205, 40, ${light})`);
        trefoil(context, x, y, 69, `rgba(222, 255, 120, ${light})`);
      });
      for (const speck of specks) {
        speck.y += speck.fall * seconds / size.height;
        speck.sway += seconds;
        if (speck.y > 1) Object.assign(speck, { x: Math.random(), y: 0 });
        const left = speck.x * size.width + Math.sin(speck.sway) * 16;
        glow(context, left, speck.y * size.height, speck.radius * 4, '205, 245, 100', 0.6);
      }
    };
    // The Ferris wheel in the first row turns slowly.
    const drawWheel = () => {
      if (rowsOf(windowOf(size))) live(context, size, W => {
        const [x, y, radius] = [W * 0.5, rowTop(0, W * 0.5) - 104, 88];
        for (const side of [-1, 1]) line(context, 'rgba(150, 162, 140, 0.8)', 5, [[x, y], [x + side * 42, y + 108]]);
        context.strokeStyle = 'rgba(176, 188, 160, 0.6)';
        for (const [part, width] of [[1, 3.4], [0.86, 1.8]]) {
          context.lineWidth = width;
          context.beginPath();
          context.arc(x, y, radius * part, 0, Math.PI * 2);
          context.stroke();
        }
        for (let i = 0; i < 12; i++) {
          const angle = time * 0.09 + i * Math.PI / 6;
          const [a, b] = [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
          line(context, 'rgba(150, 162, 140, 0.6)', 1.6, [[x, y], [a, b]]);
          shape(context, 'rgba(226, 184, 48, 0.9)', [[a - 9, b + 6], [a + 9, b + 6], [a + 7, b + 17], [a - 7, b + 17]]); // it hangs straight down
          line(context, 'rgba(226, 184, 48, 0.9)', 2, [[a - 10, b], [a + 10, b]]);
          line(context, 'rgba(150, 162, 140, 0.8)', 1.4, [[a, b], [a, b + 6]]);
        }
        disc(context, '#c9a324', x, y, 8);
      });
    };
    const gas = clouds(context, size, { count: 15, colors: ['130, 190, 60', '95, 150, 70'], strength: 0.13, radius: [80, 170] });
    return together(backdrop(context, size, paint), drawWheel, drawSign, gas);
  }

  faceitBg.addScenes({ dust2, mirage, inferno, reactor: nuke, overpass, train, vertigo, ancient, anubis, cache, chickens });
})();
