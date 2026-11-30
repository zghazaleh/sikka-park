/* Sikka pocket park: parametric model shared by the 3D viewer and the photo render.
   World: lane runs along -z. s = metres along the lane from the first gateway. x = 0 is the lane centre,
   +x is the right-hand wall when walking in. All sizes in metres. Dimensions are estimates from photographs. */
(function () {
  var L = 72, W = 7, HL = 2.2, HR = 2.9, K = L / 80;   // length measured on Google Maps satellite view: 71.8 m kerb to kerb
  var ZONES = [
    { id: 'gate', name: 'Gateway', s: 2, len: '0–5 m', text: 'Removable bollards, palms, a name totem and scooter parking. Vehicles stay out; service crews can still get in.' },
    { id: 'toddler', name: 'Toddler garden', s: 12, len: '5–20 m', text: 'Soft rubber and grass mounds, a play house, a low slide and spring riders for ages 1–4.' },
    { id: 'swing', name: 'Junior play', s: 31, len: '23–40 m', text: 'Low swings and a low play tower with a net and slide for ages 4–8, under a tree canopy.' },
    { id: 'games', name: 'Games court', s: 48, len: '43–54 m', text: 'Hopscotch, in-ground trampolines, stepping pods and a balance beam.' },
    { id: 'majlis', name: 'Family majlis', s: 61, len: '58–67 m', text: 'A vine-covered pergola with benches and a table, so parents and grandparents stay close.' }
  ];
  var C = {
    paver: 0x8a6c68, wallL: 0xe9e7e1, wallR: 0xd3cbb0, hedge: 0x3f6b34, hedge2: 0x4e7d3f, sand: 0xcdbb98, asphalt: 0x4a4c50,
    teal: 0x1f9a94, tealD: 0x15746f, coral: 0xe8694a, sun: 0xf2b632, sky: 0x3d7fc1, cream: 0xf3ead6, navy: 0x17294d,
    wood: 0xa97c50, steel: 0x8f979e, dark: 0x30343a, white: 0xf7f6f2, leaf: 0x6f8f5a, leaf2: 0x86a36b, trunk: 0x6b5a48
  };

  function build(THREE, opts) {
    opts = opts || {};
    var scene = new THREE.Scene();
    var base = new THREE.Group(), prop = new THREE.Group();
    scene.add(base); scene.add(prop);
    var glow = [], lamps = [], glowSail = [];

    function M(c, o) { var p = { color: c }; if (o) for (var k in o) p[k] = o[k]; return new THREE.MeshLambertMaterial(p); }
    function add(g, m, x, y, s) { m.position.set(x, y, g === prop ? -s * K : -s); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; }
    function box(g, w, h, d, mat, x, y, s, ry) { var m = add(g, new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat), x, y, s); if (ry) m.rotation.y = ry; return m; }
    function cyl(g, rt, rb, h, mat, x, y, s, seg) { return add(g, new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 12), mat), x, y, s); }
    function sph(g, r, mat, x, y, s, sy) { var m = add(g, new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), mat), x, y, s); if (sy) m.scale.y = sy; return m; }
    function V(x, y, s) { return new THREE.Vector3(x, y, -s * K); }
    var UP = new THREE.Vector3(0, 1, 0);
    function tube(g, a, b, r, mat) {
      var d = new THREE.Vector3().subVectors(b, a), len = d.length();
      var m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8), mat);
      m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(UP, d.normalize());
      m.castShadow = true; g.add(m); return m;
    }
    function flat(g, w, d, mat, x, y, s, layer) {
      var pk = g === prop ? K : 1; var m = new THREE.Mesh(new THREE.PlaneGeometry(w, d * pk), mat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, -s * pk);
      m.receiveShadow = true; if (layer) m.userData.layer = layer; g.add(m); return m;
    }
    function disc(g, r, mat, x, y, s, layer, r0) {
      var geo = r0 ? new THREE.RingGeometry(r0, r, 40) : new THREE.CircleGeometry(r, 40);
      var m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, g === prop ? -s * K : -s); m.receiveShadow = true;
      if (layer) m.userData.layer = layer; g.add(m); return m;
    }
    function canvas(w, h, draw) { var c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
    function tex(c, rx, ry) {
      var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
      if (rx) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); } return t;
    }
    var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }

    /* ---------- textures ---------- */
    var paverTex = tex(canvas(512, 512, function (g, w, h) {
      g.fillStyle = '#6f5552'; g.fillRect(0, 0, w, h);
      var bw = 51.2, bh = 25.6;
      for (var r = 0; r < 20; r++) for (var c = -1; c < 11; c++) {
        var v = 0.9 + rnd() * 0.22, off = (r % 2) * bw / 2;
        g.fillStyle = 'rgb(' + Math.round(140 * v) + ',' + Math.round(110 * v) + ',' + Math.round(105 * v) + ')';
        g.fillRect(c * bw + off + 1, r * bh + 1, bw - 2, bh - 2);
      }
    }), W / 2, L / 2);
    var speck = tex(canvas(128, 128, function (g, w, h) {
      g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
      for (var i = 0; i < 900; i++) { g.fillStyle = 'rgba(0,0,0,' + (0.03 + rnd() * 0.07) + ')'; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
    }), 6, 12);
    window.__speck = speck; function epdm(c) { return M(c, { map: speck }); }

    var TL = new THREE.TextureLoader(), tb = opts.texBase || '';
    function photoTex(name, rx, ry) { var t = TL.load(tb + name, function () { if (opts.onLoad) opts.onLoad(); }); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.repeat.set(rx, ry); return t; }
    var hedgeTex = photoTex('tex_hedge.jpg', 1, 1), treeTex = TL.load(tb + 'tex_tree.png', function () { if (opts.onLoad) opts.onLoad(); }); treeTex.colorSpace = THREE.SRGBColorSpace;
    var treeMat = new THREE.MeshBasicMaterial({ map: treeTex, alphaTest: 0.42, side: THREE.DoubleSide, color: 0xffffff });
    var castOnly = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); castOnly.name = 'castOnly';

    /* ---------- existing condition ---------- */
    flat(base, W, L, M(0xffffff, { map: photoTex('tex_paver.jpg', W / 3.2, L / 3.2) }), 0, 0, L / 2).userData.ground = true;
    flat(base, 400, 400, M(C.sand), 0, -0.05, L / 2);
    [[-7, 'A'], [L + 7, 'B']].forEach(function (e) {           // the two streets
      flat(base, 120, 9, M(C.asphalt), 0, -0.01, e[0]);
      flat(base, 120, 2.5, M(0xb9b4aa), 0, -0.005, e[0] < 0 ? -1.25 : L + 1.25);
      for (var i = -8; i < 9; i++) flat(base, 2.4, 0.14, M(0xe8e4d6), i * 6, 0, e[0]);
    });
    var wlm = M(0xffffff, { map: photoTex('tex_walll.jpg', L / 3, 1) }), wrm = M(0xffffff, { map: photoTex('tex_wallr.jpg', L / 3, 1) });
    var wl = box(base, 0.25, HL, L, [wlm, wlm, M(C.wallL), M(C.wallL), M(C.wallL), M(C.wallL)], -W / 2 - 0.125, HL / 2, L / 2);
    var wr = box(base, 0.25, HR, L, [wrm, wrm, M(C.wallR), M(C.wallR), M(C.wallR), M(C.wallR)], W / 2 + 0.125, HR / 2, L / 2);
    box(base, 0.33, 0.08, L, M(0xddd9cf), -W / 2 - 0.125, HL + 0.04, L / 2);
    box(base, 0.33, 0.08, L, M(0xc6bea3), W / 2 + 0.125, HR + 0.04, L / 2);
    // hedge and trees behind the left wall, villas on both sides
    var hm = M(0xd6ecc4, { map: hedgeTex }), hm2 = M(0xf0ffe0, { map: hedgeTex });
    var hlt = hedgeTex.clone(); hlt.repeat.set(24, 1); var hml = M(0xd6ecc4, { map: hlt });
    box(base, 1.6, 2.2, L - 6, hml, -W / 2 - 1.2, HL + 0.9, L / 2);
    for (var i = 0; i < 46; i++) sph(base, 0.9 + rnd() * 0.5, i % 2 ? hm : hm2, -W / 2 - 0.9 - rnd() * 0.6, HL + 1.6 + rnd() * 0.7, 3 + i * 1.62, 0.8);
    function villa(x, s, w, d, h, roof) {
      box(base, w, h, d, M(0xefe9dc), x, h / 2, s);
      var r = add(base, new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.74, 1.8, 4), M(roof)), x, h + 0.9, s); r.rotation.y = Math.PI / 4;
    }
    villa(W / 2 + 12, 14, 11, 13, 5.6, 0xb5563c); villa(W / 2 + 12.5, 38, 12, 14, 6, 0xc9b58f); villa(W / 2 + 12, 64, 11, 13, 5.6, 0xb5563c);
    villa(-W / 2 - 12, 16, 12, 14, 6.6, 0xc9b58f); villa(-W / 2 - 12.5, 42, 12, 15, 7, 0xb5563c); villa(-W / 2 - 12, 66, 11, 13, 6.4, 0xc9b58f);
    function tree(g, x, s, h, r) {
      var tm = M(C.trunk), kk = g === prop ? K : 1, z = -s * kk;
      cyl(g, 0.055 * r, 0.1 * r, h, tm, x, h / 2, s, 8);
      for (var i = 0; i < 3; i++) { var a0 = i * 2.1 + rnd(); tube(g, new THREE.Vector3(x, h * 0.85, z), new THREE.Vector3(x + Math.cos(a0) * r * 0.5, h + r * 0.35, z + Math.sin(a0) * r * 0.5), 0.035 * r, tm); }
      var cw = r * 2.9, ch = cw * 580 / 860, rot = rnd() * 3;
      for (var i = 0; i < 3; i++) { var m = new THREE.Mesh(new THREE.PlaneGeometry(cw, ch), treeMat); m.position.set(x, h - r * 0.25 + ch / 2, z); m.rotation.y = rot + i * Math.PI / 3; g.add(m); }
      var sh = new THREE.Mesh(new THREE.SphereGeometry(r * 1.05, 10, 8), castOnly); sh.scale.y = 0.5; sh.position.set(x, h + r * 0.55, z); sh.castShadow = true; g.add(sh);
    }
    function palm(g, x, s, h) {
      var tm = M(0x7d6a55); var kk = g === prop ? K : 1;
      for (var i = 0; i < 6; i++) cyl(g, 0.15 - i * 0.008, 0.17 - i * 0.008, h / 6 + 0.02, tm, x + Math.sin(i * 0.5) * 0.04, h / 12 + i * h / 6, s, 8);
      var fm = M(0x4f7d3a, { side: THREE.DoubleSide, flatShading: true }), fm2 = M(0x6a9648, { side: THREE.DoubleSide, flatShading: true });
      for (var i = 0; i < 13; i++) {
        var a = i * 2.4, droop = 0.25 + (i % 3) * 0.28, len = 2.1 + rnd() * 0.5;
        var geo = new THREE.PlaneGeometry(0.5, len, 1, 5), p = geo.attributes.position;
        for (var j = 0; j < p.count; j++) { var t = (p.getY(j) + len / 2) / len; p.setXYZ(j, p.getX(j) * (1 - t * 0.85), t * len * Math.cos(droop + t * 0.9) - Math.abs(p.getX(j)) * 0.4, t * len * Math.sin(droop + t * 0.9)); }
        geo.computeVertexNormals(); var m = new THREE.Mesh(geo, i % 2 ? fm : fm2); m.position.set(x, h, -s * kk); m.rotation.y = a; m.castShadow = true; g.add(m);
      }
      sph(g, 0.22, tm, x, h, s);
    }
    tree(base, W / 2 + 3, 46, 5, 2.4); tree(base, -W / 2 - 4, 6, 6, 2.6);
    tree(base, W / 2 + 4, L + 14, 5, 2.6); tree(base, -6, L + 15, 5.5, 2.8);
    tree(base, 5, -15, 5, 2.6); tree(base, -9, -14, 5.5, 2.6);
    // telecom chamber cover seen in the photographs
    flat(base, 1.5, 1.3, M(0x9a968c), 2.45, 0.006, 8.6); flat(base, 0.95, 0.8, M(0x2f2a26), 2.45, 0.012, 8.6);

    /* ---------- proposal ---------- */
    var Y = 0.014;
    // play strip surfacing, x from -3.5 to 0; the 3.5 m route on the right keeps its pavers
    [[6, 22, C.teal], [26, 44, C.coral], [48, 60, C.sky], [64, 74, 0x8fb866]].forEach(function (z) {
      flat(prop, 3.5, z[1] - z[0], epdm(z[2]), -1.75, Y, (z[0] + z[1]) / 2, 'paint');
    });
    [[0, 6], [22, 26], [44, 48], [60, 64], [74, 80]].forEach(function (z) {
      flat(prop, 3.5, z[1] - z[0], epdm(0x86b35f), -1.75, Y, (z[0] + z[1]) / 2, 'paint');
    });
    // playful inlays
    [[-2.3, 9.5, 1.3, 0x86b35f], [-1.0, 13, 0.9, C.cream], [-2.5, 18.5, 1.1, C.tealD], [-1.1, 29, 1.0, C.sun], [-2.4, 40.5, 1.2, C.cream], [-1.0, 50.5, 0.9, C.sun], [-2.6, 57.5, 0.8, C.cream]]
      .forEach(function (d) { disc(prop, d[2], epdm(d[3]), d[0], Y + 0.003, d[1], 'paint'); });
    // the 3.5 m route is relaid in new interlock: herringbone, two-tone, with a grey edge course
    var newPav = tex(canvas(512, 512, function (g, w, h) {
      g.fillStyle = '#7a5a4c'; g.fillRect(0, 0, w, h); var u = 32;
      for (var y = -1; y < 17; y++) for (var x = -1; x < 17; x++) {
        var m = (((x + y) % 4) + 4) % 4; if (m !== 0 && m !== 2) continue;
        var v = 0.92 + rnd() * 0.16, sandy = rnd() < 0.22;
        g.fillStyle = sandy ? 'rgb(' + Math.round(205 * v) + ',' + Math.round(170 * v) + ',' + Math.round(132 * v) + ')' : 'rgb(' + Math.round(176 * v) + ',' + Math.round(112 * v) + ',' + Math.round(90 * v) + ')';
        if (m === 0) g.fillRect(x * u + 1.5, y * u + 1.5, 2 * u - 3, u - 3); else g.fillRect(x * u + 1.5, y * u + 1.5, u - 3, 2 * u - 3);
      }
    }), 3.5 / 1.6, L / 1.6);
    flat(prop, 3.5, 80, M(0xffffff, { map: newPav }), 1.75, 0.009, 40, 'paint');
    flat(prop, 0.2, 80, M(0x8d8f92), 3.4, 0.011, 40, 'paint');
    // route markings: scooter and cycle track for children
    var white = M(C.white), yellow = M(C.sun);
    flat(prop, 0.12, 72, yellow, 0.1, Y, 40, 'paint');
    for (var s = 5; s < 75; s += 2.4) flat(prop, 0.1, 1.1, white, 1.8, Y, s, 'paint');
    [24, 46, 62].forEach(function (zs) { for (var k = 0; k < 6; k++) flat(prop, 0.42, 2.2, white, 0.55 + k * 0.52, Y + 0.002, zs, 'paint'); });
    disc(prop, 1.25, white, 1.8, Y + 0.002, 36, 'paint', 1.1); disc(prop, 0.55, M(C.teal), 1.8, Y + 0.002, 36, 'paint');
    for (var k = 0; k < 28; k++) flat(prop, 0.23, 0.23, ((k % 14) + (k > 13 ? 1 : 0)) % 2 ? white : M(C.dark), 0.3 + (k % 14) * 0.23, Y + 0.002, 6.5 + (k > 13 ? 0.23 : 0), 'paint');
    // murals: right wall in colour, left wall repainted with a low band
    var mural = tex(canvas(2048, 256, function (g, w, h) {
      g.fillStyle = '#f1e6cf'; g.fillRect(0, 0, w, h);
      var cols = ['#1f9a94', '#f2b632', '#e8694a', '#3d7fc1', '#17294d'];
      for (var b = 0; b < 4; b++) {                                   // dunes and waves
        g.fillStyle = ['#e9c98b', '#7fc6c0', '#3d7fc1', '#1f9a94'][b]; g.beginPath(); g.moveTo(0, h);
        for (var x = 0; x <= w; x += 16) g.lineTo(x, h * (0.42 + b * 0.15) + Math.sin(x / (70 + b * 23) + b * 2) * (20 - b * 3));
        g.lineTo(w, h); g.fill();
      }
      for (var i = 0; i < 9; i++) {                                    // suns, kites, dhow sails
        var cx = 110 + i * 225, cy = 58 + (i % 3) * 16; g.fillStyle = cols[i % 5];
        if (i % 3 === 0) { g.beginPath(); g.arc(cx, cy, 34, 0, 7); g.fill(); }
        else if (i % 3 === 1) { g.beginPath(); g.moveTo(cx, cy - 40); g.lineTo(cx + 30, cy); g.lineTo(cx, cy + 46); g.lineTo(cx - 30, cy); g.fill(); }
        else { g.beginPath(); g.moveTo(cx - 6, cy + 60); g.lineTo(cx - 6, cy - 44); g.lineTo(cx + 58, cy + 60); g.fill(); g.fillStyle = '#17294d'; g.fillRect(cx - 40, cy + 62, 110, 12); }
      }
    }));
    var mw = new THREE.Mesh(new THREE.PlaneGeometry(L - 14, 2.3), M(0xffffff, { map: mural })); mw.rotation.y = -Math.PI / 2; mw.position.set(W / 2 - 0.012, 1.4, -L / 2); mw.userData.layer = 'paint'; mw.receiveShadow = true; prop.add(mw);
    var lw = new THREE.Mesh(new THREE.PlaneGeometry(L - 1, HL - 0.05), M(0xf6f3ea)); lw.rotation.y = Math.PI / 2; lw.position.set(-W / 2 + 0.01, HL / 2, -L / 2); lw.userData.layer = 'paint'; lw.receiveShadow = true; prop.add(lw);
    var lb = new THREE.Mesh(new THREE.PlaneGeometry(L - 1, 0.5), M(C.teal)); lb.rotation.y = Math.PI / 2; lb.position.set(-W / 2 + 0.014, 0.27, -L / 2); lb.userData.layer = 'paint'; prop.add(lb);

    // shade sails over the three play zones
    function sail(s0, s1, hs, col) {
      var cs = [V(-3.25, hs[0], s0), V(0.15, hs[1], s0), V(-3.25, hs[2], s1), V(0.15, hs[3], s1)];
      var geo = new THREE.PlaneGeometry(1, 1, 10, 10), p = geo.attributes.position;
      for (var i = 0; i < p.count; i++) {
        var u = p.getX(i) + 0.5, v = p.getY(i) + 0.5;
        var a = cs[0].clone().lerp(cs[1], u), b = cs[2].clone().lerp(cs[3], u); a.lerp(b, v);
        a.y -= 0.22 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v); p.setXYZ(i, a.x, a.y, a.z);
      }
      geo.computeVertexNormals();
      var sm = M(col, { side: THREE.DoubleSide }); sm.emissive = new THREE.Color(col); sm.emissiveIntensity = 0.38; glowSail.push(sm);
      var m = new THREE.Mesh(geo, sm); m.castShadow = true; prop.add(m);
      var pm = M(C.navy);
      cs.forEach(function (c) { var q = c.clone(); q.y = 0; tube(prop, q, new THREE.Vector3(c.x, c.y + 0.25, c.z), 0.07, pm); });
    }
    sail(7, 21, [4.4, 3.5, 3.5, 4.4], C.cream); sail(49, 59, [4.4, 3.5, 3.5, 4.4], C.cream);

    // ghaf trees in seat planters, at the breaks between zones
    function ghaf(x, s) {
      cyl(prop, 0.95, 0.95, 0.42, M(0xd8cdb4), x, 0.21, s, 24); cyl(prop, 0.8, 0.8, 0.06, M(0x6b5b45), x, 0.43, s, 24);
      tree(prop, x, s, 3.2, 1.7);
    }
    ghaf(-1.9, 24); ghaf(-1.9, 46); ghaf(-1.9, 62); ghaf(-2.2, 3.4); ghaf(-2.2, 77);

    // greenery: shrub beds along the hedge-side wall, climbers on trellis over the long wall, bougainvillea, vines on the pergola
    var gA = M(0xd9f0c2, { map: hedgeTex }), gB = M(0xf4ffdc, { map: hedgeTex }), gC = M(0xb9d6a6, { map: hedgeTex }), pink = M(0xc8447f, { flatShading: true }), soil = M(0x5a4a3a);
    function blob(x, y, s, r, mat, sx, sy) { var m = add(prop, new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat), x, y, s); m.scale.set(sx || 1, sy || 0.8, 1); m.rotation.y = rnd() * 3; return m; }
    [[7, 21], [27, 43], [49, 59]].forEach(function (z) {
      box(prop, 0.36, 0.12, z[1] - z[0], soil, -3.32, 0.06, (z[0] + z[1]) / 2);
      for (var q = z[0] + 0.3; q < z[1]; q += 0.5) { var r = 0.24 + rnd() * 0.16; blob(-3.28 + rnd() * 0.06, 0.1 + r * 0.75, q, r, [gA, gB, gC][Math.floor(rnd() * 3)]); if (rnd() < 0.18) blob(-3.2, 0.5 + rnd() * 0.2, q + 0.2, 0.1, [pink, M(0xf2b632, { flatShading: true })][Math.floor(rnd() * 2)]); }
    });
    [13, 25.5, 38, 50.5, 63, 74].forEach(function (c) {
      box(prop, 0.05, 2.6, 7.6, M(0x2f5a2c), W / 2 - 0.03, 1.4, c);
      var gt = hedgeTex.clone(); gt.repeat.set(3, 1); gt.needsUpdate = true; var gp = new THREE.Mesh(new THREE.PlaneGeometry(8.4 * K, 2.75), M(0xe6f7d2, { map: gt })); gp.rotation.y = -Math.PI / 2; gp.position.set(W / 2 - 0.07, 1.42, -c * K); gp.receiveShadow = true; prop.add(gp);
      for (var q = 0; q < 26; q++) blob(W / 2 - 0.08, 0.25 + rnd() * 2.4, c - 4.2 + rnd() * 8.4, 0.3 + rnd() * 0.22, [gA, gB, gC][q % 3], 0.22, 1).rotation.y = 0;
      for (var q = 0; q < 10; q++) blob(W / 2 - 0.02, HR + 0.05 + rnd() * 0.15, c - 4 + q * 0.9, 0.3, gB, 0.5, 0.6).rotation.y = 0;
    });
    [10, 31, 52, 70].forEach(function (c) { for (var q = 0; q < 9; q++) blob(-W / 2 + 0.1 + rnd() * 0.2, HL - 0.25 + rnd() * 0.5, c - 1.6 + rnd() * 3.2, 0.28 + rnd() * 0.2, q % 3 ? pink : gA, 0.7, 0.8); });
    for (var q = 0; q < 26; q++) blob(-3.3 + rnd() * 3.1, 2.92, 64.8 + rnd() * 8.6, 0.3 + rnd() * 0.2, q % 4 ? gB : gA, 1, 0.35);
    [[-0.75, 22.6], [-0.75, 25.4], [-0.75, 44.6], [-0.75, 47.4], [-0.75, 60.6], [-0.75, 63.4], [-0.7, 4.2], [-0.7, 76.2]].forEach(function (d) { cyl(prop, 0.5, 0.5, 0.1, M(0x5a4a3a), d[0], 0.05, d[1], 16); tree(prop, d[0], d[1], 4.1, 1.45); });
    [[-3.0, 27.3], [-2.95, 33.6], [-0.75, 36.4], [-3.0, 43.2], [-3.0, 9], [-3.0, 56.5], [-3.0, 70]].forEach(function (d) { cyl(prop, 0.45, 0.45, 0.1, M(0x5a4a3a), d[0], 0.05, d[1], 16); tree(prop, d[0], d[1], 3.9, 1.5); });
    // green arches spanning the lane, 4.6 m clear, planted with bougainvillea and climbers
    [5, 23.5, 45, 61, 76].forEach(function (c, ai) {
      var am = M(C.navy), hA = 4.6;
      [-3.38, 3.38].forEach(function (x) { tube(prop, V(x, 0, c), V(x, hA, c), 0.06, am); for (var q = 0; q < 16; q++) blob(x + (x < 0 ? 0.12 : -0.12), 0.3 + q * 0.27, c + (rnd() - 0.5) * 0.5, 0.2 + rnd() * 0.12, [gA, gB, gC][q % 3], 0.6, 1).rotation.y = 0; });
      tube(prop, V(-3.38, hA, c), V(3.38, hA, c), 0.06, am); tube(prop, V(-3.38, hA, c + 0.9), V(3.38, hA, c + 0.9), 0.04, am);
      for (var q = 0; q < 44; q++) { var u = rnd(); blob(-3.3 + u * 6.6, hA + 0.05 - rnd() * 0.25 - (rnd() < 0.25 ? rnd() * 0.6 : 0), c + rnd() * 0.9, 0.22 + rnd() * 0.16, q % 5 === 0 ? pink : [gA, gB, gC][q % 3], 1, 0.6); }
    });
    palm(prop, -3.0, 1.2, 5.2); palm(prop, -1.2, 0.8, 4.4); palm(prop, -3.0, 79, 5.2); palm(prop, -1.2, 79.3, 4.4);
    // benches
    var wood = M(C.wood), steel = M(C.steel), dark = M(C.dark);
    function bench(x, s, ry) {
      var g = new THREE.Group(); g.position.set(x, 0, -s * K); g.rotation.y = ry || 0; prop.add(g);
      box(g, 1.6, 0.06, 0.45, wood, 0, 0.45, 0); box(g, 1.6, 0.4, 0.05, wood, 0, 0.75, 0.22);
      box(g, 0.06, 0.45, 0.4, dark, -0.7, 0.22, 0); box(g, 0.06, 0.45, 0.4, dark, 0.7, 0.22, 0);
    }
    bench(-3.1, 21.9, Math.PI / 2); bench(-3.1, 26.4, Math.PI / 2); bench(-3.1, 44.2, Math.PI / 2); bench(-3.1, 48.0, Math.PI / 2); bench(-3.1, 60.4, Math.PI / 2);

    // toddler garden
    var teal = M(C.teal), coral = M(C.coral), sun = M(C.sun), sky = M(C.sky), cream = M(C.cream), navy = M(C.navy);
    [[-2.3, 9.5, 0.95, 0x6fa84f], [-2.5, 18.5, 0.8, C.tealD]].forEach(function (d) {
      var m = new THREE.Mesh(new THREE.SphereGeometry(d[2], 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), epdm(d[3])); m.scale.y = 0.55; add(prop, m, d[0], 0.01, d[1]);
    });
    (function house(x, s) {
      [[-0.65, -0.65], [0.65, -0.65], [-0.65, 0.65], [0.65, 0.65]].forEach(function (c) { box(prop, 0.09, 1.5, 0.09, cream, x + c[0], 0.75, s + c[1]); });
      box(prop, 1.4, 0.55, 0.05, teal, x, 0.4, s + 0.66); box(prop, 0.05, 0.55, 1.4, sun, x - 0.66, 0.4, s);
      var r1 = box(prop, 1.0, 0.06, 1.6, coral, x - 0.4, 1.75, s); r1.rotation.z = 0.6; var r2 = box(prop, 1.0, 0.06, 1.6, coral, x + 0.4, 1.75, s); r2.rotation.z = -0.6;
    })(-2.2, 13.5);
    (function slide(x, s) {
      [[-0.4, 0], [0.4, 0], [-0.4, 0.8], [0.4, 0.8]].forEach(function (c) { box(prop, 0.08, 1.7, 0.08, navy, x + c[0], 0.85, s + c[1]); });
      box(prop, 0.9, 0.06, 0.9, wood, x, 0.95, s + 0.4);
      var ch = box(prop, 0.6, 0.05, 2.3, sun, x, 0.5, s - 1.0); ch.rotation.x = -0.42;
      [-0.32, 0.32].forEach(function (o) { var r = box(prop, 0.05, 0.22, 2.3, sun, x + o, 0.6, s - 1.0); r.rotation.x = -0.42; });
      for (var i = 0; i < 4; i++) box(prop, 0.7, 0.05, 0.08, steel, x, 0.2 + i * 0.22, s + 0.95 + (3 - i) * 0.12);
    })(-1.3, 17.6);
    [[-1.1, 10.6, C.coral], [-0.9, 12.0, C.sky]].forEach(function (d) {
      cyl(prop, 0.07, 0.07, 0.4, dark, d[0], 0.2, d[1]); sph(prop, 0.3, M(d[2]), d[0], 0.55, d[1], 0.7); sph(prop, 0.14, M(d[2]), d[0], 0.78, d[1] + 0.22);
    });

    // swing bay
    (function swing(x, s) {
      var a = s - 1.9, b = s + 1.9, h = 2.1;
      [a, b].forEach(function (e) { tube(prop, V(x - 0.9, 0, e), V(x, h, e), 0.06, navy); tube(prop, V(x + 0.9, 0, e), V(x, h, e), 0.06, navy); });
      tube(prop, V(x, h, a), V(x, h, b), 0.07, navy);
      [s - 1.0, s + 0.1].forEach(function (c, i) {
        tube(prop, V(x, h, c - 0.22), V(x + 0.25, 0.55, c - 0.22), 0.012, steel); tube(prop, V(x, h, c + 0.22), V(x + 0.25, 0.55, c + 0.22), 0.012, steel);
        box(prop, 0.2, 0.04, 0.5, i ? coral : teal, x + 0.25, 0.55, c);
      });
      tube(prop, V(x, h, s + 0.85), V(x, 0.7, s + 0.85), 0.012, steel); tube(prop, V(x, h, s + 1.45), V(x, 0.7, s + 1.45), 0.012, steel);
      var bk = cyl(prop, 0.42, 0.34, 0.14, sun, x, 0.66, s + 1.15, 20);
    })(-1.8, 30);
    // climbing tower with net and slide
    (function tower(x, s) {
      [[-0.75, -0.75], [0.75, -0.75], [-0.75, 0.75], [0.75, 0.75]].forEach(function (c) { box(prop, 0.11, 2.3, 0.11, navy, x + c[0], 1.15, s + c[1]); });
      box(prop, 1.6, 0.08, 1.6, wood, x, 0.9, s);
      var rf = add(prop, new THREE.Mesh(new THREE.ConeGeometry(1.35, 0.7, 4), M(C.teal)), x, 2.6, s); rf.rotation.y = Math.PI / 4;
      [[0, 0.76, 1.5, 0.05], [0, -0.76, 1.5, 0.05]].forEach(function (p) { box(prop, p[2], 0.6, p[3], sun, x + p[0], 1.3, s + p[1]); });
      var net = tex(canvas(128, 128, function (g, w, h) { g.clearRect(0, 0, w, h); g.strokeStyle = '#17294d'; g.lineWidth = 5; for (var i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, h); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); } }));
      var nm = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.25), M(0xffffff, { map: net, transparent: true, side: THREE.DoubleSide, alphaTest: 0.3 }));
      nm.position.set(x, 0.48, -(s + 1.15) * K); nm.rotation.x = 0.6; prop.add(nm);
      var ch = box(prop, 0.62, 0.05, 2.0, coral, x, 0.48, s - 1.75); ch.rotation.x = -0.44;
      [-0.33, 0.33].forEach(function (o) { var r = box(prop, 0.05, 0.22, 2.0, coral, x + o, 0.58, s - 1.75); r.rotation.x = -0.44; });
    })(-1.8, 40.2);

    // games court
    var hop = tex(canvas(128, 512, function (g, w, h) {
      g.clearRect(0, 0, w, h); g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      var cells = [[32, 480, 1], [96, 480, 2], [64, 416, 3], [32, 352, 4], [96, 352, 5], [64, 288, 6], [32, 224, 7], [96, 224, 8], [64, 160, 9], [64, 80, 10]];
      cells.forEach(function (c, i) { g.fillStyle = ['#f2b632', '#f3ead6', '#e8694a', '#f3ead6'][i % 4]; g.fillRect(c[0] - 30, c[1] - 30, 60, 60); g.fillStyle = '#17294d'; g.fillText(c[2], c[0], c[1]); });
    }));
    flat(prop, 1.1, 4.4, M(0xffffff, { map: hop, transparent: true }), -2.6, Y + 0.004, 51.6, 'paint');
    [[-1.0, 50.5], [-1.2, 53.4]].forEach(function (d) { disc(prop, 0.75, M(C.sun), d[0], Y + 0.006, d[1], 'paint', 0.55); disc(prop, 0.55, dark, d[0], Y + 0.006, d[1], 'paint'); });
    [[-2.9, 55.4, 0.2, C.coral], [-2.3, 55.9, 0.32, C.sun], [-1.7, 55.5, 0.44, C.teal], [-1.1, 56.0, 0.32, C.cream], [-0.6, 55.5, 0.2, C.coral]].forEach(function (d) { cyl(prop, 0.24, 0.26, d[2], M(d[3]), d[0], d[2] / 2, d[1], 16); });
    box(prop, 0.14, 0.1, 3.0, wood, -2.2, 0.32, 58.2, 0.25); box(prop, 0.2, 0.3, 0.2, navy, -2.5, 0.15, 57.0); box(prop, 0.2, 0.3, 0.2, navy, -1.85, 0.15, 59.4);

    // family majlis: pergola, benches, table, drinking fountain, string lights
    (function majlis(s0, s1) {
      var xs = [-3.2, -0.3], hh = 2.7;
      [s0, (s0 + s1) / 2, s1].forEach(function (s) { xs.forEach(function (x) { box(prop, 0.12, hh, 0.12, wood, x, hh / 2, s); }); box(prop, 3.3, 0.14, 0.1, wood, -1.75, hh, s); });
      xs.forEach(function (x) { box(prop, 0.1, 0.14, (s1 - s0) * K + 0.4, wood, x, hh - 0.14, (s0 + s1) / 2); });
      for (var s = s0; s <= s1 + 0.01; s += 0.45) box(prop, 3.5, 0.05, 0.12, M(0xc79b68), -1.75, hh + 0.1, s);
      bench(-3.1, s0 + 2, Math.PI / 2); bench(-3.1, s0 + 5, Math.PI / 2); bench(-3.1, s0 + 8, Math.PI / 2); bench(-0.5, s0 + 3.5, -Math.PI / 2); bench(-0.5, s0 + 6.5, -Math.PI / 2);
      cyl(prop, 0.55, 0.55, 0.06, wood, -1.8, 0.62, s0 + 5, 20); cyl(prop, 0.08, 0.2, 0.6, dark, -1.8, 0.3, s0 + 5);
      for (var i = 0; i <= 14; i++) { var t = i / 14, b = sph(prop, 0.05, new THREE.MeshLambertMaterial({ color: 0xfff1c9, emissive: 0xffc866, emissiveIntensity: 0.2 }), -3.1 + t * 2.7, hh - 0.22 - 0.25 * Math.sin(Math.PI * t), s0 + 1 + (i % 2) * 7.5 + t * 0.5); b.castShadow = false; glow.push(b.material); }
    })(64.6, 73.6);
    cyl(prop, 0.16, 0.2, 0.9, M(0x9aa7ad), -2.9, 0.45, 61.0, 14); cyl(prop, 0.24, 0.16, 0.08, M(0x9aa7ad), -2.9, 0.92, 61.0, 14);

    // gateways: removable bollards across the route, planters across the play strip, name totems, scooter hoops
    function totem(s, txt, flip) {
      var t = tex(canvas(256, 768, function (g, w, h) {
        g.fillStyle = '#17294d'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2b632'; g.fillRect(0, 0, w, 26);
        g.fillStyle = '#f3ead6'; g.font = 'bold 60px sans-serif'; g.textAlign = 'center'; g.fillText('SIKKA', w / 2, 130); g.fillText('PARK', w / 2, 200);
        g.fillStyle = '#f2b632'; g.font = 'bold 34px sans-serif'; g.fillText(txt, w / 2, 290);
        g.fillStyle = '#f3ead6'; g.font = '26px sans-serif'; g.fillText('Jumeirah 2', w / 2, 340);
      }));
      var mats = [navy, navy, navy, navy, M(0xffffff, { map: t }), M(0xffffff, { map: t })];
      box(prop, 0.75, 2.4, 0.16, mats, -0.45, 1.2, s, flip ? Math.PI : 0);
    }
    [[1.6, 'Street 26A', true], [78.4, 'Street 24A', false]].forEach(function (e) {
      [0.7, 1.8, 2.9].forEach(function (x) { cyl(prop, 0.09, 0.09, 0.95, M(C.sun), x, 0.47, e[0], 14); cyl(prop, 0.095, 0.095, 0.1, navy, x, 0.82, e[0], 14); });
      box(prop, 1.9, 0.5, 0.6, M(0xd8cdb4), -2.3, 0.25, e[0]);
      for (var i = 0; i < 4; i++) sph(prop, 0.36, i % 2 ? M(C.leaf2) : M(0x4e7d3f), -3.0 + i * 0.47, 0.62, e[0], 0.8);
      totem(e[0], e[1], e[2]);
    });
    for (var i = 0; i < 4; i++) { var tr = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.025, 8, 20, Math.PI), steel); tr.position.set(-1.6 + i * 0.5, 0, -4.9 * K); tr.rotation.y = Math.PI / 2; tr.castShadow = true; prop.add(tr); }
    [[-3.25, 5.6], [-3.25, 75.2]].forEach(function (b) { cyl(prop, 0.2, 0.17, 0.75, M(0x4f5a60), b[0], 0.37, b[1], 14); });

    // light columns: warm, shielded, 4 m
    [5.5, 23.2, 45.2, 61.2, 75.5].forEach(function (s) {
      cyl(prop, 0.05, 0.07, 4, navy, -3.2, 2, s, 10); box(prop, 0.7, 0.05, 0.14, navy, -2.9, 4.0, s);
      var mat = new THREE.MeshLambertMaterial({ color: 0xfff1c9, emissive: 0xffc866, emissiveIntensity: 0.15 }); glow.push(mat);
      var b = box(prop, 0.4, 0.05, 0.12, mat, -2.7, 3.96, s); b.castShadow = false;
      var pl = new THREE.PointLight(0xffc978, 0, 20, 1.6); pl.position.set(-2.4, 3.8, -s * K); prop.add(pl); lamps.push(pl);
    });

    // people, for scale
    function person(x, s, h, shirt, legs, ry, sit) {
      if (opts.people === false) return;
      var g = new THREE.Group(); g.position.set(x, sit ? -0.28 * h : 0, -s * K); g.rotation.y = ry || 0; prop.add(g);
      var k = h / 1.7, sk = M([0xd9a67c, 0xb98058, 0xe6bd97][Math.floor(rnd() * 3)]);
      var l = M(legs), t = M(shirt);
      [-0.09, 0.09].forEach(function (o) { var m = cyl(g, 0.065 * k, 0.055 * k, 0.8 * k, l, o * k, 0.4 * k, 0, 8); if (sit) { m.rotation.x = -1.2; m.position.set(o * k, 0.75 * k, 0.28 * k); } });
      cyl(g, 0.15 * k, 0.17 * k, 0.6 * k, t, 0, 1.1 * k, 0, 10); sph(g, 0.115 * k + 0.02, sk, 0, 1.56 * k, 0);
      sph(g, 0.12 * k + 0.02, M(0x2c2320), 0, 1.6 * k, 0.02, 0.85);
      [-0.2, 0.2].forEach(function (o) { var a = cyl(g, 0.04 * k, 0.04 * k, 0.5 * k, t, o * k, 1.1 * k, 0, 6); a.rotation.z = o > 0 ? 0.15 : -0.15; });
    }
    person(-1.9, 11.2, 0.95, C.sun, C.navy, 0.6); person(-0.7, 19.6, 1.0, 0xffffff, 0x333333, -2.4); person(-2.3, 20.8, 1.72, 0xf0ece4, 0x3b4252, 2.2);
    person(1.5, 19, 1.15, C.coral, C.navy, 3.1); person(-0.6, 33.5, 1.25, C.sky, 0x333333, 1.2); person(-2.9, 36.5, 1.2, 0xff8fab, C.navy, -1.2);
    person(-1.6, 52, 1.1, C.teal, 0x333333, 0.4); person(2.0, 43, 1.3, C.sun, C.navy, 0.1); person(1.6, 44.2, 1.68, 0xf0ece4, 0x4a4a4a, 0.05);
    person(-3.1, 66.6, 1.7, 0xf0ece4, 0x3b4252, Math.PI / 2, true); person(-3.1, 69.9, 1.62, 0x8a6f9e, 0x2f2f2f, Math.PI / 2, true); person(-0.5, 68.1, 1.7, 0x2f4f6f, 0x2f2f2f, -Math.PI / 2, true);

    /* ---------- light ---------- */
    var hemi = new THREE.HemisphereLight(0xffffff, 0xb59f85, 1); scene.add(hemi);
    var sunL = new THREE.DirectionalLight(0xfff2dc, 1); sunL.position.set(-22, 46, -L / 2 + 14); sunL.target.position.set(0, 0, -L / 2); scene.add(sunL); scene.add(sunL.target);
    sunL.castShadow = true; sunL.shadow.mapSize.set(opts.shadow || 2048, opts.shadow || 2048);
    var sc = sunL.shadow.camera; sc.left = -46; sc.right = 46; sc.top = 14; sc.bottom = -14; sc.near = 5; sc.far = 110; sunL.shadow.bias = -0.0006; sunL.shadow.normalBias = 0.03;
    scene.fog = new THREE.Fog(0xdfe7ec, 90, 320);
    function setTime(t) {
      var e = t === 'evening';
      scene.background = new THREE.Color(e ? 0x1a2542 : 0xd7e4ee); scene.fog.color.set(e ? 0x1a2542 : 0xdfe7ec);
      hemi.intensity = e ? 0.55 : 2.1; hemi.color.set(e ? 0x8fa4d8 : 0xffffff); hemi.groundColor.set(e ? 0x3a3550 : 0xb59f85);
      sunL.intensity = e ? 0.25 : 2.4; sunL.color.set(e ? 0x9fb4ff : 0xfff2dc);
      lamps.forEach(function (p) { p.intensity = e ? 55 : 0; });
      glow.forEach(function (m) { m.emissiveIntensity = e ? 2.2 : 0.15; });
      treeMat.color.set(e ? 0x4a5672 : 0xffffff);
      glowSail.forEach(function (m) { m.emissiveIntensity = e ? 0.1 : 0.38; });
    }
    setTime('day');
    return { scene: scene, base: base, prop: prop, setTime: setTime, sun: sunL, hemi: hemi, lamps: lamps, wallL: wl, wallR: wr };
  }
  window.Sikka = { L: L, W: W, HL: HL, HR: HR, ZONES: ZONES, build: build };
})();
