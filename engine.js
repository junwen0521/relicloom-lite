/* RelicLoom engine — extracted unmodified from the RelicLoom full app (app/index.html). */
/* RelicLoom v1.0.0 — deterministic procedural 2D game icon & item sprite sheet engine.
   Copyright (c) 2026 Zhang Jun Wen */
(function (root) {
  'use strict';

  var VERSION = '1.0.0';
  var ARCHETYPES = ['Sword', 'Axe', 'Bow', 'Staff', 'Shield', 'Helm', 'Ring', 'Amulet', 'Potion', 'Gem', 'Coin', 'Scroll', 'Chest', 'Key', 'HeartOrb', 'EnergyCell'];
  var RARITIES = ['None', 'Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
  var GENRES = ['Pixel Fantasy RPG', 'Dark Roguelike', 'Sci-Fi & Cyber', 'Cozy & Casual'];
  var SIZES = [16, 24, 32, 48, 64];
  var GRIDS = [4, 6, 8];

  // ---------------- PRNG (mulberry32, 32-bit integer) ----------------
  function Rng(seed) { this.s = seed >>> 0; }
  Rng.prototype.next = function () {
    this.s = (this.s + 0x6D2B79F5) >>> 0;
    var t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1) >>> 0;
    t = ((t + Math.imul(t ^ (t >>> 7), t | 61)) >>> 0) ^ t;
    return (t ^ (t >>> 14)) >>> 0;
  };
  Rng.prototype.int = function (n) { return this.next() % n; };
  Rng.prototype.range = function (a, b) { return a + this.int(b - a + 1); };
  Rng.prototype.chance = function (pct) { return this.int(100) < pct; };
  Rng.prototype.pick = function (arr) { return arr[this.int(arr.length)]; };
  function mixSeed(a, b) {
    var h = ((a >>> 0) ^ Math.imul(((b >>> 0) + 0x9E3779B9) >>> 0, 0x85EBCA6B)) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 0xC2B2AE35) >>> 0;
    return (h ^ (h >>> 16)) >>> 0;
  }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  function hex(h) { h = h.replace('#', ''); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
  function shade(c, pct) {
    var o = [];
    for (var i = 0; i < 3; i++) {
      var v = pct >= 0 ? c[i] + Math.floor(((255 - c[i]) * pct + 50) / 100) : Math.floor((c[i] * (100 + pct) + 50) / 100);
      o.push(clamp(v, 0, 255));
    }
    return o;
  }

  // ---------------- presets ----------------
  function P(name, genre, outline, metal, gold, wood, gem, liquid, accent, cloth) {
    return { name: name, genre: genre, outline: outline, metal: metal, gold: gold, wood: wood, gem: gem, liquid: liquid, accent: accent, cloth: cloth };
  }
  var PRESETS = [
    P('Royal Steel', 'Pixel Fantasy RPG', '#1b1f2e', '#b9c4d6', '#e8b93a', '#8a5a32', '#3f7fe0', '#d8364a', '#3a6fd8', '#3a6fd8'),
    P('Forest Ranger', 'Pixel Fantasy RPG', '#1d2417', '#9aa88c', '#c9a23a', '#7a5230', '#4caf50', '#6cc24a', '#5b8c3a', '#4f7a34'),
    P('Arcane Violet', 'Pixel Fantasy RPG', '#221636', '#a89cc8', '#d9b04a', '#6e4a6a', '#a45cf0', '#8a4fe0', '#7d4fd0', '#6a3fb0'),
    P('Desert Gold', 'Pixel Fantasy RPG', '#33220f', '#d8c08a', '#f0c040', '#a8703a', '#2fb5a8', '#e0782a', '#d8902a', '#c8843a'),
    P('Ice Kingdom', 'Pixel Fantasy RPG', '#14243a', '#cfe6f5', '#c8d8e8', '#7d8fa8', '#5cc8f0', '#4aa8e8', '#4a90d8', '#5aa0e0'),
    P('Ember Forge', 'Pixel Fantasy RPG', '#2a1210', '#8c7a74', '#e8a030', '#6a3a24', '#f0602a', '#f0482a', '#e0502a', '#a03828'),
    P('Bone Crypt', 'Dark Roguelike', '#14110e', '#cfc6b0', '#9a8a5a', '#5a4a38', '#8a9a7a', '#7a8a4a', '#8a7a5a', '#6a5a48'),
    P('Blood Moon', 'Dark Roguelike', '#160a0c', '#7a6a6e', '#a08040', '#4a2a28', '#c0202a', '#b01828', '#8a1a24', '#701820'),
    P('Plague Green', 'Dark Roguelike', '#0f160c', '#7e8a6a', '#8a8a3a', '#4a4230', '#7ac02a', '#6ab020', '#5a8a2a', '#4a6a24'),
    P('Abyss', 'Dark Roguelike', '#070a14', '#5a6a8a', '#6a7a9a', '#3a3448', '#3a5ad0', '#2a4ab0', '#3a4a9a', '#2a3468'),
    P('Ashen', 'Dark Roguelike', '#121212', '#9a9a9a', '#a09070', '#5a5048', '#c07030', '#a06030', '#7a7068', '#605850'),
    P('Cursed Relic', 'Dark Roguelike', '#120a18', '#8a7a9a', '#b0903a', '#4a3448', '#c040d0', '#9030b0', '#7a3a9a', '#5a2a78'),
    P('Neon Cyan', 'Sci-Fi & Cyber', '#06121a', '#9ad8e8', '#40e0f0', '#3a5a6a', '#20e0ff', '#20d0f0', '#10c0e0', '#1888a8'),
    P('Magenta Circuit', 'Sci-Fi & Cyber', '#16061a', '#c8a0d8', '#f050c0', '#5a3a5a', '#ff40c0', '#f030b0', '#d030a0', '#a02880'),
    P('Toxic Lab', 'Sci-Fi & Cyber', '#0a140a', '#a8c0a0', '#c0e040', '#4a5a40', '#a0f020', '#90e818', '#80c020', '#608a20'),
    P('Deep Space', 'Sci-Fi & Cyber', '#080a18', '#a0a8c8', '#d0d8f0', '#40405a', '#7080ff', '#6070f0', '#5060d0', '#3848a0'),
    P('Hazard Orange', 'Sci-Fi & Cyber', '#1a1008', '#b0b4b8', '#f0a020', '#5a5048', '#ff8020', '#f07818', '#e07010', '#b05810'),
    P('Chrome White', 'Sci-Fi & Cyber', '#1a1c22', '#e0e4ea', '#c0c8d8', '#707888', '#60d0ff', '#50b8f0', '#80a0c0', '#7088a8'),
    P('Pastel Meadow', 'Cozy & Casual', '#4a3a4a', '#d8e0d0', '#f0d888', '#c89868', '#f0a0c0', '#f090b0', '#a8d8a0', '#98c890'),
    P('Honey Bakery', 'Cozy & Casual', '#4a3020', '#e8d8b8', '#f0b840', '#c08850', '#f0a030', '#e89828', '#e0a850', '#d09848'),
    P('Soft Sky', 'Cozy & Casual', '#3a4458', '#e0e8f0', '#f0e0a0', '#c0a080', '#90c8f0', '#80b8f0', '#a0c8f0', '#90b8e8'),
    P('Berry Jam', 'Cozy & Casual', '#40182a', '#e0d0d8', '#f0c070', '#a06858', '#d0406a', '#c83060', '#c0507a', '#b04870'),
    P('Mint Tea', 'Cozy & Casual', '#2a4038', '#e0ece4', '#e8d890', '#b89870', '#70d0b0', '#60c8a8', '#80d0b8', '#70c0a8'),
    P('Sunset Peach', 'Cozy & Casual', '#4a2830', '#f0dcd0', '#f8c870', '#c08868', '#f88868', '#f07858', '#f09878', '#e88870')
  ];
  var RARITY_COLORS = {
    Common: ['#64748b', '#94a3b8', '#334155'],
    Uncommon: ['#10b981', '#6ee7b7', '#065f46'],
    Rare: ['#3b82f6', '#93c5fd', '#1e3a8a'],
    Epic: ['#a855f7', '#d8b4fe', '#581c87'],
    Legendary: ['#f59e0b', '#fde68a', '#92400e']
  };

  function buildPalette(p) {
    var pal = { outline: hex(p.outline) };
    function mat(name, base, specPct) { pal[name] = [shade(base, -38), base, shade(base, 30), shade(base, specPct)]; }
    mat('metal', hex(p.metal), 80);
    mat('gold', hex(p.gold), 75);
    mat('wood', hex(p.wood), 45);
    mat('gem', hex(p.gem), 80);
    mat('liquid', hex(p.liquid), 70);
    mat('accent', hex(p.accent), 60);
    mat('cloth', hex(p.cloth), 45);
    mat('paper', [232, 214, 170], 40);
    mat('glass', [206, 228, 240], 30);
    mat('dark', shade(hex(p.outline), 40), 20);
    return pal;
  }

  // materials
  var M = { metal: 1, gold: 2, wood: 3, gem: 4, liquid: 5, accent: 6, cloth: 7, paper: 8, glass: 9, dark: 10 };
  var MNAME = [null, 'metal', 'gold', 'wood', 'gem', 'liquid', 'accent', 'cloth', 'paper', 'glass', 'dark'];
  var OUTLINE = 11, SHADOW = 12, FRAME = 13;

  function Canvas(w, h) { this.w = w; this.h = h; this.m = new Uint8Array(w * h); this.d = new Uint8ClampedArray(w * h * 4); }
  Canvas.prototype.get = function (x, y) { return (x < 0 || y < 0 || x >= this.w || y >= this.h) ? 0 : this.m[y * this.w + x]; };

  // ---------------- shape painter in design units (0..100), float math ----------------
  function Pen(cv, N, ox, oy) { this.cv = cv; this.N = N; this.ox = ox; this.oy = oy; }
  Pen.prototype.scan = function (mat, test, onlyInside) {
    var cv = this.cv, N = this.N, ox = this.ox, oy = this.oy;
    for (var y = 0; y < cv.h; y++) {
      var uy = ((y - oy) + 0.5) * 100 / N;
      for (var x = 0; x < cv.w; x++) {
        var ux = ((x - ox) + 0.5) * 100 / N;
        if (test(ux, uy)) {
          var i = y * cv.w + x;
          if (onlyInside && cv.m[i] === 0) continue;
          cv.m[i] = mat;
        }
      }
    }
  };
  Pen.prototype.rect = function (mat, x0, y0, x1, y1) { this.scan(M[mat], function (x, y) { return x >= x0 && x < x1 && y >= y0 && y < y1; }); };
  Pen.prototype.detail = function (mat, x0, y0, x1, y1) { this.scan(M[mat], function (x, y) { return x >= x0 && x < x1 && y >= y0 && y < y1; }, true); };
  Pen.prototype.cut = function (x0, y0, x1, y1) { this.scan(0, function (x, y) { return x >= x0 && x < x1 && y >= y0 && y < y1; }); };
  Pen.prototype.ellipse = function (mat, cx, cy, rx, ry) { this.scan(M[mat], function (x, y) { var a = (x - cx) / rx, b = (y - cy) / ry; return a * a + b * b <= 1; }); };
  Pen.prototype.detailEllipse = function (mat, cx, cy, rx, ry) { this.scan(M[mat], function (x, y) { var a = (x - cx) / rx, b = (y - cy) / ry; return a * a + b * b <= 1; }, true); };
  Pen.prototype.ring = function (mat, cx, cy, rx, ry, t) {
    this.scan(M[mat], function (x, y) {
      var a = (x - cx) / rx, b = (y - cy) / ry, o = a * a + b * b;
      var a2 = (x - cx) / (rx - t), b2 = (y - cy) / (ry - t), i = a2 * a2 + b2 * b2;
      return o <= 1 && i >= 1;
    });
  };
  Pen.prototype.cutEllipse = function (cx, cy, rx, ry) { this.scan(0, function (x, y) { var a = (x - cx) / rx, b = (y - cy) / ry; return a * a + b * b <= 1; }); };
  function inPoly(pts, x, y) {
    var inside = false;
    for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      var xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }
  Pen.prototype.poly = function (mat, pts) { this.scan(M[mat], function (x, y) { return inPoly(pts, x, y); }); };
  Pen.prototype.detailPoly = function (mat, pts) { this.scan(M[mat], function (x, y) { return inPoly(pts, x, y); }, true); };
  Pen.prototype.cutPoly = function (pts) { this.scan(0, function (x, y) { return inPoly(pts, x, y); }); };
  Pen.prototype.line = function (mat, x0, y0, x1, y1, t) {
    this.scan(M[mat], function (x, y) {
      var vx = x1 - x0, vy = y1 - y0, wx = x - x0, wy = y - y0, len2 = vx * vx + vy * vy;
      var tt = len2 === 0 ? 0 : clamp((wx * vx + wy * vy) / len2, 0, 1);
      var dx = wx - vx * tt, dy = wy - vy * tt;
      return dx * dx + dy * dy <= (t / 2) * (t / 2);
    });
  };
  // rotate design coords around (50,50) by angle deg — used for diagonal weapons
  // ---------------- archetypes ----------------
  // Each draws in design space; rng controls proportions / ornaments.
  var DRAW = {};

  DRAW.Sword = function (g, r) {
    var bw = r.range(6, 9);             // blade half width
    var tip = r.range(2, 6);            // tip y
    var guard = r.pick([0, 1, 2]);      // crossguard style
    var pommel = r.pick([0, 1]);
    var gem = r.chance(60);
    var fuller = r.chance(70);
    var gy = r.range(64, 68);           // guard y
    g.poly('metal', [[50 - bw, gy], [50 - bw, tip + 14], [50, tip], [50 + bw, tip + 14], [50 + bw, gy]]);
    if (fuller) g.detail('dark', 48.5, tip + 16, 51.5, gy - 3);
    if (guard === 0) g.rect('gold', 50 - bw - 13, gy, 50 + bw + 13, gy + 6);
    else if (guard === 1) g.poly('gold', [[50 - bw - 15, gy - 5], [50 - bw - 9, gy], [50 + bw + 9, gy], [50 + bw + 15, gy - 5], [50 + bw + 12, gy + 6], [50 - bw - 12, gy + 6]]);
    else { g.rect('gold', 50 - bw - 11, gy, 50 + bw + 11, gy + 5); g.ellipse('gold', 50 - bw - 12, gy + 3, 4.5, 4.5); g.ellipse('gold', 50 + bw + 12, gy + 3, 4.5, 4.5); }
    if (gem) g.detail('gem', 46.5, gy + 1, 53.5, gy + 5);
    g.rect('wood', 46, gy + 6, 54, 90);
    g.detail('dark', 46, gy + 10, 54, gy + 12);
    g.detail('dark', 46, gy + 16, 54, gy + 18);
    if (pommel === 0) g.ellipse('gold', 50, 92, 6.5, 5.5);
    else g.rect('gold', 43, 89, 57, 96);
  };

  DRAW.Axe = function (g, r) {
    var dbl = r.chance(40);
    var beard = r.chance(75);
    var wrap = r.chance(70);
    var hx = dbl ? 50 : 36;   // haft centre
    // haft
    g.poly('wood', [[hx - 5, 4], [hx + 5, 4], [hx + 4, 98], [hx - 4, 98]]);
    if (wrap) { g.detail('accent', hx - 5, 78, hx + 5, 92); g.detail('dark', hx - 5, 82, hx + 5, 84); g.detail('dark', hx - 5, 88, hx + 5, 90); }
    g.rect('gold', hx - 6, 2, hx + 6, 8);
    var R = hx + 3;
    if (beard) g.poly('metal', [[R, 12], [58 + (R - 39), 10], [80 + (R - 39), 14], [94 + (R - 39), 26], [96 + (R - 39), 40], [90 + (R - 39), 56], [82 + (R - 39), 52], [76 + (R - 39), 40], [62 + (R - 39), 34], [R, 36]]);
    else g.poly('metal', [[R, 12], [60 + (R - 39), 10], [82 + (R - 39), 16], [95 + (R - 39), 28], [82 + (R - 39), 40], [60 + (R - 39), 44], [R, 38]]);
    if (dbl) {
      var L = hx - 3, d = 50 - hx + 11; // mirror offset
      if (beard) g.poly('metal', [[L, 12], [42 - d, 10], [20 - d, 14], [6 - d, 26], [4 - d, 40], [10 - d, 56], [18 - d, 52], [24 - d, 40], [38 - d, 34], [L, 36]]);
      else g.poly('metal', [[L, 12], [40 - d, 10], [18 - d, 16], [5 - d, 28], [18 - d, 40], [40 - d, 44], [L, 38]]);
    } else {
      g.poly('metal', [[hx - 3, 16], [hx - 16, 18], [hx - 19, 26], [hx - 16, 34], [hx - 3, 36]]);
    }
    g.rect('gold', hx - 6, 12, hx + 6, 38);
  };

  DRAW.Bow = function (g, r) {
    var curve = r.range(26, 34);
    var arrow = r.chance(70);
    var tips = r.chance(60);
    var outer = [], i, t, y, bend;
    for (i = 0; i <= 12; i++) { t = i / 12; y = 4 + t * 92; bend = 4 * t * (1 - t) * curve; outer.push([76 - bend - 10, y]); }
    for (i = 12; i >= 0; i--) { t = i / 12; y = 4 + t * 92; bend = 4 * t * (1 - t) * curve; outer.push([76 - bend, y]); }
    g.poly('wood', outer);
    var gx = 76 - curve;
    g.rect('accent', gx - 12, 42, gx + 2, 58);
    // string
    g.line('paper', 74, 5, 74, 95, 2.5);
    if (tips) { g.ellipse('gold', 75, 6, 4.5, 4); g.ellipse('gold', 75, 94, 4.5, 4); }
    if (arrow) {
      g.line('wood', 30, 50, 84, 50, 4);
      g.poly('metal', [[82, 42], [98, 50], [82, 58]]);
      g.poly('accent', [[32, 50], [20, 42], [26, 50], [20, 58]]);
      g.poly('accent', [[40, 50], [28, 42], [34, 50], [28, 58]]);
    }
  };

  DRAW.Staff = function (g, r) {
    var top = r.pick([0, 1, 2]); // orb, crystal, crescent
    g.poly('wood', [[45, 30], [55, 30], [54, 98], [46, 98]]);
    g.rect('gold', 43, 64, 57, 69);
    g.rect('gold', 44, 88, 56, 92);
    if (top === 0) {
      g.ellipse('gold', 50, 21, 19, 18);
      g.cutEllipse(50, 21, 12, 11);
      g.ellipse('gem', 50, 20, 11, 11);
      g.rect('gold', 42, 34, 58, 40);
    } else if (top === 1) {
      g.poly('gem', [[50, 1], [64, 17], [50, 34], [36, 17]]);
      g.detailPoly('glass', [[50, 1], [56, 17], [50, 34]]);
      g.poly('gold', [[38, 30], [62, 30], [57, 40], [43, 40]]);
    } else {
      g.poly('gold', [[30, 4], [40, 8], [40, 22], [50, 28], [60, 22], [60, 8], [70, 4], [66, 28], [56, 36], [44, 36], [34, 28]]);
      g.ellipse('gem', 50, 15, 7.5, 7.5);
    }
  };

  DRAW.Shield = function (g, r) {
    var shape = r.pick([0, 1, 2]); // heater, round, kite
    var emblem = r.pick([0, 1, 2]);
    var pts;
    if (shape === 0) pts = [[10, 6], [90, 6], [90, 46], [78, 72], [50, 97], [22, 72], [10, 46]];
    else if (shape === 2) pts = [[14, 5], [86, 5], [82, 48], [50, 98], [18, 48]];
    if (shape === 1) { g.ellipse('gold', 50, 50, 45, 45); g.ellipse('accent', 50, 50, 37, 37); }
    else { g.poly('gold', pts); var inner = pts.map(function (p) { return [50 + (p[0] - 50) * 0.84, 50 + (p[1] - 50) * 0.86]; }); g.poly('accent', inner); }
    if (emblem === 0) { g.rect('gold', 43, 20, 57, 78); g.rect('gold', 22, 40, 78, 53); }
    else if (emblem === 1) { g.poly('gold', [[50, 22], [74, 50], [50, 78], [26, 50]]); g.detailPoly('gem', [[50, 32], [65, 50], [50, 68], [35, 50]]); }
    else { g.ellipse('gold', 50, 50, 17, 17); g.detailEllipse('gem', 50, 50, 10, 10); }
    if (shape === 1) { var dd = 39 * 0.70710678118654757; g.ellipse('metal', 50 + dd, 50 + dd, 3.5, 3.5); g.ellipse('metal', 50 - dd, 50 + dd, 3.5, 3.5); g.ellipse('metal', 50 - dd, 50 - dd, 3.5, 3.5); g.ellipse('metal', 50 + dd, 50 - dd, 3.5, 3.5); }
  };

  DRAW.Helm = function (g, r) {
    var style = r.pick([0, 1, 2]); // knight, viking horns, plume
    if (style === 1) {
      g.poly('paper', [[22, 40], [4, 14], [6, 36], [14, 50], [26, 52]]);
      g.poly('paper', [[78, 40], [96, 14], [94, 36], [86, 50], [74, 52]]);
    } else if (style === 2) {
      g.poly('accent', [[42, 14], [50, 0], [60, 2], [56, 14]]);
      g.poly('accent', [[44, 10], [62, 8], [70, 20], [56, 22], [44, 20]]);
    }
    // dome + cheeks
    g.poly('metal', [[16, 52], [18, 28], [32, 10], [68, 10], [82, 28], [84, 52], [82, 80], [70, 94], [30, 94], [18, 80]]);
    // face opening (dark) with nasal guard
    g.detailPoly('dark', [[24, 44], [76, 44], [76, 70], [66, 78], [34, 78], [24, 70]]);
    g.detail('metal', 45, 40, 55, 84);
    g.detail('metal', 24, 58, 76, 62);
    // brow band
    g.detail('gold', 17, 34, 83, 39);
    // rivets
    g.detail('gold', 30, 84, 35, 88); g.detail('gold', 65, 84, 70, 88);
  };

  DRAW.Ring = function (g, r) {
    var gemShape = r.pick([0, 1]);
    var band = r.range(9, 12);
    g.ellipse('gold', 50, 64, 33, 33);
    g.cutEllipse(50, 64, 33 - band, 33 - band);
    if (gemShape === 0) {
      g.poly('gold', [[34, 8], [66, 8], [74, 22], [50, 40], [26, 22]]);
      g.poly('gem', [[38, 12], [62, 12], [68, 22], [50, 35], [32, 22]]);
      g.detailPoly('glass', [[50, 12], [62, 12], [68, 22], [50, 22]]);
    } else {
      g.ellipse('gold', 50, 22, 18, 17);
      g.ellipse('gem', 50, 22, 13, 12);
    }
  };

  DRAW.Amulet = function (g, r) {
    var shape = r.pick([0, 1]);
    var chain = [];
    for (var i = 0; i <= 14; i++) { var t = i / 14; chain.push([10 + t * 80, 4 + 4 * t * (1 - t) * 36]); }
    for (var k = 0; k < chain.length - 1; k++) g.line('gold', chain[k][0], chain[k][1], chain[k + 1][0], chain[k + 1][1], 4.5);
    g.ellipse('gold', 50, 46, 6, 6);
    if (shape === 0) { g.ellipse('gold', 50, 70, 26, 26); g.ellipse('gem', 50, 70, 18, 18); }
    else { g.poly('gold', [[50, 44], [78, 68], [50, 98], [22, 68]]); g.poly('gem', [[50, 52], [70, 68], [50, 90], [30, 68]]); }
  };

  DRAW.Potion = function (g, r) {
    var shape = r.pick([0, 1, 2]); // round, flask, tall
    var fill = r.range(52, 64);
    var cork = r.chance(80);
    if (shape === 0) { g.ellipse('glass', 50, 64, 36, 32); g.rect('glass', 41, 14, 59, 40); }
    else if (shape === 1) { g.poly('glass', [[43, 26], [57, 26], [57, 42], [90, 88], [82, 96], [18, 96], [10, 88], [43, 42]]); g.rect('glass', 41, 12, 59, 28); }
    else { g.rect('glass', 28, 36, 72, 94); g.ellipse('glass', 50, 40, 22, 10); g.ellipse('glass', 50, 92, 22, 6); g.rect('glass', 42, 12, 58, 36); }
    g.scan(M.liquid, function (x, y) { return y >= fill; }, true);
    // liquid surface highlight line
    g.scan(M.liquid, function () { return false; });
    g.rect('gold', 39, 28, 61, 34);
    if (cork) g.rect('wood', 41, 4, 59, 16); else g.rect('gold', 39, 4, 61, 14);
    g.detailEllipse('glass', 36, 80, 4.5, 4.5);
    g.detailEllipse('glass', 60, 87, 3, 3);
  };

  DRAW.Gem = function (g, r) {
    var cut = r.pick([0, 1, 2]);
    if (cut === 0) {
      // brilliant: flat top, wide girdle, pointed bottom
      g.poly('gem', [[28, 6], [72, 6], [97, 36], [50, 97], [3, 36]]);
      g.detailPoly('glass', [[28, 6], [72, 6], [62, 36], [38, 36]]);
      g.detailPoly('metal', [[3, 36], [38, 36], [50, 97]]);
      g.detail('dark', 3, 35, 97, 38);
    } else if (cut === 1) {
      g.poly('gem', [[50, 2], [92, 32], [78, 96], [22, 96], [8, 32]]);
      g.detailPoly('glass', [[50, 2], [64, 44], [36, 44]]);
      g.detailPoly('metal', [[8, 32], [36, 44], [22, 96]]);
    } else {
      g.poly('gem', [[50, 2], [96, 50], [50, 98], [4, 50]]);
      g.detailPoly('glass', [[50, 2], [66, 50], [50, 50]]);
      g.detailPoly('metal', [[4, 50], [50, 50], [50, 98]]);
    }
  };

  var STAR = [[0, -1], [0.58778525229247314, -0.80901699437494745], [0.95105651629515353, -0.30901699437494740], [0.95105651629515353, 0.30901699437494740], [0.58778525229247314, 0.80901699437494745], [0, 1], [-0.58778525229247303, 0.80901699437494745], [-0.95105651629515353, 0.30901699437494751], [-0.95105651629515364, -0.30901699437494728], [-0.58778525229247325, -0.80901699437494734]];
  DRAW.Coin = function (g, r) {
    var stamp = r.pick([0, 1, 2]); // star, crown, gem
    var stack = r.chance(30);
    if (stack) { g.ellipse('gold', 50, 80, 42, 15); g.rect('gold', 8, 64, 92, 80); g.detail('dark', 8, 70, 92, 72); }
    var cy = stack ? 42 : 50, ry = stack ? 36 : 44;
    g.ellipse('gold', 50, cy, 44, ry);
    g.detailEllipse('dark', 50, cy, 35, ry * 0.8);
    g.detailEllipse('gold', 50, cy, 32, ry * 0.72);
    if (stamp === 0) {
      var st = [];
      for (var i = 0; i < 10; i++) { var rr = i % 2 === 0 ? 1 : 0.45; st.push([50 + STAR[i][0] * 22 * rr, cy + STAR[i][1] * ry * 0.52 * rr]); }
      g.detailPoly('dark', st);
    } else if (stamp === 1) {
      g.detailPoly('dark', [[32, cy + ry * 0.35], [30, cy - ry * 0.3], [40, cy - ry * 0.02], [50, cy - ry * 0.42], [60, cy - ry * 0.02], [70, cy - ry * 0.3], [68, cy + ry * 0.35]]);
    } else {
      g.detailPoly('dark', [[50, cy - ry * 0.5], [66, cy], [50, cy + ry * 0.5], [34, cy]]);
    }
  };

  DRAW.Scroll = function (g, r) {
    var sealed = r.chance(55);
    var horiz = r.chance(40);
    if (!horiz) {
      // sheet with rolled top & bottom
      g.rect('paper', 22, 14, 78, 86);
      for (var i = 0; i < 4; i++) g.detail('wood', 31, 30 + i * 11, 69 - (i === 3 ? 16 : 0), 33 + i * 11);
      // rolls
      g.rect('paper', 12, 6, 88, 20); g.ellipse('paper', 12, 13, 5, 7); g.ellipse('paper', 88, 13, 5, 7);
      g.rect('paper', 12, 80, 88, 94); g.ellipse('paper', 12, 87, 5, 7); g.ellipse('paper', 88, 87, 5, 7);
      g.detailEllipse('wood', 88, 13, 2.5, 3.5); g.detailEllipse('wood', 12, 87, 2.5, 3.5);
      g.detail('dark', 22, 20, 78, 22.5); g.detail('dark', 22, 77.5, 78, 80);
      if (sealed) { g.rect('accent', 44, 4, 56, 96); g.ellipse('gold', 50, 50, 10, 10); g.detailEllipse('accent', 50, 50, 6, 6); }
    } else {
      g.rect('paper', 14, 22, 86, 78);
      for (var j = 0; j < 3; j++) g.detail('wood', 28, 34 + j * 12, 72 - (j === 2 ? 18 : 0), 37 + j * 12);
      g.rect('paper', 6, 14, 20, 86); g.ellipse('paper', 13, 14, 7, 5); g.ellipse('paper', 13, 86, 7, 5);
      g.rect('paper', 80, 14, 94, 86); g.ellipse('paper', 87, 14, 7, 5); g.ellipse('paper', 87, 86, 7, 5);
      g.detailEllipse('wood', 13, 86, 3.5, 2.5); g.detailEllipse('wood', 87, 14, 3.5, 2.5);
      g.detail('dark', 20, 22, 22.5, 78); g.detail('dark', 77.5, 22, 80, 78);
      if (sealed) { g.rect('accent', 44, 20, 56, 80); g.ellipse('gold', 50, 50, 10, 10); g.detailEllipse('accent', 50, 50, 6, 6); }
    }
  };

  DRAW.Chest = function (g, r) {
    var metalTrim = r.chance(70);
    var round = r.pick([0, 1]);
    g.rect('wood', 6, 40, 94, 94);
    if (round === 0) { g.rect('wood', 6, 24, 94, 40); g.ellipse('wood', 50, 26, 44, 18); }
    else { g.rect('wood', 6, 14, 94, 40); }
    g.detail('dark', 6, 38, 94, 43);
    if (metalTrim) {
      g.detail('gold', 6, 44, 17, 94); g.detail('gold', 83, 44, 94, 94); g.detail('gold', 6, 86, 94, 94);
      if (round === 1) { g.detail('gold', 6, 14, 17, 38); g.detail('gold', 83, 14, 94, 38); }
      else { g.detail('gold', 6, 22, 94, 27); }
    }
    g.detail('dark', 6, 64, 44, 66); g.detail('dark', 56, 64, 94, 66);
    g.rect('gold', 41, 36, 59, 62);
    g.detail('dark', 47, 44, 53, 55);
  };

  DRAW.Key = function (g, r) {
    var bow = r.pick([0, 1, 2]);
    var teeth = r.range(2, 3);
    var gem = r.chance(50);
    if (bow === 0) { g.ellipse('gold', 24, 50, 21, 21); g.cutEllipse(24, 50, 9, 9); }
    else if (bow === 1) { g.poly('gold', [[24, 26], [47, 50], [24, 74], [1, 50]]); g.cutPoly([[24, 40], [34, 50], [24, 60], [14, 50]]); }
    else { g.ellipse('gold', 24, 50, 21, 19); g.cutEllipse(18, 45, 5, 5); g.cutEllipse(30, 45, 5, 5); g.cutEllipse(24, 57, 5, 5); }
    g.rect('gold', 42, 45, 96, 55);
    for (var i = 0; i < teeth; i++) { var x = 94 - i * 13; g.rect('gold', x - 7, 55, x, 55 + (i % 2 === 0 ? 18 : 12)); }
    if (gem && bow !== 0) g.detailEllipse('gem', 24, 50, 4, 4);
    if (bow === 0) g.detail('gold', 44, 42, 50, 58);
  };

  DRAW.HeartOrb = function (g, r) {
    var kind = r.pick([0, 1]);
    if (kind === 0) {
      g.ellipse('liquid', 32, 34, 24, 23);
      g.ellipse('liquid', 68, 34, 24, 23);
      g.poly('liquid', [[8.5, 40], [91.5, 40], [50, 97]]);
      g.detailEllipse('glass', 30, 30, 7, 5);
    } else {
      g.ellipse('gold', 50, 52, 44, 44);
      g.ellipse('gem', 50, 52, 38, 38);
      g.detailEllipse('glass', 36, 36, 9, 6);
      g.detailEllipse('glass', 50, 80, 22, 6);
    }
  };

  DRAW.EnergyCell = function (g, r) {
    var kind = r.pick([0, 1]);
    if (kind === 0) {
      g.rect('metal', 38, 2, 62, 12);
      g.rect('metal', 20, 10, 80, 98);
      g.detail('dark', 27, 18, 73, 91);
      var lvl = r.range(2, 3);
      for (var i = 0; i < lvl; i++) g.detail('liquid', 30, 88 - i * 24 - 19, 70, 88 - i * 24);
      g.detailPoly('gold', [[54, 24], [38, 54], [48, 54], [44, 84], [62, 48], [51, 48]]);
    } else {
      g.rect('dark', 18, 18, 82, 82);
      for (var k = 0; k < 4; k++) {
        var p = 25 + k * 14;
        g.rect('gold', p, 5, p + 7, 18); g.rect('gold', p, 82, p + 7, 95);
        g.rect('gold', 5, p, 18, p + 7); g.rect('gold', 82, p, 95, p + 7);
      }
      g.detail('metal', 28, 28, 72, 72);
      g.detail('accent', 34, 34, 66, 66);
      g.detail('liquid', 42, 42, 58, 58);
    }
  };


  // ---------------- shading, outline, rarity frame ----------------
  var MNAME = [null, 'metal', 'gold', 'wood', 'gem', 'liquid', 'accent', 'cloth', 'paper', 'glass', 'dark'];
  var OUTLINE = 11, SHADOW = 12, FR_BASE = 13, FR_LIGHT = 14, FR_DARK = 15, FR_SHINE = 16;

  function frameWidth(size) { return size >= 48 ? 3 : (size >= 32 ? 2 : 1); }

  // Renders one icon. opts: { rarity, shadow, outlineColor }
  function renderIcon(archetype, seed, presetIndex, size, opts) {
    opts = opts || {};
    if (ARCHETYPES.indexOf(archetype) < 0) archetype = 'Sword';
    presetIndex = clamp(presetIndex | 0, 0, PRESETS.length - 1);
    size = SIZES.indexOf(size) >= 0 ? size : 32;
    var pal = buildPalette(PRESETS[presetIndex]);
    var rarity = RARITIES.indexOf(opts.rarity) > 0 ? opts.rarity : 'None';
    var fw = rarity !== 'None' ? frameWidth(size) : 0;
    var margin = fw > 0 ? (size >= 48 ? 2 : 1) : (size >= 48 ? 3 : (size >= 24 ? 2 : 1));
    var inset = fw + margin;
    var N = size - inset * 2;
    var cv = new Canvas(size, size);
    var g = new Pen(cv, N, inset, inset);
    var r = new Rng(mixSeed(seed >>> 0, ARCHETYPES.indexOf(archetype) + 1));
    DRAW[archetype](g, r);
    var m = cv.m, w = size, x, y, i;
    // 1px outline (4-neighbourhood)
    var src = new Uint8Array(m);
    for (y = 0; y < w; y++) for (x = 0; x < w; x++) {
      i = y * w + x;
      if (src[i] !== 0) continue;
      if (nb(src, w, x - 1, y) || nb(src, w, x + 1, y) || nb(src, w, x, y - 1) || nb(src, w, x, y + 1)) m[i] = OUTLINE;
    }
    // optional drop shadow (1px down-right)
    if (opts.shadow) {
      var s2 = new Uint8Array(m);
      for (y = 0; y < w; y++) for (x = 0; x < w; x++) {
        i = y * w + x;
        if (s2[i] !== 0) continue;
        if (nb(s2, w, x - 1, y - 1)) m[i] = SHADOW;
      }
    }
    // colourise with 2-4 tone directional shading (light from top-left)
    for (y = 0; y < w; y++) for (x = 0; x < w; x++) {
      i = y * w + x;
      var v = m[i], o = i * 4, col = null, alpha = 255;
      if (v === 0) continue;
      if (v === OUTLINE) col = pal.outline;
      else if (v === SHADOW) { col = [0, 0, 0]; alpha = 84; }
      else {
        var tones = pal[MNAME[v]];
        var up = nb(m, w, x, y - 1), left = nb(m, w, x - 1, y), dn = nb(m, w, x, y + 1), rt = nb(m, w, x + 1, y);
        var tone = 1;
        if (isEdge(dn) || isEdge(rt) || (dn !== v && dn < OUTLINE) || (rt !== v && rt < OUTLINE)) tone = 0;
        if (isEdge(up) || isEdge(left)) tone = 2;
        if (tone === 2 && size >= 32 && v !== 10 && (isEdge(nb(m, w, x, y - 2)) || isEdge(nb(m, w, x - 2, y))) && ((x + y) & 1) === 0) tone = 3;
        // specular highlight dot on round/large lit surfaces
        col = tones[tone];
      }
      cv.d[o] = col[0]; cv.d[o + 1] = col[1]; cv.d[o + 2] = col[2]; cv.d[o + 3] = alpha;
    }
    if (rarity !== 'None') drawFrame(cv, rarity, fw);
    return cv;
  }
  function nb(m, w, x, y) { return (x < 0 || y < 0 || x >= w || y >= w) ? 0 : m[y * w + x]; }
  function isEdge(q) { return q === 0 || q === OUTLINE || q === SHADOW; }

  function put(cv, x, y, c, a) {
    if (x < 0 || y < 0 || x >= cv.w || y >= cv.h) return;
    var o = (y * cv.w + x) * 4;
    cv.d[o] = c[0]; cv.d[o + 1] = c[1]; cv.d[o + 2] = c[2]; cv.d[o + 3] = a == null ? 255 : a;
  }
  function drawFrame(cv, rarity, fw) {
    var w = cv.w, rc = RARITY_COLORS[rarity];
    var base = hex(rc[0]), light = hex(rc[1]), dark = hex(rc[2]);
    var x, y;
    for (y = 0; y < w; y++) for (x = 0; x < w; x++) {
      var e = Math.min(x, y, w - 1 - x, w - 1 - y);
      if (e >= fw) continue;
      var c;
      if (fw === 1) c = base;
      else if (e === 0) c = dark;
      else if (e === fw - 1) c = base;
      else c = base;
      // bevel: top/left lighter, bottom/right darker
      if (fw >= 2 && e > 0 && e < fw - 1) c = (y <= x && y <= w - 1 - x) || (x < y && x < w - 1 - y) ? light : dark;
      if (fw >= 2 && e === fw - 1) c = (y <= x && y <= w - 1 - x) || (x < y && x < w - 1 - y) ? base : dark;
      if (fw >= 2 && e === 0) c = (y <= x && y <= w - 1 - x) || (x < y && x < w - 1 - y) ? base : dark;
      // corner brackets
      var corner = (x < fw + 2 || x >= w - fw - 2) && (y < fw + 2 || y >= w - fw - 2);
      if (corner && fw >= 2) c = light;
      put(cv, x, y, c);
    }
    if (rarity === 'Legendary') {
      // corner shine: small sparkle inside the top-left corner and a glint at bottom-right
      var p = fw + 1, white = [255, 255, 255];
      put(cv, p + 1, p, white); put(cv, p, p + 1, white); put(cv, p + 1, p + 1, light); put(cv, p + 2, p + 1, white); put(cv, p + 1, p + 2, white);
      if (w >= 32) { put(cv, p + 3, p + 1, light); put(cv, p + 1, p + 3, light); }
      var q = w - fw - 2;
      put(cv, q, q, light); if (w >= 32) { put(cv, q - 1, q, base); put(cv, q, q - 1, base); }
      // gold studs at edge midpoints
      var mid = w >> 1;
      put(cv, mid, 0, light); put(cv, mid, w - 1, light); put(cv, 0, mid, light); put(cv, w - 1, mid, light);
    }
  }

  // ---------------- recipes & batch sheets ----------------
  function safeName(n) { return String(n == null ? '' : n).replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 48) || 'RelicLoom_Pack'; }
  function defaultRecipe() {
    var r = { format: 'relicloom-recipe', version: 1, name: 'RelicLoom_Pack', preset: 0, size: 32, grid: 4, padding: 0, shadow: true, rarityMode: 'mixed', seed: 1337, icons: [] };
    r.icons = makeBatch(r.seed, r.grid * r.grid, r.rarityMode, 'None');
    return r;
  }
  var RARITY_WEIGHTS = [['Common', 40], ['Uncommon', 27], ['Rare', 18], ['Epic', 10], ['Legendary', 5]];
  function rollRarity(rng) {
    var t = rng.int(100), acc = 0;
    for (var i = 0; i < RARITY_WEIGHTS.length; i++) { acc += RARITY_WEIGHTS[i][1]; if (t < acc) return RARITY_WEIGHTS[i][0]; }
    return 'Common';
  }
  // Batch of n icons: archetypes cycle through a seeded shuffle so every archetype appears in 16+ sheets.
  function makeBatch(seed, n, rarityMode, fixedRarity) {
    var rng = new Rng(mixSeed(seed >>> 0, 777));
    var order = ARCHETYPES.slice();
    for (var i = order.length - 1; i > 0; i--) { var j = rng.int(i + 1); var t = order[i]; order[i] = order[j]; order[j] = t; }
    var icons = [];
    for (var k = 0; k < n; k++) {
      var a = order[k % order.length];
      var s = rng.next() % 100000;
      var rar = rarityMode === 'mixed' ? rollRarity(rng) : (rarityMode === 'fixed' ? fixedRarity : 'None');
      icons.push({ archetype: a, seed: s, rarity: rar });
    }
    return icons;
  }
  function sanitizeRecipe(r) {
    r = r || {};
    var o = defaultRecipe();
    o.name = safeName(r.name != null ? r.name : o.name);
    o.preset = clamp(parseInt(r.preset, 10) || 0, 0, PRESETS.length - 1);
    if (typeof r.preset === 'string') { var pi = PRESETS.map(function (p) { return p.name; }).indexOf(r.preset); if (pi >= 0) o.preset = pi; }
    o.size = SIZES.indexOf(parseInt(r.size, 10)) >= 0 ? parseInt(r.size, 10) : 32;
    o.grid = GRIDS.indexOf(parseInt(r.grid, 10)) >= 0 ? parseInt(r.grid, 10) : 4;
    o.padding = clamp(parseInt(r.padding, 10) || 0, 0, 16);
    o.shadow = r.shadow === undefined ? true : !!r.shadow;
    o.rarityMode = ['none', 'fixed', 'mixed'].indexOf(r.rarityMode) >= 0 ? r.rarityMode : 'mixed';
    o.seed = (parseInt(r.seed, 10) >>> 0) || 0;
    var n = o.grid * o.grid;
    var icons = [];
    var src = Array.isArray(r.icons) ? r.icons : [];
    var gen = makeBatch(o.seed, n, o.rarityMode, 'None');
    for (var i = 0; i < n; i++) {
      var s = src[i] || gen[i];
      icons.push({
        archetype: ARCHETYPES.indexOf(s.archetype) >= 0 ? s.archetype : gen[i].archetype,
        seed: (parseInt(s.seed, 10) >>> 0) || 0,
        rarity: RARITIES.indexOf(s.rarity) >= 0 ? s.rarity : 'None'
      });
    }
    o.icons = icons;
    return o;
  }
  function recipeJSON(r) {
    r = sanitizeRecipe(r);
    var o = { format: r.format, version: r.version, name: r.name, preset: r.preset, presetName: PRESETS[r.preset].name, size: r.size, grid: r.grid, padding: r.padding, shadow: r.shadow, rarityMode: r.rarityMode, seed: r.seed, icons: r.icons };
    return JSON.stringify(o, null, 2) + '\n';
  }
  function parseRecipe(text) {
    var o = JSON.parse(text);
    if (!o || typeof o !== 'object') throw new Error('Invalid recipe');
    return sanitizeRecipe(o);
  }

  function renderCell(recipe, icon) {
    return renderIcon(icon.archetype, icon.seed, recipe.preset, recipe.size, { rarity: icon.rarity, shadow: recipe.shadow });
  }
  function blit(dst, src, dx, dy) {
    for (var y = 0; y < src.h; y++) for (var x = 0; x < src.w; x++) {
      var s = (y * src.w + x) * 4, t = ((dy + y) * dst.w + dx + x) * 4;
      dst.d[t] = src.d[s]; dst.d[t + 1] = src.d[s + 1]; dst.d[t + 2] = src.d[s + 2]; dst.d[t + 3] = src.d[s + 3];
    }
  }
  function cellSize(recipe) { return recipe.size + 2 * recipe.padding; }
  function renderSheet(recipe) {
    recipe = sanitizeRecipe(recipe);
    var cs = cellSize(recipe), g = recipe.grid;
    var sheet = new Canvas(cs * g, cs * g);
    var cells = [];
    for (var i = 0; i < recipe.icons.length; i++) {
      var cx = i % g, cy = Math.floor(i / g);
      var icon = recipe.icons[i];
      blit(sheet, renderCell(recipe, icon), cx * cs + recipe.padding, cy * cs + recipe.padding);
      cells.push({ id: i, name: spriteName(recipe, i, icon), archetype: icon.archetype, rarity: icon.rarity, seed: icon.seed, x: cx * cs, y: cy * cs, w: cs, h: cs });
    }
    return { canvas: sheet, cells: cells, cellSize: cs, cols: g, rows: g, recipe: recipe };
  }
  function spriteName(recipe, i, icon) {
    var n = recipe.name + '_' + (i < 10 ? '0' : '') + i + '_' + icon.archetype;
    if (icon.rarity !== 'None') n += '_' + icon.rarity;
    return n;
  }
  function atlasJSON(sheet, imageName) {
    var r = sheet.recipe;
    var o = {
      format: 'relicloom-atlas', version: 1, generator: 'RelicLoom ' + VERSION,
      image: imageName, width: sheet.canvas.w, height: sheet.canvas.h,
      cols: sheet.cols, rows: sheet.rows, cellSize: sheet.cellSize, iconSize: r.size, padding: r.padding,
      preset: PRESETS[r.preset].name, sprites: sheet.cells
    };
    return JSON.stringify(o, null, 2) + '\n';
  }

  function utf8(s) { return new TextEncoder().encode(s); }
  var PACK_README = 'RelicLoom v' + VERSION + ' - Complete Icon Pack\r\n' +
    'Copyright (c) 2026 Zhang Jun Wen\r\n\r\n' +
    'Contents\r\n' +
    '  <name>_sheet.png    Packed sprite sheet (grid of icon cells, row-major order)\r\n' +
    '  <name>_atlas.json   Sprite atlas: sprites[] with id, name, archetype, rarity, seed, x, y, w, h\r\n' +
    '                      (x, y are top-left origin pixel coordinates of each cell)\r\n' +
    '  icons/*.png         Every icon as an individual transparent PNG\r\n' +
    '  <name>.iconloom.json  Recipe that regenerates this exact pack (HTML5 app and Unity tool)\r\n\r\n' +
    'Unity import tip: Texture Type = Sprite (2D and UI), Sprite Mode = Multiple, Filter Mode = Point,\r\n' +
    'Compression = None, then slice with Grid By Cell Size = cellSize. The RelicLoom Unity tool does this automatically.\r\n';

  function packFiles(recipe) {
    recipe = sanitizeRecipe(recipe);
    var sheet = renderSheet(recipe);
    var base = recipe.name;
    var files = [];
    files.push({ name: base + '_sheet.png', data: encodePNG(sheet.canvas) });
    files.push({ name: base + '_atlas.json', data: utf8(atlasJSON(sheet, base + '_sheet.png')) });
    for (var i = 0; i < recipe.icons.length; i++) {
      files.push({ name: 'icons/' + sheet.cells[i].name + '.png', data: encodePNG(renderCell(recipe, recipe.icons[i])) });
    }
    files.push({ name: base + '.iconloom.json', data: utf8(recipeJSON(recipe)) });
    files.push({ name: 'README.txt', data: utf8(PACK_README) });
    return files;
  }

  // ---------- PNG encoder ----------
  var CRC_TABLE = (function () { var t = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1); t[n] = c >>> 0; } return t; })();
  function crc32(u8, start, end, c) {
    c = (c == null ? 0xffffffff : c) >>> 0;
    for (var i = start; i < end; i++) c = CRC_TABLE[(c ^ u8[i]) & 255] ^ (c >>> 8);
    return c >>> 0;
  }
  var LEN_BASE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
  var LEN_EXTRA = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
  var DIST_BASE = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
  var DIST_EXTRA = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
  function BitWriter() { this.bytes = []; this.cur = 0; this.n = 0; }
  BitWriter.prototype.put = function (val, bits) { // LSB-first
    this.cur |= (val << this.n); this.n += bits;
    while (this.n >= 8) { this.bytes.push(this.cur & 255); this.cur >>>= 8; this.n -= 8; }
  };
  BitWriter.prototype.putHuff = function (code, bits) { // Huffman codes are MSB-first
    for (var i = bits - 1; i >= 0; i--) this.put((code >>> i) & 1, 1);
  };
  BitWriter.prototype.finish = function () { if (this.n > 0) { this.bytes.push(this.cur & 255); this.cur = 0; this.n = 0; } return this.bytes; };
  function fixedLit(sym, bw) {
    if (sym < 144) bw.putHuff(0x30 + sym, 8);
    else if (sym < 256) bw.putHuff(0x190 + sym - 144, 9);
    else if (sym < 280) bw.putHuff(sym - 256, 7);
    else bw.putHuff(0xc0 + sym - 280, 8);
  }
  function deflateFixed(data) {
    var bw = new BitWriter();
    bw.put(1, 1); bw.put(1, 2); // final block, fixed Huffman
    var head = new Int32Array(65536).fill(-1), prev = new Int32Array(Math.max(1, data.length)).fill(-1);
    var n = data.length, i = 0;
    function h3(p) { return ((data[p] << 10) ^ (data[p + 1] << 5) ^ data[p + 2]) & 65535; }
    function insert(p) { if (p + 2 < n) { var h = h3(p); prev[p] = head[h]; head[h] = p; } }
    while (i < n) {
      var bestLen = 0, bestDist = 0;
      if (i + 2 < n) {
        var p = head[h3(i)], chain = 0, maxLen = Math.min(258, n - i);
        while (p >= 0 && chain < 64 && i - p <= 32768) {
          var l = 0;
          while (l < maxLen && data[p + l] === data[i + l]) l++;
          if (l > bestLen) { bestLen = l; bestDist = i - p; if (l >= maxLen) break; }
          p = prev[p]; chain++;
        }
      }
      if (bestLen >= 3) {
        var li = 0; while (li < 28 && LEN_BASE[li + 1] <= bestLen) li++;
        fixedLit(257 + li, bw); bw.put(bestLen - LEN_BASE[li], LEN_EXTRA[li]);
        var di = 0; while (di < 29 && DIST_BASE[di + 1] <= bestDist) di++;
        bw.putHuff(di, 5); bw.put(bestDist - DIST_BASE[di], DIST_EXTRA[di]);
        for (var k = 0; k < bestLen; k++) insert(i + k);
        i += bestLen;
      } else {
        fixedLit(data[i], bw); insert(i); i++;
      }
    }
    fixedLit(256, bw);
    return bw.finish();
  }
  function adler32(data) {
    var a = 1, b = 0;
    for (var i = 0; i < data.length; i++) { a = (a + data[i]) % 65521; b = (b + a) % 65521; }
    return ((b << 16) | a) >>> 0;
  }
  function encodePNG(cv) {
    var w = cv.w, h = cv.h;
    var raw = new Uint8Array((w * 4 + 1) * h);
    for (var y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; raw.set(cv.d.subarray(y * w * 4, (y + 1) * w * 4), y * (w * 4 + 1) + 1); }
    var comp = deflateFixed(raw);
    var z = new Uint8Array(2 + comp.length + 4);
    z[0] = 0x78; z[1] = 0x9c; z.set(comp, 2);
    var ad = adler32(raw); z[z.length - 4] = ad >>> 24; z[z.length - 3] = (ad >>> 16) & 255; z[z.length - 2] = (ad >>> 8) & 255; z[z.length - 1] = ad & 255;
    var chunks = [];
    function chunk(type, data) {
      var out = new Uint8Array(12 + data.length);
      var len = data.length;
      out[0] = len >>> 24; out[1] = (len >>> 16) & 255; out[2] = (len >>> 8) & 255; out[3] = len & 255;
      for (var i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
      out.set(data, 8);
      var c = crc32(out, 4, 8 + data.length) ^ 0xffffffff;
      out[8 + data.length] = c >>> 24; out[9 + data.length] = (c >>> 16) & 255; out[10 + data.length] = (c >>> 8) & 255; out[11 + data.length] = c & 255;
      chunks.push(out);
    }
    var ihdr = new Uint8Array(13);
    ihdr[0] = w >>> 24; ihdr[1] = (w >>> 16) & 255; ihdr[2] = (w >>> 8) & 255; ihdr[3] = w & 255;
    ihdr[4] = h >>> 24; ihdr[5] = (h >>> 16) & 255; ihdr[6] = (h >>> 8) & 255; ihdr[7] = h & 255;
    ihdr[8] = 8; ihdr[9] = 6;
    chunk('IHDR', ihdr); chunk('IDAT', z); chunk('IEND', new Uint8Array(0));
    var total = 8 + chunks.reduce(function (s, c) { return s + c.length; }, 0);
    var png = new Uint8Array(total); png.set([137, 80, 78, 71, 13, 10, 26, 10], 0);
    var off = 8; chunks.forEach(function (c) { png.set(c, off); off += c.length; });
    return png;
  }

  // ---------- ZIP writer (deflate if CompressionStream unavailable -> stored) ----------
  function zipStore(files) {
    // files: [{name, data: Uint8Array}] -> stored ZIP (deterministic)
    var parts = [], central = [], offset = 0;
    function u16(a, v) { a.push(v & 255, (v >>> 8) & 255); }
    function u32(a, v) { a.push(v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255); }
    files.forEach(function (f) {
      var name = new TextEncoder().encode(f.name), data = f.data;
      var crc = crc32(data, 0, data.length) ^ 0xffffffff;
      var lh = [];
      u32(lh, 0x04034b50); u16(lh, 20); u16(lh, 0x0800); u16(lh, 0); u16(lh, 0); u16(lh, 0x5c21);
      u32(lh, crc); u32(lh, data.length); u32(lh, data.length); u16(lh, name.length); u16(lh, 0);
      var lhu = new Uint8Array(lh);
      parts.push(lhu, name, data);
      var ch = [];
      u32(ch, 0x02014b50); u16(ch, 20); u16(ch, 20); u16(ch, 0x0800); u16(ch, 0); u16(ch, 0); u16(ch, 0x5c21);
      u32(ch, crc); u32(ch, data.length); u32(ch, data.length); u16(ch, name.length); u16(ch, 0); u16(ch, 0); u16(ch, 0); u16(ch, 0); u32(ch, 0); u32(ch, offset);
      central.push(new Uint8Array(ch), name);
      offset += lhu.length + name.length + data.length;
    });
    var cdSize = central.reduce(function (s, c) { return s + c.length; }, 0);
    var end = []; u32(end, 0x06054b50); u16(end, 0); u16(end, 0); u16(end, files.length); u16(end, files.length); u32(end, cdSize); u32(end, offset); u16(end, 0);
    var all = parts.concat(central, [new Uint8Array(end)]);
    var total = all.reduce(function (s, c) { return s + c.length; }, 0);
    var out = new Uint8Array(total), o = 0;
    all.forEach(function (c) { out.set(c, o); o += c.length; });
    return out;
  }

  root.RelicLoom = {
    VERSION: VERSION, ARCHETYPES: ARCHETYPES, RARITIES: RARITIES, GENRES: GENRES, SIZES: SIZES, GRIDS: GRIDS, PRESETS: PRESETS,
    Rng: Rng, mixSeed: mixSeed, renderIcon: renderIcon, defaultRecipe: defaultRecipe, makeBatch: makeBatch, sanitizeRecipe: sanitizeRecipe,
    recipeJSON: recipeJSON, parseRecipe: parseRecipe, renderSheet: renderSheet, renderCell: renderCell, atlasJSON: atlasJSON,
    encodePNG: encodePNG, zipStore: zipStore, packFiles: packFiles, safeName: safeName, spriteName: spriteName, cellSize: cellSize
  };
})(typeof window !== 'undefined' ? window : globalThis);

