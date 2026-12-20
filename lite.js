/* RelicLoom Lite UI. Uses the unmodified RelicLoom engine (engine.js).
   Copyright (c) 2026 Zhang Jun Wen */
(function () {
  'use strict';
  var R = window.RelicLoom;
  var $ = function (id) { return document.getElementById(id); };

  var FREE_ARCHETYPES = ['Sword', 'Potion', 'Shield', 'Ring', 'Gem', 'Scroll'];
  // 6 curated free presets (indices into R.PRESETS), one or more per genre.
  var FREE_PRESETS = [0, 1, 6, 12, 18, 23];
  var FREE_RARITIES = ['None', 'Common', 'Uncommon', 'Rare'];
  var FREE_SIZES = [32, 64];
  var PRO_URL = 'https://wuyoung.gumroad.com/';

  var LOCK_TEXT = {
    archetype: 'This icon archetype is part of RelicLoom Full Version. Lite includes 6 free archetypes: Sword, Potion, Shield, Ring, Gem and Scroll. Full Version unlocks all 16 archetypes.',
    preset: 'This palette preset is part of RelicLoom Full Version. Lite includes 6 curated free presets. Full Version unlocks all 24 built-in presets.',
    rarity: 'Epic and Legendary rarity frames are part of RelicLoom Full Version. Lite includes None, Common, Uncommon and Rare frames.',
    hd: '128×128 HD export is part of RelicLoom Full Version. Lite exports free 32×32 and 64×64 transparent PNG icons.',
    batch: 'Batch sprite sheet atlas PNG + JSON metadata export (16 / 36 / 64 icons) is part of RelicLoom Full Version.',
    recipe: 'Exporting deterministic .iconloom.json presets is part of RelicLoom Full Version.',
    unity: 'The Unity 2022.3 LTS+ Editor Window with the pixel-identical C# engine and automatic Multiple-Sprite slicer is included with RelicLoom Full Version (also on the Unity Asset Store, $8.99).'
  };

  var state = { archetype: 'Sword', preset: 0, seed: 4242, rarity: 'None', size: 32, tint: 0, shadow: true, zoom: 4, bg: 'checker' };

  function setStatus(msg) { $('status').textContent = msg; }

  // ---------- palette tint (hue rotation, keeps alpha) ----------
  function rgb2hsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), h = 0, s = 0, l = (mx + mn) / 2, d = mx - mn;
    if (d !== 0) {
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      if (mx === r) h = (g - b) / d + (g < b ? 6 : 0); else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4;
      h /= 6;
    }
    return [h, s, l];
  }
  function hue2rgb(p, q, t) { if (t < 0) t += 1; if (t > 1) t -= 1; if (t < 1 / 6) return p + (q - p) * 6 * t; if (t < 1 / 2) return q; if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6; return p; }
  function hsl2rgb(h, s, l) {
    if (s === 0) { var v = Math.round(l * 255); return [v, v, v]; }
    var q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    return [Math.round(hue2rgb(p, q, h + 1 / 3) * 255), Math.round(hue2rgb(p, q, h) * 255), Math.round(hue2rgb(p, q, h - 1 / 3) * 255)];
  }
  function applyTint(d, deg) {
    if (!deg) return d;
    var shift = ((deg % 360) + 360) % 360 / 360;
    for (var i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;
      var hsl = rgb2hsl(d[i], d[i + 1], d[i + 2]);
      if (hsl[1] < 0.04) continue; // leave neutral greys / near-black outlines alone
      var rgb = hsl2rgb((hsl[0] + shift) % 1, hsl[1], hsl[2]);
      d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2];
    }
    return d;
  }

  // Render with the real engine, then apply the Lite palette tint.
  function renderIcon(archetype, seed, preset, size, rarity) {
    var cv = R.renderIcon(archetype, seed, preset, size, { rarity: rarity, shadow: state.shadow });
    var d = new Uint8ClampedArray(cv.d);
    applyTint(d, state.tint);
    return { w: cv.w, h: cv.h, d: d };
  }

  function putPixels(canvas, img) {
    canvas.width = img.w; canvas.height = img.h;
    var ctx = canvas.getContext('2d');
    var id = ctx.createImageData(img.w, img.h); id.data.set(img.d); ctx.putImageData(id, 0, 0);
  }

  // ---------- modal ----------
  var modal = $('modal'), lastFocus = null;
  function openModal(reason) {
    lastFocus = document.activeElement;
    $('modalText').textContent = reason;
    modal.hidden = false;
    $('modalClose').focus();
  }
  function closeModal() { modal.hidden = true; if (lastFocus && lastFocus.focus) lastFocus.focus(); }
  $('modalClose').onclick = closeModal;
  modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !modal.hidden) closeModal(); });

  // ---------- build controls ----------
  var archGrid = $('archGrid');
  R.ARCHETYPES.forEach(function (a) {
    var free = FREE_ARCHETYPES.indexOf(a) >= 0;
    var b = document.createElement('button');
    b.dataset.arch = a; b.title = free ? a : a + ' (Full Version)';
    if (!free) { b.classList.add('locked'); var lk = document.createElement('span'); lk.className = 'lk'; lk.textContent = '🔒'; b.appendChild(lk); }
    var c = document.createElement('canvas'); c.width = 32; c.height = 32; c.style.width = '32px'; c.style.height = '32px';
    var lab = document.createElement('span'); lab.textContent = a;
    b.appendChild(c); b.appendChild(lab);
    archGrid.appendChild(b);
  });
  $('archCount').textContent = FREE_ARCHETYPES.length + ' free / ' + R.ARCHETYPES.length;

  var pb = $('presetButtons');
  R.PRESETS.forEach(function (p, i) {
    var free = FREE_PRESETS.indexOf(i) >= 0;
    var b = document.createElement('button');
    b.dataset.preset = i; b.title = free ? p.name + ' · ' + p.genre : p.name + ' · ' + p.genre + ' (Full Version)';
    var sw = document.createElement('span'); sw.className = 'sw'; sw.style.background = 'linear-gradient(135deg,' + p.metal + ' 50%,' + p.gem + ' 50%)';
    var t = document.createElement('span'); t.textContent = p.name;
    b.appendChild(sw); b.appendChild(t);
    if (!free) { b.classList.add('locked'); var lk = document.createElement('span'); lk.textContent = '🔒'; lk.style.marginLeft = 'auto'; b.appendChild(lk); }
    pb.appendChild(b);
  });

  var RARITY_HEX = { None: '#555b6e', Common: '#64748b', Uncommon: '#10b981', Rare: '#3b82f6', Epic: '#a855f7', Legendary: '#f59e0b' };
  var rarityRow = $('rarityRow');
  R.RARITIES.forEach(function (r) {
    var free = FREE_RARITIES.indexOf(r) >= 0;
    var b = document.createElement('button');
    b.dataset.rarity = r; b.style.borderBottomColor = RARITY_HEX[r];
    b.textContent = r;
    if (!free) { b.classList.add('locked'); b.appendChild(document.createTextNode(' 🔒')); }
    rarityRow.appendChild(b);
  });

  // ---------- render ----------
  var view = $('view');
  function render() {
    var img = renderIcon(state.archetype, state.seed, state.preset, state.size, state.rarity);
    putPixels(view, img);
    view.style.width = (img.w * state.zoom) + 'px'; view.style.height = (img.h * state.zoom) + 'px';
    $('previewInfo').textContent = state.archetype + ' · ' + state.size + '×' + state.size + ' px · preview ' + state.zoom + 'x';
    Array.prototype.forEach.call(archGrid.children, function (b) {
      b.classList.toggle('active', b.dataset.arch === state.archetype);
      var thumb = renderIcon(b.dataset.arch, 1234, state.preset, 32, 'None');
      putPixels(b.querySelector('canvas'), thumb);
    });
    Array.prototype.forEach.call(pb.children, function (b) { b.classList.toggle('active', +b.dataset.preset === state.preset); });
    Array.prototype.forEach.call(rarityRow.children, function (b) { b.classList.toggle('active', b.dataset.rarity === state.rarity); });
    Array.prototype.forEach.call($('sizeSeg').children, function (b) { b.classList.toggle('active', +b.dataset.size === state.size); });
    Array.prototype.forEach.call($('zoomSeg').children, function (b) { b.classList.toggle('active', +b.dataset.zoom === state.zoom); });
    $('seedInput').value = state.seed;
    $('tint').value = state.tint;
    $('tintLabel').textContent = (state.tint > 0 ? '+' : '') + state.tint + '°';
    $('shadowChk').checked = state.shadow;
    var kv = $('iconKv'); kv.innerHTML = '';
    [['Archetype', state.archetype], ['Preset', R.PRESETS[state.preset].name], ['Seed', state.seed], ['Rarity', state.rarity], ['Tint', state.tint + '°'], ['Size', state.size + '×' + state.size]].forEach(function (p) {
      var a = document.createElement('span'); a.textContent = p[0]; var b = document.createElement('span'); b.textContent = p[1]; kv.appendChild(a); kv.appendChild(b);
    });
  }

  // ---------- events ----------
  archGrid.onclick = function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (FREE_ARCHETYPES.indexOf(b.dataset.arch) < 0) { openModal(LOCK_TEXT.archetype); return; }
    state.archetype = b.dataset.arch; render();
  };
  pb.onclick = function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (FREE_PRESETS.indexOf(+b.dataset.preset) < 0) { openModal(LOCK_TEXT.preset); return; }
    state.preset = +b.dataset.preset; render();
  };
  rarityRow.onclick = function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (FREE_RARITIES.indexOf(b.dataset.rarity) < 0) { openModal(LOCK_TEXT.rarity); return; }
    state.rarity = b.dataset.rarity; render();
  };
  $('sizeSeg').onclick = function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (FREE_SIZES.indexOf(+b.dataset.size) < 0) { openModal(LOCK_TEXT.hd); return; }
    state.size = +b.dataset.size; render();
  };
  $('zoomSeg').onclick = function (e) {
    var b = e.target.closest('button'); if (!b) return;
    state.zoom = +b.dataset.zoom; render();
  };
  $('bgSeg').onclick = function (e) {
    var b = e.target.closest('button'); if (!b) return;
    state.bg = b.dataset.bg;
    $('canvasWrap').className = 'canvasWrap bg-' + state.bg;
    Array.prototype.forEach.call($('bgSeg').children, function (x) { x.classList.toggle('active', x === b); });
  };
  $('tint').oninput = function () { state.tint = parseInt($('tint').value, 10) || 0; render(); };
  $('btnTintReset').onclick = function () { state.tint = 0; render(); };
  $('shadowChk').onchange = function () { state.shadow = $('shadowChk').checked; render(); };
  function readSeed() {
    var v = parseInt($('seedInput').value, 10);
    state.seed = isNaN(v) ? 0 : (v >>> 0);
    render();
  }
  $('seedInput').onchange = readSeed;
  $('btnRandom').onclick = function () { state.seed = Math.floor(Math.random() * 4294967295) >>> 0; render(); setStatus('Randomized seed ' + state.seed); };

  Array.prototype.forEach.call(document.querySelectorAll('[data-lock]'), function (b) {
    if (b.parentNode === $('sizeSeg')) return; // size segment handled above
    b.addEventListener('click', function () { openModal(LOCK_TEXT[b.dataset.lock] || LOCK_TEXT.batch); });
  });

  // ---------- export (free 32×32 / 64×64 transparent PNG) ----------
  function download(name, data, type) {
    var blob = new Blob([data], { type: type });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 1500);
    setStatus('Exported ' + name);
  }
  function exportPNG(size) {
    var img = renderIcon(state.archetype, state.seed, state.preset, size, state.rarity);
    var name = 'RelicLoom_' + state.archetype + '_' + state.seed + '_' + size + '.png';
    download(name, R.encodePNG(img), 'image/png');
    return name;
  }
  $('btnExport32').onclick = function () { exportPNG(32); };
  $('btnExport64').onclick = function () { exportPNG(64); };

  // Automation / test API.
  window.RelicLoomLite = {
    state: state, render: render, renderIcon: renderIcon, exportPNG: exportPNG, openModal: openModal, closeModal: closeModal,
    FREE_ARCHETYPES: FREE_ARCHETYPES, FREE_PRESETS: FREE_PRESETS, FREE_RARITIES: FREE_RARITIES, FREE_SIZES: FREE_SIZES, PRO_URL: PRO_URL,
    pngBytes: function (size) { return R.encodePNG(renderIcon(state.archetype, state.seed, state.preset, size, state.rarity)); }
  };
  render();
})();
