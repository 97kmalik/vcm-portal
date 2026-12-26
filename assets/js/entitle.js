// Services page: a piece of land folds into drawings, goes through approvals and becomes a building.
// three.js (r128) loads only when the section is close to the screen. Everything is a function of the
// section's 0-1 scroll progress, so scrolling back plays the story in reverse.
(function () {
  var section = document.querySelector('[data-entitle]');
  if (!section) return;
  var canvas = section.querySelector('canvas');
  var stage = section.querySelector('.ent-stage');
  var steps = section.querySelector('.ent-steps').children;
  var BOUNDS = [0, 0.12, 0.24, 0.38, 0.5, 0.64, 0.745, 0.88, 1.0001];
  // The land-to-building story runs on its own clock, which pauses while the financing steps play
  var CLOCK = [[0, 0], [0.11, 0.135], [0.235, 0.14], [0.375, 0.32], [0.5, 0.46], [0.635, 0.68], [0.735, 0.688], [0.88, 0.86], [1, 1]];
  function clock(p) {
    for (var i = 1; i < CLOCK.length - 1 && p > CLOCK[i][0]; i++);
    var a = CLOCK[i - 1], b = CLOCK[i];
    return a[1] + (b[1] - a[1]) * clamp((p - a[0]) / (b[0] - a[0]));
  }
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var drawScene = null, resizeScene = null;

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  // Eased 0-1 progress between two scroll points
  function at(p, s, e) { var k = clamp((p - s) / (e - s)); return k * k * (3 - 2 * k); }
  // Eases in between s and e, then back out between s2 and e2
  function during(p, s, e, s2, e2) { return at(p, s, e) * (1 - at(p, s2, e2)); }

  // ---------- Steps and scrolling ----------
  var active = -1;
  function showStep(p) {
    var now = 0, i;
    for (i = 0; i < steps.length; i++) {
      if (p >= BOUNDS[i]) now = i;
      steps[i].style.setProperty('--fill', clamp((p - BOUNDS[i]) / (BOUNDS[i + 1] - BOUNDS[i])).toFixed(3));
    }
    if (now === active) return;
    active = now;
    for (i = 0; i < steps.length; i++) {
      steps[i].classList.toggle('active', i === now);
      steps[i].classList.toggle('done', i < now);
    }
  }

  function goStatic() { section.classList.add('ent-static'); }

  var shown = 0, running = false;
  function target() {
    var r = section.getBoundingClientRect();
    return clamp(-r.top / Math.max(1, r.height - window.innerHeight));
  }
  // The picture glides toward the scroll position, which smooths out mouse-wheel jumps
  function tick() {
    var t = target(), gap = t - shown;
    shown = Math.abs(gap) < 0.0004 ? t : shown + gap * 0.16;
    showStep(shown);
    if (drawScene) drawScene(shown);
    if (shown !== t) requestAnimationFrame(tick); else running = false;
  }
  function request() { if (!running) { running = true; requestAnimationFrame(tick); } }

  if (still) goStatic();
  else {
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    shown = target();
    showStep(shown);
  }

  function noPicture() { stage.hidden = true; drawScene = null; goStatic(); }
  if (!('IntersectionObserver' in window)) return noPicture();
  var loader = new IntersectionObserver(function (entries) {
    if (!entries[0].isIntersecting) return;
    loader.disconnect();
    var tag = document.createElement('script');
    tag.src = 'assets/js/three.min.js';
    tag.onerror = noPicture;
    tag.onload = function () {
      var fonts = document.fonts ? Promise.all([document.fonts.load('600 20px "Roboto Condensed"'), document.fonts.load('400 20px "Source Serif 4"')]) : Promise.resolve();
      fonts.catch(function () {}).then(function () {
        try { build(); } catch (e) { noPicture(); }
      });
    };
    document.head.appendChild(tag);
  }, { rootMargin: '1200px' });
  loader.observe(section);

  // ---------- The 3D scene ----------
  function build() {
    var IVORY = 0xf6f3ec, GOLD = 0xb8975a, SOFT = 0xd4bd8f, STEEL = 0x5b8bc6;
    var SANS = '"Roboto Condensed", "Arial Narrow", sans-serif', SERIF = '"Source Serif 4", Georgia, serif';
    var renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    var scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x0c1a30, 26, 58);
    var camera = new THREE.PerspectiveCamera(36, 1, 0.1, 120);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x4a628a, 0.85));
    var sun = new THREE.DirectionalLight(0xfff1d6, 0.6);
    sun.position.set(-7, 12, 8);
    scene.add(sun);

    var seed = 11;
    function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    function group(parent, x, y, z) { var g = new THREE.Group(); g.position.set(x || 0, y || 0, z || 0); (parent || scene).add(g); return g; }
    function lambert(color, opts) { return new THREE.MeshLambertMaterial(Object.assign({ color: color }, opts)); }
    function mesh(geo, mat, parent, x, y, z) { var m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); (parent || scene).add(m); return m; }
    function box(w, h, d, mat, parent, x, y, z) { return mesh(new THREE.BoxGeometry(w, h, d), mat, parent, x, y, z); }
    function lines(points, color, parent) {
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
      var l = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: color, transparent: true }));
      (parent || scene).add(l);
      return l;
    }
    // Hide things that are fully scaled down or transparent, so they cost nothing
    function fade(obj, o) { obj.visible = o > 0.004; obj.material.opacity = o; }
    function grow(obj, k) { obj.visible = k > 0.004; obj.scale.y = Math.max(k, 0.001); }
    function pop(obj, k) { obj.visible = k > 0.004; obj.scale.setScalar(Math.max(k, 0.001)); }
    function picture(w, h, paint) {
      var c = document.createElement('canvas');
      c.width = w; c.height = h;
      paint(c.getContext('2d'), w, h);
      var t = new THREE.CanvasTexture(c);
      t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      return t;
    }
    // A flat sheet on the ground with its picture mapped by the given function of x and z
    function sheet(x0, x1, z0, z1, segX, segZ, uv) {
      var geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0, segX, segZ);
      geo.rotateX(-Math.PI / 2);
      geo.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
      var pos = geo.attributes.position, map = geo.attributes.uv;
      for (var i = 0; i < pos.count; i++) { var t = uv(pos.getX(i), pos.getZ(i)); map.setXY(i, t[0], t[1]); }
      return geo;
    }

    // ----- The land: a 16 x 13 parcel made of a center, two side panels and a back panel
    function ground(x, z) { return 0.5 + 0.28 * Math.sin(x * 0.42 + 1) * Math.cos(z * 0.38) + 0.2 * Math.sin(x * 0.2 - z * 0.33 + 2); }
    var landMap = picture(1024, 832, function (c, w, h) {
      var img = c.createImageData(w, h), d = img.data;
      for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) {
        var v = ground(i / 64 - 8, j / 64 - 9), n = (j * w + i) * 4, ring = v * 11 % 1, on = ring < 0.07 ? 1 : 0;
        var grain = ((i * 13 + j * 7) % 11) * 0.7;
        d[n] = 52 + v * 44 + grain + on * 82; d[n + 1] = 92 + v * 50 + grain + on * 62; d[n + 2] = 74 + v * 22 + grain + on * 40; d[n + 3] = 255;
      }
      c.putImageData(img, 0, 0);
    });
    var landMat = new THREE.MeshLambertMaterial({ map: landMap, side: THREE.DoubleSide });
    var land = [];
    function landPanel(parent, ox, oz, x0, x1, z0, z1) {
      var m = mesh(sheet(x0 - ox, x1 - ox, z0 - oz, z1 - oz, Math.round((x1 - x0) * 2), Math.round((z1 - z0) * 2), function (x, z) {
        return [(x + ox + 8) / 16, 1 - (z + oz + 9) / 13];
      }), landMat, parent);
      land.push({ mesh: m, ox: ox, oz: oz });
      return m;
    }
    var center = group(null, 0, 0.08, 0), left = group(null, -4, 0.1, 0), right = group(null, 4, 0.1, 0), back = group(null, 0, 0.1, -4);
    landPanel(center, 0, 0, -4, 4, -4, 4);
    landPanel(left, -4, 0, -8, -4, -4, 4);
    landPanel(right, 4, 0, 4, 8, -4, 4);
    var backLand = landPanel(back, 0, -4, -8, 8, -9, -4);
    backLand.material = landMat.clone();
    backLand.material.transparent = true;
    var lastBump = -1;
    function shapeLand(k) {
      if (k === lastBump) return;
      lastBump = k;
      land.forEach(function (l) {
        var pos = l.mesh.geometry.attributes.position;
        for (var i = 0; i < pos.count; i++) pos.setY(i, k * (ground(pos.getX(i) + l.ox, pos.getZ(i) + l.oz)) * 1.3);
        pos.needsUpdate = true;
        l.mesh.geometry.computeVertexNormals();
      });
    }

    var barkMat = lambert(0x5a4a38), leafMats = [lambert(0x4f8a68), lambert(0x3f7558), lambert(0x6a9a70)];
    function tree(parent, x, y, z, s) {
      var t = group(parent, x, y, z);
      mesh(new THREE.CylinderGeometry(0.04 * s, 0.06 * s, 0.4 * s, 5), barkMat, t, 0, 0.2 * s, 0);
      mesh(new THREE.IcosahedronGeometry(0.34 * s, 1), leafMats[Math.floor(rnd() * 3)], t, 0, 0.62 * s, 0);
      return t;
    }
    var wild = [];
    for (var i = 0; i < 46; i++) {
      var wx = rnd() * 15 - 7.5, wz = rnd() * 12 - 8.5;
      if (Math.abs(wx) < 2.6 && Math.abs(wz) < 2.2) continue;
      wild.push(tree(null, wx, 0.08 + (ground(wx, wz)) * 1.3, wz, 0.7 + rnd() * 0.7));
    }
    // Soil under the parcel, so the raw land reads as a piece of earth
    var rim = [], soilPos = [], soilCol = [], soilIdx = [];
    [[-8, 4, 8, 4], [8, 4, 8, -9], [8, -9, -8, -9], [-8, -9, -8, 4]].forEach(function (e) {
      for (var s = 0; s < 32; s++) rim.push([e[0] + (e[2] - e[0]) * s / 32, e[1] + (e[3] - e[1]) * s / 32]);
    });
    rim.push(rim[0]);
    rim.forEach(function (c, n) {
      var top = ground(c[0], c[1]) * 1.3;
      [[top, 0.42, 0.33, 0.22], [top - 0.35, 0.36, 0.27, 0.19], [-1.1 - 0.12 * Math.sin(n * 1.7), 0.2, 0.17, 0.16]].forEach(function (v) {
        soilPos.push(c[0], v[0], c[1]); soilCol.push(v[1], v[2], v[3]);
      });
      if (n) for (var q = 0; q < 2; q++) { var b = n * 3 + q; soilIdx.push(b - 3, b - 2, b, b, b - 2, b + 1); }
    });
    var soilGeo = new THREE.BufferGeometry();
    soilGeo.setAttribute('position', new THREE.Float32BufferAttribute(soilPos, 3));
    soilGeo.setAttribute('color', new THREE.Float32BufferAttribute(soilCol, 3));
    soilGeo.setIndex(soilIdx);
    soilGeo.computeVertexNormals();
    var soil = mesh(soilGeo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), null, 0, 0.08, 0);
    // Survey line and stakes
    var edge = [], survey, corners = [[-8, 4], [8, 4], [8, -9], [-8, -9]];
    corners.forEach(function (a, n) {
      var b = corners[(n + 1) % 4];
      for (var s = 0; s < 40; s++) {
        [s / 40, (s + 0.62) / 40].forEach(function (f) {
          var x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f;
          edge.push(x, 0.2 + ground(x, z) * 1.3, z);
        });
      }
    });
    survey = lines(edge, SOFT);
    var stakeMat = lambert(SOFT), stakes = corners.map(function (c) {
      var s = group(null, c[0], 0.08 + (ground(c[0], c[1])) * 1.3, c[1]);
      box(0.08, 1.1, 0.08, stakeMat, s, 0, 0.55, 0);
      box(0.5, 0.26, 0.03, lambert(GOLD), s, 0.27, 0.95, 0);
      return s;
    });

    // ----- Capital strategy: layers of funding settle onto the land
    var stack = [[0xd4bd8f, 'Predevelopment funding'], [0x5b8bc6, 'Joint venture equity'], [0xf0eadc, 'Preferred equity'], [0xb8975a, 'Opportunity Zone equity']].map(function (l, n) {
      var geo = new THREE.BoxGeometry(6 - n * 0.55, 0.62, 5 - n * 0.55), g = group(null, 0, 0, 0);
      geo.translate(0, 0.31, 0);
      mesh(geo, lambert(l[0]), g).add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: IVORY, transparent: true, opacity: 0.6 })));
      return { g: g, start: 0.125 + n * 0.019 };
    });

    // ----- The drawings on the back of the land
    var BLUE = '#1d4679', INK = 'rgba(246,243,236,.92)', FAINT = 'rgba(246,243,236,.2)', AU = '#d4bd8f';
    function paper(c, w, h, step) {
      c.fillStyle = BLUE; c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(246,243,236,.09)'; c.lineWidth = 1;
      for (var x = 0; x <= w; x += step) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
      for (var y = 0; y <= h; y += step) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    }
    function label(c, str, x, y, size, color, align) {
      c.font = '600 ' + size + 'px ' + SANS; c.fillStyle = color || INK; c.textAlign = align || 'left'; c.fillText(str, x, y);
    }
    // Building volumes: x center, z center, width, depth, floors
    var FLOOR = 0.62, PLAN_Y = 0.16, VOLS = [[0, -1.2, 5, 2.2, 7], [-1.4, 1, 2.2, 2.2, 3]];
    var planMap = picture(1024, 1024, function (c, w) {
      paper(c, w, w, 32);
      c.strokeStyle = INK; c.lineWidth = 5; c.strokeRect(34, 34, w - 68, w - 68);
      c.strokeStyle = AU; c.lineWidth = 3; c.setLineDash([22, 12]); c.strokeRect(100, 100, w - 200, w - 200); c.setLineDash([]);
      VOLS.forEach(function (v) {
        var x = (v[0] - v[2] / 2 + 4) * 128, y = (v[1] - v[3] / 2 + 4) * 128, bw = v[2] * 128, bh = v[3] * 128, k;
        c.fillStyle = 'rgba(246,243,236,.08)'; c.fillRect(x, y, bw, bh);
        c.strokeStyle = INK; c.lineWidth = 7; c.strokeRect(x, y, bw, bh);
        c.lineWidth = 2.5;
        for (k = 1; k < v[2] / 0.8; k++) { c.beginPath(); c.moveTo(x + k * 102, y); c.lineTo(x + k * 102, y + bh); c.stroke(); }
        c.beginPath(); c.moveTo(x, y + bh / 2); c.lineTo(x + bw, y + bh / 2); c.stroke();
      });
      c.strokeStyle = FAINT; c.lineWidth = 3;
      [[620, 860], [700, 900], [800, 850], [880, 760]].forEach(function (t) { c.beginPath(); c.arc(t[0], t[1], 26, 0, 7); c.stroke(); });
      label(c, 'SITE PLAN', 130, 900, 34, AU);
    });
    var plans = [], planMat = new THREE.MeshLambertMaterial({ map: planMap, side: THREE.DoubleSide });
    plans.push(mesh(sheet(-4, 0, -4, 4, 1, 1, function (x, z) { return [-x / 8, (4 - z) / 8]; }), planMat, left, 0, -0.04, 0));
    plans.push(mesh(sheet(0, 4, -4, 4, 1, 1, function (x, z) { return [1 - x / 8, (4 - z) / 8]; }), planMat, right, 0, -0.04, 0));

    var elevMap = picture(2048, 640, function (c, w, h) {
      paper(c, w, h, 32);
      c.strokeStyle = INK; c.lineWidth = 5; c.strokeRect(20, 20, w - 40, h - 40);
      c.lineWidth = 2; [600, 1448].forEach(function (x) { c.beginPath(); c.moveTo(x, 20); c.lineTo(x, h - 20); c.stroke(); });
      var f, k, base = 540;
      // Section
      c.lineWidth = 5; c.strokeRect(150, base - 420, 280, 420);
      c.lineWidth = 3;
      for (f = 1; f < 7; f++) { c.beginPath(); c.moveTo(150, base - f * 60); c.lineTo(430, base - f * 60); c.stroke(); }
      c.beginPath(); c.moveTo(330, base); c.lineTo(330, base - 420); c.stroke();
      for (f = 0; f < 7; f++) { c.beginPath(); c.moveTo(336, base - f * 60); c.lineTo(424, base - (f + 1) * 60); c.stroke(); }
      c.strokeStyle = AU; c.beginPath(); c.moveTo(470, base); c.lineTo(470, base - 420); c.moveTo(456, base); c.lineTo(484, base); c.moveTo(456, base - 420); c.lineTo(484, base - 420); c.stroke();
      // Elevation
      c.strokeStyle = INK; c.lineWidth = 5; c.strokeRect(724, base - 420, 600, 420); c.strokeRect(724, base - 180, 264, 180);
      c.lineWidth = 2.5;
      for (f = 0; f < 7; f++) for (k = 0; k < 11; k++) c.strokeRect(742 + k * 53, base - f * 60 - 46, 32, 32);
      // Structural plan
      for (f = 0; f < 4; f++) for (k = 0; k < 6; k++) { c.fillStyle = INK; c.fillRect(1530 + k * 74, 190 + f * 92, 14, 14); }
      c.strokeStyle = FAINT; c.lineWidth = 3;
      for (f = 0; f < 4; f++) { c.beginPath(); c.moveTo(1500, 197 + f * 92); c.lineTo(1940, 197 + f * 92); c.stroke(); }
      for (k = 0; k < 6; k++) { c.beginPath(); c.moveTo(1537 + k * 74, 160); c.lineTo(1537 + k * 74, 500); c.stroke(); }
      c.strokeStyle = AU; c.lineWidth = 4; c.strokeRect(1520, 180, 404, 300);
      [['SECTION', 60], ['ELEVATION', 640], ['STRUCTURE', 1488]].forEach(function (t) { label(c, t[0], t[1], 82, 32, AU); });
    });
    var elev = mesh(sheet(-8, 8, -5, 0, 1, 1, function (x, z) { return [(x + 8) / 16, -z / 5]; }),
      new THREE.MeshLambertMaterial({ map: elevMap, transparent: true, side: THREE.DoubleSide }), back, 0, 0.03, 0);

    // The building as a line drawing standing on the plan
    var model = group(null, 0, PLAN_Y, 0), wirePts = [], colPts = [];
    VOLS.forEach(function (v) {
      var x0 = v[0] - v[2] / 2, x1 = v[0] + v[2] / 2, z0 = v[1] - v[3] / 2, z1 = v[1] + v[3] / 2, f, y, k, x;
      for (f = 0; f <= v[4]; f++) {
        y = f * FLOOR;
        wirePts.push(x0, y, z0, x1, y, z0, x1, y, z0, x1, y, z1, x1, y, z1, x0, y, z1, x0, y, z1, x0, y, z0);
      }
      var n = Math.round(v[2] / 0.72);
      for (k = 0; k <= n; k++) { x = x0 + (x1 - x0) * k / n; [z0, z1].forEach(function (z) { colPts.push(x, 0, z, x, v[4] * FLOOR, z); }); }
    });
    var wire = lines(wirePts, IVORY, model), cols = lines(colPts, STEEL, model);
    // Dimension lines
    var H = VOLS[0][4] * FLOOR;
    var dims = lines([2.95, 0, -0.1, 2.95, H, -0.1, 2.8, 0, -0.1, 3.1, 0, -0.1, 2.8, H, -0.1, 3.1, H, -0.1,
      -2.5, H + 0.4, -0.1, 2.5, H + 0.4, -0.1, -2.5, H + 0.25, -0.1, -2.5, H + 0.55, -0.1, 2.5, H + 0.25, -0.1, 2.5, H + 0.55, -0.1], SOFT, model);

    // ----- Land use: the zoning map, the neighbors and the allowed envelope
    var zoneMap = picture(1024, 1024, function (c, w) {
      c.fillStyle = '#10233f'; c.fillRect(0, 0, w, w);
      var tint = ['#2b4d7c', '#7d6a45', '#33614f', '#2b4d7c', '#7d6a45'];
      // 32 x 32 world units; the site is the middle block
      var cell = 10.5 * 32, off = 512 - cell / 2, n = 0;
      for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) {
        if (!a && !b) { n++; continue; }
        c.fillStyle = tint[n++ % 5]; c.globalAlpha = 0.75;
        c.fillRect(off + a * cell + 30, off + b * cell + 30, cell - 60, cell - 60);
        c.globalAlpha = 1; c.strokeStyle = 'rgba(246,243,236,.35)'; c.lineWidth = 2;
        c.strokeRect(off + a * cell + 30, off + b * cell + 30, cell - 60, cell - 60);
      }
      c.strokeStyle = 'rgba(212,189,143,.6)'; c.setLineDash([16, 14]); c.lineWidth = 2;
      [off, off + cell].forEach(function (v) { c.beginPath(); c.moveTo(v, 0); c.lineTo(v, w); c.moveTo(0, v); c.lineTo(w, v); c.stroke(); });
    });
    var zone = mesh(new THREE.PlaneGeometry(32, 32), new THREE.MeshBasicMaterial({ map: zoneMap, transparent: true }), null, 0, -0.04, 0);
    zone.rotation.x = -Math.PI / 2;
    var hood = [], hoodMats = [lambert(0x44689a), lambert(0x9a8458), lambert(0x3a5a88), lambert(0x6d7f9c)];
    [-10.5, 0, 10.5].forEach(function (bx) {
      [-10.5, 0, 10.5].forEach(function (bz) {
        if ((!bx && !bz) || bz > 5 && !bx) return;
        [[-2, -2], [2, -2], [-2, 2], [2, 2]].forEach(function (o) {
          if (rnd() < 0.16) return;
          var h = (bz > 5 ? 0.7 : 1.2) + rnd() * (bz > 5 ? 0.7 : 2.4), g = group(null, bx + o[0], -0.03, bz + o[1]);
          var geo = new THREE.BoxGeometry(2.4 + rnd() * 0.7, h, 2.2 + rnd() * 0.8);
          mesh(geo, hoodMats[Math.floor(rnd() * 4)], g, 0, h / 2, 0)
            .add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: IVORY, transparent: true, opacity: 0.28 })));
          hood.push(g);
        });
      });
    });
    var env = group(null, 0, PLAN_Y, -0.15), envGeo = new THREE.BoxGeometry(6.2, H + 0.7, 5.6);
    envGeo.translate(0, (H + 0.7) / 2, 0);
    var envBox = mesh(envGeo, new THREE.MeshBasicMaterial({ color: SOFT, transparent: true, depthWrite: false, side: THREE.DoubleSide }), env);
    var envEdge = new THREE.LineSegments(new THREE.EdgesGeometry(envGeo), new THREE.LineBasicMaterial({ color: SOFT, transparent: true }));
    env.add(envEdge);

    // ----- The board: seven members on a curved dais, a presenter at the podium
    var suitMats = [lambert(0x2f4a74), lambert(0x54678a), lambert(0x3c4048)], skinMats = [lambert(0xd9b08c), lambert(0x9a6b4a), lambert(0xe8c9a8), lambert(0x6f4a34)];
    var hairMats = [lambert(0x2b211b), lambert(0x6b5a4a), lambert(0xb9b4ac)];
    function person(parent, x, y, z, turn, n, s) {
      var g = group(parent, x, y, z);
      mesh(new THREE.CylinderGeometry(0.17, 0.3, 1, 12), suitMats[n % 3], g, 0, 0.5, 0);
      mesh(new THREE.SphereGeometry(0.21, 14, 12), skinMats[(n * 3 + 1) % 4], g, 0, 1.24, 0);
      var hair = mesh(new THREE.SphereGeometry(0.225, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.4), hairMats[n % 3], g, 0, 1.27, -0.03);
      hair.rotation.x = -0.25;
      g.rotation.y = turn; g.scale.setScalar(s || 1);
      return g;
    }
    var board = group(null, 0, 0, 0), votes = [], woodMat = lambert(0x7a6040), topMat = lambert(0xa58654);
    for (i = 0; i < 7; i++) {
      var a = (i - 3) * 0.235, R = 8, bx = Math.sin(a) * R, bz = 3.2 - Math.cos(a) * R;
      var seat = group(board, bx, 0, bz);
      seat.rotation.y = -a;
      box(1.92, 1.15, 0.5, woodMat, seat, 0, 0.575, 0);
      box(1.96, 0.09, 0.72, topMat, seat, 0, 1.19, 0);
      box(0.76, 0.24, 0.05, lambert(IVORY), seat, 0, 0.8, 0.28);
      person(seat, 0, 0.75, -0.6, 0, i, 1);
      var bulb = mesh(new THREE.SphereGeometry(0.11, 12, 10), new THREE.MeshBasicMaterial({ color: 0x3a4f70 }), seat, 0.66, 1.34, 0.12);
      votes.push(bulb.material);
    }
    var podium = group(board, -3, 0.14, 3);
    box(0.7, 1, 0.45, woodMat, podium, 0, 0.5, 0);
    box(0.8, 0.06, 0.55, topMat, podium, 0, 1.03, 0);
    person(podium, 0.15, 0, 0.7, Math.PI, 2, 1.05);
    var dim = new THREE.Color(0x3a4f70), lit = new THREE.Color(0xffd98a);

    // ----- Approval: the stamp and its mark
    var sealMap = picture(768, 384, function (c, w, h) {
      c.strokeStyle = '#f1d79c'; c.lineWidth = 16; c.strokeRect(24, 24, w - 48, h - 48);
      c.lineWidth = 5; c.strokeRect(48, 48, w - 96, h - 96);
      c.fillStyle = '#f1d79c'; c.textAlign = 'center'; c.font = '600 138px ' + SANS; c.fillText('APPROVED', w / 2, 236);
    });
    var seal = mesh(new THREE.PlaneGeometry(3, 1.5), new THREE.MeshBasicMaterial({ map: sealMap, transparent: true, depthWrite: false }), null, 1.7, PLAN_Y + 0.02, 2.2);
    seal.rotation.set(-Math.PI / 2, 0, 0.12);
    var stamp = group(null, 1.7, 0, 2.2);
    stamp.rotation.y = 0.12;
    box(3.1, 0.34, 1.6, lambert(0x8f6f3c), stamp, 0, 0.17, 0);
    mesh(new THREE.CylinderGeometry(0.2, 0.36, 1.2, 18), woodMat, stamp, 0, 0.94, 0);
    mesh(new THREE.SphereGeometry(0.42, 20, 16), topMat, stamp, 0, 1.75, 0);

    // ----- Permits and the construction loan: permits stand along the site, the loan slides in beneath it
    function permitFace(title) {
      return picture(320, 420, function (c, w, h) {
        c.fillStyle = '#f6f3ec'; c.fillRect(0, 0, w, h);
        c.strokeStyle = '#b8975a'; c.lineWidth = 8; c.strokeRect(12, 12, w - 24, h - 24);
        c.fillStyle = '#0a1628'; c.textAlign = 'center'; c.font = '600 46px ' + SANS; c.fillText(title, w / 2, 86);
        c.fillStyle = 'rgba(10,22,40,.3)';
        for (var k = 0; k < 5; k++) c.fillRect(48, 128 + k * 34, k === 4 ? 130 : w - 96, 9);
        c.strokeStyle = '#2f7a55'; c.lineWidth = 16; c.lineCap = 'round'; c.beginPath(); c.moveTo(186, 336); c.lineTo(216, 366); c.lineTo(268, 304); c.stroke();
      });
    }
    var permits = ['SITE', 'BUILDING', 'UTILITY'].map(function (t, n) {
      var g = group(null, -2.5 + n * 2.1, 0, 3.75);
      mesh(new THREE.PlaneGeometry(1.45, 1.9), new THREE.MeshBasicMaterial({ map: permitFace(t), side: THREE.DoubleSide }), g, 0, 0.95, 0);
      return g;
    });
    var loan = box(9.2, 0.5, 9.2, lambert(0xb8975a), null, 0, -0.27, 0);
    loan.add(new THREE.LineSegments(new THREE.EdgesGeometry(loan.geometry), new THREE.LineBasicMaterial({ color: 0xf1d79c })));

    // ----- Construction: floors go up one by one beside a tower crane
    var slabMat = lambert(0xe4dccb), wallMat = lambert(0x315585), roofMat = lambert(0x3f7558), floors = [];
    VOLS.forEach(function (v, n) {
      for (var f = 0; f < v[4]; f++) {
        var g = group(model, v[0], f * FLOOR, v[1]);
        var slab = box(v[2] + 0.14, 0.08, v[3] + 0.14, slabMat, g, 0, 0.04, 0);
        var body = group(g, 0, 0.08, 0);
        box(v[2], FLOOR - 0.08, v[3], wallMat, body, 0, (FLOOR - 0.08) / 2, 0);
        floors.push({ g: g, slab: slab, body: body, start: 0.725 + f * 0.0155 + n * 0.004 });
      }
      var roof = group(model, v[0], v[4] * FLOOR, v[1]);
      box(v[2] + 0.14, 0.1, v[3] + 0.14, slabMat, roof, 0, 0.05, 0);
      box(v[2] - 0.5, 0.06, v[3] - 0.5, roofMat, roof, 0, 0.12, 0);
      floors.push({ g: roof, slab: roof, start: 0.725 + v[4] * 0.0155 + n * 0.004 });
    });
    // Windows, lit one by one as the building fills up
    var spots = [];
    VOLS.forEach(function (v) {
      for (var f = 0; f < v[4]; f++) {
        var y = f * FLOOR + 0.36, k, n = Math.round(v[2] / 0.5), m = Math.round(v[3] / 0.55);
        for (k = 0; k < n; k++) spots.push([v[0] - v[2] / 2 + v[2] * (k + 0.5) / n, y, v[1] + v[3] / 2 + 0.012, 0, f]);
        for (k = 0; k < m; k++) [1, -1].forEach(function (s) { spots.push([v[0] + s * (v[2] / 2 + 0.012), y, v[1] - v[3] / 2 + v[3] * (k + 0.5) / m, s * Math.PI / 2, f]); });
      }
    });
    var panes = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.27, 0.36), new THREE.MeshBasicMaterial({ color: 0xffffff }), spots.length);
    panes.frustumCulled = false;
    model.add(panes);
    var dummy = new THREE.Object3D(), tone = new THREE.Color(), glass = new THREE.Color(0x122a4c), glow = new THREE.Color(0xffdf9e);
    spots.forEach(function (s) { s.lit = 0.875 + rnd() * 0.085; s.top = 0.725 + s[4] * 0.0155 + 0.02; });

    var crane = group(null, 3.35, PLAN_Y, -3.1), steelMat = lambert(0xd9b25f), craneTop = group(crane, 0, 7.2, 0);
    function truss(parent, len, w, vertical, x, y) {
      var t = group(parent, x, y, 0), k, n = Math.round(len / 0.45);
      [[-w, -w], [w, -w], [w, w], [-w, w]].forEach(function (c) {
        if (vertical) box(0.05, len, 0.05, steelMat, t, c[0], len / 2, c[1]); else box(len, 0.045, 0.045, steelMat, t, len / 2, c[0], c[1]);
      });
      var pts = [];
      for (k = 0; k < n; k++) {
        var u = len * k / n, q = len * (k + 1) / n, sgn = k % 2 ? 1 : -1;
        if (vertical) pts.push(-w * sgn, u, w, w * sgn, q, w, w, u, -w * sgn, w, q, w * sgn); else pts.push(u, -w * sgn, w, q, w * sgn, w);
      }
      lines(pts, 0xe9c983, t);
      return t;
    }
    truss(crane, 7.2, 0.17, true, 0, 0);
    box(0.5, 0.5, 0.5, lambert(IVORY), craneTop, 0, 0.1, 0.3);
    truss(craneTop, 6.4, 0.13, false, 0, 0.5);
    truss(craneTop, 2, 0.13, false, -2, 0.5);
    box(0.7, 0.6, 0.5, lambert(0x6d7f9c), craneTop, -1.8, 0.25, 0);
    lines([0, 1.6, 0, 5.4, 0.6, 0, 0, 1.6, 0, -1.8, 0.6, 0, 0, 0.5, 0, 0, 1.6, 0], 0xe9c983, craneTop);
    var hook = group(craneTop, 4.4, 0.4, 0), cable = lines([0, 0, 0, 0, -1, 0], IVORY, hook), load = box(1.1, 0.12, 0.7, slabMat, hook, 0, 0, 0);

    // ----- Lease-up or sale: trees, neighbors, people and the sign
    var garden = [[3.5, 0.9], [-3.3, 3.2], [-3.4, 1.6], [-3.4, -0.2], [0.6, 3.4], [-3.4, -2.6], [3.4, -1.2]].map(function (t) {
      return tree(null, t[0], PLAN_Y, t[1], 0.85 + rnd() * 0.4);
    });
    var lawn = mesh(new THREE.PlaneGeometry(8, 8), new THREE.MeshLambertMaterial({ color: 0x487e62, transparent: true }), null, 0, PLAN_Y + 0.035, 0);
    lawn.rotation.x = -Math.PI / 2;
    var walk = box(1, 0.03, 3.9, slabMat, null, 0.6, PLAN_Y + 0.05, 2);
    var folks = [[0.4, 3.1, 0.4], [0.85, 2.7, 0.2], [1.9, 1.2, 2], [0.3, 1.6, 3.1], [-2.9, 2.7, 1]].map(function (f, n) { return person(null, f[0], PLAN_Y + 0.05, f[1], f[2], n, 0.42); });
    function signFace(str) {
      return new THREE.MeshBasicMaterial({ map: picture(768, 320, function (c, w, h) {
        c.fillStyle = '#0a1628'; c.fillRect(0, 0, w, h);
        c.strokeStyle = '#b8975a'; c.lineWidth = 10; c.strokeRect(16, 16, w - 32, h - 32);
        c.fillStyle = '#f6f3ec'; c.textAlign = 'center'; c.font = '400 100px ' + SERIF; c.fillText(str, w / 2, h / 2 + 40);
      }) });
    }
    var sign = group(null, 2.4, PLAN_Y, 3), face = group(sign, 0, 1.05, 0);
    [-0.85, 0.85].forEach(function (x) { box(0.07, 1.05, 0.07, topMat, sign, x, 0.52, 0); });
    mesh(new THREE.PlaneGeometry(2.1, 0.875), signFace('Now leasing'), face, 0, 0, 0.02);
    mesh(new THREE.PlaneGeometry(2.1, 0.875), signFace('Fully leased'), face, 0, 0, -0.02).rotation.x = Math.PI;

    // ----- Labels that follow points in the scene
    // Text, position, fade in and out; true at the end means scroll progress instead of the story's clock
    var tags = [
      ['Surveyed parcel', -8, 2, 4, 0.02, 0.05, 0.1, 0.13], ['Section', -5.6, 5.4, -4, 0.26, 0.28, 0.32, 0.34],
      ['Elevation', 0, 5.6, -4, 0.265, 0.285, 0.32, 0.34], ['Structure', 5.6, 5.4, -4, 0.27, 0.29, 0.32, 0.34],
      ['Height limit', 3.1, H + 0.9, 2.6, 0.41, 0.43, 0.455, 0.475], ['Setback', 3.7, 0.3, 3.7, 0.42, 0.44, 0.455, 0.475],
      ['Zoning district', -9.5, 3.6, -8, 0.4, 0.42, 0.455, 0.475], ['Board hearing', 0, 3.3, -4.8, 0.51, 0.53, 0.6, 0.62],
      ['Expert testimony', -3, 2.3, 3.8, 0.515, 0.535, 0.58, 0.6],
      ['Predevelopment funding', 0, 0.45, 2.6, 0.135, 0.145, 0.215, 0.23, true], ['Joint venture equity', 0, 1.1, 2.3, 0.154, 0.164, 0.215, 0.23, true],
      ['Preferred equity', 0, 1.75, 2, 0.173, 0.183, 0.215, 0.23, true], ['Opportunity Zone equity', 0, 2.4, 1.8, 0.192, 0.202, 0.215, 0.23, true],
      ['Construction loan', 0, -0.3, 4.7, 0.7, 0.715, 0.745, 0.76, true], ['Permanent loan or sale', 0, H + 1.2, -1.2, 0.965, 0.985, 2, 3, true]
    ].map(function (t) {
      var el = document.createElement('span');
      el.className = 'ent-tag';
      el.textContent = t[0];
      stage.appendChild(el);
      return { el: el, at: new THREE.Vector3(t[1], t[2], t[3]), t: t.slice(4, 8), raw: t[8] };
    });

    // ----- Camera: [progress, camera x y z, look-at x y z]
    var CAMS = [
      [0, -7, 10.5, 19, 0, 0.2, -1.8], [0.13, -3, 11, 19, 0, 0.6, -1.6], [0.24, 0.5, 9, 19.5, 0, 1.6, -1.2], [0.32, 5, 7.6, 17.5, 0, 2, -1],
      [0.41, 11, 10.5, 16.5, 0, 1.2, -0.6], [0.47, 7, 9, 17.5, 0, 1.4, -0.8], [0.54, 0, 6.4, 17, 0, 1.6, -1], [0.6, 0.8, 7.6, 14, 0.5, 1, 0.2],
      [0.66, 2, 8.2, 12, 1, 0.6, 0.8], [0.73, 8, 6.5, 17, 0, 3, -0.8], [0.84, -9, 7, 17.5, 0, 3.1, -0.8], [0.92, -4, 5.2, 16.5, 0, 2.4, -0.4], [1, 5.5, 5.4, 15.5, 0.2, 2.1, -0.2]
    ];
    var UP = new THREE.Vector3(0, 1, 0), eye = new THREE.Vector3(), aim = new THREE.Vector3(), wide = 1, W = 1, Hh = 1;
    function look(p, turn, near) {
      var n = 0;
      while (n < CAMS.length - 2 && p > CAMS[n + 1][0]) n++;
      // Smooth curve through the neighboring positions, so the camera never stops dead between steps
      var c0 = CAMS[Math.max(0, n - 1)], c1 = CAMS[n], c2 = CAMS[n + 1], c3 = CAMS[Math.min(CAMS.length - 1, n + 2)];
      var k = clamp((p - c1[0]) / (c2[0] - c1[0])), v = [];
      for (var j = 1; j < 7; j++) {
        var m1 = (c2[j] - c0[j]) / Math.max(0.01, c2[0] - c0[0]) * (c2[0] - c1[0]), m2 = (c3[j] - c1[j]) / Math.max(0.01, c3[0] - c1[0]) * (c2[0] - c1[0]);
        var k2 = k * k, k3 = k2 * k;
        v.push((2 * k3 - 3 * k2 + 1) * c1[j] + (k3 - 2 * k2 + k) * m1 + (3 * k2 - 2 * k3) * c2[j] + (k3 - k2) * m2);
      }
      aim.set(v[3], v[4], v[5]);
      eye.set(v[0], v[1], v[2]).sub(aim).multiplyScalar(Math.max(1, wide * near)).applyAxisAngle(UP, turn).add(aim);
      camera.position.copy(eye);
      camera.lookAt(aim);
    }

    var spot = new THREE.Vector3();
    drawScene = function (scroll) {
      var j, k, p = clock(scroll);
      // Land
      var flat = at(p, 0.08, 0.15), fold = at(p, 0.14, 0.23), standing = during(p, 0.17, 0.26, 0.32, 0.385);
      shapeLand(1 - flat);
      wild.forEach(function (t, n) { pop(t, 1 - at(p, 0.05 + (n % 9) * 0.005, 0.1 + (n % 9) * 0.005)); });
      grow(soil, 1 - flat);
      plans.forEach(function (m) { m.visible = p > 0.137; });
      fade(survey, 1 - at(p, 0.08, 0.13));
      survey.geometry.setDrawRange(0, Math.round(320 * (0.3 + 0.7 * at(p, 0, 0.06)) / 2) * 2);
      stakes.forEach(function (s) { pop(s, 1 - at(p, 0.09, 0.14)); });
      left.rotation.z = -Math.PI * fold;
      right.rotation.z = Math.PI * fold;
      left.position.y = 0.1; right.position.y = 0.1 + 0.004 * fold;
      // Capital strategy
      var melt = at(scroll, 0.212, 0.238);
      stack.forEach(function (l, n) {
        k = at(scroll, l.start, l.start + 0.018);
        l.g.visible = k > 0.004 && melt < 0.996;
        l.g.position.y = 0.1 + (n * 0.66 + (1 - k) * 5) * (1 - melt);
        l.g.scale.set(1, Math.max(0.001, (1 - melt) * Math.min(1, k * 3)), 1);
      });
      // Permits and construction loan
      permits.forEach(function (g, n) {
        k = at(scroll, 0.65 + n * 0.012, 0.672 + n * 0.012) * (1 - at(scroll, 0.735, 0.755));
        g.visible = k > 0.004;
        g.position.y = PLAN_Y + (1 - k) * 4 * (scroll < 0.71 ? 1 : 0);
        g.scale.set(1, Math.max(0.001, scroll < 0.71 ? Math.min(1, k * 3) : k), 1);
      });
      k = at(scroll, 0.685, 0.72);
      loan.visible = k > 0.004;
      loan.position.x = -16 * (1 - k);
      // Drawings
      back.rotation.x = Math.PI / 2 * standing;
      var gone = at(p, 0.36, 0.4);
      back.visible = gone < 0.996;
      backLand.visible = p < 0.27;
      backLand.material.opacity = 1 - at(p, 0.2, 0.26);
      fade(elev, at(p, 0.18, 0.24) * (1 - gone));
      var draft = at(p, 0.225, 0.31), built = at(p, 0.74, 0.84);
      // On the board's table the project becomes a smaller model
      var mini = during(p, 0.465, 0.51, 0.6, 0.66);
      model.scale.set(1 - 0.32 * mini, Math.max(0.001, draft) * (1 - 0.32 * mini), 1 - 0.32 * mini);
      model.visible = draft > 0.004;
      fade(wire, (1 - built) * 0.95);
      fade(cols, (1 - built) * 0.8);
      fade(dims, during(p, 0.29, 0.31, 0.45, 0.47));
      // Land use, then the neighborhood again at the end
      var town = Math.max(during(p, 0.345, 0.42, 0.455, 0.5), at(p, 0.85, 0.93));
      fade(zone, Math.max(during(p, 0.335, 0.39, 0.46, 0.51) * 0.95, at(p, 0.84, 0.91) * 0.95));
      hood.forEach(function (h, n) { grow(h, clamp(town * 1.5 - (n % 6) * 0.1)); });
      k = during(p, 0.385, 0.435, 0.45, 0.48);
      env.visible = k > 0.004;
      env.scale.y = Math.max(0.001, at(p, 0.385, 0.435));
      envBox.material.opacity = k * 0.13;
      envEdge.material.opacity = k;
      // Board and vote
      var sit = during(p, 0.465, 0.525, 0.645, 0.678);
      board.visible = sit > 0.004;
      board.scale.set(1, Math.max(0.001, sit), 1);
      votes.forEach(function (m, n) { m.color.copy(dim).lerp(lit, at(p, 0.54 + n * 0.007, 0.548 + n * 0.007)); });
      // Stamp
      var down = at(p, 0.59, 0.635), up = at(p, 0.645, 0.678);
      stamp.visible = p > 0.585 && up < 0.996;
      stamp.position.y = PLAN_Y + 0.02 + 7 * (1 - down) + 7 * up;
      fade(seal, p > 0.632 ? 1 - at(p, 0.84, 0.87) : 0);
      // Construction
      floors.forEach(function (f) {
        k = at(p, f.start - 0.016, f.start);
        f.g.visible = k > 0.004;
        f.slab.position.y = (f.body ? 0.04 : f.g.userData.y || 0) + (f.body ? (1 - k) * 0.9 : 0);
        if (f.body) grow(f.body, at(p, f.start, f.start + 0.016));
        else f.g.position.y = f.g.userData.top + (1 - k) * 0.9;
      });
      panes.visible = p > 0.74;
      if (panes.visible) {
        for (j = 0; j < spots.length; j++) {
          var s = spots[j];
          dummy.position.set(s[0], s[1], s[2]);
          dummy.rotation.y = s[3];
          dummy.scale.setScalar(Math.max(0.001, at(p, s.top, s.top + 0.012)));
          dummy.updateMatrix();
          panes.setMatrixAt(j, dummy.matrix);
          panes.setColorAt(j, tone.copy(glass).lerp(glow, at(p, s.lit, s.lit + 0.02)));
        }
        panes.instanceMatrix.needsUpdate = true;
        panes.instanceColor.needsUpdate = true;
      }
      k = during(p, 0.685, 0.73, 0.85, 0.885);
      grow(crane, k);
      craneTop.rotation.y = -2.4 - Math.sin((p - 0.7) * 40) * 0.55;
      var drop = 1.4 + 1.5 * (0.5 + 0.5 * Math.sin((p - 0.7) * 80)) * (1 - built);
      cable.scale.y = drop;
      load.position.y = -drop;
      // Lease-up or sale
      fade(lawn, at(p, 0.84, 0.88));
      grow(walk, at(p, 0.86, 0.89));
      garden.forEach(function (t, n) { pop(t, at(p, 0.86 + n * 0.004, 0.89 + n * 0.004)); });
      folks.forEach(function (f, n) { pop(f, 0.42 * at(p, 0.9 + n * 0.008, 0.92 + n * 0.008)); });
      pop(sign, at(p, 0.87, 0.9));
      face.rotation.x = Math.PI * at(p, 0.945, 0.975);

      look(p, 0.5 * at(scroll, 0.11, 0.235) * (1 - at(scroll, 0.235, 0.3)) - 0.35 * at(scroll, 0.64, 0.74) * (1 - at(scroll, 0.74, 0.8)), 1 - 0.18 * at(scroll, 0.24, 0.32));
      renderer.render(scene, camera);
      tags.forEach(function (t, n) {
        k = during(t.raw ? scroll : p, t.t[0], t.t[1], t.t[2], t.t[3]);
        // Phones have room for one funding label at a time
        if (W < 600 && t.raw && tags[n + 1] && tags[n + 1].raw && scroll > tags[n + 1].t[0]) k = 0;
        if (k < 0.004) { t.el.style.opacity = 0; return; }
        spot.copy(t.at).project(camera);
        var half = t.el.offsetWidth / 2 + 8, x = Math.max(half, Math.min(W - half, (spot.x + 1) / 2 * W)), y = Math.max(18, Math.min(Hh - 18, (1 - spot.y) / 2 * Hh));
        t.el.style.opacity = k.toFixed(2);
        t.el.style.transform = 'translate(-50%, -50%) translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
      });
    };
    floors.forEach(function (f) { f.g.userData.top = f.g.position.y; });

    resizeScene = function () {
      W = stage.clientWidth; Hh = stage.clientHeight;
      if (!W || !Hh) return;
      renderer.setSize(W, Hh, false);
      camera.aspect = W / Hh;
      // Step back on narrow screens so the whole parcel stays in view
      wide = Math.max(1, Math.min(2.1, 1.45 / camera.aspect));
      scene.fog.near = 26 * wide; scene.fog.far = 58 * wide;
      camera.updateProjectionMatrix();
      drawScene(still ? 1 : shown);
    };
    new ResizeObserver(resizeScene).observe(stage);
    resizeScene();
  }
})();
