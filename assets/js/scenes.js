// Page scroll scenes for the inner pages (the home page uses scene.js).
// Each page has <section class="scene scene-page" data-page-scene="name">; the matching
// builder below draws its SVG and returns the steps' boundaries and camera moves.
// Every element has a start/end point on the 0-1 scroll progress of the pinned section.
(function () {
  var section = document.querySelector('[data-page-scene]');
  if (!section) return;
  var host = section.querySelector('[data-scene]');
  var NS = 'http://www.w3.org/2000/svg';
  var items = [], boards = [];
  var view = { x: 0, y: 0, w: 1000, h: 600, px: 1000 };

  var svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'scene-svg');
  svg.setAttribute('role', 'img');
  svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  host.appendChild(svg);

  function node(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    (parent || svg).appendChild(n);
    return n;
  }
  function g(p) { return node('g', {}, p); }
  function rect(x, y, w, h, cls, p, rx) {
    var a = { x: x, y: y, width: w, height: h, 'class': cls };
    if (rx) a.rx = rx;
    return node('rect', a, p);
  }
  function circle(x, y, r, cls, p) { return node('circle', { cx: x, cy: y, r: r, 'class': cls }, p); }
  function line(x1, y1, x2, y2, cls, p) { return node('line', { x1: x1, y1: y1, x2: x2, y2: y2, 'class': cls }, p); }
  function path(d, cls, p) { return node('path', { d: d, 'class': cls }, p); }
  function text(x, y, str, cls, p, size) {
    var t = node('text', { x: x, y: y, 'class': cls }, p);
    if (size) t.style.fontSize = size + 'px';
    t.textContent = str;
    return t;
  }
  function rp(x, y, w, h) { return 'M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'h' + w + 'v' + h + 'h' + (-w) + 'z'; }
  function dotGrid(p, x0, y0, w, h, step) {
    var d = '';
    for (var y = y0; y < y0 + h; y += step) for (var x = x0; x < x0 + w; x += step) d += 'M' + x + ' ' + y + 'h1.4v1.4h-1.4z';
    return path(d, 'ps-grid', p);
  }
  // A billboard keeps its contents at a constant on-screen size while the camera zooms.
  // Its contents are drawn in screen pixels around (0,0), anchored at a world point.
  function board(grp, x, y) { boards.push({ g: grp, x: x, y: y }); return grp; }
  var seed = 17;
  function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ease(k) { return k * k * (3 - 2 * k); }

  // type: fade (opacity; min = resting opacity), draw (stroke traces in), grow, rise (scales up from its base),
  // along (moves along a path), count (number counts up), fn (custom)
  function anim(n, s, e, type, extra) {
    var it = { n: n, s: s, e: e, t: type || 'fade' };
    if (extra) for (var k in extra) it[k] = extra[k];
    if (it.t === 'draw') {
      it.L = Math.ceil(n.getTotalLength()) + 2;
      n.style.strokeDasharray = it.L + ' ' + it.L;
    }
    if (it.t === 'grow' || it.t === 'rise') {
      n.style.transformBox = 'fill-box';
      n.style.transformOrigin = it.t === 'rise' ? '50% 100%' : (it.origin || '50% 50%');
    }
    if (it.t === 'along') it.L = it.path.getTotalLength();
    items.push(it);
    return n;
  }

  var A = {
    svg: svg, defs: node('defs', {}), node: node, g: g, rect: rect, circle: circle, line: line, path: path,
    text: text, rp: rp, dotGrid: dotGrid, board: board, anim: anim, rnd: rnd, clamp: clamp, ease: ease
  };
  rect(-4000, -4000, 10000, 10000, 'sc-base');

  // ---------------------------------------------------------------------------------
  var SCENES = {

    // THE FIRM: capital arrives, finds its site and becomes a neighborhood
    about: function () {
      var bg = g(), sea = g(), land = g(), city = g(), chart = g(), sky = g(), lab = g();
      dotGrid(bg, -900, -600, 2800, 1800, 30);
      for (var i = 0; i < 8; i++) {
        var d = 'M' + (10 + (i % 2) * 22) + ' ' + (150 + i * 48);
        for (var j = 0; j < 7; j++) d += ' q 15 -7 30 0 t 30 0';
        anim(path(d, 'ps-water-line', sea), i * 0.008, 0.08 + i * 0.008, 'draw');
      }
      var coast = 'M486 40 C 462 120, 506 190, 476 260 S 444 380, 474 450 S 506 530, 478 620';
      anim(path(coast + ' L 1900 620 L 1900 40 Z', 'ps-land', land), 0, 0.06);
      anim(path(coast, 'ps-gold-soft', land), 0.02, 0.1, 'draw');

      // 01 Reach
      var voyage = path('M70 470 C 150 230, 330 170, 478 262', 'ps-gold', sea);
      anim(voyage, 0.04, 0.18, 'draw');
      anim(circle(70, 470, 5, 'ps-fill-soft', sea), 0.02, 0.05, 'grow');
      var b1 = board(g(lab), 70, 470); text(-18, 30, 'INVESTORS & CLIENTS', 'ps-label', b1);
      anim(b1, 0.03, 0.07, 'fade', { out: [0.3, 0.36] });
      var trav = g(sea); circle(0, 0, 10, 'ps-halo', trav); circle(0, 0, 4, 'ps-fill-ivory', trav);
      anim(trav, 0.04, 0.18, 'along', { path: voyage, hideEnd: true });
      anim(circle(478, 262, 6, 'ps-fill-gold', land), 0.17, 0.2, 'grow');
      var b2 = board(g(lab), 478, 262); text(16, 24, 'UNITED STATES', 'ps-label', b2);
      anim(b2, 0.17, 0.21, 'fade', { out: [0.34, 0.4] });

      // 02 Groundwork: a site visit through the city
      var vx = [560, 640, 720, 800, 880, 960], hy = [140, 220, 300, 380, 460, 540];
      vx.forEach(function (x, i) { anim(line(x, 120, x, 560, 'ps-dim', city), 0.2 + i * 0.01, 0.28 + i * 0.01, 'draw'); });
      hy.forEach(function (y, i) { anim(line(530, y, 990, y, 'ps-dim', city), 0.21 + i * 0.01, 0.29 + i * 0.01, 'draw'); });
      var bd = '';
      for (var a = 0; a < vx.length - 1; a++) for (var b = 0; b < hy.length - 1; b++) {
        var x0 = vx[a] + 9, y0 = hy[b] + 9;
        bd += rp(x0, y0, 28, 30) + rp(x0 + 34, y0, 28, 22) + rp(x0, y0 + 36, 62, 26);
      }
      anim(path(bd, 'ps-block', city), 0.25, 0.31);
      var route = path('M560 540 L560 460 L720 460 L720 300 L880 300 L880 220 L960 220 L960 140', 'ps-gold', city);
      anim(route, 0.24, 0.38, 'draw');
      [[560, 460, 0.27], [720, 300, 0.31], [880, 220, 0.35], [960, 140, 0.38]].forEach(function (s) {
        anim(circle(s[0], s[1], 4, 'ps-fill-soft', city), s[2], s[2] + 0.02, 'grow');
      });
      var car = g(city); rect(-9, -5, 18, 10, 'ps-car', car, 2.5); rect(-2, -4, 6, 8, 'ps-car-glass', car, 1);
      anim(car, 0.24, 0.38, 'along', { path: route, rotate: true });
      anim(city, -1, 0, 'fade', { out: [0.42, 0.48], outTo: 0.16 });
      var b3 = board(g(lab), 560, 110); rect(-8, -22, 122, 30, 'ps-panel', b3, 3); text(6, -2, 'SITE BY SITE', 'ps-label-ivory', b3);
      anim(b3, 0.22, 0.26, 'fade', { out: [0.42, 0.47] });

      // 03 Capital: the capital markets
      anim(line(560, 520, 960, 520, 'ps-axis', chart), 0.4, 0.44, 'draw');
      anim(line(560, 140, 560, 520, 'ps-axis', chart), 0.4, 0.44, 'draw');
      var closes = [], v = 476;
      for (i = 0; i < 13; i++) {
        var x = 590 + i * 28, o = v;
        v = v - (12 + rnd() * 18) + (rnd() < 0.3 ? 22 : 0);
        var c = v, up = c < o, hi = Math.min(o, c) - 6 - rnd() * 10, lo = Math.max(o, c) + 6 + rnd() * 10;
        var cg = g(chart);
        line(x, hi, x, lo, up ? 'ps-wick-up' : 'ps-wick-dn', cg);
        rect(x - 6, Math.min(o, c), 12, Math.max(3, Math.abs(c - o)), up ? 'ps-candle-up' : 'ps-candle-dn', cg);
        anim(cg, 0.42 + i * 0.009, 0.46 + i * 0.009, 'grow', { out: [0.6, 0.66] });
        closes.push([x, c]);
      }
      var tr = 'M' + closes.map(function (p) { return p[0] + ' ' + p[1].toFixed(1); }).join(' L');
      anim(path(tr, 'ps-gold-thick', chart), 0.46, 0.57, 'draw');
      var b4 = board(g(lab), 560, 128); text(14, 0, 'CAPITAL MARKETS', 'ps-label', b4);
      anim(b4, 0.42, 0.46, 'fade', { out: [0.6, 0.64] });

      // 04 Building: the chart becomes a skyline
      closes.forEach(function (p, i) {
        var top = p[1] - 4, bgp = g(sky), wd = '';
        rect(p[0] - 11, top, 22, 520 - top, 'ps-bldg', bgp);
        for (var wy = top + 7; wy < 512; wy += 9) for (var wx = p[0] - 7; wx < p[0] + 7; wx += 6) if (rnd() < 0.5) wd += rp(wx, wy, 3, 4);
        path(wd, 'ps-win', bgp);
        anim(bgp, 0.6 + i * 0.01, 0.68 + i * 0.01, 'rise');
      });
      var b5 = board(g(lab), 560, 128); text(14, 0, 'VITAL CAPITAL MARKETS', 'ps-label', b5);
      anim(b5, 0.64, 0.68);

      // 05 Community
      var b6 = board(g(lab), 60, 96);
      text(0, 0, 'From capital to community', 'ps-title', b6, 32);
      text(2, 30, 'REACH · GROUNDWORK · CAPITAL · BUILDING', 'ps-label', b6);
      anim(b6, 0.82, 0.88);

      return {
        bounds: [0, 0.2, 0.4, 0.6, 0.8],
        cams: [[0, [0, 130, 560, 400]], [0.19, [0, 130, 560, 400]], [0.25, [440, 80, 580, 480]], [0.78, [460, 70, 560, 480]], [0.9, [0, 40, 1000, 560]], [1, [0, 40, 1000, 560]]]
      };
    },

    // SERVICES: one firm, every stage of the real estate lifecycle
    services: function () {
      var cx = 500, cy = 310, R = 200, i;
      function pol(r, a) { var t = (a - 90) * Math.PI / 180; return [cx + r * Math.cos(t), cy + r * Math.sin(t)]; }
      function arc(r, a0, a1) {
        var p0 = pol(r, a0), p1 = pol(r, a1);
        return 'M' + p0[0].toFixed(1) + ' ' + p0[1].toFixed(1) + ' A ' + r + ' ' + r + ' 0 ' + (a1 - a0 > 180 ? 1 : 0) + ' 1 ' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1);
      }
      var bg = g(), ring = g(), mid = g(), lab = g();
      dotGrid(bg, -900, -600, 2800, 1800, 30);
      var ticks = g(ring);
      for (i = 0; i < 72; i++) {
        var t0 = pol(R + 24, i * 5), t1 = pol(R + (i % 6 ? 29 : 36), i * 5);
        line(t0[0], t0[1], t1[0], t1[1], 'ps-tick', ticks);
      }
      anim(ticks, 0, 0.06, 'fn', { fn: function (k, p) { ticks.setAttribute('transform', 'rotate(' + (p * 60).toFixed(2) + ' ' + cx + ' ' + cy + ')'); ticks.style.opacity = k; } });

      // Same order and numbers as the sections below the animation
      var segs = [['Zoning & Advisory', 'ENTITLEMENTS'], ['Debt & Equity', 'CAPITAL MARKETS'], ['Capital Advisory', 'CROSS-BORDER'], ['Ground-Up Development', 'DEVELOPMENT'],
                  ['Buying & Selling', 'TRANSACTIONS'], ['Syndication', 'INVESTMENT'], ['Leasing & Sales', 'OPERATIONS'], ['Partnerships', 'PUBLIC & PRIVATE']];
      var times = [[0.04, 0.17], [0.21, 0.3], [0.31, 0.4], [0.43, 0.56], [0.59, 0.68], [0.69, 0.78], [0.81, 0.89], [0.9, 0.985]];
      segs.forEach(function (sg, i) {
        var a0 = i * 45 + 2, a1 = (i + 1) * 45 - 2, am = (a0 + a1) / 2;
        anim(path(arc(R, a0, a1), 'ps-ring-bg', ring), 0, 0.05);
        anim(path(arc(R, a0, a1), 'ps-ring-on', ring), times[i][0], times[i][1], 'draw');
        var lp = pol(R + 56, am), sx = Math.sin(am * Math.PI / 180), cyv = -Math.cos(am * Math.PI / 180);
        var anchor = sx > 0.3 ? 'start' : (sx < -0.3 ? 'end' : 'middle');
        var lg = board(g(lab), lp[0], lp[1]);
        var dy = cyv > 0.3 ? 18 : (cyv < -0.3 ? -14 : 2);
        var l1 = text(0, dy - 14, '0' + (i + 1) + ' · ' + sg[1], 'ps-label', lg); l1.style.textAnchor = anchor;
        var l2 = text(0, dy + 8, sg[0], 'ps-ring-label', lg); l2.style.textAnchor = anchor;
        lg.setAttribute('class', 'sc-callout');
        anim(lg, times[i][0], times[i][0] + 0.04, 'fade', { min: 0.25 });
      });

      // A building rises one floor per service
      var fw = 96, fh = 13, base = cy + 58;
      anim(line(cx - 72, base, cx + 72, base, 'ps-gold-soft', mid), 0.02, 0.06, 'draw');
      for (i = 0; i < 8; i++) {
        var fg = g(mid), y = base - (i + 1) * fh, wd = '';
        rect(cx - fw / 2, y + 1, fw, fh - 2, 'ps-floor', fg);
        for (var wx = cx - fw / 2 + 6; wx < cx + fw / 2 - 6; wx += 9) wd += rp(wx, y + 4, 5, 5);
        path(wd, 'ps-win', fg);
        anim(fg, times[i][1] - 0.03, times[i][1], 'rise');
      }
      anim(path('M' + (cx - fw / 2) + ' ' + (base - 104) + ' L ' + cx + ' ' + (base - 126) + ' L ' + (cx + fw / 2) + ' ' + (base - 104), 'ps-gold', mid), 0.97, 1, 'draw');
      var cl = board(g(mid), cx, base + 30); var ct = text(0, 0, 'ONE FIRM · EVERY STAGE', 'ps-label', cl); ct.style.textAnchor = 'middle';
      anim(cl, 0.02, 0.08);
      var orb = circle(cx, cy - R, 5, 'ps-fill-ivory', ring);
      anim(orb, 0, 0.02, 'fn', { fn: function (k, p) { var q = pol(R, 360 * Math.min(p, 0.999)); orb.setAttribute('cx', q[0].toFixed(1)); orb.setAttribute('cy', q[1].toFixed(1)); orb.style.opacity = k; } });

      return { bounds: [0, 0.2, 0.42, 0.58, 0.8], cams: [[0, [190, 0, 620, 610]], [0.6, [90, 0, 820, 615]], [1, [60, 0, 880, 620]]] };
    },

    // PORTFOLIO: from New Jersey to Texas, with investors from home and abroad
    portfolio: function () {
      function pj(lon, lat) { return [(lon + 125) * 16 + 20, (50 - lat) * 20 + 40]; }
      var US = [[-124.7, 48.4], [-124.0, 46.3], [-124.2, 43.0], [-124.4, 40.4], [-123.0, 38.0], [-120.6, 34.6], [-117.1, 32.5], [-114.7, 32.7], [-111.0, 31.3], [-108.2, 31.3],
        [-106.5, 31.8], [-104.5, 29.6], [-103.0, 29.0], [-101.4, 29.8], [-99.5, 27.5], [-97.4, 25.9], [-97.4, 27.8], [-96.0, 28.6], [-94.0, 29.6], [-91.0, 29.2], [-89.4, 29.0],
        [-89.6, 30.2], [-88.0, 30.4], [-86.0, 30.4], [-84.0, 30.0], [-82.6, 27.9], [-81.8, 26.0], [-80.4, 25.2], [-80.1, 26.8], [-80.6, 28.6], [-81.4, 30.7], [-80.9, 32.0],
        [-79.0, 33.5], [-77.0, 34.6], [-75.6, 35.3], [-76.0, 37.0], [-75.2, 38.5], [-74.0, 40.4], [-73.0, 40.9], [-71.0, 41.4], [-70.0, 41.8], [-70.6, 42.6], [-70.2, 43.7],
        [-68.0, 44.4], [-67.0, 44.9], [-67.8, 47.1], [-69.2, 47.4], [-71.0, 45.0], [-75.0, 45.0], [-76.8, 43.6], [-79.2, 43.4], [-79.0, 42.8], [-83.0, 42.0], [-82.4, 43.0],
        [-82.5, 45.3], [-84.6, 46.5], [-88.4, 48.3], [-89.6, 48.0], [-95.2, 49.0], [-123.0, 49.0]];
      var poly = US.map(function (c) { return pj(c[0], c[1]); });
      function inside(x, y) {
        var c = false;
        for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
          var xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
          if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) c = !c;
        }
        return c;
      }
      var bg = g(), map = g(), arcs = g(), pins = g(), lab = g();
      dotGrid(bg, -900, -600, 2900, 1800, 30);
      var JC = pj(-74.05, 40.72), WACO = pj(-97.15, 31.55), ABROAD = [1100, 250], WEST = pj(-118.2, 34.05);

      // 01 National footprint: the map reveals outward from Jersey City
      var clip = node('clipPath', { id: 'pfReveal' }, A.defs);
      var cc = node('circle', { cx: JC[0], cy: JC[1], r: 0 }, clip);
      map.setAttribute('clip-path', 'url(#pfReveal)');
      var d = '', row = 0;
      for (var y = 46; y < 580; y += 11, row++) {
        for (var x = 20 + (row % 2) * 5.5; x < 1000; x += 11) {
          if (inside(x, y)) d += 'M' + (x - 1.9).toFixed(1) + ' ' + y + 'a1.9 1.9 0 1 0 3.8 0a1.9 1.9 0 1 0 -3.8 0';
        }
      }
      path(d, 'ps-dot-land', map);
      anim(cc, 0.01, 0.17, 'fn', { fn: function (k) { cc.setAttribute('r', (k * 1200).toFixed(1)); } });

      function pin(pt, s, big) {
        var pg = board(g(pins), pt[0], pt[1]);
        var halo = circle(0, 0, big ? 22 : 14, 'ps-halo', pg);
        circle(0, 0, big ? 7 : 5, 'ps-fill-gold', pg);
        anim(pg, s, s + 0.03);
        anim(halo, s, s + 0.03, 'fn', { fn: function (k, p) { halo.setAttribute('r', ((big ? 18 : 11) + Math.sin(p * 90) * 4).toFixed(1)); } });
      }
      pin(JC, 0.12); pin(WACO, 0.15);
      var nl = board(g(lab), JC[0], JC[1]); text(-14, -20, 'NEW JERSEY', 'ps-label', nl).style.textAnchor = 'end';
      anim(nl, 0.12, 0.16, 'fade', { out: [0.2, 0.24] });
      var tl = board(g(lab), WACO[0], WACO[1]); text(-14, -18, 'TEXAS', 'ps-label', tl).style.textAnchor = 'end';
      anim(tl, 0.15, 0.19, 'fade', { out: [0.2, 0.24] });

      // 02 New Jersey: the metro portfolio
      var nj = board(g(lab), JC[0], JC[1]);
      rect(24, -92, 270, 196, 'ps-panel', nj, 4);
      text(42, -64, 'NEW JERSEY · NEW YORK METRO', 'ps-label', nj);
      [['Golden 100 · value', 185, 0], ['Veridian JC · exit', 9.5, 1], ['Short Hills · net', 5.5, 1], ['Union County · sale', 1.2, 1], ['288 Grand St', 'Green mixed-use']].forEach(function (r, i) {
        var ry = -34 + i * 30, rg = g(nj);
        line(42, ry + 10, 276, ry + 10, 'ps-rule', rg);
        text(42, ry, r[0], 'ps-row', rg);
        var v = text(276, ry, typeof r[1] === 'number' ? '' : r[1], 'ps-row-val', rg);
        v.style.textAnchor = 'end';
        anim(rg, 0.26 + i * 0.03, 0.29 + i * 0.03);
        if (typeof r[1] === 'number') anim(v, 0.26 + i * 0.03, 0.31 + i * 0.03, 'count', { to: r[1], dec: r[2], pre: '$', suf: 'MM' });
      });
      anim(nj, 0.23, 0.27, 'fade', { out: [0.43, 0.47] });

      // 03 Texas: the $1B initiative
      var toWaco = path('M' + JC[0] + ' ' + JC[1] + ' Q 640 140 ' + WACO[0].toFixed(1) + ' ' + WACO[1].toFixed(1), 'ps-gold', arcs);
      anim(toWaco, 0.46, 0.56, 'draw');
      var dot = g(arcs); circle(0, 0, 3, 'ps-fill-ivory', dot);
      anim(dot, 0.46, 0.56, 'along', { path: toWaco, hideEnd: true });
      var wx2 = board(g(lab), WACO[0], WACO[1]);
      rect(26, -86, 262, 150, 'ps-panel', wx2, 4);
      text(44, -58, 'WACO, TEXAS', 'ps-label', wx2);
      var big = text(44, -12, '', 'ps-big', wx2, 44);
      text(44, 14, 'Sports-anchored mixed-use initiative', 'ps-row', wx2);
      text(44, 40, 'MIDDLE EAST CAPITAL ADVISOR', 'ps-label', wx2);
      anim(wx2, 0.53, 0.57, 'fade', { out: [0.7, 0.74] });
      anim(big, 0.54, 0.6, 'count', { to: 1, dec: 0, pre: '$', suf: 'B' });

      // 04 Investors, domestic and international
      anim(path('M' + ABROAD[0] + ' ' + ABROAD[1] + ' Q 820 110 ' + WACO[0].toFixed(1) + ' ' + WACO[1].toFixed(1), 'ps-gold-soft', arcs), 0.66, 0.77, 'draw');
      anim(path('M' + ABROAD[0] + ' ' + ABROAD[1] + ' Q 980 190 ' + JC[0].toFixed(1) + ' ' + JC[1].toFixed(1), 'ps-gold-soft', arcs), 0.68, 0.75, 'draw');
      anim(path('M' + WEST[0].toFixed(1) + ' ' + WEST[1].toFixed(1) + ' Q ' + ((WEST[0] + WACO[0]) / 2).toFixed(1) + ' ' + (WACO[1] - 90).toFixed(1) + ' ' + WACO[0].toFixed(1) + ' ' + WACO[1].toFixed(1), 'ps-gold-soft', arcs), 0.66, 0.76, 'draw');
      anim(circle(WEST[0], WEST[1], 5, 'ps-fill-gold', arcs), 0.66, 0.69, 'grow');
      var gl = board(g(lab), ABROAD[0], ABROAD[1]);
      rect(-196, -50, 188, 32, 'ps-panel', gl, 3); text(-182, -29, 'INVESTORS & CLIENTS', 'ps-label-ivory', gl);
      anim(gl, 0.66, 0.7);
      anim(circle(ABROAD[0], ABROAD[1], 5, 'ps-fill-gold', arcs), 0.66, 0.69, 'grow');

      // 05 Portfolio value
      var st = board(g(lab), 40, 470);
      rect(0, 0, 300, 112, 'ps-panel', st, 4);
      var agg = text(20, 54, '', 'ps-big', st, 42);
      text(20, 80, 'AGGREGATE PROJECT VALUE', 'ps-label', st);
      text(20, 100, 'Six signature projects in NJ and TX', 'ps-small', st);
      anim(st, 0.84, 0.88);
      anim(agg, 0.84, 0.94, 'count', { to: 1.2, dec: 1, pre: '$', suf: 'B+' });

      return {
        bounds: [0, 0.2, 0.45, 0.65, 0.82],
        cams: [[0, [0, 30, 1000, 560]], [0.2, [0, 30, 1000, 560]], [0.27, [730, 150, 240, 150]], [0.44, [730, 150, 240, 150]], [0.53, [340, 260, 420, 270]],
               [0.64, [340, 260, 420, 270]], [0.74, [0, 20, 1120, 580]], [1, [0, 20, 1120, 580]]]
      };
    },

    // OUR TEAM: VCM at the center, directing a network that grows outward
    team: function () {
      var cx = 500, cy = 300, bg = g(), rings = g(), links = g(), nodes = g(), pulses = g(), lab = g();
      dotGrid(bg, -900, -700, 2800, 2000, 30);
      [150, 250, 340].forEach(function (r, i) { anim(circle(cx, cy, r, 'ps-ring-dash', rings), 0.04 + i * 0.02, 0.12 + i * 0.02); });
      anim(circle(cx, cy, 48, 'ps-node-core', nodes), 0.01, 0.07, 'grow');
      anim(circle(cx, cy, 56, 'ps-gold-soft', nodes), 0.03, 0.1, 'draw');
      anim(text(cx, cy + 10, 'VCM', 'ps-mono', nodes), 0.04, 0.09);
      var fl = board(g(lab), cx, cy + 56); text(0, 24, 'STRATEGY · CAPITAL · MANAGEMENT', 'ps-label', fl).style.textAnchor = 'middle';
      anim(fl, 0.05, 0.1, 'fade', { out: [0.17, 0.21] });
      var spokes = [];
      function nodeAt(r, ang, label, s, gold) {
        var t = (ang - 90) * Math.PI / 180, x = cx + r * Math.cos(t), y = cy + r * Math.sin(t);
        anim(line(cx + 58 * Math.cos(t), cy + 58 * Math.sin(t), x, y, 'ps-link', links), s, s + 0.06, 'draw');
        anim(circle(x, y, gold ? 9 : 7, gold ? 'ps-node-gold' : 'ps-node', nodes), s + 0.04, s + 0.07, 'grow');
        var lg = board(g(lab), x, y);
        text(0, y < cy - 20 ? -18 : 26, label, 'ps-node-text', lg);
        anim(lg, s + 0.05, s + 0.08);
        spokes.push([x, y]);
        return [x, y];
      }
      var pro = [['ARCHITECTS', 315], ['LAND USE ATTORNEYS', 45], ['ENGINEERS', 135], ['ACCOUNTANTS', 225]];
      pro.forEach(function (n, i) { nodeAt(150, n[1], n[0], 0.2 + i * 0.03); });
      var cap = [['LENDERS', 290], ['FAMILY OFFICES', 326], ['PROPERTIZE VENTURES', 0, true], ['INSTITUTIONS', 34], ['INVESTORS', 70]];
      var cp = cap.map(function (n, i) { return nodeAt(250, n[1], n[0], 0.4 + i * 0.03, n[2]); });
      for (var i = 0; i < cp.length - 1; i++) anim(line(cp[i][0], cp[i][1], cp[i + 1][0], cp[i + 1][1], 'ps-link-dim', links), 0.54, 0.6, 'draw');
      var del = [['CONTRACTORS', 104], ['ZONING & PERMITTING', 140], ['MEDIA', 180], ['BROKERS', 220], ['MANAGEMENT', 256]];
      var dp = del.map(function (n, i) { return nodeAt(250, n[1], n[0], 0.6 + i * 0.03); });
      for (i = 0; i < dp.length - 1; i++) anim(line(dp[i][0], dp[i][1], dp[i + 1][0], dp[i + 1][1], 'ps-link-dim', links), 0.74, 0.79, 'draw');
      for (i = 0; i < 72; i++) {
        var a = i * 5 * Math.PI / 180;
        anim(circle(cx + 340 * Math.cos(a), cy + 340 * Math.sin(a), 2.6, 'ps-fill-ivory', rings), 0.8 + (i % 18) * 0.006, 0.84 + (i % 18) * 0.006, 'grow');
      }
      var cl = board(g(lab), cx, cy - 340); text(0, -16, 'TENANTS · RESIDENTS · COMMUNITIES', 'ps-label', cl).style.textAnchor = 'middle';
      anim(cl, 0.84, 0.88);
      // Pulses travel out along the relationships once the network is complete
      spokes.forEach(function (sp, i) {
        var pd = circle(cx, cy, 3, 'ps-fill-soft', pulses), off = i / spokes.length;
        anim(pd, 0.82, 0.85, 'fn', { fn: function (k, p) {
          var f = 0.24 + 0.76 * (((p - 0.82) * 6 + off) % 1);
          pd.setAttribute('cx', (cx + (sp[0] - cx) * f).toFixed(1));
          pd.setAttribute('cy', (cy + (sp[1] - cy) * f).toFixed(1));
          pd.style.opacity = p < 0.82 ? 0 : k;
        } });
      });
      return {
        bounds: [0, 0.2, 0.4, 0.6, 0.8],
        cams: [[0, [340, 190, 320, 220]], [0.2, [300, 150, 400, 300]], [0.4, [180, 20, 640, 520]], [0.8, [100, -100, 800, 780]], [1, [100, -100, 800, 780]]]
      };
    },

    // CAPITAL PARTNERS: an illustrative capital stack, value creation and distributions
    investors: function () {
      var bg = g(), stack = g(), chart = g(), lab = g(), X = 150, W = 260, B = 520, y = B, i;
      dotGrid(bg, -900, -600, 2800, 1800, 30);
      var cap = board(g(lab), X, 64); text(0, 0, 'CAPITAL STACK · ILLUSTRATIVE', 'ps-label', cap);
      anim(cap, 0.02, 0.06);
      anim(line(X - 30, B, X + W + 30, B, 'ps-gold-soft', stack), 0, 0.04, 'draw');
      var layers = [['SENIOR DEBT', '60%', 240, 'ps-l1', [0.04, 0.14]], ['MEZZANINE DEBT', '10%', 40, 'ps-l2', [0.2, 0.25]], ['PREFERRED EQUITY', '10%', 40, 'ps-l3', [0.27, 0.32]],
                    ['LP EQUITY', '15%', 60, 'ps-l4', [0.38, 0.44]], ['SPONSOR CO-INVESTMENT', '5%', 20, 'ps-l5', [0.46, 0.5]]];
      layers.forEach(function (l, li) {
        y -= l[2];
        var lg = g(stack);
        rect(X, y + 1, W, l[2] - 2, l[3], lg, 2);
        if (li === 0) {
          var wd = '';
          for (var wy = y + 12; wy < B - 10; wy += 16) for (var wx = X + 14; wx < X + W - 14; wx += 18) wd += rp(wx, wy, 8, 8);
          path(wd, 'ps-win-off', lg);
        }
        anim(lg, l[4][0], l[4][1], 'rise');
        var bb = board(g(lab), X + W, y + l[2] / 2);
        line(8, 0, 36, 0, 'ps-gold-soft', bb);
        text(44, 4, l[0], li === 4 ? 'ps-label' : 'ps-label-ivory', bb);
        text(44, 22, l[1] + ' OF CAPITAL' + (li === 4 ? ' · ALIGNMENT' : ''), 'ps-small', bb);
        anim(bb, l[4][0] + 0.02, l[4][1] + 0.03);
      });
      anim(path('M' + X + ' ' + (y - 2) + ' L ' + (X + W / 2) + ' ' + (y - 36) + ' L ' + (X + W) + ' ' + (y - 2), 'ps-gold', stack), 0.5, 0.54, 'draw');

      // Value creation over time
      anim(line(560, B, 950, B, 'ps-axis', chart), 0.54, 0.58, 'draw');
      anim(line(560, 140, 560, B, 'ps-axis', chart), 0.54, 0.58, 'draw');
      var ax1 = board(g(lab), 950, B); text(-40, 24, 'TIME', 'ps-small', ax1); anim(ax1, 0.56, 0.6);
      var ax2 = board(g(lab), 560, 140); text(10, 0, 'VALUE', 'ps-small', ax2); anim(ax2, 0.56, 0.6);
      var curve = 'M560 440 C 620 480, 690 492, 730 450 S 830 250, 945 170';
      anim(path(curve + ' L 945 ' + B + ' L 560 ' + B + ' Z', 'ps-area', chart), 0.64, 0.74);
      anim(path(curve, 'ps-gold-thick', chart), 0.56, 0.72, 'draw');
      [[650, 476, 'DEVELOPMENT', 0.58], [775, 372, 'LEASE-UP', 0.64], [905, 196, 'STABILIZATION', 0.7]].forEach(function (m) {
        anim(circle(m[0], m[1], 4, 'ps-fill-gold', chart), m[3], m[3] + 0.03, 'grow');
        var mb = board(g(lab), m[0], m[1]); text(10, -12, m[2], 'ps-label', mb); anim(mb, m[3], m[3] + 0.04);
      });

      // Distributions and the waterfall
      for (i = 0; i < 9; i++) anim(rect(720 + i * 24, B - (14 + i * 6), 14, 14 + i * 6, 'ps-bar', chart), 0.78 + i * 0.012, 0.81 + i * 0.012, 'rise');
      var wf = board(g(lab), 640, 136);
      rect(0, 0, 236, 112, 'ps-panel', wf, 4);
      text(16, 26, 'DISTRIBUTION WATERFALL', 'ps-label', wf);
      ['1 · Return of capital', '2 · Preferred return', '3 · Profit share'].forEach(function (t, i) {
        anim(text(16, 54 + i * 22, t, 'ps-row', wf), 0.82 + i * 0.04, 0.86 + i * 0.04);
      });
      anim(wf, 0.8, 0.83);
      var dis = board(g(lab), 560, 560); text(0, 0, 'ILLUSTRATIVE ONLY · NOT AN OFFER TO SELL SECURITIES', 'ps-small', dis);
      anim(dis, 0.56, 0.6);

      return {
        bounds: [0, 0.18, 0.36, 0.54, 0.76],
        cams: [[0, [90, 40, 440, 520]], [0.5, [90, 40, 440, 520]], [0.6, [60, 30, 940, 570]], [1, [60, 30, 940, 570]]],
        // Phones: follow the stack, then the returns chart
        portraitCams: [[0, [120, 40, 500, 520]], [0.52, [120, 40, 500, 520]], [0.6, [545, 110, 430, 470]], [1, [545, 110, 430, 470]]]
      };
    },

    // NEWS: a rising line with milestones, followed by the camera
    news: function () {
      var bg = g(), ch = g(), marks = g(), lab = g(), X0 = 60, X1 = 2240, B = 480;
      dotGrid(bg, -900, -600, 4000, 1800, 30);
      function trend(x) { return 450 - (x - X0) / (X1 - X0) * 290; }
      function yAt(x) { return trend(x) + Math.sin(x / 37) * 8 + Math.sin(x / 91) * 13; }
      var d = 'M' + X0 + ' ' + yAt(X0).toFixed(1);
      for (var x = X0 + 10; x <= X1; x += 10) d += ' L' + x + ' ' + yAt(x).toFixed(1);
      anim(line(X0, B, X1 + 200, B, 'ps-axis', ch), 0, 0.03, 'draw');
      var clip = node('clipPath', { id: 'nwArea' }, A.defs);
      var cr = node('rect', { x: X0, y: -400, width: 0, height: 1400 }, clip);
      var area = path(d + ' L ' + X1 + ' ' + B + ' L ' + X0 + ' ' + B + ' Z', 'ps-area', ch);
      area.setAttribute('clip-path', 'url(#nwArea)');
      var ln = path(d, 'ps-gold-thick', ch);
      anim(ln, 0.02, 0.96, 'draw');
      anim(cr, 0.02, 0.96, 'fn', { fn: function (k) { cr.setAttribute('width', ((X1 - X0) * k).toFixed(1)); } });
      var head = g(ch); circle(0, 0, 9, 'ps-halo', head); circle(0, 0, 4, 'ps-fill-ivory', head);
      anim(head, 0.02, 0.96, 'along', { path: ln });
      var ms = [['Luxury Residence', 'UNION COUNTY · $1.2MM'], ['Ultra-Luxury Residence', 'SHORT HILLS · $5.5MM NET'], ['Veridian JC', 'QOZ · $9.5MM EXIT'],
                ['Green Serenity Living', '288 GRAND ST · GREEN'], ['Workforce Housing', 'FOR LOCAL HEROES'], ['Golden 100', 'JERSEY CITY · $185MM'],
                ['Middle East Advisor', 'PROPERTIZE VENTURES'], ['Sports-Anchored District', 'WACO, TX · $1B']];
      ms.forEach(function (m, i) {
        var mx = 300 + i * 270, my = yAt(mx), s = 0.02 + 0.94 * (mx - X0) / (X1 - X0);
        anim(line(mx, my, mx, my - 110, 'ps-gold-soft', marks), s, s + 0.03, 'draw');
        anim(circle(mx, my, 5, 'ps-fill-gold', marks), s, s + 0.02, 'grow');
        var cb = board(g(lab), mx, my - 110);
        rect(-125, -74, 250, 66, 'ps-panel', cb, 4);
        text(-109, -46, m[0], 'ps-card-title', cb);
        text(-109, -22, m[1], 'ps-label', cb);
        anim(cb, s + 0.01, s + 0.04);
      });
      return {
        bounds: [0, 0.2, 0.4, 0.6, 0.8],
        camFn: function (p) {
          var hx = X0 + (X1 - X0) * clamp((p - 0.02) / 0.94);
          var x = Math.max(X0 - 120, Math.min(hx - 0.62 * 760, X1 + 140 - 760));
          var yc = trend(Math.max(X0, Math.min(X1, x + 0.62 * 760)));
          return [x, yc - 300, 760, 470];
        }
      };
    },

    // PRIVATE INQUIRIES: a letter written, sealed, sent, read and answered
    contact: function () {
      var bg = g(), route = g(), office = g(), letter = g(), env = g(), back = g(), lab = g(), i;
      dotGrid(bg, -900, -600, 2800, 1800, 30);
      var paper = g(letter);
      rect(368, 88, 280, 360, 'ps-paper-shadow', paper, 3);
      rect(360, 80, 280, 360, 'ps-paper', paper, 3);
      anim(text(392, 130, 'Dear VCM,', 'ps-letter', paper), 0.05, 0.09);
      for (i = 0; i < 9; i++) {
        var ly = 164 + i * 26, len = i === 8 ? 90 : 150 + rnd() * 90;
        anim(line(392, ly, 392 + len, ly, 'ps-paper-line', paper), 0.08 + i * 0.014, 0.1 + i * 0.014, 'draw');
      }
      anim(path('M394 418 c 10 -14, 18 6, 28 -6 s 16 -10, 24 2 s 14 4, 26 -8', 'ps-paper-line', paper), 0.21, 0.25, 'draw');
      anim(paper, 0, 0.04, 'fn', { fn: function (k, p) {
        var f = ease(clamp((p - 0.27) / 0.07));
        paper.setAttribute('transform', 'translate(500 300) scale(1 ' + (1 - 0.75 * f).toFixed(3) + ') translate(-500 -300)');
        paper.style.opacity = k * (1 - ease(clamp((p - 0.31) / 0.04)));
      } });

      // Seal
      var envIn = g(env);
      rect(330, 210, 340, 200, 'ps-envelope', envIn, 4);
      path('M330 410 L470 300 M670 410 L530 300', 'ps-env-line', envIn);
      var flap = path('M330 210 L500 100 L670 210 Z', 'ps-flap', envIn);
      var seal = g(envIn); circle(500, 318, 26, 'ps-seal', seal); text(500, 327, 'V', 'ps-seal-text', seal);
      anim(seal, 0.4, 0.44, 'grow');
      anim(envIn, 0.29, 0.33);
      anim(flap, 0.33, 0.4, 'fn', { fn: function (k) { flap.setAttribute('d', 'M330 210 L500 ' + (100 + 218 * k).toFixed(1) + ' L670 210 Z'); } });

      // Send to VCM
      var rt = path('M500 310 C 620 150, 780 150, 858 250', 'ps-dash', route);
      anim(rt, 0.45, 0.5, 'fade', { out: [0.8, 0.86] });
      var L = rt.getTotalLength();
      anim(env, 0, 0.01, 'fn', { fn: function (k, p) {
        var m = ease(clamp((p - 0.46) / 0.16)), pt = rt.getPointAtLength(L * m), s = 1 - 0.82 * m;
        env.setAttribute('transform', 'translate(' + pt.x.toFixed(1) + ' ' + pt.y.toFixed(1) + ') scale(' + s.toFixed(3) + ') translate(-500 -310)');
        env.style.opacity = 1 - ease(clamp((p - 0.62) / 0.03));
      } });
      rect(852, 200, 64, 150, 'ps-bldg', office);
      var off = '', lit = '';
      for (var wy = 212; wy < 340; wy += 14) for (var wx = 862; wx < 908; wx += 14) { off += rp(wx, wy, 7, 8); if (rnd() < 0.6) lit += rp(wx, wy, 7, 8); }
      path(off, 'ps-win-off', office);
      anim(path(lit, 'ps-win', office), 0.66, 0.74);
      anim(office, 0.45, 0.5);
      var vl = board(g(lab), 884, 200); text(0, -14, 'VCM', 'ps-label', vl).style.textAnchor = 'middle'; anim(vl, 0.46, 0.5);

      // Read by the team
      anim(path('M871 180 l 8 8 l 18 -18', 'ps-gold-thick', office), 0.72, 0.78, 'draw');
      var rl = board(g(lab), 884, 160); text(0, -12, 'REVIEWED BY OUR TEAM', 'ps-label', rl).style.textAnchor = 'middle'; anim(rl, 0.7, 0.75);

      // Respond
      var reply = path('M850 330 C 700 500, 300 500, 170 330', 'ps-gold', back);
      anim(reply, 0.82, 0.94, 'draw');
      var rd = g(back); circle(0, 0, 4, 'ps-fill-ivory', rd);
      anim(rd, 0.82, 0.94, 'along', { path: reply, hideEnd: true });
      var you = g(back);
      circle(150, 280, 14, 'ps-gold-soft', you);
      path('M120 330 C 122 304, 178 304, 180 330', 'ps-gold-soft', you);
      anim(you, 0.8, 0.84);
      anim(circle(166, 266, 6, 'ps-fill-gold', back), 0.94, 0.97, 'grow');
      var yl = board(g(lab), 150, 330); text(0, 24, 'YOU', 'ps-label', yl).style.textAnchor = 'middle'; anim(yl, 0.8, 0.84);
      var pr = board(g(lab), 500, 470); text(0, 0, 'A PERSONAL REPLY', 'ps-label', pr).style.textAnchor = 'middle'; anim(pr, 0.9, 0.94);

      return {
        bounds: [0, 0.26, 0.45, 0.65, 0.8],
        cams: [[0, [300, 50, 400, 420]], [0.26, [300, 50, 400, 420]], [0.44, [290, 70, 420, 400]], [0.62, [280, 80, 720, 400]], [0.8, [280, 80, 720, 400]], [0.9, [60, 40, 900, 480]], [1, [60, 40, 900, 480]]]
      };
    }
  };

  var build = SCENES[section.getAttribute('data-page-scene')];
  if (!build) return;
  var spec = build();

  // ---------- Camera ----------
  // The frame size is measured once (and on resize), never during scrolling.
  var frameW = 1, frameH = 1, portrait = false, lastBox = '', lastScale = '';
  function measure() {
    var r = svg.getBoundingClientRect();
    frameW = r.width || 1; frameH = r.height || 1; portrait = frameW < frameH;
    lastBox = ''; lastScale = '';
  }
  function lerpBox(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k]; }
  function camBox(p) {
    if (spec.camFn) return spec.camFn(p);
    var c = spec.portraitCams && portrait ? spec.portraitCams : spec.cams;
    if (p <= c[0][0]) return c[0][1];
    for (var i = 0; i < c.length - 1; i++) {
      if (p <= c[i + 1][0]) return lerpBox(c[i][1], c[i + 1][1], ease((p - c[i][0]) / ((c[i + 1][0] - c[i][0]) || 1)));
    }
    return c[c.length - 1][1];
  }
  function camera(p) {
    var b = camBox(p), vx = b[0], vy = b[1], vw = b[2], vh = b[3], aspect = frameW / frameH;
    if (aspect > vw / vh) { var nw = vh * aspect; vx -= (nw - vw) / 2; vw = nw; }
    else { var nh = vw / aspect; vy -= (nh - vh) / 2; vh = nh; }
    var box = vx.toFixed(1) + ' ' + vy.toFixed(1) + ' ' + vw.toFixed(1) + ' ' + vh.toFixed(1);
    if (box !== lastBox) { lastBox = box; svg.setAttribute('viewBox', box); }
    view.w = vw; view.px = frameW;
  }

  // ---------- Drive it ----------
  var steps = section.querySelectorAll('.scene-steps li');
  var caption = section.querySelector('.scene-caption');
  var bounds = spec.bounds.concat([1.0001]);
  var lastActive = -1, lastP = -1, fills = [];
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
    camera(p);
    // Labels shrink a little on phones so panels fit the frame
    var sc = (view.w / view.px * (view.px < 700 ? 0.8 : 1)).toFixed(4);
    if (sc !== lastScale) {
      lastScale = sc;
      boards.forEach(function (bd) { bd.g.setAttribute('transform', 'translate(' + bd.x + ' ' + bd.y + ') scale(' + sc + ')'); });
    }
    for (var i = 0; i < items.length; i++) {
      var it = items[i], k = r3(ease(clamp((p - it.s) / (it.e - it.s)))), op = 1;
      if (it.out) op = r3(1 - (1 - (it.outTo || 0)) * ease(clamp((p - it.out[0]) / (it.out[1] - it.out[0]))));
      if (it.t === 'draw') {
        put(it, k > 0 ? op : 0, undefined, (it.L * (1 - k)).toFixed(1));
      } else if (it.t === 'grow') {
        put(it, k > 0 ? op : 0, 'scale(' + k + ')');
      } else if (it.t === 'rise') {
        put(it, k > 0 ? op : 0, 'scaleY(' + k + ')');
      } else if (it.t === 'along') {
        var vis = p < it.s || (it.hideEnd && p > it.e) ? 0 : op;
        if (!vis) { put(it, 0); continue; }
        var lin = clamp((p - it.s) / (it.e - it.s)), at = it.L * lin, pt = it.path.getPointAtLength(at);
        var tr = 'translate(' + pt.x.toFixed(1) + 'px,' + pt.y.toFixed(1) + 'px)';
        if (it.rotate) {
          var p0 = it.path.getPointAtLength(Math.max(0, at - 1)), p1 = it.path.getPointAtLength(Math.min(it.L, at + 1));
          tr += ' rotate(' + (Math.atan2(p1.y - p0.y, p1.x - p0.x) * 180 / Math.PI).toFixed(1) + 'deg)';
        }
        put(it, vis, tr);
      } else if (it.t === 'count') {
        var txt = it.pre + (it.to * k).toFixed(it.dec) + it.suf;
        if (txt !== it._x) { it._x = txt; it.n.textContent = txt; }
        put(it, p < it.s ? 0 : op);
      } else if (it.t === 'fn') {
        it.fn(k, p);
      } else {
        var mn = it.min || 0;
        put(it, r3(op * (mn + (1 - mn) * k)));
      }
    }
    var active = 0;
    for (i = 0; i < 5; i++) if (p >= bounds[i]) active = i;
    for (i = 0; i < steps.length; i++) {
      var f = clamp((p - bounds[i]) / (bounds[i + 1] - bounds[i])).toFixed(3);
      if (f !== fills[i]) { fills[i] = f; steps[i].style.setProperty('--fill', f); }
    }
    section.classList.toggle('started', p > 0.015);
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
    window.addEventListener('resize', function () { measure(); lastP = -1; render(1); });
    return;
  }
  // Scroll position is read from window.scrollY against cached section metrics (no layout reads).
  var top = 0, span = 1, queued = false;
  var INTRO_END = 0.16, intro = 0;
  function metrics() {
    top = section.getBoundingClientRect().top + window.scrollY;
    span = Math.max(1, section.offsetHeight - window.innerHeight);
  }
  function update() {
    queued = false;
    render(intro + (1 - intro) * clamp((window.scrollY - top) / span));
  }
  function request() { if (!queued) { queued = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', function () { metrics(); measure(); lastP = -1; request(); });
  window.addEventListener('load', function () { metrics(); lastP = -1; request(); });
  metrics();
  update();
  // The first strokes draw themselves on load, so the page never opens on an empty frame.
  var began = null;
  function playIntro(t) {
    if (began === null) began = t;
    var k = Math.min((t - began) / 1600, 1);
    intro = INTRO_END * ease(k);
    update();
    if (k < 1) requestAnimationFrame(playIntro);
  }
  requestAnimationFrame(playIntro);
})();
