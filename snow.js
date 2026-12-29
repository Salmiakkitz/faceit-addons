// Snow: a few flakes at different distances, which pile up along the bottom of the window.
(() => {
  'use strict';

  const { random, pick, few } = faceitBg.parts;
  const { unitOf, sprite, fade, box, line, disc, speckles } = faceitBg.paint;

  // From far away to close by. count is for a window of 1440 x 900.
  const DISTANCES = [
    { count: 38, radius: [1.4, 2.4], fall: [42, 60], sway: 9, strength: 0.45 },
    { count: 22, radius: [2.8, 4.4], fall: [66, 90], sway: 16, strength: 0.75 },
    { count: 8, radius: [9, 14], fall: [88, 118], sway: 26, strength: 1, isCrystal: true },
  ];

  // How full each part of the pile is, 0 to 1. Kept here so a new theme or strength doesn't
  // sweep it away.
  const PARTS = 180;
  const pile = new Float32Array(PARTS + 1).fill(0.3);
  const PAINT_S = 0.25; // it grows slowly, so it is only painted this often

  // The height of the full pile, with drifts, and more in the corners.
  const fullHeight = Array.from({ length: PARTS + 1 }, (_, i) =>
    34 + 9 * Math.sin(i * 0.061 + 1) + 5 * Math.sin(i * 0.17 + 2) + 2 * Math.sin(i * 0.41) + 15 * Math.abs(2 * i / PARTS - 1) ** 6);

  function land(part, amount) {
    const middle = Math.round(part * PARTS);
    for (let i = Math.max(0, middle - 6); i <= Math.min(PARTS, middle + 6); i++) {
      pile[i] += amount * Math.exp(-(((i - middle) / 2.6) ** 2)) * (1 - pile[i]);
    }
  }

  // A snowflake with six arms, each with small branches.
  const crystal = u => {
    const branches = Array.from({ length: 3 }, (_, i) => [0.36 + i * 0.2, random(0.16, 0.34) * (1 - i * 0.2)]);
    return sprite(u, 64, 64, c => {
      c.translate(32, -32);
      c.lineCap = 'round';
      c.shadowColor = 'rgba(170, 210, 255, 0.9)';
      c.shadowBlur = 5 * u;
      for (let i = 0; i < 6; i++) {
        c.rotate(Math.PI / 3);
        line(c, '#ffffff', 3, [[0, 0], [0, -27]]);
        for (const [at, long] of branches) {
          for (const side of [-1, 1]) line(c, '#f4f9ff', 2.2, [[0, -27 * at], [side * 27 * long, -27 * (at + long * 0.7)]]);
        }
        line(c, '#dcebff', 1.6, [[0, -8], [6.9, -4]]);
      }
    });
  };

  const softDot = u => sprite(u, 32, 32, c => {
    const fill = c.createRadialGradient(16, -16, 0, 16, -16, 16);
    fill.addColorStop(0, '#ffffff');
    fill.addColorStop(0.3, 'rgba(250, 253, 255, 0.95)');
    fill.addColorStop(1, 'rgba(215, 232, 255, 0)');
    box(c, fill, 0, -32, 32, 32);
  });

  // Follows the top of a pile from left to right.
  function traceTop(c, wide, heights) {
    const step = wide / PARTS;
    c.moveTo(0, -heights[0]);
    for (let i = 1; i < PARTS; i++) {
      c.quadraticCurveTo(i * step, -heights[i], (i + 0.5) * step, -(heights[i] + heights[i + 1]) / 2);
    }
    c.lineTo(wide, -heights[PARTS]);
  }

  function fillPile(c, wide, heights, colors) {
    c.beginPath();
    traceTop(c, wide, heights);
    c.lineTo(wide, 0);
    c.lineTo(0, 0);
    c.closePath();
    c.fillStyle = fade(c, 0, -Math.max(...heights), 0, 0, colors);
    c.fill();
  }

  // wide is the window's width in units.
  function paintPile(c, wide) {
    const heights = fullHeight.map((full, i) => full * (pile[Math.max(0, i - 1)] + pile[i] * 2 + pile[Math.min(PARTS, i + 1)]) / 4);
    const behind = heights.map((high, i) => high * (1.25 + 0.3 * Math.sin(i * 0.09 + 4)));
    fillPile(c, wide, behind, ['rgba(196, 214, 240, 0.9)', 'rgba(140, 166, 204, 0.9)']);
    c.save();
    c.shadowColor = 'rgba(20, 40, 75, 0.55)';
    c.shadowBlur = 9;
    fillPile(c, wide, heights, ['#ffffff', '#f3f8ff', '#cddcf0']);
    c.restore();
    c.save();
    c.beginPath();
    traceTop(c, wide, heights);
    c.lineTo(wide, 0);
    c.lineTo(0, 0);
    c.clip();
    // Light from the left: slopes that face right are in the shade.
    const slopes = c.createLinearGradient(0, 0, wide, 0);
    for (let i = 0; i <= PARTS; i++) {
      const slope = heights[Math.min(PARTS, i + 2)] - heights[Math.max(0, i - 2)];
      const strength = Math.min(0.45, Math.abs(slope) * 0.07);
      slopes.addColorStop(i / PARTS, slope < 0 ? `rgba(74, 104, 152, ${strength})` : `rgba(255, 255, 255, ${strength})`);
    }
    box(c, slopes, 0, -120, wide, 120);
    c.globalAlpha = 0.45;
    box(c, c.createPattern(speckles(), 'repeat'), 0, -120, wide, 120);
    c.restore();
    c.beginPath();
    traceTop(c, wide, heights);
    c.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    c.lineWidth = 1.6;
    c.stroke();
  }

  // How deep the snow is in a window this high, for what stands in it. x is part of the width.
  function snowDepth(x, size) {
    const i = Math.max(0, Math.min(PARTS, Math.round(x * PARTS)));
    return fullHeight[i] * pile[i] * unitOf(size);
  }

  function snow(context, size) {
    let time = 0;
    let untilPaint = 0;
    let painted = null; // the pile, with the size it was painted for
    let pictures = null;
    const fresh = (kind, y) => ({
      kind, x: Math.random(), y, radius: random(...kind.radius), fall: random(...kind.fall),
      turn: random(0, 6), spin: random(-0.7, 0.7), sway: random(0, 6), shape: pick([0, 1, 2]),
    });
    const part = Math.max(0.5, Math.min(1.7, size.width * size.height / (1440 * 900)));
    const flakes = DISTANCES.flatMap(kind => Array.from({ length: few(size, kind.count * part) }, () => fresh(kind, random(-0.1, 1))));
    const sparkles = Array.from({ length: 34 }, () => ({ x: Math.random(), deep: random(0.12, 0.75), blink: random(0, 6), pace: random(0.5, 1.2) }));
    function drawFlakes(seconds, u) {
      const wind = 14 * Math.sin(time * 0.23) + 9 * Math.sin(time * 0.61 + 1) + size.rush * 50;
      for (const flake of flakes) {
        const { kind, radius } = flake;
        flake.y += flake.fall * u * seconds / size.height;
        flake.x += wind * (flake.fall / 80) * u * seconds / size.width;
        flake.turn += flake.spin * seconds;
        flake.sway += 1.1 * seconds;
        const x = flake.x * size.width + Math.sin(flake.sway) * kind.sway * u;
        const y = flake.y * size.height;
        if (y > size.height - snowDepth(x / size.width, size)) {
          land(Math.max(0, Math.min(1, x / size.width)), 0.03 + radius * 0.009);
          Object.assign(flake, fresh(kind, -0.03));
          continue;
        }
        if (flake.x < -0.03) flake.x += 1.06;
        if (flake.x > 1.03) flake.x -= 1.06;
        context.globalAlpha = kind.strength;
        const [left, top] = faceitBg.dodge(size, flake, x, y, 90, seconds);
        if (kind.isCrystal) {
          const wide = radius * 2 * u;
          context.save();
          context.translate(left, top);
          context.rotate(flake.turn);
          context.scale(0.72 + 0.28 * Math.cos(flake.sway * 0.8), 1); // it tumbles a little
          context.drawImage(pictures.crystals[flake.shape], -wide / 2, -wide / 2, wide, wide);
          context.restore();
        } else {
          const wide = radius * 3 * u;
          context.drawImage(pictures.dot, left - wide / 2, top - wide / 2, wide, wide);
        }
      }
      context.globalAlpha = 1;
    }

    function drawPile(seconds, u) {
      untilPaint -= seconds;
      if (untilPaint <= 0 || painted?.for !== size.width || painted.u !== u) {
        untilPaint = PAINT_S;
        painted = { for: size.width, u, picture: sprite(u, size.width / u, 110, c => paintPile(c, size.width / u)) };
      }
      context.drawImage(painted.picture, 0, size.height - painted.picture.height);
      for (const sparkle of sparkles) {
        sparkle.blink += sparkle.pace * seconds;
        const strength = Math.max(0, Math.sin(sparkle.blink)) ** 3;
        const y = size.height - snowDepth(sparkle.x, size) * (1 - sparkle.deep);
        disc(context, `rgba(255, 255, 255, ${strength})`, sparkle.x * size.width, y, 1.3 * u);
      }
    }

    return seconds => {
      time += seconds;
      const u = unitOf(size);
      if (pictures?.u !== u) pictures = { u, dot: softDot(u), crystals: [crystal(u), crystal(u), crystal(u)] };
      drawPile(seconds, u);
      drawFlakes(seconds, u);
    };
  }

  faceitBg.snowDepth = snowDepth;
  faceitBg.addScenes({ snow });
})();
