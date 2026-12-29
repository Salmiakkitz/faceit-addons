// Which theme to show, and everything that is drawn for them, such as fireworks and bats.
// The maps are drawn in maps.js, and snow in snow.js. The Christmas tree is a picture, placed by content.js.
Object.assign(faceitBg, (() => {
  'use strict';

  const { follow, dodge, hit, poke } = faceitBg; // from pointer.js

  // First day of each season as [month, day, theme], in order; null is a time without a theme.
  const SEASONS = [
    [1, 1, 'newyear'], [1, 7, 'snow'], [2, 8, 'valentine'], [2, 15, 'snow'], [3, 1, null],
    [6, 1, 'summer'], [9, 1, null], [9, 15, 'autumn'],
    [10, 15, 'halloween'], [11, 3, 'autumn'], [12, 1, 'christmas'], [12, 31, 'newyear'],
  ];

  function currentTheme(choice, date) {
    if (choice === 'off') return null;
    if (choice !== 'auto') return choice;
    const today = (date.getMonth() + 1) * 100 + date.getDate();
    return SEASONS.filter(([month, day]) => month * 100 + day <= today).at(-1)[2];
  }

  // The theme and sound of each map, for its match room. They are drawn in maps.js.
  const MAP_THEMES = {
    de_dust2: 'dust2', de_mirage: 'mirage', de_inferno: 'inferno', de_nuke: 'reactor', de_overpass: 'overpass',
    de_train: 'train', de_vertigo: 'vertigo', de_ancient: 'ancient', de_anubis: 'anubis', de_cache: 'cache',
  };
  const themeOfMap = map => (Object.hasOwn(MAP_THEMES, map ?? '') ? MAP_THEMES[map] : null);

  const NIGHT_STARTS = 20; // hours
  const NIGHT_ENDS = 6;

  // The first theme at a moment: the one for the night, or the usual one.
  function mainTheme({ theme, nightTheme }, date) {
    const isNight = date.getHours() >= NIGHT_STARTS || date.getHours() < NIGHT_ENDS;
    return currentTheme(theme !== 'off' && isNight && nightTheme ? nightTheme : theme, date);
  }

  // The themes to show now, at most two. map is the one of the open match room, if it is known.
  function currentThemes(settings, date, map) {
    const { theme, mapTheme } = settings;
    const theme2 = settings.light ? '' : settings.theme2; // one at a time in the lighter mode
    if (theme === 'off') return [];
    if (mapTheme && themeOfMap(map)) return [themeOfMap(map)];
    const themes = [...new Set([mainTheme(settings, date), theme2])].filter(Boolean);
    return themes.includes('christmas') ? themes.filter(name => name !== 'snow') : themes; // it has snow already
  }

  const MAX_STREAK = 5; // wins in a row that still make a theme hotter
  // The lighter mode gives up looks for speed: fewer pixels each way, fewer things, fewer frames.
  const LIGHT_SCALE = 0.4;
  const LIGHT_AMOUNT = 0.4;

  const random = (low, high) => low + Math.random() * (high - low);
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const few = (size, count) => Math.max(1, Math.round(count * size.amount)); // how many things to draw

  // Each scene returns a function that moves everything by some seconds and draws it. size has
  // the window's width and height, and how lively it should be: heat is 1 normally and up to 3,
  // rush goes from 0 to 1 while a match is waiting, pace is how much faster than real time it runs.

  function fireworks(context, size) {
    const COLORS = ['#ffd166', '#ff6b6b', '#4cc9f0', '#b8f2a0', '#f4a5ff', '#ffffff'];
    let sparks = [];
    let untilNext = 0;
    const burst = (x = random(size.width * 0.08, size.width * 0.92), y = random(size.height * 0.08, size.height * 0.55)) => {
      const color = pick(COLORS);
      const reach = random(70, 150);
      for (let i = 0; i < 44; i++) {
        const angle = (i / 44) * Math.PI * 2;
        const speed = reach * random(0.55, 1);
        sparks.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, color, life: 1, fade: random(0.5, 0.75) });
      }
    };
    return seconds => {
      untilNext -= seconds;
      for (const { x, y } of size.taps) {
        burst(x, y);
        faceitBg.onTap('newyear');
      }
      if (untilNext <= 0) {
        burst();
        untilNext = random(0.7, 1.6);
      }
      sparks = sparks.filter(spark => (spark.life -= spark.fade * seconds) > 0);
      for (const spark of sparks) {
        spark.vx *= 1 - 0.9 * seconds;
        spark.vy = spark.vy * (1 - 0.9 * seconds) + 45 * seconds;
        spark.x += spark.vx * seconds;
        spark.y += spark.vy * seconds;
        context.globalAlpha = spark.life;
        context.strokeStyle = spark.color;
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(spark.x, spark.y);
        context.lineTo(spark.x - spark.vx * 0.08, spark.y - spark.vy * 0.08);
        context.stroke();
      }
    };
  }

  function bats(context, size) {
    const make = x => ({
      x, y: random(size.height * 0.05, size.height * 0.85), speed: random(50, 120), scale: random(0.6, 1.5),
      flap: random(0, 6), wave: random(0, 6),
    });
    const all = Array.from({ length: few(size, 14) }, () => make(random(0, size.width)));
    const draw = ({ scale, flap }) => {
      const wing = Math.sin(flap) * 9;
      context.scale(scale, scale);
      context.beginPath();
      context.moveTo(0, -5);
      context.lineTo(3, -9);
      context.lineTo(4, -4);
      context.quadraticCurveTo(12, -12 - wing, 24, -4 - wing);
      context.quadraticCurveTo(17, -2 - wing / 2, 14, 4 - wing / 2);
      context.quadraticCurveTo(8, 0, 0, 9);
      context.quadraticCurveTo(-8, 0, -14, 4 - wing / 2);
      context.quadraticCurveTo(-17, -2 - wing / 2, -24, -4 - wing);
      context.quadraticCurveTo(-12, -12 - wing, -4, -4);
      context.lineTo(-3, -9);
      context.closePath();
      context.fill();
      context.stroke();
    };
    return seconds => {
      // FACEIT is dark, so the bats are purple with a lighter edge.
      context.fillStyle = '#4b2a73';
      context.strokeStyle = '#a678e0';
      context.lineWidth = 1;
      for (const bat of all) {
        bat.x += bat.speed * seconds;
        bat.flap += 11 * seconds;
        bat.wave += 1.5 * seconds;
        if (bat.x > size.width + 50) Object.assign(bat, make(-50));
        context.save();
        context.translate(...dodge(size, bat, bat.x, bat.y + Math.sin(bat.wave) * 25, 120, seconds));
        draw(bat);
        context.restore();
      }
    };
  }

  function leaves(context, size) {
    const COLORS = ['#d9682b', '#c9952c', '#a83a24', '#8f6a2a', '#e0a13a'];
    const make = y => ({
      x: random(0, size.width), y, fall: random(35, 85), sway: random(0, 6), wide: random(15, 45),
      turn: random(0, 6), spin: random(-1.5, 1.5), scale: random(0.7, 1.4), color: pick(COLORS),
    });
    const all = Array.from({ length: few(size, 36) }, () => make(random(-size.height, size.height)));
    return seconds => {
      for (const leaf of all) {
        leaf.y += leaf.fall * seconds;
        leaf.sway += 1.3 * seconds;
        leaf.turn += leaf.spin * seconds;
        if (leaf.y > size.height + 20) Object.assign(leaf, make(-20));
        context.save();
        context.translate(...dodge(size, leaf, leaf.x + Math.sin(leaf.sway) * leaf.wide, leaf.y, 100, seconds));
        context.rotate(leaf.turn);
        context.scale(leaf.scale, leaf.scale);
        context.fillStyle = leaf.color;
        context.beginPath();
        context.moveTo(0, -10);
        context.quadraticCurveTo(9, -3, 0, 10);
        context.quadraticCurveTo(-9, -3, 0, -10);
        context.fill();
        context.strokeStyle = 'rgba(0, 0, 0, 0.35)';
        context.lineWidth = 1;
        context.beginPath();
        context.moveTo(0, -7);
        context.lineTo(0, 14);
        context.stroke();
        context.restore();
      }
    };
  }

  function hearts(context, size) {
    const COLORS = ['#ff4d7d', '#ff7aa2', '#e0245e', '#ffb3c7'];
    const make = y => ({
      x: random(0, size.width), y, rise: random(25, 65), sway: random(0, 6), wide: random(8, 25),
      scale: random(0.6, 1.7), color: pick(COLORS),
    });
    const all = Array.from({ length: few(size, 26) }, () => make(random(0, size.height)));
    return seconds => {
      for (const heart of all) {
        heart.y -= heart.rise * seconds;
        heart.sway += 1.2 * seconds;
        if (heart.y < -25) Object.assign(heart, make(size.height + 25));
        context.save();
        context.translate(...dodge(size, heart, heart.x + Math.sin(heart.sway) * heart.wide, heart.y, 100, seconds));
        context.rotate(Math.sin(heart.sway) * 0.2);
        context.scale(heart.scale, heart.scale);
        context.fillStyle = heart.color;
        context.beginPath();
        context.moveTo(0, 9);
        context.bezierCurveTo(-14, -1, -8, -12, 0, -5);
        context.bezierCurveTo(8, -12, 14, -1, 0, 9);
        context.fill();
        context.restore();
      }
    };
  }

  // A soft round spot of light or smoke.
  function glow(context, x, y, radius, color, strength) {
    const fill = context.createRadialGradient(x, y, 0, x, y, radius);
    fill.addColorStop(0, `rgba(${color}, ${strength})`);
    fill.addColorStop(1, `rgba(${color}, 0)`);
    context.fillStyle = fill;
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  function fireflies(context, size) {
    const all = Array.from({ length: few(size, 34) }, () => ({
      x: random(0, size.width), y: random(0, size.height), turn: random(0, 6), speed: random(12, 32),
      blink: random(0, 6), pace: random(0.8, 2), radius: random(9, 17),
    }));
    return seconds => {
      for (const fly of all) {
        fly.turn += random(-2.5, 2.5) * seconds;
        fly.blink += fly.pace * seconds;
        fly.x = (fly.x + Math.cos(fly.turn) * fly.speed * seconds + size.width) % size.width;
        fly.y = (fly.y + Math.sin(fly.turn) * fly.speed * seconds + size.height) % size.height;
        const strength = Math.max(0, Math.sin(fly.blink));
        const [x, y] = dodge(size, fly, fly.x, fly.y, 110, seconds);
        glow(context, x, y, fly.radius, '214, 255, 110', strength * 0.7);
        context.fillStyle = `rgba(250, 255, 210, ${strength})`;
        context.beginPath();
        context.arc(x, y, 1.7, 0, Math.PI * 2);
        context.fill();
      }
    };
  }

  // ---- Smoke, and the themes made from it ----

  // Soft clouds that come and go. from gives the height where one appears; the pairs are
  // the lowest and highest value.
  function clouds(context, size, {
    count, colors, strength, from = () => size.height + random(-10, 40), radius = [70, 150], rise = [8, 22], fade = [0.07, 0.14],
    drift = [-14, 14],
  }) {
    const make = life => ({
      x: random(0, size.width), y: from(), radius: random(...radius), drift: random(...drift), rise: random(...rise),
      life, fade: random(...fade), color: pick(colors),
    });
    const all = Array.from({ length: few(size, count) }, () => make(random(0.1, 1)));
    return seconds => {
      for (const cloud of all) {
        cloud.life -= cloud.fade * seconds;
        if (cloud.life <= 0) Object.assign(cloud, make(1));
        cloud.x += cloud.drift * seconds;
        cloud.y -= cloud.rise * seconds;
        const [x, y] = dodge(size, cloud, cloud.x, cloud.y, cloud.radius + 50, seconds);
        glow(context, x, y, cloud.radius, cloud.color, Math.sin(cloud.life * Math.PI) * Math.min(0.6, strength * (0.6 + size.heat * 0.4)));
      }
    };
  }

  // Sparks that fly up from the bottom, more of them when it's hot.
  function embers(context, size, count) {
    const make = life => ({
      x: random(0, size.width), y: size.height + 5, vx: random(-25, 25), vy: random(-170, -70),
      life, fade: random(0.25, 0.5),
    });
    const all = Array.from({ length: few(size, count * 3) }, () => make(random(0.1, 1)));
    return seconds => {
      context.lineWidth = 2;
      for (const spark of all.slice(0, few(size, count * size.heat))) {
        spark.life -= spark.fade * seconds;
        if (spark.life <= 0) Object.assign(spark, make(1));
        spark.vy += 25 * seconds;
        spark.x += spark.vx * seconds;
        spark.y += spark.vy * seconds;
        context.strokeStyle = `rgba(255, ${Math.round(110 + spark.life * 120)}, 40, ${spark.life})`;
        context.beginPath();
        context.moveTo(spark.x, spark.y);
        context.lineTo(spark.x - spark.vx * 0.05, spark.y - spark.vy * 0.05);
        context.stroke();
      }
    };
  }

  // Twinkling stars, down to a part of the window's height.
  function stars(context, size, count, part = 1) {
    const all = Array.from({ length: few(size, count) }, () => ({
      x: Math.random(), y: Math.random() * part, radius: random(0.6, 1.8), blink: random(0, 6), pace: random(0.5, 1.8),
    }));
    return seconds => {
      for (const star of all) {
        star.blink += star.pace * seconds;
        context.fillStyle = `rgba(225, 235, 255, ${0.55 + 0.4 * Math.sin(star.blink)})`;
        context.beginPath();
        context.arc(star.x * size.width, star.y * size.height, star.radius, 0, Math.PI * 2);
        context.fill();
      }
    };
  }

  // Draws several of these on top of each other.
  const together = (...steps) => seconds => steps.forEach(step => step(seconds));

  // Counter-Strike: grey smoke along the bottom, and sparks flying up from it.
  const smoke = (context, size) => together(
    clouds(context, size, { count: 16, colors: ['165, 172, 180'], strength: 0.22 }),
    embers(context, size, 28),
  );

  const coloredSmoke = (context, size) => clouds(context, size, {
    count: 26, colors: ['255, 80, 170', '70, 140, 255', '255, 140, 50', '160, 90, 255', '40, 210, 200'],
    strength: 0.3, radius: [90, 200], rise: [14, 36],
  });

  // Counter-Strike: a molotov burning along the bottom.
  function molotov(context, size) {
    const make = life => ({
      x: random(0, size.width), y: size.height + random(20, 60), radius: random(24, 58), rise: random(70, 190),
      sway: random(0, 6), life, fade: random(0.6, 1.2),
    });
    const flames = Array.from({ length: few(size, size.width / 6) }, () => make(random(0.1, 1)));
    const burn = seconds => {
      context.globalCompositeOperation = 'lighter'; // flames on top of each other get brighter
      for (const flame of flames) {
        flame.life -= flame.fade * seconds;
        if (flame.life <= 0) Object.assign(flame, make(1));
        flame.y -= flame.rise * (0.4 + size.heat * 0.6) * seconds;
        flame.sway += 4 * seconds;
        const color = flame.life > 0.7 ? '255, 190, 80' : flame.life > 0.4 ? '255, 110, 25' : '190, 40, 15';
        context.save();
        context.translate(...dodge(size, flame, flame.x + Math.sin(flame.sway) * 7, flame.y, 90, seconds));
        context.scale(0.6, 1.9); // a tall tongue instead of a round spot
        glow(context, 0, 0, flame.radius * (0.3 + flame.life * 0.7) * (0.6 + size.heat * 0.4), color, Math.min(1, flame.life * 1.3) * 0.3);
        context.restore();
      }
      context.globalCompositeOperation = 'source-over';
    };
    return together(clouds(context, size, { count: 10, colors: ['95, 80, 75'], strength: 0.25, rise: [20, 45] }), burn, embers(context, size, 40));
  }

  // Dust that blows along the ground, and grains of sand in the wind.
  function sand(context, size) {
    const make = x => ({
      x, y: Math.sqrt(Math.random()) * size.height, speed: random(220, 620), length: random(5, 24),
      sway: random(0, 6), seen: random(0.25, 0.8),
    });
    const grains = Array.from({ length: few(size, 330) }, () => make(random(0, size.width)));
    const drawGrains = seconds => {
      context.lineWidth = 1.4;
      for (const grain of grains.slice(0, few(size, 110 * size.heat))) {
        grain.x += grain.speed * seconds;
        grain.sway += 2 * seconds;
        if (grain.x - grain.length > size.width) Object.assign(grain, make(-5));
        const y = grain.y + Math.sin(grain.sway) * 9;
        context.strokeStyle = `rgba(240, 208, 150, ${grain.seen})`;
        context.beginPath();
        context.moveTo(grain.x, y);
        context.lineTo(grain.x - grain.length, y - Math.cos(grain.sway) * 1.5);
        context.stroke();
      }
    };
    return together(
      clouds(context, size, {
        count: 24, colors: ['205, 165, 105', '225, 190, 130', '165, 125, 75'], strength: 0.24, radius: [90, 190],
        from: () => random(size.height * 0.55, size.height + 40), rise: [2, 10], drift: [35, 110],
      }),
      drawGrains,
    );
  }

  // The blue glow of a reactor pool, steam, and yellow warning lights that turn slowly.
  function reactor(context, size) {
    let time = 0;
    const drawPool = seconds => {
      time += seconds;
      const high = size.height * (0.42 + 0.04 * Math.sin(time * 0.9));
      const light = context.createLinearGradient(0, size.height, 0, size.height - high);
      light.addColorStop(0, `rgba(40, 165, 255, ${Math.min(0.75, 0.4 + size.heat * 0.1)})`);
      light.addColorStop(0.35, 'rgba(30, 120, 235, 0.22)');
      light.addColorStop(1, 'rgba(20, 80, 200, 0)');
      context.fillStyle = light;
      context.fillRect(0, size.height - high, size.width, high);
    };
    const drawLight = (x, y, angle) => {
      const reach = Math.max(size.width, size.height) * 0.6;
      const beam = context.createRadialGradient(x, y, 0, x, y, reach);
      beam.addColorStop(0, 'rgba(255, 200, 40, 0.16)');
      beam.addColorStop(0.3, 'rgba(255, 185, 30, 0.05)');
      beam.addColorStop(1, 'rgba(255, 170, 20, 0)');
      context.fillStyle = beam;
      for (let i = 1; i <= 16; i++) { // eight each way, one in the other, so the edges are soft
        const wide = Math.ceil(i / 2) * 0.035;
        const side = i % 2 ? 0 : Math.PI;
        context.beginPath();
        context.moveTo(x, y);
        context.arc(x, y, reach, angle + side - wide, angle + side + wide);
        context.fill();
      }
      glow(context, x, y, 46, '255, 195, 50', 0.85);
    };
    const drawLights = () => {
      drawLight(size.width * 0.06, 0, time * 0.8);
      drawLight(size.width * 0.94, 0, 1.2 - time * 0.8);
    };
    return together(
      drawPool,
      clouds(context, size, { count: 20, colors: ['215, 230, 240', '170, 205, 230'], strength: 0.17, radius: [70, 170], rise: [25, 60] }),
      drawLights,
    );
  }

  // Green gas along the bottom, with bubbles that rise and pop.
  function gas(context, size) {
    const make = y => ({
      x: random(0, size.width), y, radius: random(3, 11), rise: random(25, 70), sway: random(0, 6),
      pops: random(size.height * 0.35, size.height * 0.85),
    });
    const bubbles = Array.from({ length: few(size, 30) }, () => make(random(size.height * 0.5, size.height)));
    const drawBubbles = seconds => {
      context.lineWidth = 1.5;
      for (const bubble of bubbles) {
        bubble.y -= bubble.rise * seconds;
        bubble.sway += 2 * seconds;
        const left = (bubble.y - bubble.pops) / 25; // it grows and fades just before it pops
        if (left <= 0) Object.assign(bubble, make(size.height + 15));
        const seen = Math.max(0, Math.min(1, left));
        const x = bubble.x + Math.sin(bubble.sway) * 7;
        if (hit(size, x, bubble.y, bubble.radius + 22)) {
          bubble.pops = bubble.y; // it pops now
          faceitBg.onTap('gas');
        }
        context.strokeStyle = `rgba(190, 255, 110, ${seen * 0.75})`;
        context.fillStyle = `rgba(130, 230, 60, ${seen * 0.16})`;
        context.beginPath();
        context.arc(x, bubble.y, bubble.radius * (1.4 - seen * 0.4), 0, Math.PI * 2);
        context.fill();
        context.stroke();
        context.fillStyle = `rgba(240, 255, 220, ${seen * 0.8})`;
        context.fillRect(x - bubble.radius * 0.45, bubble.y - bubble.radius * 0.5, 1.8, 1.8);
      }
    };
    return together(
      clouds(context, size, { count: 22, colors: ['95, 200, 50', '150, 215, 40', '50, 150, 60'], strength: 0.26, radius: [80, 170] }),
      drawBubbles,
    );
  }

  // Dark clouds along the top, rain, and lightning now and then. The window never flashes.
  function storm(context, size, settings, { rain = 130, clouds: count = 26, hasLightning = true } = {}) {
    const makeDrop = y => ({ x: random(0, size.width * 1.2), y, fall: random(620, 980), length: random(12, 26) });
    const drops = Array.from({ length: few(size, rain) }, () => makeDrop(random(-size.height, size.height)));
    let bolt = null; // { lines: [[points]], life }
    let untilNext = 2.5;
    let rested = 0; // real seconds since the last strike, so clicks can't make it flash

    function makeLine(x, y, bottom, step) {
      const points = [[x, y]];
      while (y < bottom) {
        x += random(-step, step);
        y += random(14, 34);
        points.push([x, y]);
      }
      return points;
    }

    function strike(x = random(size.width * 0.1, size.width * 0.9), bottom = size.height * random(0.45, 0.75)) {
      const main = makeLine(x, 30, Math.max(260, bottom), 24);
      rested = 0;
      const branch = pick(main.slice(3, -3));
      bolt = { lines: [main, makeLine(...branch, branch[1] + random(70, 150), 34)], life: 1 };
      // Often while a match is waiting, but about a second apart at any speed.
      untilNext = size.rush > 0.5 ? random(0.9, 1.4) * size.pace : random(5, 11);
    }

    function drawBolt(seconds) {
      untilNext -= seconds;
      rested += seconds / size.pace;
      if (size.taps.length && rested > 0.9) {
        strike(size.taps[0].x, size.taps[0].y);
        faceitBg.onTap('storm');
      }
      if (size.rush > 0.5) untilNext = Math.min(untilNext, 1.4 * size.pace);
      if (untilNext <= 0) strike();
      if (!bolt) return;
      bolt.life -= 1.5 * seconds;
      if (bolt.life <= 0) {
        bolt = null;
        return;
      }
      const [x, y] = bolt.lines[0][0];
      glow(context, x, y, 260, '150, 175, 255', bolt.life * 0.35);
      context.lineJoin = 'round';
      bolt.lines.forEach((points, i) => {
        for (const [width, color] of [[7, `rgba(120, 150, 255, ${bolt.life * 0.3})`], [i ? 1.2 : 2.2, `rgba(235, 242, 255, ${bolt.life})`]]) {
          context.lineWidth = width;
          context.strokeStyle = color;
          context.beginPath();
          points.forEach(point => context.lineTo(...point));
          context.stroke();
        }
      });
    }

    function drawRain(seconds) {
      context.lineWidth = 1.2;
      context.strokeStyle = 'rgba(165, 190, 220, 0.5)';
      context.beginPath();
      for (const drop of drops) {
        drop.y += drop.fall * seconds;
        drop.x -= drop.fall * 0.14 * seconds;
        if (drop.y > size.height + 30) Object.assign(drop, makeDrop(-30));
        context.moveTo(drop.x, drop.y);
        context.lineTo(drop.x + drop.length * 0.14, drop.y - drop.length);
      }
      context.stroke();
    }

    return together(drawRain, hasLightning ? drawBolt : () => {}, clouds(context, size, {
      count, colors: ['88, 98, 118', '62, 70, 90'], strength: 0.42, from: () => random(-90, 10), radius: [100, 190], rise: [-3, 3],
    }));
  }

  // After a loss.
  const drizzle = (context, size, settings) => storm(context, size, settings, { rain: 60, clouds: 14, hasLightning: false });

  // Stars, colored clouds between them, and a shooting star now and then.
  function space(context, size) {
    let comet = null;
    let untilNext = 2;
    const drawComet = seconds => {
      untilNext -= seconds;
      if (untilNext <= 0) {
        comet = { x: random(size.width * 0.3, size.width), y: random(0, size.height * 0.35), life: 1 };
        untilNext = random(4, 9) / size.heat ** 2;
      }
      if (size.taps.length) {
        comet = { ...size.taps[0], life: 1 };
        faceitBg.onTap('space');
      }
      if (!comet) return;
      comet.life -= 0.9 * seconds;
      comet.x -= 620 * seconds;
      comet.y += 260 * seconds;
      if (comet.life <= 0) {
        comet = null;
        return;
      }
      const tail = context.createLinearGradient(comet.x, comet.y, comet.x + 130, comet.y - 55);
      tail.addColorStop(0, `rgba(255, 255, 255, ${comet.life})`);
      tail.addColorStop(1, 'rgba(140, 180, 255, 0)');
      context.strokeStyle = tail;
      context.lineWidth = 2.2;
      context.beginPath();
      context.moveTo(comet.x, comet.y);
      context.lineTo(comet.x + 130, comet.y - 55);
      context.stroke();
    };
    return together(clouds(context, size, {
      count: 14, colors: ['120, 60, 220', '45, 85, 215', '210, 60, 160', '30, 140, 190'], strength: 0.28,
      from: () => random(0, size.height), radius: [170, 340], rise: [-4, 4], fade: [0.03, 0.07],
    }), stars(context, size, 150), drawComet);
  }

  // Northern lights: waving curtains along the top, over a few stars.
  function aurora(context, size) {
    const STRIP = 8; // px; each curtain is drawn as narrow strips
    const curtains = [
      { color: '60, 235, 150', top: 0.03, high: 0.42, wave: 46, pace: 0.32 },
      { color: '50, 190, 220', top: 0.08, high: 0.36, wave: 60, pace: -0.24 },
      { color: '165, 90, 240', top: 0, high: 0.3, wave: 36, pace: 0.42 },
    ].map(curtain => {
      // One strip from top to bottom, painted once and then only stretched.
      const strip = Object.assign(document.createElement('canvas'), { width: 1, height: 128 });
      const paint = strip.getContext('2d');
      const fill = paint.createLinearGradient(0, 0, 0, 128);
      for (const [at, strength] of [[0, 0], [0.55, 0.5], [0.85, 0.95], [1, 0]]) fill.addColorStop(at, `rgba(${curtain.color}, ${strength})`);
      paint.fillStyle = fill;
      paint.fillRect(0, 0, 1, 128);
      return { ...curtain, strip, time: random(0, 60) };
    });
    const drawCurtains = seconds => {
      context.globalCompositeOperation = 'lighter';
      for (const curtain of curtains) {
        curtain.time += curtain.pace * seconds;
        const { strip, top, high, wave, time } = curtain;
        for (let x = 0; x < size.width; x += STRIP) {
          const fold = Math.sin(x / 210 + time) + 0.5 * Math.sin(x / 83 - time * 1.7);
          const height = size.height * high * (0.8 + 0.2 * Math.sin(x / 130 + time * 2.3));
          context.globalAlpha = Math.min(0.85, 0.42 * (0.4 + size.heat * 0.6)) * (0.55 + 0.45 * Math.sin(x / 160 - time * 1.4)) * (0.8 + 0.2 * Math.sin(x / 19 + time * 3));
          context.drawImage(strip, x, size.height * top + fold * wave, STRIP, height);
        }
      }
      context.globalAlpha = 1;
      context.globalCompositeOperation = 'source-over';
    };
    return together(stars(context, size, 70, 0.6), drawCurtains);
  }

  // Christmas, around the tree and snow: lights and ornaments along the top, presents, a
  // snowman, and Santa flying past now and then.
  function christmas(context, size) {
    const LIGHTS = ['255, 70, 70', '255, 200, 60', '80, 220, 110', '90, 170, 255', '255, 130, 220'];
    const BALLS = ['#d62839', '#e0a526', '#2a9d5c', '#3a78c9'];
    const PRESENTS = [
      { right: 214, wide: 46, high: 38, color: '#d62839', ribbon: '#ffd166' },
      { right: 172, wide: 34, high: 26, color: '#2a9d5c', ribbon: '#f4f4f4' },
      { right: 24, wide: 42, high: 30, color: '#3a78c9', ribbon: '#ffd166' },
    ];
    const SPAN = 190; // between the points the lights hang from
    const SAG = 26;
    const BULBS = 7;  // per span
    let time = 0;
    let santa = null;
    let untilSanta = 4;
    let trail = [];
    const greet = poke(size, 'christmas', 1.5);

    function drawLights() {
      const spans = Math.ceil(size.width / SPAN);
      const wide = size.width / spans;
      const drop = part => 4 + SAG * 4 * part * (1 - part);
      context.strokeStyle = '#2f5d3a';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(0, 4);
      for (let i = 0; i < spans; i++) context.quadraticCurveTo((i + 0.5) * wide, 4 + SAG * 2, (i + 1) * wide, 4);
      context.stroke();
      for (let i = 0; i < spans * BULBS; i++) {
        const part = ((i % BULBS) + 0.5) / BULBS;
        const x = (Math.floor(i / BULBS) + part) * wide;
        const y = drop(part) + 6;
        const color = LIGHTS[i % LIGHTS.length];
        const strength = 0.35 + 0.65 * Math.max(0, Math.sin(time * 2.2 + (i % LIGHTS.length) * 1.26));
        glow(context, x, y, 17, color, strength * 0.65);
        context.fillStyle = `rgba(${color}, ${0.45 + strength * 0.55})`;
        context.beginPath();
        context.ellipse(x, y, 3.6, 5.6, 0, 0, Math.PI * 2);
        context.fill();
      }
      for (let i = 1; i < spans; i++) {
        const length = i % 2 ? 26 : 44;
        context.save();
        context.translate(i * wide, 4);
        context.rotate(Math.sin(time * 1.1 + i) * 0.07);
        drawBall(length, BALLS[i % BALLS.length]);
        context.restore();
      }
    }

    function drawBall(length, color) {
      context.strokeStyle = '#c9a23a';
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(0, 0);
      context.lineTo(0, length);
      context.stroke();
      context.fillStyle = '#c9a23a';
      context.fillRect(-3, length, 6, 5);
      context.fillStyle = color;
      context.beginPath();
      context.arc(0, length + 15, 11, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = 'rgba(255, 255, 255, 0.55)';
      context.beginPath();
      context.arc(-4, length + 11, 2.6, 0, Math.PI * 2);
      context.fill();
    }

    // They stand in the snow, which is drawn in front of them and lifts them as it grows, see snow.js.
    const liftAt = x => faceitBg.snowDepth(x / size.width, size) * 0.7;

    function drawPresents() {
      for (const { right, wide, high, color, ribbon } of PRESENTS) {
        context.save();
        context.translate(size.width - right - wide / 2, size.height - liftAt(size.width - right) - high);
        const across = (from, to, colors) => {
          const fill = context.createLinearGradient(from, 0, to, 0);
          colors.forEach((shade, i) => fill.addColorStop(i / (colors.length - 1), shade));
          return fill;
        };
        const block = (fill, x, y, w, h) => {
          context.fillStyle = fill;
          context.fillRect(x, y, w, h);
        };
        block(color, 0, 0, wide, high);
        block(ribbon, wide / 2 - 4, 0, 8, high);
        block(across(0, wide, ['rgba(255, 255, 255, 0.28)', 'rgba(0, 0, 0, 0)', 'rgba(0, 0, 0, 0.45)']), 0, 0, wide, high);
        block('rgba(0, 0, 0, 0.35)', 0, 10, wide, 3); // the shadow of the lid
        block(color, -3, 0, wide + 6, 10);
        block(ribbon, wide / 2 - 4, 0, 8, 10);
        block(across(-3, wide + 3, ['rgba(255, 255, 255, 0.35)', 'rgba(255, 255, 255, 0.05)', 'rgba(0, 0, 0, 0.4)']), -3, 0, wide + 6, 10);
        for (const side of [-1, 1]) { // the bow
          context.beginPath();
          context.moveTo(wide / 2, 0);
          context.bezierCurveTo(wide / 2 + side * 8, -17, wide / 2 + side * 25, -13, wide / 2 + side * 17, -3);
          context.quadraticCurveTo(wide / 2 + side * 9, 2, wide / 2, 0);
          context.fillStyle = ribbon;
          context.fill();
          context.fillStyle = side < 0 ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.25)';
          context.fill();
        }
        context.fillStyle = 'rgba(246, 250, 255, 0.95)'; // snow on the lid
        for (const [x, w, h] of [[wide * 0.14, wide * 0.17, 4], [wide * 0.86, wide * 0.16, 3.4]]) {
          context.beginPath();
          context.ellipse(x, 1, w, h, 0, 0, Math.PI * 2);
          context.fill();
        }
        context.restore();
      }
    }

    function drawSnowman(seconds) {
      const hop = greet(seconds, 64, size.height - liftAt(64) - 65, 75);
      context.save();
      context.translate(64, size.height - liftAt(64) + 8 - Math.abs(Math.sin(hop * Math.PI * 3)) * 26 * hop);
      const round = (x, y, radius, colors) => {
        const fill = context.createRadialGradient(x - radius * 0.35, y - radius * 0.4, radius * 0.1, x, y, radius);
        colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color));
        context.fillStyle = fill;
        context.beginPath();
        context.arc(x, y, radius, 0, Math.PI * 2);
        context.fill();
      };
      const path = (color, width, points) => {
        context.strokeStyle = color;
        context.lineWidth = width;
        context.beginPath();
        for (const [x, y] of points) context.lineTo(x, y);
        context.stroke();
      };
      const SNOWY = ['#ffffff', '#eef4fc', '#bccde4', '#7f97ba'];
      const COAL = ['#6b6f78', '#17181c'];
      context.lineCap = context.lineJoin = 'round';
      const wave = Math.sin(time * 3) * 7; // one arm waves
      for (const [color, width] of [['#3f2816', 4.6], ['#8a6240', 2.2]]) {
        path(color, width, [[-20, -76], [-36, -86], [-50, -92]]);
        path(color, width * 0.7, [[-40, -88], [-46, -101]]);
        path(color, width, [[20, -76], [36, -88 - wave * 0.5], [48, -102 - wave]]);
        path(color, width * 0.7, [[40, -92 - wave * 0.7], [52, -92 - wave]]);
      }
      round(0, -26, 36, SNOWY);
      round(0, -74, 27, SNOWY);
      round(0, -112, 20, SNOWY);
      for (const y of [-82, -70, -58]) round(1, y, 2.9, COAL); // buttons
      for (const x of [-7, 7]) {
        round(x, -117, 2.8, COAL);
        round(x - 0.8, -118, 0.9, ['#ffffff', '#ffffff']);
      }
      for (let i = -2; i <= 2; i++) round(i * 3.7, -102 - i * i * 0.8, 1.4, COAL); // the smile
      const carrot = context.createLinearGradient(0, -114, 0, -106);
      ['#ffb35c', '#ef7d1a', '#a94c08'].forEach((color, i) => carrot.addColorStop(i / 2, color));
      context.fillStyle = carrot;
      context.beginPath();
      context.moveTo(-1, -113.5);
      context.quadraticCurveTo(12, -112, 21, -107);
      context.quadraticCurveTo(10, -106, -1, -107);
      context.fill();
      // A knitted scarf, with an end that moves in the wind.
      const end = Math.sin(time * 1.6) * 3;
      for (const [color, width] of [['#7d101c', 11], ['#d62839', 8.5]]) {
        path(color, width, [[11, -91], [15 + end * 0.4, -78], [14 + end, -64]]);
        path(color, width, [[-17, -96], [-8, -91], [6, -91], [17, -96]]);
      }
      for (const [x, y] of [[-13, -94], [-4, -91], [5, -91], [13.4, -84], [14 + end * 0.6, -73]]) path('#f7e9d0', 2.2, [[x - 1, y - 4], [x + 1, y + 4]]);
      // The hat.
      const felt = context.createLinearGradient(-24, 0, 24, 0);
      ['#5d6270', '#2a2d36', '#0c0d11'].forEach((color, i) => felt.addColorStop(i / 2, color));
      context.rotate(-0.07);
      context.fillStyle = felt;
      context.beginPath();
      context.ellipse(9, -127, 25, 5, 0, 0, Math.PI * 2);
      context.fill();
      context.beginPath();
      context.moveTo(-7, -127);
      context.lineTo(-9, -155);
      context.quadraticCurveTo(9, -160, 27, -155);
      context.lineTo(25, -127);
      context.fill();
      context.fillStyle = '#c32434';
      context.beginPath();
      context.moveTo(-8, -136);
      context.quadraticCurveTo(9, -132, 25.6, -136);
      context.lineTo(25, -128);
      context.quadraticCurveTo(9, -124, -7, -128);
      context.fill();
      context.fillStyle = '#f4f8fe'; // snow on it
      context.beginPath();
      context.moveTo(-9, -154);
      context.bezierCurveTo(-4, -165, 20, -166, 27, -154);
      context.bezierCurveTo(20, -151, 14, -156, 8, -153);
      context.bezierCurveTo(2, -150, -4, -155, -9, -154);
      context.fill();
      context.restore();
    }

    // Flies from right to left, the way the reindeer in emoji fonts look.
    function drawSanta() {
      const { x, y } = santa;
      context.fillStyle = '#fff'; // the emoji bring their own colors
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.strokeStyle = '#c9a23a';
      context.lineWidth = 1.5;
      context.beginPath();
      context.moveTo(x - 150, y);
      context.lineTo(x - 26, y + 4);
      context.stroke();
      context.font = '34px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
      for (let i = 0; i < 3; i++) context.fillText('\u{1F98C}', x - 150 + i * 40, y + Math.sin(time * 7 + i * 1.3) * 4);
      context.fillText('\u{1F385}', x + 2, y - 12);
      context.fillStyle = '#b3202e'; // the sleigh
      context.beginPath();
      context.moveTo(x - 28, y - 2);
      context.quadraticCurveTo(x - 22, y + 8, x - 8, y + 4);
      context.lineTo(x + 20, y + 4);
      context.quadraticCurveTo(x + 28, y - 4, x + 26, y - 18);
      context.lineTo(x + 34, y - 18);
      context.quadraticCurveTo(x + 36, y + 20, x + 12, y + 20);
      context.lineTo(x - 14, y + 20);
      context.quadraticCurveTo(x - 30, y + 18, x - 28, y - 2);
      context.fill();
      context.strokeStyle = '#e0a526';
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(x + 32, y + 28);
      context.lineTo(x - 24, y + 28);
      context.quadraticCurveTo(x - 38, y + 26, x - 36, y + 14);
      context.stroke();
    }

    function moveSanta(seconds) {
      if (!santa) {
        untilSanta -= seconds;
        if (untilSanta <= 0) santa = { x: size.width + 180, from: random(size.height * 0.14, size.height * 0.4), y: 0 };
        if (!santa) return;
      }
      santa.x -= 170 * seconds;
      santa.y = santa.from + Math.sin(santa.x / 130) * 16;
      if (Math.random() < seconds * 40) {
        trail.push({ x: santa.x + 34, y: santa.y + random(0, 24), life: 1, color: pick(['255, 220, 120', '255, 255, 255']) });
      }
      if (santa.x < -60) {
        santa = null;
        untilSanta = random(18, 32);
      }
    }

    return seconds => {
      time += seconds;
      drawLights();
      drawPresents();
      drawSnowman(seconds);
      moveSanta(seconds);
      trail = trail.filter(spark => (spark.life -= 0.7 * seconds) > 0);
      for (const spark of trail) {
        spark.y += 22 * seconds;
        glow(context, spark.x, spark.y, 5, spark.color, spark.life);
      }
      if (santa) drawSanta();
    };
  }

  // Your own picture or emoji, falling like snow.
  function ownThings(context, size, { ownPicture, ownEmoji }) {
    const image = ownPicture ? Object.assign(new Image(), { src: ownPicture }) : null;
    const make = y => ({
      x: random(0, size.width), y, fall: random(35, 85), sway: random(0, 6), wide: random(10, 35),
      turn: random(-0.4, 0.4), spin: random(-0.5, 0.5), big: random(20, 42),
    });
    const all = Array.from({ length: few(size, 30) }, () => make(random(-size.height, size.height)));
    const draw = big => {
      if (!image) {
        context.font = `${big}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
        context.fillText(ownEmoji || '\u2B50', 0, 0);
      } else if (image.complete && image.naturalWidth) {
        const scale = big / Math.max(image.naturalWidth, image.naturalHeight);
        const [wide, high] = [image.naturalWidth * scale, image.naturalHeight * scale];
        context.drawImage(image, -wide / 2, -high / 2, wide, high);
      }
    };
    return seconds => {
      context.fillStyle = '#fff';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      for (const thing of all) {
        thing.y += thing.fall * seconds;
        thing.sway += seconds;
        thing.turn += thing.spin * seconds;
        if (thing.y > size.height + 45) Object.assign(thing, make(-45));
        context.save();
        context.translate(...dodge(size, thing, thing.x + Math.sin(thing.sway) * thing.wide, thing.y, 100, seconds));
        context.rotate(thing.turn);
        draw(thing.big);
        context.restore();
      }
    };
  }

  // For a win: fireworks, and confetti that falls once.
  function party(context, size) {
    const COLORS = ['#ffd166', '#ff5500', '#4cc9f0', '#7bd88f', '#f4a5ff', '#ffffff'];
    const drawFireworks = fireworks(context, size);
    const pieces = Array.from({ length: few(size, 150) }, () => ({
      x: random(0, size.width), y: random(-size.height * 0.9, -10), fall: random(170, 330), sway: random(0, 6),
      turn: random(0, 6), spin: random(-6, 6), wide: random(6, 11), high: random(9, 15), color: pick(COLORS),
    }));
    return seconds => {
      drawFireworks(seconds);
      context.globalAlpha = 1;
      for (const piece of pieces) {
        piece.y += piece.fall * seconds;
        piece.sway += 3 * seconds;
        piece.turn += piece.spin * seconds;
        context.save();
        context.translate(piece.x + Math.sin(piece.sway) * 22, piece.y);
        context.rotate(piece.turn);
        context.fillStyle = piece.color;
        context.fillRect(-piece.wide / 2, -piece.high / 2, piece.wide, piece.high * Math.abs(Math.cos(piece.sway)));
        context.restore();
      }
    };
  }

  const SCENES = {
    newyear: fireworks, halloween: bats, autumn: leaves, valentine: hearts, summer: fireflies, christmas,
    cs: smoke, color: coloredSmoke, molotov, gas, storm, space, aurora, sand, reactor,
    drizzle, own: ownThings, party,
  };

  // How often a scene is drawn, in frames a second: usually, and while you're in another window such as
  // the game. In another tab the browser stops it.
  const RATES = { usual: { here: 60, away: 20 }, light: { here: 30, away: 15 } };
  const MAX_PIXELS = 1920 * 1080;    // larger windows are drawn at this size and stretched
  const sizes = new WeakMap();       // canvas -> its size, with the painting of its map as cover

  // Draws a scene on a canvas that fills the window until the returned function is called.
  // settings are for the theme 'own' and the lighter mode. getMood returns { streak, isRushing, lead }:
  // wins in a row make it hotter, it goes wild while isRushing, and lead, from -1 to 1, is how far
  // your team is behind or ahead. With front, the canvas of a map in front of this one, nothing is
  // drawn where that map's buildings are, so it doesn't shine through them.
  function playScene(canvas, theme, speed, settings = {}, getMood = () => ({ streak: 0, isRushing: false, lead: 0 }), front = null) {
    const context = canvas.getContext('2d');
    const size = { width: 0, height: 0, heat: 1, rush: 0, lead: 0, pace: speed, taps: [], amount: settings.light ? LIGHT_AMOUNT : 1 };
    sizes.set(canvas, size);
    const unfollow = settings.playful === false ? () => {} : follow(size);
    const fit = () => {
      if (size.width === innerWidth && size.height === innerHeight) return;
      size.width = innerWidth;
      size.height = innerHeight;
      const scale = Math.min(settings.light ? LIGHT_SCALE : 1, Math.sqrt(MAX_PIXELS / Math.max(1, size.width * size.height)));
      canvas.width = Math.ceil(size.width * scale);
      canvas.height = Math.ceil(size.height * scale);
      context.scale(scale, scale); // the scenes keep measuring in the window's pixels
    };
    fit();
    const step = SCENES[theme](context, size, settings);
    let last = performance.now();
    let due = last; // when the next frame is drawn
    let frame = requestAnimationFrame(function draw(now) {
      frame = requestAnimationFrame(draw);
      if (now < due - 1) return;
      const wait = 1000 / RATES[settings.light ? 'light' : 'usual'][document.hasFocus() ? 'here' : 'away'];
      due = Math.max(due, now - wait) + wait;
      fit();
      // At most 0.1 s at a time, so nothing jumps after the tab was in the background.
      const passed = Math.min(0.1, Math.max(0, now - last) / 1000);
      last = now;
      const { streak, isRushing, lead } = getMood();
      size.rush += (isRushing - size.rush) * Math.min(1, passed * 4);
      size.lead += (lead - size.lead) * Math.min(1, passed);
      size.heat = Math.min(3, Math.max(0.6, 1 + Math.min(streak, MAX_STREAK) * 0.2 + size.rush * 1.2 + size.lead * 0.8));
      size.pace = speed * (1 + size.rush) * (1 + size.lead * 0.35);
      context.globalAlpha = 1;
      context.clearRect(0, 0, size.width, size.height);
      step(passed * size.pace);
      const cover = sizes.get(front)?.cover;
      if (cover) {
        context.save();
        context.globalAlpha = cover.shown;
        context.globalCompositeOperation = 'destination-out';
        context.drawImage(cover.picture, 0, 0, size.width, size.height);
        context.restore();
      }
      size.taps.length = 0;
    });
    return () => {
      cancelAnimationFrame(frame);
      unfollow();
    };
  }

  return {
    MAPS: Object.keys(MAP_THEMES), currentTheme, mainTheme, currentThemes, themeOfMap, playScene, isDrawn: theme => theme in SCENES,
    addScenes: scenes => Object.assign(SCENES, scenes),
    isMap: theme => Object.values(MAP_THEMES).includes(theme),
    parts: { random, pick, few, glow, clouds, stars, together, molotov, sand, drizzle, fireflies, leaves, reactor }, // for maps.js
  };
})());
