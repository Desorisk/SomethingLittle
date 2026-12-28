"use strict";

/* Shaders for the point flowers: square dots, soft light, and the swirl that builds them. */
const BouquetShaders = {
  vertex: `
    attribute vec3 tint;
    attribute float size;
    attribute vec2 seed;     // x: random, y: when this point arrives (0 = first)
    uniform float uBuild;    // seconds since the start
    uniform float uBuildTime;
    uniform float uPixels;   // screen pixels per unit at distance 1
    uniform float uGlow;     // 1 = shines by itself (the butterfly)
    varying vec3 vColor;

    void main() {
      // Each point flies in on a spiral, the lowest ones first.
      float flight = uBuildTime * 0.42;
      float start = seed.y * (uBuildTime - flight);
      float p = smoothstep(0.0, 1.0, (uBuild - start) / flight);
      float away = 1.0 - p;
      vec3 q = position;
      float turn = away * (3.5 + seed.x * 2.5);
      float c = cos(turn), s = sin(turn);
      q.xz = mat2(c, s, -s, c) * q.xz;
      float ring = seed.x * 6.2832 * 7.0;
      q += away * vec3(cos(ring) * (0.5 + 1.1 * seed.x), -1.3 + 1.1 * sin(ring * 3.1), sin(ring) * (0.5 + 1.1 * seed.x));

      vec4 view = modelViewMatrix * vec4(q, 1.0);
      gl_Position = projectionMatrix * view;

      vec3 n = normalize(normalMatrix * normal);
      vec3 eye = normalize(-view.xyz);
      if (dot(n, eye) < 0.0) n = -n;
      vec3 key = normalize(vec3(-0.45, 0.55, 0.75));
      float soft = clamp(dot(n, key) * 0.6 + 0.4, 0.0, 1.0);
      float rim = pow(1.0 - max(dot(n, eye), 0.0), 3.0);
      vec3 lit = tint * (0.56 + 0.56 * soft) + vec3(1.0, 0.72, 0.86) * rim * 0.09;
      lit = mix(lit, tint * 1.25, uGlow);

      float twinkle = 0.5 + 0.5 * sin(uBuild * 14.0 + seed.x * 300.0);
      vColor = mix(lit, vec3(1.0, 0.78, 0.9) * (0.35 + twinkle), away * 0.75);

      float hidden = step(uBuild, start);
      gl_PointSize = hidden > 0.5 ? 0.0 : max(1.0, size * uPixels / -view.z) * mix(1.0, 0.55 + 0.7 * twinkle, away);
      if (hidden > 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    }`,
  // Soft round light: the butterfly's glow and the sparks behind it
  glowVertex: `
    attribute float size;
    attribute float power;
    uniform float uPixels;
    varying float vPower;
    void main() {
      vec4 view = modelViewMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * view;
      gl_PointSize = size * uPixels / -view.z;
      vPower = power;
    }`,
  glowFragment: `
    varying float vPower;
    void main() {
      float r = length(gl_PointCoord - 0.5) * 2.0;
      gl_FragColor = vec4(vec3(0.3, 0.62, 1.0) * vPower * pow(max(0.0, 1.0 - r), 2.0), 1.0);
    }`,
  fragment: `
    varying vec3 vColor;
    void main() { gl_FragColor = vec4(vColor, 1.0); }`,
};
