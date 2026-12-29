// Lets the scenes react to the mouse: things move out of its way, and what is drawn can be clicked.
// Clicks still go to the page too, and a click on something of the page's own is never used.
Object.assign(faceitBg, (() => {
  'use strict';

  const CLICKABLE = 'button, a[href], input, select, textarea, summary, [role="button"], [role="link"], '
    + '[role="tab"], [role="menuitem"], [role="option"], [role="checkbox"], [role="switch"], [role="combobox"], .faceit-bg-player, [data-solid]';
  const EASE = 4; // how fast things move aside and come back

  const mouse = { x: 0, y: 0, isHere: false };
  const sizes = new Set(); // of the scenes that are playing, see playScene in themes.js

  const move = event => Object.assign(mouse, { x: event.clientX, y: event.clientY, isHere: true });
  const leave = () => { mouse.isHere = false; };
  const lift = event => { if (event.pointerType !== 'mouse') leave(); }; // a finger is gone then
  const press = event => {
    if (event.button || event.target.closest?.(CLICKABLE)) return;
    for (const { taps } of sizes) taps.push({ x: event.clientX, y: event.clientY });
  };
  const LISTENERS = [['pointermove', move], ['pointerdown', press], ['pointerup', lift], ['pointercancel', leave], ['blur', leave]];

  // Sends mouse moves and clicks to a scene until the returned function is called. Its size gets
  // the clicks since the last frame in taps.
  function follow(size) {
    if (!sizes.size) {
      for (const [type, listener] of LISTENERS) addEventListener(type, listener, { capture: true, passive: true });
      document.documentElement.addEventListener('pointerleave', leave);
    }
    sizes.add(size);
    return () => {
      sizes.delete(size);
      if (sizes.size) return;
      for (const [type, listener] of LISTENERS) removeEventListener(type, listener, { capture: true });
      document.documentElement.removeEventListener('pointerleave', leave);
    };
  }

  // Where to draw something that is at x, y, so it stays out of the mouse's way. thing remembers
  // how far it has moved aside.
  function dodge(size, thing, x, y, reach, seconds) {
    thing.aside ??= [0, 0];
    const [dx, dy] = [x - mouse.x, y - mouse.y];
    const far = Math.hypot(dx, dy) || 1;
    const push = sizes.has(size) && mouse.isHere && far < reach ? (reach - far) / far : 0;
    const ease = Math.min(1, seconds * EASE);
    thing.aside[0] += (dx * push - thing.aside[0]) * ease;
    thing.aside[1] += (dy * push - thing.aside[1]) * ease;
    return [x + thing.aside[0], y + thing.aside[1]];
  }

  // The click on something at x, y, if there was one since the last frame.
  const hit = (size, x, y, reach) => size.taps.find(tap => Math.hypot(tap.x - x, tap.y - y) < reach);

  // For something that answers to clicks. The returned function takes where it is and gives 1 right
  // after a click, going down to 0 in the next seconds. sound is played for each click.
  function poke(size, sound, length = 3) {
    let left = 0;
    return (seconds, x, y, reach) => {
      left = Math.max(0, left - seconds / length);
      if (hit(size, x, y, reach)) {
        left = 1;
        faceitBg.onTap(sound);
      }
      return left;
    };
  }

  // onTap is replaced by whoever shows the scenes, to play the sound.
  return { CLICKABLE, follow, dodge, hit, poke, onTap() {} };
})());
