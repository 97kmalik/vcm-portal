// "From Land to Neighborhood": an aerial (drone) view of a walkable district that
// builds itself as the visitor scrolls, while the camera rises from the empty parcel.
// Every element has a start/end point on the 0-1 scroll progress of the pinned section.
(function () {
  var section = document.querySelector('[data-scene-section]');
  var host = document.querySelector('[data-scene]');
  if (!section || !host) return;

  var NS = 'http://www.w3.org/2000/svg';
  var items = [];
  var svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'scene-svg');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Aerial illustration of empty land becoming a walkable, mixed-use district with housing, shops, offices, a park, bike lanes, green roofs and solar panels');
  svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  host.appendChild(svg);

  function node(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    (parent || svg).appendChild(n);
    return n;
  }
  // type: draw (stroke traces in), fade, grow (scales up), shadow (offset grows as buildings rise), walk (fades in and travels)
  function anim(n, s, e, type, extra) {
    var it = { n: n, s: s, e: e, t: type || 'fade' };
    if (extra) for (var k in extra) it[k] = extra[k];
    if (it.t === 'draw') {
      it.L = Math.ceil(n.getTotalLength ? n.getTotalLength() : 1000) + 2;
      n.style.strokeDasharray = it.L + ' ' + it.L;
    }
    if (it.t === 'grow' || it.t === 'rise') { n.style.transformBox = 'fill-box'; n.style.transformOrigin = it.t === 'rise' ? '50% 100%' : (it.origin || '50% 50%'); }
    items.push(it);
    return n;
  }
  function rect(x, y, w, h, cls, p) { return node('rect', { x: x, y: y, width: w, height: h, 'class': cls }, p); }
  function circle(x, y, r, cls, p) { return node('circle', { cx: x, cy: y, r: r, 'class': cls }, p); }
  function line(x1, y1, x2, y2, cls, p) { return node('line', { x1: x1, y1: y1, x2: x2, y2: y2, 'class': cls }, p); }
  function path(d, cls, p) { return node('path', { d: d, 'class': cls }, p); }
  function g(p) { return node('g', {}, p); }
  function rp(x, y, w, h) { return 'M' + x + ' ' + y + 'h' + w + 'v' + h + 'h' + (-w) + 'z'; }
  function inset(b, d) { return { x: b.x + d, y: b.y + d, w: b.w - 2 * d, h: b.h - 2 * d }; }
  var seed = 11;
  function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }

  // Layers, back to front
  var L = {};
  ['base', 'ctx', 'earth', 'water', 'plan', 'pave', 'roads', 'marks', 'struct', 'shadow', 'roof', 'detail', 'outline', 'bldg', 'trees', 'life', 'labels'].forEach(function (k) { L[k] = g(); });

  // ---------- Context: the existing city around the site (static) ----------
  var SITE = { x: 0, y: 166, w: 1000, h: 474 };
  rect(-900, -900, 2900, 2900, 'sc-base', L.base);
  var hRoads = [[-260, 22], [-60, 22], [140, 26], [330, 44], [760, 22], [960, 22], [1160, 22]];
  var vRoads = [[-470, 26], [-240, 26], [-30, 30], [1000, 30], [1230, 26], [1460, 26]];
  var ctxRoad = '', ctxLots = '';
  hRoads.forEach(function (r) { ctxRoad += rp(-900, r[0], 2900, r[1]); });
  vRoads.forEach(function (r) { ctxRoad += rp(r[0], -900, r[1], 2900); });
  path(ctxRoad, 'sc-ctx-road', L.ctx);
  var hy = [-900].concat(hRoads.map(function (r) { return r[0]; }), [2000]);
  var vx = [-900].concat(vRoads.map(function (r) { return r[0]; }), [2000]);
  for (var a = 0; a < hy.length - 1; a++) {
    var y0 = a === 0 ? -900 : hy[a] + hRoads[a - 1][1], y1 = hy[a + 1];
    for (var b = 0; b < vx.length - 1; b++) {
      var x0 = b === 0 ? -900 : vx[b] + vRoads[b - 1][1], x1 = vx[b + 1];
      for (var ly = y0 + 8; ly + 30 < y1 - 6; ly += 44) {
        for (var lx = x0 + 8; lx + 30 < x1 - 6; lx += 52) {
          var lw = 34 + rnd() * 12, lh = 26 + rnd() * 10;
          if (lx + lw > SITE.x - 4 && lx < SITE.x + SITE.w + 4 && ly + lh > SITE.y - 30 && ly < 720) continue;
          ctxLots += rp(Math.round(lx), Math.round(ly), Math.round(lw), Math.round(lh));
        }
      }
    }
  }
  path(ctxLots, 'sc-ctx', L.ctx);

  // River and the greenway along it
  path('M-900 668 C -400 650, 0 690, 400 672 S 900 660, 1300 676 S 1800 668, 2000 674 L 2000 704 C 1700 700, 1500 708, 1300 706 S 900 692, 400 704 S -400 684, -900 700 Z', 'sc-water', L.water);
  path('M-900 668 C -400 650, 0 690, 400 672 S 900 660, 1300 676 S 1800 668, 2000 674', 'sc-water-edge', L.water);

  // ---------- 01 Land ----------
  rect(SITE.x, SITE.y, SITE.w, SITE.h, 'sc-earth', L.earth);
  ['M0 220 C 200 200, 420 260, 640 230 S 900 200, 1000 230',
   'M0 300 C 240 280, 460 340, 700 300 S 920 290, 1000 310',
   'M0 400 C 180 380, 380 440, 620 410 S 880 380, 1000 400',
   'M0 500 C 220 480, 480 540, 720 500 S 920 490, 1000 510',
   'M0 590 C 260 570, 500 620, 760 590 S 940 580, 1000 600'].forEach(function (d, i) {
    anim(path(d, 'sc-contour', L.earth), 0.01 + i * 0.015, 0.1 + i * 0.015, 'draw', { out: [0.34, 0.42] });
  });
  // Existing scrub, cleared for construction (the park's mature trees are kept, below)
  for (var w = 0; w < 46; w++) {
    var wx = 20 + rnd() * 960, wy = 180 + rnd() * 440;
    if (wx > 534 && wx < 770 && wy > 374 && wy < 548) continue;
    anim(circle(wx, wy, 2.5 + rnd() * 4, 'sc-wild', L.earth), -0.01, 0, 'fade', { out: [0.22, 0.3] });
  }
  anim(path(rp(SITE.x, SITE.y, SITE.w, SITE.h), 'sc-outline', L.plan), 0.05, 0.15, 'draw', { out: [0.4, 0.48] });

  // ---------- Street grid and blocks ----------
  var cols = [[0, 226], [256, 500], [534, 770], [800, 1000]];
  var rows = [[166, 330], [374, 548], [572, 640]];
  var zones = [['RESIDENTIAL', 'MIXED-USE', 'OFFICE', 'TOWNHOMES'],
               ['MIXED-INCOME', 'MARKET HALL', 'PARK', 'RESIDENTIAL'],
               ['TOWNHOMES', 'GARDENS', 'TOWNHOMES', 'RESIDENTIAL']];
  var blocks = [];
  rows.forEach(function (r, ri) {
    cols.forEach(function (c, ci) {
      blocks.push({ x: c[0], y: r[0], w: c[1] - c[0], h: r[1] - r[0], row: ri, col: ci, o: (ri * 4 + ci) * 0.007, zone: zones[ri][ci] });
    });
  });

  // 02 Approvals: parcels and zoning
  blocks.forEach(function (bk) {
    var p = inset(bk, 4);
    anim(path(rp(p.x, p.y, p.w, p.h), 'sc-parcel', L.plan), 0.16 + bk.o, 0.24 + bk.o, 'fade', { out: [0.42, 0.5] });
    var t = node('text', { x: bk.x + bk.w / 2, y: bk.y + bk.h / 2 + 3, 'class': 'sc-zone' }, L.plan);
    t.textContent = bk.zone;
    anim(t, 0.2 + bk.o, 0.26 + bk.o, 'fade', { out: [0.4, 0.46] });
  });

  // 03 Capital & Structure: streets go in, then structural grids
  var siteRoads = g(L.roads);
  rect(226, 140, 30, 500, 'sc-road', siteRoads);
  rect(770, 140, 30, 500, 'sc-road', siteRoads);
  rect(0, 548, 1000, 24, 'sc-road', siteRoads);
  anim(siteRoads, 0.3, 0.38);
  var prom = g(L.pave);
  rect(500, 166, 34, 474, 'sc-paving', prom);
  rect(500, 330, 34, 44, 'sc-paving', prom);
  for (var py = 172; py < 640; py += 10) line(500, py, 534, py, 'sc-paving-line', prom);
  anim(prom, 0.36, 0.44);
  blocks.forEach(function (bk) { anim(rect(bk.x, bk.y, bk.w, bk.h, 'sc-walk', L.pave), 0.33 + bk.o * 0.5, 0.41 + bk.o * 0.5); });
  var marks = g(L.marks);
  line(241, 166, 241, 330, 'sc-lane', marks); line(241, 374, 241, 548, 'sc-lane', marks); line(241, 572, 241, 640, 'sc-lane', marks);
  line(785, 166, 785, 330, 'sc-lane', marks); line(785, 374, 785, 548, 'sc-lane', marks); line(785, 572, 785, 640, 'sc-lane', marks);
  line(0, 560, 226, 560, 'sc-lane', marks); line(256, 560, 500, 560, 'sc-lane', marks); line(534, 560, 770, 560, 'sc-lane', marks); line(800, 560, 1000, 560, 'sc-lane', marks);
  anim(marks, 0.42, 0.48);
  // Boulevard median, planted
  var median = g(L.marks);
  rect(-900, 349, 2900, 6, 'sc-lawn', median);
  anim(median, 0.44, 0.5);

  // Buildings are queued, then drawn back to front so taller southern buildings
  // overlap the ones behind them (a three-quarter "drone" projection).
  var FLOOR = 3.4, curFloors = 4, queue = [];
  function building(x, y, w, h, roof, o, fl) {
    queue.push({ x: x, y: y, w: w, h: h, roof: roof, o: o, fl: fl || curFloors });
    anim(path(rp(x, y, w, h), 'sc-outline', L.outline), 0.36 + o, 0.46 + o, 'draw', { out: [0.6 + o, 0.66 + o] });
    var cg = g(L.struct);
    for (var cx = x + 5; cx < x + w - 2; cx += 12) for (var cy = y + 5; cy < y + h - 2; cy += 12) circle(cx, cy, 0.9, 'sc-col', cg);
    anim(cg, 0.4 + o, 0.48 + o);
  }
  function drawBuildings() {
    queue.sort(function (a, b) { return (a.y + a.h) - (b.y + b.h); });
    queue.forEach(function (bd) {
      var x = bd.x, y = bd.y, w = bd.w, h = bd.h, o = bd.o, lift = bd.fl * FLOOR;
      var s = 0.55 + o, e = 0.7 + o;
      anim(rect(x, y, w, h, 'sc-shadow', L.shadow), s, e, 'shadow', { off: 3 + lift * 0.55 });
      var bg = g(L.bldg);
      // Facade: rises from the footprint's front edge, one floor at a time
      var fg = g(bg), fy = y + h - lift, win = '', lit = '';
      rect(x, fy, w, lift, 'sc-facade', fg);
      for (var f = 0; f < bd.fl; f++) {
        var wy = y + h - (f + 1) * FLOOR + 0.9;
        for (var wx = x + 2; wx + 2 < x + w - 1; wx += 4.5) {
          var cell = 'M' + wx.toFixed(1) + ' ' + wy.toFixed(1) + 'h2.4v1.7h-2.4z';
          if (f > 0 && rnd() < 0.3) lit += cell; else win += cell;
        }
      }
      path(win, 'sc-window', fg);
      anim(path(lit, 'sc-lit', fg), 0.86 + rnd() * 0.06, 0.97);
      anim(fg, s, e, 'rise');
      // Roof (with its solar, terraces or plant) lifts as the facade grows
      var rg = g(bg);
      rect(x, y, w, h, 'sc-roof-' + bd.roof, rg);
      var dg = g(rg);
      if (bd.roof === 'solar') {
        for (var sy = y + 5; sy + 5 < y + h - 4; sy += 8) rect(x + 5, sy, w - 10, 5, 'sc-solar', dg);
      } else if (bd.roof === 'office') {
        rect(x + 8, y + 8, 14, 10, 'sc-hvac', dg); rect(x + w - 24, y + 8, 14, 10, 'sc-hvac', dg);
        for (var oy = y + h * 0.45; oy + 5 < y + h - 6; oy += 8) rect(x + 6, oy, w - 12, 5, 'sc-solar', dg);
      } else if (bd.roof === 'green' && w > 30 && h > 30) {
        rect(x + 6, y + 6, Math.min(30, w - 12), Math.min(20, h - 12), 'sc-roof-light', dg);
        circle(x + w - 12, y + 12, 4, 'sc-tree2', dg);
      }
      rect(x, y, w, 1.2, 'sc-parapet-hi', rg);
      anim(dg, 0.64 + o, 0.72 + o);
      anim(rg, s, e, 'lift', { lift: lift });
    });
  }
  function tree(x, y, r, s, e, layer) {
    var t = g(layer || L.trees);
    circle(x + r * 0.45, y + r * 0.45, r, 'sc-tree-sh', t);
    circle(x, y, r, rnd() < 0.5 ? 'sc-tree' : 'sc-tree2', t);
    circle(x - r * 0.3, y - r * 0.3, r * 0.42, 'sc-tree-hi', t);
    anim(t, s, e, 'grow');
  }
  function lawn(x, y, w, h, s) { anim(rect(x, y, w, h, 'sc-lawn', L.roof), s, s + 0.06); }
  function awnings(x, y, w, s) { for (var ax = x + 4; ax + 10 < x + w; ax += 16) anim(rect(ax, y, 10, 3, 'sc-awning', L.detail), s, s + 0.04, 'grow'); }
  function umbrellas(x, y, w, h, s) {
    for (var ux = x + 8; ux < x + w - 6; ux += 14) for (var uy = y + 8; uy < y + h - 6; uy += 14) {
      if (rnd() < 0.55) anim(circle(ux + rnd() * 4, uy + rnd() * 4, 3.6, rnd() < 0.5 ? 'sc-umbrella' : 'sc-umbrella2', L.life), s + rnd() * 0.04, s + 0.06, 'grow');
    }
  }

  // 04 Execution: buildings by type
  var byType = {
    perimeter: function (bk) {
      var i = inset(bk, 9), t = 30;
      building(i.x, i.y, i.w, t, 'green', bk.o);
      building(i.x, i.y + i.h - t, i.w, t, 'stone', bk.o + 0.01);
      building(i.x, i.y + t + 6, t, i.h - 2 * t - 12, 'stone', bk.o + 0.02);
      building(i.x + i.w - t, i.y + t + 6, t, i.h - 2 * t - 12, 'green', bk.o + 0.02);
      lawn(i.x + t + 6, i.y + t + 6, i.w - 2 * t - 12, i.h - 2 * t - 12, 0.64);
      tree(i.x + i.w / 2 - 22, i.y + i.h / 2, 9, 0.8, 0.88); tree(i.x + i.w / 2 + 20, i.y + i.h / 2 - 8, 8, 0.82, 0.9);
    },
    mixed: function (bk) {
      var i = inset(bk, 9), half = (i.w - 14) / 2;
      building(i.x, i.y, half, i.h, 'solar', bk.o);
      building(i.x + half + 14, i.y, half, i.h, 'solar', bk.o + 0.015);
      awnings(i.x, i.y + i.h + 1, i.w, 0.8);
    },
    office: function (bk) {
      var i = inset(bk, 9), s = Math.min(i.h - 20, (i.w - 50) / 2);
      building(i.x, i.y + 10, s, s, 'office', bk.o, 12);
      building(i.x + i.w - s, i.y + 10, s, s, 'green', bk.o + 0.015);
      anim(rect(i.x + s + 6, i.y, i.w - 2 * s - 12, i.h, 'sc-paving', L.roof), 0.6, 0.66);
      tree(i.x + i.w / 2, i.y + 30, 8, 0.8, 0.88); tree(i.x + i.w / 2, i.y + i.h - 30, 8, 0.82, 0.9);
      umbrellas(i.x + s + 8, i.y + 50, i.w - 2 * s - 16, 50, 0.86);
    },
    townhomes: function (bk) {
      var i = inset(bk, 9), d = Math.min(30, i.h / 3);
      for (var x = i.x; x + 20 <= i.x + i.w; x += 24) {
        building(x, i.y, 20, d, rnd() < 0.5 ? 'stone' : 'light', bk.o + (x - i.x) / 4000);
        if (i.h > 70) building(x, i.y + i.h - d, 20, d, rnd() < 0.5 ? 'light' : 'green', bk.o + 0.01 + (x - i.x) / 4000);
      }
      if (i.h > 70) lawn(i.x, i.y + d + 4, i.w, i.h - 2 * d - 8, 0.66);
      else lawn(i.x, i.y + d + 3, i.w, i.h - d - 3, 0.66);
    },
    market: function (bk) {
      var i = inset(bk, 9), hh = i.h * 0.5;
      building(i.x, i.y, i.w, hh, 'light', bk.o);
      var sk = g(L.detail);
      for (var sx = i.x + 10; sx < i.x + i.w - 8; sx += 18) rect(sx, i.y + 6, 8, hh - 12, 'sc-solar', sk);
      anim(sk, 0.64, 0.7);
      anim(rect(i.x, i.y + hh + 6, i.w, i.h - hh - 6, 'sc-paving', L.roof), 0.6, 0.66);
      awnings(i.x, i.y + hh + 2, i.w, 0.8);
      umbrellas(i.x + 4, i.y + hh + 10, i.w - 60, i.h - hh - 16, 0.86);
      tree(i.x + i.w - 24, i.y + hh + 30, 10, 0.8, 0.88); tree(i.x + i.w - 40, i.y + i.h - 16, 8, 0.82, 0.9);
    },
    park: function (bk) {
      var i = inset(bk, 6);
      anim(rect(i.x, i.y, i.w, i.h, 'sc-lawn2', L.roof), 0.6, 0.68);
      var pg = g(L.detail), cx = i.x + i.w / 2, cy = i.y + i.h / 2;
      path('M' + i.x + ' ' + i.y + 'L' + (i.x + i.w) + ' ' + (i.y + i.h) + 'M' + (i.x + i.w) + ' ' + i.y + 'L' + i.x + ' ' + (i.y + i.h), 'sc-path', pg);
      circle(cx, cy, 34, 'sc-path', pg);
      circle(cx, cy, 14, 'sc-fountain', pg);
      rect(i.x + 12, i.y + i.h - 42, 46, 30, 'sc-play', pg);
      anim(pg, 0.66, 0.74);
    },
    garden: function (bk) {
      var i = inset(bk, 9);
      building(i.x, i.y, i.w, 32, 'green', bk.o);
      building(i.x, i.y + 32, 32, i.h - 32, 'stone', bk.o + 0.01);
      var gp = g(L.detail);
      for (var gx = i.x + 44; gx + 14 < i.x + i.w; gx += 18) for (var gy = i.y + 46; gy + 10 < i.y + i.h; gy += 14) rect(gx, gy, 14, 10, rnd() < 0.5 ? 'sc-plot' : 'sc-plot2', gp);
      anim(gp, 0.7, 0.78);
    },
    gardens: function (bk) {
      var i = inset(bk, 9), gp = g(L.detail);
      for (var gx = i.x; gx + 14 <= i.x + i.w; gx += 18) for (var gy = i.y; gy + 10 <= i.y + i.h; gy += 14) rect(gx, gy, 14, 10, rnd() < 0.5 ? 'sc-plot' : 'sc-plot2', gp);
      anim(gp, 0.7, 0.78);
    },
    small: function (bk) {
      var i = inset(bk, 9), half = (i.w - 12) / 2;
      building(i.x, i.y, half, i.h, 'green', bk.o);
      building(i.x + half + 12, i.y, half, i.h, 'solar', bk.o + 0.01);
    }
  };
  var plan = [['perimeter', 'mixed', 'office', 'townhomes'], ['perimeter', 'market', 'park', 'garden'], ['townhomes', 'gardens', 'townhomes', 'small']];
  var floors = { perimeter: 5, mixed: 7, office: 8, townhomes: 3, market: 2, park: 0, garden: 5, gardens: 0, small: 6 };
  blocks.forEach(function (bk) { var ty = plan[bk.row][bk.col]; curFloors = floors[ty]; byType[ty](bk); });
  drawBuildings();

  // Mature trees on the park parcel: there from the start, and kept
  [[575, 400, 13], [610, 420, 11], [700, 395, 14], [735, 430, 12], [580, 515, 12], [720, 510, 13], [650, 395, 10], [655, 525, 11]].forEach(function (t) { tree(t[0], t[1], t[2], -0.01, 0, L.trees); });

  // Greenway between the district and the river
  anim(rect(0, 640, 1000, 28, 'sc-lawn', L.pave), 0.62, 0.7);
  anim(path('M0 652 C 200 646, 380 662, 560 654 S 860 646, 1000 654', 'sc-path', L.detail), 0.7, 0.8, 'draw');

  // ---------- 05 Neighborhood ----------
  // Protected bike lanes on the boulevard and the west avenue
  var bike = g(L.marks);
  rect(0, 331, 1000, 6, 'sc-bike', bike); rect(0, 367, 1000, 6, 'sc-bike', bike);
  rect(227, 166, 6, 474, 'sc-bike', bike);
  line(0, 337.5, 1000, 337.5, 'sc-bike-line', bike); line(0, 366.5, 1000, 366.5, 'sc-bike-line', bike);
  anim(bike, 0.74, 0.8);
  // Crosswalks
  var zebra = g(L.marks);
  [[226, 30], [770, 30]].forEach(function (r) {
    for (var zx = r[0] + 2; zx < r[0] + r[1] - 2; zx += 5) { rect(zx, 319, 3, 9, 'sc-zebra', zebra); rect(zx, 376, 3, 9, 'sc-zebra', zebra); }
  });
  for (var zy = 333; zy < 372; zy += 5) { rect(498, zy, 3, 3, 'sc-zebra', zebra); rect(533, zy, 3, 3, 'sc-zebra', zebra); }
  anim(zebra, 0.76, 0.82);

  // Street trees
  for (var tx = 12; tx < 1000; tx += 28) {
    if ((tx > 220 && tx < 262) || (tx > 494 && tx < 540) || (tx > 764 && tx < 806)) continue;
    tree(tx, 352, 6.5, 0.76 + tx / 14000, 0.82 + tx / 14000);
  }
  for (var ty = 178; ty < 636; ty += 26) {
    if (ty > 322 && ty < 382) continue;
    tree(517, ty, 6.5, 0.77 + ty / 16000, 0.83 + ty / 16000);
  }
  for (var sx2 = 14; sx2 < 1000; sx2 += 36) {
    if ((sx2 > 220 && sx2 < 262) || (sx2 > 494 && sx2 < 540) || (sx2 > 764 && sx2 < 806)) continue;
    tree(sx2, 171, 5, 0.78 + sx2 / 15000, 0.84 + sx2 / 15000);
  }
  for (var gx2 = 20; gx2 < 1000; gx2 += 46) tree(gx2 + rnd() * 10, 644 + rnd() * 16, 7, 0.8 + gx2 / 12000, 0.86 + gx2 / 12000);

  // Transit stop on the boulevard by the promenade
  anim(rect(540, 322, 22, 6, 'sc-stop', L.detail), 0.8, 0.84, 'grow');

  // Life: people, cyclists, transit and a few cars
  function mover(x, y, w, h, cls, s, dx, dy) {
    var m = w ? rect(x, y, w, h, cls, L.life) : circle(x, y, h, cls, L.life);
    anim(m, s, s + 0.04, 'walk', { dx: dx, dy: dy });
  }
  for (var pi = 0; pi < 34; pi++) {
    var onProm = pi < 14;
    var px = onProm ? 503 + rnd() * 28 : 20 + rnd() * 960;
    var pyy = onProm ? 180 + rnd() * 450 : [168, 328, 376, 546, 574][pi % 5] + rnd() * 2;
    mover(px, pyy, 0, 1.6, 'sc-person', 0.84 + rnd() * 0.08, onProm ? 0 : (rnd() < 0.5 ? -1 : 1) * (20 + rnd() * 40), onProm ? (rnd() < 0.5 ? -1 : 1) * (20 + rnd() * 50) : 0);
  }
  [[20, 334, 640], [180, 334, 520], [980, 370, -620], [760, 370, -480]].forEach(function (c, i) { mover(c[0], c[1], 0, 2.2, 'sc-cyclist', 0.84 + i * 0.015, c[2], 0); });
  mover(230, 190, 0, 2.2, 'sc-cyclist', 0.86, 0, 420);
  mover(-60, 340, 34, 7, 'sc-tram', 0.84, 640, 0);
  [[880, 357, -300], [120, 341, 260], [783, 420, 0]].forEach(function (c, i) { mover(c[0], c[1], 11, 6, 'sc-car', 0.86 + i * 0.02, c[2], c[2] ? 0 : 120); });

  // Five-minute walk radius from the central plaza
  anim(circle(517, 352, 300, 'sc-walkring', L.labels), 0.88, 0.95, 'grow');

  // Callouts
  function callout(ax, ay, lx, ly, text, s) {
    var c = node('g', { 'class': 'sc-callout' }, L.labels);
    var w2 = text.length * 7.3 + 18;
    var right = lx < ax;
    line(ax, ay, right ? lx + w2 : lx, ly, 'sc-callout-line', c);
    circle(ax, ay, 2.6, 'sc-callout-dot', c);
    node('rect', { x: lx, y: ly - 10, width: w2, height: 20, rx: 3, 'class': 'sc-callout-bg' }, c);
    var t = node('text', { x: lx + 9, y: ly + 3.5, 'class': 'sc-callout-text' }, c);
    t.textContent = text;
    anim(c, s, s + 0.03);
  }
  callout(120, 334, 30, 300, 'PROTECTED BIKE LANES', 0.86);
  callout(330, 220, 300, 120, 'SOLAR + GREEN ROOFS', 0.875);
  callout(100, 470, 20, 520, 'MIXED-INCOME HOUSING', 0.89);
  callout(380, 470, 330, 600, 'GROUND-FLOOR RETAIL', 0.9);
  callout(551, 325, 570, 285, 'TRANSIT STOP', 0.91);
  callout(700, 400, 820, 420, 'PARK + MATURE TREES KEPT', 0.92);
  callout(900, 650, 820, 610, 'RIVERSIDE GREENWAY', 0.93);
  callout(517, 52, 560, 40, '5-MINUTE WALK', 0.95);
  callout(590, 200, 600, 118, 'CLASS-A OFFICE', 0.88);
  callout(880, 190, 850, 118, 'TOWNHOMES', 0.895);
  callout(330, 420, 300, 392, 'MARKET HALL', 0.905);
  callout(517, 470, 410, 520, 'PEDESTRIAN PROMENADE', 0.915);
  callout(380, 606, 120, 612, 'COMMUNITY GARDENS', 0.925);

  // ---------- Camera ----------
  // The frame size is measured once (and on resize), never during scrolling.
  var cam0 = [120, 150, 760, 520], cam1 = [-30, 20, 1060, 700], frameW = 1, frameH = 1, lastBox = '';
  function measure() { var r = svg.getBoundingClientRect(); frameW = r.width || 1; frameH = r.height || 1; lastBox = ''; }
  function camera(p) {
    var k = ease(clamp(p / 0.9));
    var vx2 = cam0[0] + (cam1[0] - cam0[0]) * k, vy2 = cam0[1] + (cam1[1] - cam0[1]) * k;
    var vw = cam0[2] + (cam1[2] - cam0[2]) * k, vh = cam0[3] + (cam1[3] - cam0[3]) * k;
    var aspect = frameW / frameH;
    // On portrait screens, fly in closer so the district fills the frame
    if (aspect < 1) { var z = 0.66; vx2 += vw * (1 - z) / 2; vy2 += vh * (1 - z) / 2; vw *= z; vh *= z; }
    if (aspect > vw / vh) { var nw = vh * aspect; vx2 -= (nw - vw) / 2; vw = nw; }
    else { var nh = vw / aspect; vy2 -= (nh - vh) / 2; vh = nh; }
    var box = vx2.toFixed(1) + ' ' + vy2.toFixed(1) + ' ' + vw.toFixed(1) + ' ' + vh.toFixed(1);
    if (box !== lastBox) { lastBox = box; svg.setAttribute('viewBox', box); }
  }

  // ---------- Drive it ----------
  var steps = section.querySelectorAll('.scene-steps li');
  var caption = section.querySelector('.scene-caption');
  var bounds = [0, 0.16, 0.32, 0.52, 0.74, 1.0001];
  var lastActive = -1, lastP = -1, fills = [];
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ease(k) { return k * k * (3 - 2 * k); }
  function r3(v) { return Math.round(v * 1000) / 1000; }
  // Only touch the DOM when a value actually changes; most elements are idle on any given frame.
  function put(it, o, tr, dash) {
    var st = it.n.style;
    if (o !== it._o) { it._o = o; st.opacity = o; }
    if (tr !== undefined && tr !== it._t) { it._t = tr; st.transform = tr; }
    if (dash !== undefined && dash !== it._d) { it._d = dash; st.strokeDashoffset = dash; }
  }

  function render(p) {
    p = r3(p);
    if (p === lastP) return;
    lastP = p;
    for (var i = 0; i < items.length; i++) {
      var it = items[i], k = r3(ease(clamp((p - it.s) / (it.e - it.s))));
      var op = it.out ? r3(1 - ease(clamp((p - it.out[0]) / (it.out[1] - it.out[0])))) : 1;
      if (it.t === 'draw') {
        put(it, k > 0 ? op : 0, undefined, (it.L * (1 - k)).toFixed(1));
      } else if (it.t === 'grow') {
        put(it, k > 0 ? op : 0, 'scale(' + k + ')');
      } else if (it.t === 'rise') {
        put(it, k > 0 ? 1 : 0, 'scaleY(' + k + ')');
      } else if (it.t === 'lift') {
        put(it, r3(ease(clamp((p - it.s) / ((it.e - it.s) * 0.4)))), 'translate(0px,' + (-it.lift * k).toFixed(1) + 'px)');
      } else if (it.t === 'shadow') {
        put(it, k > 0 ? 1 : 0, 'translate(' + (it.off * k).toFixed(1) + 'px,' + (it.off * k).toFixed(1) + 'px)');
      } else if (it.t === 'walk') {
        var m = clamp((p - it.s) / (1 - it.s));
        put(it, k, k > 0 ? 'translate(' + (it.dx * m).toFixed(1) + 'px,' + (it.dy * m).toFixed(1) + 'px)' : 'none');
      } else {
        put(it, r3(k * op));
      }
    }
    camera(p);
    section.classList.toggle('started', p > 0.015);
    var active = 0;
    for (i = 0; i < 5; i++) if (p >= bounds[i]) active = i;
    for (i = 0; i < steps.length; i++) {
      var f = clamp((p - bounds[i]) / (bounds[i + 1] - bounds[i])).toFixed(3);
      if (f !== fills[i]) { fills[i] = f; steps[i].style.setProperty('--fill', f); }
    }
    if (active !== lastActive) {
      lastActive = active;
      for (i = 0; i < steps.length; i++) {
        steps[i].classList.toggle('active', i === active);
        steps[i].classList.toggle('done', i < active);
      }
      var cp = caption && steps[active] && steps[active].querySelector('p');
      if (cp) caption.textContent = cp.textContent;
    }
  }

  measure();
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    section.classList.add('scene-static');
    render(1);
    window.addEventListener('resize', function () { measure(); camera(1); });
    return;
  }

  // Scroll position is read from window.scrollY against cached section metrics (no layout reads).
  var top = 0, span = 1, queued = false;
  function metrics() {
    top = section.getBoundingClientRect().top + window.scrollY;
    span = Math.max(1, section.offsetHeight - window.innerHeight);
  }
  function update() {
    queued = false;
    render(clamp((window.scrollY - top) / span));
  }
  function request() { if (!queued) { queued = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', function () { metrics(); measure(); lastP = -1; request(); });
  window.addEventListener('load', function () { metrics(); lastP = -1; request(); });
  metrics();
  update();
})();
