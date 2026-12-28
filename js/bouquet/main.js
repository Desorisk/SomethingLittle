"use strict";

/* ==========================================================
   FLOWERS SCREEN
   Opens from the bouquet on the letter page, plays once and goes back by itself.
   ========================================================== */
(() => {
  const SECONDS = 15; // the whole show, from opening to leaving
  const BUILD = 4, ZOOM_IN = [6, 9.5], ZOOM_OUT = [11, 14];
  const THREE_URL = "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js";
  const THREE_HASH = "sha384-qOkzR5Ke/XkQxuGVJ9hpFEpDlcoLtWwVYhnJf06cLIZa2vaIptSqaubivErzmD5O";

  const screen = $("#flowers"), canvas = $("#flowers-canvas");
  const phone = matchMedia("(max-width: 760px), (pointer: coarse)").matches;
  const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

  let library, stage, frame = 0, last = 0, time = 0;
  const hand = { yaw: 0, pitch: 0, zoom: 1 };

  const loadThree = () => (library ||= new Promise((resolve, reject) => {
    const script = Object.assign(document.createElement("script"), { src: THREE_URL, integrity: THREE_HASH, crossOrigin: "anonymous" });
    script.onload = resolve;
    script.onerror = () => { library = null; script.remove(); reject(new Error("Three.js did not load")); };
    document.head.append(script);
  }));

  // Turns a list of dots into something Three.js can draw.
  function toPoints(cloud, material, rand) {
    const geometry = new THREE.BufferGeometry(), seed = new Float32Array(cloud.count * 2);
    for (let i = 0; i < cloud.count; i++) { seed[i * 2] = rand(); seed[i * 2 + 1] = cloud.order[i]; }
    const attribute = (name, data, width) => geometry.setAttribute(name, new THREE.BufferAttribute(new Float32Array(data), width));
    attribute("position", cloud.position, 3);
    attribute("normal", cloud.normal, 3);
    attribute("tint", cloud.color, 3);
    attribute("size", cloud.size, 1);
    attribute("seed", seed, 2);
    const points = new THREE.Points(geometry, material);
    points.frustumCulled = false; // points start far from where they end
    return points;
  }

  const SPARKS = 90;

  function createStage() {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
    renderer.setClearColor(0x0b0710, 1);
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
    const rand = seeded(26), uPixels = { value: 1 }, uBuild = { value: 0 };
    const dots = (build, glow) => new THREE.ShaderMaterial({
      vertexShader: BouquetShaders.vertex, fragmentShader: BouquetShaders.fragment, side: THREE.DoubleSide,
      uniforms: { uBuild: build, uBuildTime: { value: BUILD }, uPixels, uGlow: { value: glow } },
    });

    const bouquet = toPoints(BouquetShapes.buildBouquet(rand, phone ? 0.34 : 0.94), dots(uBuild, 0), rand);
    scene.add(bouquet);

    const butterfly = new THREE.Group(), blue = dots({ value: 100 }, 0.8), gap = phone ? 0.0085 : 0.006;
    const right = toPoints(BouquetShapes.buildWing(rand, gap), blue, rand), left = new THREE.Points(right.geometry, blue);
    left.frustumCulled = false;
    left.scale.x = -1;
    butterfly.scale.setScalar(0.85);
    butterfly.add(right, left, toPoints(BouquetShapes.buildButterflyBody(gap), blue, rand));
    scene.add(butterfly);

    // The glow is the first light, the sparks follow it.
    const light = new THREE.BufferGeometry(), sizes = new Float32Array(SPARKS + 1), power = new Float32Array(SPARKS + 1);
    const drift = Array.from({ length: SPARKS + 1 }, () => [rand() - 0.5, rand() - 0.5, rand() - 0.5]);
    for (let i = 0; i <= SPARKS; i++) {
      const age = i / SPARKS;
      sizes[i] = i ? 0.02 + 0.05 * rand() * (1 - age) : 1.5;
      power[i] = i ? 1.5 * (1 - age) : 0.42;
    }
    light.setAttribute("position", new THREE.BufferAttribute(new Float32Array((SPARKS + 1) * 3), 3));
    light.setAttribute("size", new THREE.BufferAttribute(sizes, 1));
    light.setAttribute("power", new THREE.BufferAttribute(power, 1));
    const glow = new THREE.Points(light, new THREE.ShaderMaterial({
      vertexShader: BouquetShaders.glowVertex, fragmentShader: BouquetShaders.glowFragment, uniforms: { uPixels },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    glow.frustumCulled = false;
    scene.add(glow);
    return { renderer, scene, camera, bouquet, butterfly, right, left, glow, drift, uPixels, uBuild };
  }

  const zoomAt = (t) => ease(...ZOOM_IN, t) * (1 - ease(...ZOOM_OUT, t));

  // Where the butterfly is: it spirals up while the bouquet is built, circles it, and visits the lily during the zoom.
  function flight(t) {
    const up = ease(0, BUILD + 0.6, t), angle = 3.9 + t * 1.75 - 0.35 * Math.max(0, t - BUILD), wide = 1.15 + 0.3 * up;
    const y = -2.2 + 3.3 * up + 0.22 * Math.sin(t * 2.3), near = zoomAt(t);
    const visit = [0.5 + 0.05 * Math.sin(t * 1.7), 1.62 + 0.05 * Math.sin(t * 2.6), 0.75 + 0.06 * Math.cos(t * 1.3)];
    return [Math.sin(angle) * wide, y, Math.cos(angle) * wide].map((q, i) => q * (1 - near) + visit[i] * near);
  }

  function resize() {
    if (!stage) return;
    const w = innerWidth, h = innerHeight, { renderer, camera, uPixels } = stage;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    uPixels.value = (canvas.height / 2) * camera.projectionMatrix.elements[5];
  }

  function draw() {
    const { renderer, scene, camera, bouquet, butterfly, right, left, glow, drift, uBuild } = stage, calm = reducedMotion.matches;
    const t = calm ? BUILD + 1.4 : time, zoom = calm ? 0 : zoomAt(t);
    uBuild.value = calm ? 100 : t;
    const yaw = bouquet.rotation.y = hand.yaw + (calm ? 0 : -1.1 + 1.85 * ease(0, SECONDS, t));

    const here = flight(t), next = flight(t + 0.06), flap = calm ? 0.35 : 0.35 + 0.75 * Math.sin(t * 15);
    butterfly.position.set(...here);
    // Head up, back towards the viewer, leaning the way it flies
    butterfly.rotation.set(1.0, 0, clamp((here[0] - next[0]) * 6, -0.6, 0.6) + 0.12 * Math.sin(t * 1.9));
    right.rotation.z = flap;
    left.rotation.z = -flap;
    const spot = glow.geometry.attributes.position;
    for (let i = 0; i <= SPARKS; i++) {
      const age = i / SPARKS, p = i ? flight(Math.max(0, t - age * 1.3)) : here, loose = i ? 0.05 + 0.3 * age : 0;
      spot.setXYZ(i, p[0] + drift[i][0] * loose, p[1] + drift[i][1] * loose - 0.12 * age, p[2] + drift[i][2] * loose);
    }
    spot.needsUpdate = true;

    // Far enough away for the bouquet to fit both the height and the width of the screen
    const slope = Math.tan((camera.fov * Math.PI) / 360);
    const fit = (high, wide) => Math.max(high / slope, wide / (slope * camera.aspect));
    const distance = (fit(2.35, 1.62) * (1 - zoom) + fit(0.74, 0.62) * zoom) * hand.zoom;
    const pitch = clamp(0.2 + 0.3 * zoom + hand.pitch, -1.2, 1.4);
    // Look at the whole bouquet, or at the lily, which turns with it
    const { HERO, DOME } = BouquetShapes, reach = 1.02, c = Math.cos(yaw), s = Math.sin(yaw);
    const x = (HERO[0] * c + HERO[2] * s) * reach * zoom, z = (HERO[2] * c - HERO[0] * s) * reach * zoom;
    const y = -0.36 * (1 - zoom) + (DOME[1] + HERO[1] * reach) * zoom;
    camera.position.set(x, y + Math.sin(pitch) * distance, z + Math.cos(pitch) * distance);
    camera.lookAt(x, y, z);
    renderer.render(scene, camera);
  }

  function tick(now) {
    time += Math.min(0.25, (now - last) / 1000); // a hidden tab does not use up the show
    last = now;
    if (time >= SECONDS) return go("letter");
    draw();
    frame = requestAnimationFrame(tick);
  }

  hooks.flowers = {
    async enter() {
      time = 0;
      Object.assign(hand, { yaw: 0, pitch: 0, zoom: 1 });
      try {
        await loadThree();
        stage ||= createStage();
      } catch (error) {
        console.warn("The flowers can't be shown here:", error);
        if (current === "flowers") go("letter");
        return;
      }
      if (current !== "flowers") return; // left while it was loading
      cancelAnimationFrame(frame);
      resize();
      last = performance.now();
      frame = requestAnimationFrame(tick);
    },
    leave() {
      cancelAnimationFrame(frame);
      // The secret message opens once the letter is back.
      setTimeout(() => { if (current === "letter") openSecret(); }, 700);
    },
  };
  // Gets the bouquet ready while the letter is being read, so it opens at once.
  let ready;
  hooks.letter = {
    enter() {
      clearTimeout(ready);
      ready = setTimeout(() => loadThree().then(() => { if (current === "letter") stage ||= createStage(); }).catch(() => { /* tried again on tap */ }), 900);
    },
    leave() { clearTimeout(ready); },
  };

  addEventListener("resize", () => { if (current === "flowers") resize(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && current === "flowers") go("letter"); });

  // One finger or the mouse turns the bouquet, two fingers or the wheel zoom.
  const fingers = new Map();
  const spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  const setZoom = (z) => { hand.zoom = clamp(z, 0.45, 1.8); };
  canvas.addEventListener("pointerdown", (e) => { canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); });
  canvas.addEventListener("pointermove", (e) => {
    const finger = fingers.get(e.pointerId);
    if (!finger) return;
    const before = fingers.size === 2 ? spread() : 0, dx = e.clientX - finger.x, dy = e.clientY - finger.y;
    finger.x = e.clientX;
    finger.y = e.clientY;
    if (before) setZoom((hand.zoom * before) / Math.max(1, spread()));
    else if (fingers.size === 1) { hand.yaw += dx * 0.008; hand.pitch = clamp(hand.pitch + dy * 0.006, -1.2, 1.2); }
  });
  for (const name of ["pointerup", "pointercancel"]) canvas.addEventListener(name, (e) => fingers.delete(e.pointerId));
  screen.addEventListener("wheel", (e) => { e.preventDefault(); setZoom(hand.zoom * Math.exp(e.deltaY * 0.001)); }, { passive: false });
})();
