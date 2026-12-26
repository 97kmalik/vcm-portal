// Home page 3D skyline. three.js (r128) loads only when the section is close to the screen.
(function () {
  var canvas = document.getElementById('skyline');
  if (!canvas || !('IntersectionObserver' in window)) return;
  var section = canvas.closest('.skyline');
  var loader = new IntersectionObserver(function (entries) {
    if (!entries[0].isIntersecting) return;
    loader.disconnect();
    var tag = document.createElement('script');
    tag.src = 'assets/js/three.min.js';
    tag.onload = function () { try { build(); } catch (e) { canvas.hidden = true; } };
    document.head.appendChild(tag);
  }, { rootMargin: '800px' });
  loader.observe(section);

  function build() {
    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var BLUE = 0x3a6bae, STEEL = 0x5b8bc6, GOLD = 0xd4bd8f;
    var renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    var scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x0b1a31, 18, 46);
    var camera = new THREE.PerspectiveCamera(46, 1, 0.1, 100);
    var city = new THREE.Group();
    scene.add(city);

    function tower(w, h, x, z, color, opacity) {
      var box = new THREE.BoxGeometry(w, h, w);
      var body = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: 0x0d2040, transparent: true, opacity: 0.82 }));
      body.position.set(x, h / 2, z);
      city.add(body);
      // Outline plus a line at every floor
      var y, half = w / 2 + 0.002, points = [];
      for (y = 0.5; y < h; y += 0.5) {
        points.push(-half, y - h / 2, -half, half, y - h / 2, -half, half, y - h / 2, -half, half, y - h / 2, half,
          half, y - h / 2, half, -half, y - h / 2, half, -half, y - h / 2, half, -half, y - h / 2, -half);
      }
      var floors = new THREE.BufferGeometry();
      floors.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
      body.add(new THREE.LineSegments(floors, new THREE.LineBasicMaterial({ color: color, transparent: true, opacity: opacity * 0.28 })));
      body.add(new THREE.LineSegments(new THREE.EdgesGeometry(box), new THREE.LineBasicMaterial({ color: color, transparent: true, opacity: opacity })));
    }
    [[1.5, 9.4, 0, -0.8, GOLD, 1], [1.2, 7.2, -2.4, 0, STEEL, 0.9], [1.2, 6.8, 2.4, 0.2, STEEL, 0.9], [1.1, 5.4, -4.4, -1.8, BLUE, 0.9],
      [1.1, 5, 4.4, -1.6, BLUE, 0.9], [1, 3.8, -6.2, -0.6, BLUE, 0.8], [1, 3.5, 6.2, -0.4, BLUE, 0.8], [0.9, 2.6, -8, -2, BLUE, 0.7],
      [0.9, 2.4, 8, -2, BLUE, 0.7], [1.1, 4.4, -1.4, 2.6, BLUE, 0.7], [1, 3.2, 1.6, 2.8, BLUE, 0.7], [0.9, 2.4, -4, 2.4, BLUE, 0.6],
      [0.9, 2.2, 4.2, 2.5, BLUE, 0.6], [1.3, 6, -3.2, -4.4, BLUE, 0.6], [1.3, 6.4, 3, -4.6, BLUE, 0.6], [1, 1.6, -6.4, 2.6, BLUE, 0.5], [1, 1.5, 6.6, 2.6, BLUE, 0.5]
    ].forEach(function (b) { tower.apply(null, b); });
    var grid = new THREE.GridHelper(48, 48, BLUE, BLUE);
    grid.material.transparent = true;
    grid.material.opacity = 0.16;
    city.add(grid);

    var wide = 1;
    function draw() {
      var r = section.getBoundingClientRect();
      var p = still ? 0.5 : Math.max(0, Math.min(1, (window.innerHeight - r.top) / (r.height + window.innerHeight)));
      // Scrolling circles the city and rises above it
      city.rotation.y = -0.55 + p * 1.1;
      var distance = wide * (25 - p * 5);
      camera.position.set(0, 2.2 + p * 6, distance);
      camera.lookAt(0, wide > 1 ? 3.6 : 1.6, 0);
      renderer.render(scene, camera);
    }
    function size() {
      var w = canvas.clientWidth, h = canvas.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      wide = Math.max(1, Math.min(1.5, 1.2 / camera.aspect));
      camera.updateProjectionMatrix();
      draw();
    }
    var queued = false;
    window.addEventListener('scroll', function () {
      if (queued || still) return;
      queued = true;
      requestAnimationFrame(function () { queued = false; draw(); });
    }, { passive: true });
    new ResizeObserver(size).observe(canvas);
    size();
  }
})();
