"use strict";

/* ==========================================================
   CONFIG: everything personal lives here. Edit only this part.
   ========================================================== */
const CONFIG = {
  name: "RII",
  from: "DETH",
  passcode: "2604", // digits only

  // Put your files in assets/images/ and write the path, e.g. "assets/images/us.jpg".
  // Leave src empty ("") to show a styled placeholder.
  // focus (optional) picks which part stays visible when a photo is cropped: "across% down%".
  lockPhoto: { src: "assets/images/us-close.jpg", alt: "A photo of us", focus: "50% 45%" },
  cameraPhoto: { src: "assets/images/beach-hug.jpg", alt: "The two of us by the sea", focus: "50% 75%" },

  // Add as many as you like. The caption is written under the photo.
  memories: [
    { src: "assets/images/beach-hug.jpg", caption: "just us and the sea" },
    { src: "assets/images/garden-mirror.jpg", caption: "our mirror photo", focus: "50% 45%" },
    { src: "assets/images/us-close.jpg", caption: "my favorite face", focus: "50% 45%" },
    { src: "assets/images/kiss.jpg", caption: "this one ♡" },
    { src: "assets/images/silly-faces.jpg", caption: "silly faces" },
    { src: "assets/images/pout.jpg", caption: "you and your pout" },
    { src: "assets/images/red-boat.jpg", caption: "our boat day", focus: "50% 85%" },
    { src: "assets/images/boat-laugh.jpg", caption: "you make me smile", focus: "50% 80%" },
    { src: "assets/images/by-the-sea.jpg", caption: "by the sea with you", focus: "50% 100%" },
    { src: "assets/images/room-mirror.jpg", caption: "matching with you", focus: "50% 100%" },
    { src: "assets/images/cheek-to-cheek.jpg", caption: "close to you", focus: "50% 50%" },
  ],

  // Between the backticks you can press Enter to start a new line.
  letter: `I'm sorry.

I know I made you angry, and you have every right to feel that way. I'm sorry for my problem that i made. That was my fault, and I'm not going to make excuses for it.

I should have thought about how it would make you feel. You matter to me, and I hate that I hurt you.

I want to do better, and I want to show you that with what I do, not just with words. When you're ready to talk, I'm ready to listen.`,
  secretMessage: `Will you give me one more chance?

You don't have to answer now. Take all the time you need ♡`,

  // Use your own file (video: "video/song.mp4") or a YouTube link (youtube: "https://..."). Add more { } lines to give Previous and Next more songs.
  // Without a file or a real link, a small music-box lullaby plays instead.
  songs: [
    { video: "video/IMG_6099.MP4", title: "Perfect", artist: "Ed Sheeran" },
  ],

  // Plays in a loop on every page. A video file works too: only its sound is used.
  // Leave src empty ("") for no background sound. volume goes from 0 to 1 (iPhones ignore it).
  backgroundSound: { src: "video/IMG_6098.MP4", volume: 0.6 },

  sorrySeconds: 7, // how long "Sorry, one chance" stays before the gifts appear
};

/* ==========================================================
   HELPERS
   ========================================================== */
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

// Seeded random, so every torn edge keeps the same shape on each visit.
function seeded(seed) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const toPath = (points) => "M" + points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";

/* ==========================================================
   TORN PAPER
   ========================================================== */
// Offsets for one ragged edge: slow waves plus fine fibres.
function ragged(count, amp, rand) {
  const knots = Array.from({ length: Math.ceil(count / 7) + 2 }, () => rand() * 2 - 1);
  return Array.from({ length: count + 1 }, (_, i) => {
    const p = i / 7, k = Math.floor(p), f = p - k, s = f * f * (3 - 2 * f);
    const wave = knots[k] * (1 - s) + knots[k + 1] * s;
    return amp * (wave * 0.7 + (rand() * 2 - 1) * 0.3);
  });
}

// sides: which of top/right/bottom/left are torn. Returns the paper face and
// the paler inner fibre that shows along a rip.
function tornRect(w, h, sides, amp, seed) {
  const rand = seeded(seed);
  const face = [], edge = [];
  const runs = [
    ["top", 0, 0, 1, 0, w, 0, -1],
    ["right", w, 0, 0, 1, h, 1, 0],
    ["bottom", w, h, -1, 0, w, 0, 1],
    ["left", 0, h, 0, -1, h, -1, 0],
  ];
  for (const [side, x, y, dx, dy, length, nx, ny] of runs) {
    const torn = sides.includes(side);
    const count = torn ? Math.max(8, Math.round(length / 5)) : 1;
    const offsets = torn ? ragged(count, amp, rand) : [0, 0];
    offsets.forEach((o, i) => {
      const along = (length * i) / count;
      const px = x + dx * along, py = y + dy * along;
      const fibre = torn ? 1.5 + rand() * amp * 0.7 : 0;
      face.push([px + nx * o, py + ny * o]);
      edge.push([px + nx * (o + fibre), py + ny * (o + fibre)]);
    });
  }
  return { face: toPath(face), edge: toPath(edge) };
}

const SIDES = {
  all: ["top", "right", "bottom", "left"],
  sides: ["left", "right"],
  "top-left": ["top", "left"],
};

function setupTornPaper() {
  const draw = (el) => {
    const w = el.offsetWidth, h = el.offsetHeight;
    if (!w || !h) return;
    const amp = Math.min(6, 2 + Math.min(w, h) / 70);
    const shape = tornRect(w, h, SIDES[el.dataset.torn] || SIDES.all, amp, +el.dataset.seed || 1);
    el.querySelector(":scope > .torn-shape").innerHTML =
      `<path class="edge" d="${shape.edge}"/><path class="face" filter="url(#fx-paper)" d="${shape.face}"/>`;
  };
  const observer = new ResizeObserver((entries) => entries.forEach((e) => draw(e.target)));
  $$("[data-torn]").forEach((el) => {
    el.insertAdjacentHTML("afterbegin", '<svg class="torn-shape" aria-hidden="true"></svg>');
    draw(el);
    observer.observe(el);
  });
}

// Two layered sheets ripped diagonally across a corner of the page.
function setupCorners() {
  $$("[data-corner]").forEach((el) => {
    const rand = seeded(+el.dataset.corner);
    // The bottom-right corner is mirrored here, not with a CSS rotate, which breaks the paper lighting.
    const place = (points) => toPath("flip" in el.dataset ? points.map(([x, y]) => [400 - x, 400 - y]) : points);
    const sheet = (reach, amp) => {
      const count = 90, offsets = ragged(count, amp, rand);
      const face = [[0, 0]], edge = [[0, 0]];
      offsets.forEach((o, i) => {
        const t = i / count, u = 1 - t;
        // curve from the top edge to the left edge
        const x = u * u * reach + 2 * u * t * reach * 0.44;
        const y = t * t * reach * 0.94 + 2 * u * t * reach * 0.4;
        const fibre = 3 + rand() * 7;
        face.push([x + o * 0.7, y + o * 0.7]);
        edge.push([x + (o + fibre) * 0.7, y + (o + fibre) * 0.7]);
      });
      return { face: place(face), edge: place(edge) };
    };
    const under = sheet(396, 11), over = sheet(318, 13);
    el.innerHTML = `<svg viewBox="0 0 400 400">
      <path fill="#FBF3FF" d="${under.edge}"/><path fill="url(#p-dots)" filter="url(#fx-paper)" d="${under.face}"/>
      <g style="filter:drop-shadow(0 3px 5px rgba(75,34,99,.35))">
        <path fill="#FBF3FF" d="${over.edge}"/><path fill="#DAB4F9" filter="url(#fx-paper)" d="${over.face}"/>
      </g></svg>`;
  });
}

/* ==========================================================
   SCALLOPED FRAMES
   ========================================================== */
function setupScallops() {
  $$("[data-scallop]").forEach((el) => {
    const n = +el.dataset.scallop, r = 88, bump = r * Math.sin(Math.PI / n) * 1.04;
    const at = (i) => {
      const a = (i / n) * Math.PI * 2;
      return `${(100 + r * Math.cos(a)).toFixed(2)} ${(100 + r * Math.sin(a)).toFixed(2)}`;
    };
    let d = `M${at(0)}`;
    for (let i = 1; i <= n; i++) d += `A${bump.toFixed(2)} ${bump.toFixed(2)} 0 0 1 ${at(i)}`;
    el.insertAdjacentHTML("afterbegin", `<svg viewBox="0 0 200 200" aria-hidden="true">
      <path d="${d}Z" fill="#DAB4F9" filter="url(#fx-paper)"/>
      <circle cx="100" cy="100" r="81" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="6 5" stroke-linecap="round"/>
    </svg>`);
  });
}

/* ==========================================================
   STARS
   ========================================================== */
// x and y in % of the page, size in px. "wide" stars are left out on phones.
const STARS = [
  { x: 34, y: 8, size: 46, color: "yellow", tilt: -14 },
  { x: 57, y: 5, size: 30, color: "purple", tilt: 12, wide: true },
  { x: 73, y: 10, size: 58, color: "purple", tilt: 16, wide: true },
  { x: 93, y: 8, size: 48, color: "yellow", tilt: -10 },
  { x: 96, y: 38, size: 34, color: "purple", tilt: 20 },
  { x: 4, y: 52, size: 40, color: "yellow", tilt: 18 },
  { x: 7, y: 84, size: 62, color: "purple", tilt: -16 },
  { x: 24, y: 94, size: 36, color: "yellow", tilt: 10 },
  { x: 45, y: 95, size: 44, color: "purple", tilt: -8, wide: true },
  { x: 66, y: 92, size: 52, color: "yellow", tilt: 14 },
  { x: 29, y: 26, size: 26, color: "purple", tilt: 24, wide: true },
  { x: 95, y: 58, size: 28, color: "yellow", tilt: -20, wide: true },
];

function setupStars() {
  document.getElementById("stars").innerHTML = STARS.map((s, i) => `
    <span class="star${s.wide ? " star--wide" : ""}"
      style="--x:${s.x}%;--y:${s.y}%;--s:${s.size};--r:${s.tilt}deg;--c:var(--star-${s.color});--t:${5 + (i % 4)}s;--d:${-i * 1.3}s">
      <svg><use href="#star"/></svg></span>`).join("");
}

/* ==========================================================
   PHOTOS
   ========================================================== */
// Fills a slot with the photo, or with a placeholder if it is missing or fails to load.
function fillPhoto(slot, photo, label = "your photo<br>goes here") {
  const alt = photo.alt || photo.caption || "A photo of us";
  slot.classList.remove("has-photo");
  slot.innerHTML = `<span>${label}</span>`;
  if (!photo.src) return;
  const img = new Image();
  img.alt = alt;
  if (photo.focus) img.style.objectPosition = photo.focus;
  img.onload = () => { if (img.parentNode === slot) slot.classList.add("has-photo"); };
  img.onerror = () => img.remove();
  img.src = photo.src;
  slot.append(img);
}

/* ==========================================================
   FLOATING HEARTS
   ========================================================== */
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

function floatHearts(el, count = 14, parent = document.body) {
  if (reducedMotion.matches) return;
  const box = el.getBoundingClientRect();
  for (let i = 0; i < count; i++) {
    const heart = document.createElement("span");
    heart.className = "fly";
    heart.innerHTML = '<svg aria-hidden="true"><use href="#heart"/></svg>';
    const vars = {
      x: `${box.left + box.width * Math.random()}px`,
      y: `${box.top + box.height * (0.3 + Math.random() * 0.6)}px`,
      s: `${16 + Math.random() * 26}px`,
      dx: `${Math.random() * 160 - 80}px`,
      dy: `${-160 - Math.random() * 260}px`,
      rot: `${Math.random() * 80 - 40}deg`,
      t: `${1.6 + Math.random() * 1.6}s`,
      d: `${Math.random() * 0.9}s`,
    };
    for (const key in vars) heart.style.setProperty(`--${key}`, vars[key]);
    heart.addEventListener("animationend", () => heart.remove());
    parent.append(heart);
  }
}

/* ==========================================================
   MOVING BETWEEN SCREENS
   ========================================================== */
const hooks = {}; // hooks.<screen id> = { enter, leave }
let current = "lock";

function go(id) {
  if (id === current) return;
  hooks[current]?.leave?.();
  $(`#${current}`).classList.remove("is-active");
  current = id;
  const screen = $(`#${id}`);
  screen.scrollTop = 0;
  screen.classList.add("is-active");
  screen.focus({ preventScroll: true });
  hooks[id]?.enter?.();
}

$$("[data-go]").forEach((el) => el.addEventListener("click", () => go(el.dataset.go)));

/* ==========================================================
   BACKGROUND SOUND
   ========================================================== */
// Browsers block sound until the visitor taps or types, so it starts on the first tap or key.
const backgroundSound = { hush() {} }; // hush(true) pauses it while a song plays

function setupBackgroundSound() {
  const { src, volume = 1 } = CONFIG.backgroundSound;
  if (!src) return;
  const button = $("#sound"), audio = new Audio(src);
  let wanted = true, hushed = false;
  audio.loop = true;
  audio.volume = volume;

  const sync = () => {
    if (wanted && !hushed && !document.hidden) audio.play().catch(() => { /* blocked until the first tap */ });
    else audio.pause();
  };
  const paint = () => {
    button.classList.toggle("is-off", audio.paused);
    button.setAttribute("aria-label", audio.paused ? "Turn sound on" : "Turn sound off");
  };

  button.addEventListener("click", () => { wanted = audio.paused; sync(); });
  document.addEventListener("click", sync);
  document.addEventListener("keydown", (e) => { if (!button.contains(e.target)) sync(); });
  document.addEventListener("visibilitychange", sync);
  audio.addEventListener("play", paint);
  audio.addEventListener("pause", paint);
  audio.addEventListener("error", () => { button.hidden = true; });

  backgroundSound.hush = (on) => {
    if (on === hushed) return;
    hushed = on;
    button.hidden = on || !!audio.error;
    sync();
  };
  button.hidden = false;
  paint();
  sync();
}

/* ==========================================================
   SCREEN 1: PASSCODE
   ========================================================== */
function setupLock() {
  const passcode = String(CONFIG.passcode);
  const boxes = $("#boxes"), status = $("#lock-status"), keypad = $("#keypad");
  let entered = "", busy = false;

  boxes.innerHTML = '<span class="box"></span>'.repeat(passcode.length);
  keypad.innerHTML = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "back", "0", "enter"].map((k) => {
    if (k === "back") return `<button class="key" type="button" data-key="back" aria-label="Delete"><svg aria-hidden="true"><use href="#i-back"/></svg></button>`;
    if (k === "enter") return `<button class="key" type="button" data-key="enter" aria-label="Unlock"><svg aria-hidden="true"><use href="#i-check"/></svg></button>`;
    return `<button class="key" type="button" data-key="${k}">${k}</button>`;
  }).join("");

  const show = () => $$(".box", boxes).forEach((box, i) => {
    box.classList.toggle("is-full", i < entered.length);
    box.classList.toggle("is-next", i === entered.length);
  });

  const press = (key) => {
    if (busy || current !== "lock") return;
    if (key === "back") entered = entered.slice(0, -1);
    else if (key === "enter") return check();
    else if (entered.length < passcode.length) entered += key;
    status.textContent = "";
    show();
  };

  const check = () => {
    busy = true;
    if (entered === passcode) {
      boxes.classList.add("is-right");
      status.textContent = "hi, it's you ♡";
      floatHearts(boxes, 10);
      setTimeout(() => go("question"), 750);
      return;
    }
    status.textContent = entered.length < passcode.length ? `it needs ${passcode.length} numbers ♡` : "not quite, try again ♡";
    boxes.classList.add("is-wrong");
    setTimeout(() => {
      boxes.classList.remove("is-wrong");
      entered = "";
      busy = false;
      show();
    }, 560);
  };

  keypad.addEventListener("click", (e) => {
    const key = e.target.closest(".key");
    if (!key) return;
    press(key.dataset.key);
    if (e.detail) key.blur(); // after a mouse or touch press, so Enter on the keyboard does not repeat it
  });

  document.addEventListener("keydown", (e) => {
    if (current !== "lock" || e.ctrlKey || e.metaKey || e.altKey) return;
    const key = /^\d$/.test(e.key) ? e.key : { Backspace: "back", Enter: "enter" }[e.key];
    if (!key || e.repeat) return;
    if (key === "enter" && document.activeElement.closest(".key")) return; // the focused key handles it
    e.preventDefault();
    const button = $(`[data-key="${key}"]`, keypad);
    button.classList.add("is-down");
    setTimeout(() => button.classList.remove("is-down"), 130);
    press(key);
  });

  show();
}

/* ==========================================================
   SCREEN 4: SORRY
   ========================================================== */
const CUT_FONTS = ['"Alfa Slab One"', '"Lobster"', '"Bangers"', '"Abril Fatface"', '"Chewy"', '"Special Elite"', '"Sniglet"'];
const CUT_PAPERS = [
  ["#9B6FC4", "#FFF8E3"],
  ["#FFF8E3", "#6B1F2A"],
  ["repeating-linear-gradient(45deg, #FFE089 0 8px, #FFD261 8px 16px)", "#4B2263"],
  ["radial-gradient(circle, #fff 22%, transparent 25%) 0 0 / 16px 16px, #F7A8C4", "#4B2263"],
  ["#4B2263", "#FFD04F"],
  ["repeating-linear-gradient(0deg, transparent 0 11px, #CDE3F5 11px 13px), #fff", "#D64C80"],
  ["repeating-linear-gradient(90deg, rgba(155,111,196,.4) 0 9px, transparent 9px 18px), repeating-linear-gradient(0deg, rgba(155,111,196,.4) 0 9px, transparent 9px 18px), #FBF4FF", "#6B1F2A"],
  ["#EC5A6B", "#FFFDF6"],
];

function setupRansom() {
  $$("[data-ransom]").forEach((el) => {
    const from = +el.dataset.from;
    const rand = seeded(from + 3);
    const jag = () => (rand() * 7).toFixed(1);
    el.innerHTML = [...el.dataset.ransom].map((letter, i) => {
      if (letter === " ") return '<span class="cut-gap"></span>';
      const n = i + from, [bg, ink] = CUT_PAPERS[(n * 3) % CUT_PAPERS.length];
      const clip = `polygon(${jag()}% ${jag()}%, 50% ${jag()}%, ${100 - jag()}% ${jag()}%, ${100 - jag()}% 55%, ${100 - jag()}% ${100 - jag()}%, 45% ${100 - jag()}%, ${jag()}% ${100 - jag()}%, ${jag()}% 48%)`;
      const tilt = ((i % 2 ? 1 : -1) * (3 + rand() * 7)).toFixed(1);
      return `<span class="cut" style="--r:${tilt}deg;--y:${(rand() * 0.2 - 0.1).toFixed(2)}em;--wait:${(0.35 + n * 0.13).toFixed(2)}s">
        <span style='--bg:${bg};--ink:${ink};--f:${CUT_FONTS[n % CUT_FONTS.length]}, cursive;--clip:${clip}'>${letter}</span></span>`;
    }).join("");
  });
}

const petals = {
  frame: 0,
  start() {
    if (reducedMotion.matches) return;
    cancelAnimationFrame(this.frame);
    const canvas = $("#petals"), ctx = canvas.getContext("2d");
    const ratio = Math.min(devicePixelRatio || 1, 2);
    const w = innerWidth, h = innerHeight;
    canvas.width = w * ratio;
    canvas.height = h * ratio;
    ctx.scale(ratio, ratio);
    const colors = ["#F7A8C4", "#FFC4D8", "#DAB4F9", "#FFE0EA"];
    const pieces = Array.from({ length: Math.min(45, 16 + w / 45) }, (_, i) => ({
      x: Math.random() * w, y: -20 - Math.random() * h,
      speed: 60 + Math.random() * 50, size: 11 + Math.random() * 9,
      spin: Math.random() * 1.6 - 0.8, angle: Math.random() * 6, color: colors[i % colors.length],
    }));
    let last = performance.now();
    const draw = (now) => {
      const dt = Math.max(0, Math.min(0.04, (now - last) / 1000));
      last = now;
      ctx.clearRect(0, 0, w, h);
      for (const p of pieces) {
        p.y += p.speed * dt;
        p.x += Math.sin(now / 900 + p.angle) * 26 * dt;
        if (p.y > h + 20) { p.y = -20; p.x = Math.random() * w; }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle + (p.spin * now) / 1000);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size / 2, p.size / 3.4, 0, 0, 7);
        ctx.fill();
        ctx.restore();
      }
      this.frame = requestAnimationFrame(draw);
    };
    this.frame = requestAnimationFrame(draw);
  },
  stop() { cancelAnimationFrame(this.frame); },
};

let sorryTimer, petalTimer;
hooks.sorry = {
  enter() {
    clearTimeout(petalTimer);
    petals.start();
    sorryTimer = setTimeout(() => go("gifts"), CONFIG.sorrySeconds * 1000);
  },
  leave() {
    clearTimeout(sorryTimer);
    petalTimer = setTimeout(() => petals.stop(), 600); // keep falling while the screen fades
  },
};

/* ==========================================================
   POP-UPS
   ========================================================== */
function setupDialogs() {
  $$("dialog").forEach((dialog) => dialog.addEventListener("click", (e) => {
    if (e.target === dialog || e.target.closest("[data-close]")) dialog.close();
  }));
}

/* ==========================================================
   SCREEN 6: MEMORIES
   ========================================================== */
function setupMemories() {
  const photos = CONFIG.memories;
  const mem = $("#mem"), form = $("#search"), query = $("#query"), button = $("#search-go"), results = $("#results"), grid = $("#grid");
  const colors = ["#3F78DC", "#DB4A40", "#E98A15", "#3F78DC", "#35995B", "#DB4A40", "#E98A15", "#35995B"];
  $("#memories-title").innerHTML = [..."Memories"].map((l, i) => `<span aria-hidden="true" style="color:${colors[i]}">${l}</span>`).join("");

  photos.forEach((photo, i) => {
    const item = document.createElement("li");
    item.style.setProperty("--i", i);
    item.innerHTML = '<button class="polaroid" type="button"><span class="photo-slot"></span><span class="script"></span></button>';
    const slot = $(".photo-slot", item);
    fillPhoto(slot, photo);
    slot.classList.add(`tone-${photo.src ? 0 : i % 4}`);
    $(".script", item).textContent = photo.caption || "";
    const open = $("button", item);
    open.setAttribute("aria-label", `Open photo ${i + 1}${photo.caption ? `: ${photo.caption}` : ""}`);
    open.addEventListener("click", () => openViewer(i));
    grid.append(item);
  });

  // Photo viewer
  const viewer = $("#viewer");
  let shown = 0;
  const showPhoto = (i) => {
    shown = (i + photos.length) % photos.length;
    fillPhoto($("#viewer-photo"), photos[shown]);
    $("#viewer-caption").textContent = photos[shown].caption || "";
  };
  const openViewer = (i) => {
    if (!photos.length) return;
    showPhoto(i);
    viewer.showModal();
  };
  $("#viewer-prev").addEventListener("click", () => showPhoto(shown - 1));
  $("#viewer-next").addEventListener("click", () => showPhoto(shown + 1));
  $("#viewer-prev").hidden = $("#viewer-next").hidden = photos.length < 2;
  viewer.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") showPhoto(shown - 1);
    if (e.key === "ArrowRight") showPhoto(shown + 1);
  });
  $("#surprise").addEventListener("click", () => openViewer(Math.floor(Math.random() * photos.length)));

  // Any search finds every photo
  const search = () => {
    const text = query.value.trim();
    $("#count").textContent = `${photos.length} ${photos.length === 1 ? "photo" : "photos"} found${text ? ` for “${text}”` : ""} ♡`;
    mem.classList.add("has-results");
    results.hidden = true; // hiding first restarts the photo animation
    void results.offsetWidth;
    results.hidden = false;
    button.hidden = true;
    query.blur();
    results.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "start" });
  };
  query.addEventListener("input", () => { button.hidden = !query.value.trim(); });
  form.addEventListener("submit", (e) => { e.preventDefault(); search(); });
  $$(".chip").forEach((chip) => chip.addEventListener("click", () => { query.value = chip.textContent; search(); }));

  hooks.memories = {
    enter() {
      query.value = "";
      button.hidden = results.hidden = true;
      mem.classList.remove("has-results");
    },
  };
}

/* ==========================================================
   SCREEN 7: LETTER
   ========================================================== */
let openSecret; // shows the secret message; the flowers screen calls it when it closes

function setupLetter() {
  const secret = $("#secret");
  let timer;
  $("#open-secret").addEventListener("click", () => go("flowers"));
  openSecret = () => {
    if (secret.open) return;
    secret.showModal();
    const burst = () => floatHearts($(".secret__card"), 12, secret);
    burst();
    timer = setInterval(burst, 1800);
  };
  secret.addEventListener("close", () => {
    clearInterval(timer);
    $$(".fly", secret).forEach((heart) => heart.remove());
  });
}

/* ==========================================================
   SCREEN 8: SONG
   ========================================================== */
// Both players share one shape: load, play, pause, seek, time, length, playing.

// A small music box that plays Brahms' Lullaby with no files or internet.
function createMusicBox(onEnd) {
  const C = 261.63, D = 293.66, E = 329.63, F = 349.23, G = 392, A = 440, B = 493.88, C2 = 523.25;
  const tune = [
    [E, .5], [E, .5], [G, 1.5], [E, .5], [E, 1], [G, 2], [E, .5], [G, .5], [C2, 1], [B, 1.5], [A, .5], [A, 1], [G, 1],
    [D, .5], [E, .5], [F, 1], [D, 1], [D, .5], [E, .5], [F, 2], [D, .5], [F, .5], [B, .5], [A, .5], [G, 1], [B, 1], [C2, 2],
    [C, .5], [C, .5], [C2, 2], [A, .5], [F, .5], [G, 2], [E, .5], [C, .5], [F, 1], [G, 1], [A, 1], [G, 2],
    [C, .5], [C, .5], [C2, 2], [A, .5], [F, .5], [G, 2], [E, .5], [C, .5], [F, 1], [E, 1], [D, 1], [C, 3],
  ];
  const beat = 0.62;
  let at = 0;
  const notes = tune.map(([pitch, beats]) => { const note = { pitch, at }; at += beats * beat; return note; });
  const length = at;
  let ctx, out, startedAt = 0, offset = 0, playing = false, endTimer;

  const time = () => (playing ? Math.min(length, offset + Math.max(0, ctx.currentTime - startedAt)) : offset);
  const silence = () => {
    clearTimeout(endTimer);
    if (!out) return;
    const old = out;
    old.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
    setTimeout(() => old.disconnect(), 200);
    out = null;
  };
  const pause = () => {
    if (!playing) return;
    offset = time();
    playing = false;
    silence();
  };
  const play = () => {
    if (playing) return;
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    ctx.resume();
    if (offset >= length - 0.05) offset = 0;
    out = ctx.createGain();
    out.gain.value = 0.32;
    out.connect(ctx.destination);
    startedAt = ctx.currentTime + 0.06;
    playing = true;
    for (const note of notes) {
      if (note.at < offset - 0.02) continue;
      const t = Math.max(ctx.currentTime, startedAt + note.at - offset);
      for (const [multiple, volume, fade] of [[2, 0.5, 1.5], [4, 0.14, 0.6], [1, 0.22, 1.1]]) {
        const osc = ctx.createOscillator(), env = ctx.createGain();
        osc.frequency.value = note.pitch * multiple;
        env.gain.setValueAtTime(0.0001, t);
        env.gain.exponentialRampToValueAtTime(volume, t + 0.012);
        env.gain.exponentialRampToValueAtTime(0.0001, t + fade);
        osc.connect(env).connect(out);
        osc.start(t);
        osc.stop(t + fade + 0.05);
      }
    }
    endTimer = setTimeout(() => { playing = false; offset = length; out = null; onEnd(); }, (length - offset) * 1000 + 100);
  };
  return {
    load() { pause(); offset = 0; },
    play, pause, time,
    seek(t) { const was = playing; pause(); offset = Math.max(0, Math.min(length, t)); if (was) play(); },
    length: () => length,
    playing: () => playing,
  };
}

// The YouTube player. onFail runs when the video cannot be shown here.
function createYouTube(onEnd, onFail, onChange) {
  let player, api, ready = false, videoId, wantPlay = false, timer, aim = null;

  const loadApi = () => (api ||= new Promise((resolve, reject) => {
    if (window.YT?.Player) return resolve();
    window.onYouTubeIframeAPIReady = resolve;
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.onerror = () => { api = null; script.remove(); reject(); };
    document.head.append(script);
  }));

  const fail = () => {
    clearTimeout(timer);
    const play = wantPlay;
    wantPlay = false;
    try { player?.destroy(); } catch { /* it never finished loading */ }
    player = null;
    ready = false;
    $("#video").querySelectorAll("#yt-host, iframe").forEach((el) => el.remove());
    $("#video").insertAdjacentHTML("afterbegin", '<div id="yt-host"></div>');
    videoId = null;
    onFail(play);
  };

  return {
    load(id, play) {
      wantPlay = play;
      aim = null;
      if (id === videoId && ready) { player.seekTo(0, true); if (play) player.playVideo(); return; }
      if (id === videoId) return;
      videoId = id;
      if (ready) return play ? player.loadVideoById(id) : player.cueVideoById(id);
      clearTimeout(timer);
      timer = setTimeout(() => { if (!ready && videoId) fail(); }, 12000);
      if (player) return; // still starting: onReady loads the newest id
      loadApi().then(() => {
        if (!videoId || player) return;
        const first = videoId;
        const mine = player = new YT.Player("yt-host", {
          width: "100%", height: "100%", videoId: first,
          playerVars: { rel: 0, playsinline: 1 },
          events: {
            onReady() {
              if (mine !== player) return;
              ready = true;
              clearTimeout(timer);
              if (videoId !== first) player.cueVideoById(videoId);
              if (wantPlay) player.playVideo();
            },
            onStateChange(e) {
              if (mine !== player) return;
              if (e.data === 1 && aim) aim.until = Date.now() + 2500;
              if (e.data === 0) { aim = null; onEnd(); }
              onChange();
            },
            onError() { if (mine === player) fail(); },
          },
        });
      }, () => { if (videoId) fail(); });
    },
    play() { wantPlay = true; if (ready) player.playVideo(); },
    pause() { wantPlay = false; if (ready) player.pauseVideo(); },
    seek(t) {
      if (!ready) return;
      player.seekTo(t, true);
      aim = { t, until: Date.now() + (player.getPlayerState() === 1 ? 2500 : Infinity) };
    },
    // While YouTube is still catching up with a seek, report where it is heading.
    time() {
      const now = (ready && player.getCurrentTime()) || 0;
      if (aim && (Math.abs(now - aim.t) < 1.5 || Date.now() > aim.until)) aim = null;
      return aim ? aim.t : now;
    },
    length: () => (ready && player.getDuration()) || 0,
    playing: () => (ready ? [1, 3].includes(player.getPlayerState()) : wantPlay),
  };
}

// Plays a video file from this website. onFail runs when the file is missing or can't play.
function createFilePlayer(onEnd, onFail, onChange) {
  const video = $("#song-video");
  let src, wantPlay = false;
  const play = () => { wantPlay = true; video.play().catch(() => onChange()); };
  video.addEventListener("ended", onEnd);
  for (const name of ["play", "pause", "loadedmetadata"]) video.addEventListener(name, () => onChange());
  video.addEventListener("error", () => { src = null; onFail(wantPlay); });
  return {
    load(file, start) {
      wantPlay = start;
      if (file !== src) { src = file; video.src = file; }
      else video.currentTime = 0;
      if (start) play();
    },
    play,
    pause() { wantPlay = false; video.pause(); },
    seek(t) { video.currentTime = t; },
    time: () => video.currentTime,
    length: () => video.duration || 0,
    playing: () => !video.paused && !video.ended,
  };
}

const youtubeId = (link = "") =>
  (/(?:youtu\.be\/|[?&]v=|\/(?:embed|shorts|live|v)\/)([\w-]{11})/.exec(link) || /^([\w-]{11})$/.exec(link.trim()) || [])[1];

function setupSong() {
  const list = CONFIG.songs.length ? CONFIG.songs : [{}];
  const seek = $("#seek"), playButton = $("#c-play"), heart = $("#c-heart"), repeat = $("#c-repeat");
  let index = 0, active, opened = false, dragging = false, ticker;
  let liked = {};
  try { liked = JSON.parse(localStorage.getItem("liked-songs")) || {}; } catch { /* storage is blocked: hearts last for this visit */ }

  const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const isOn = (button) => button.getAttribute("aria-pressed") === "true";
  const likeKey = () => list[index].video || list[index].youtube || "music-box";

  const paint = () => {
    const playing = active.playing(), length = active.length();
    backgroundSound.hush(playing);
    $("#song").classList.toggle("is-playing", playing);
    playButton.setAttribute("aria-label", playing ? "Pause" : "Play");
    $("use", playButton).setAttribute("href", playing ? "#i-pause" : "#i-play");
    const time = dragging ? (seek.value / 1000) * length : active.time();
    if (!dragging) seek.value = length ? (time / length) * 1000 : 0;
    seek.style.setProperty("--p", `${seek.value / 10}%`);
    seek.setAttribute("aria-valuetext", `${clock(time)} of ${clock(length)}`);
    $("#time-now").textContent = clock(time);
    $("#time-end").textContent = clock(length);
  };

  const ended = () => {
    if (isOn(repeat)) { active.seek(0); active.play(); }
    else if (index < list.length - 1) load(index + 1, true);
    paint();
  };

  const useMusicBox = (note) => {
    active = box;
    box.load();
    $("#music-box").hidden = false;
    $("#song-video").hidden = true;
    $("#video-note").replaceChildren(...note);
    $("#song-title").textContent = "Brahms' Lullaby";
    $("#song-artist").textContent = "Music box";
  };

  const box = createMusicBox(ended);
  const youtube = createYouTube(ended, (wantedPlay) => {
    const link = Object.assign(document.createElement("a"), {
      href: `https://www.youtube.com/watch?v=${youtubeId(list[index].youtube)}`, target: "_blank", rel: "noopener",
      textContent: `open “${list[index].title || "the song"}” on YouTube`,
    });
    useMusicBox(["The video can't play here, so here's a music box. You can also ", link, "."]);
    if (wantedPlay) box.play();
    paint();
  }, () => paint());
  const file = createFilePlayer(ended, (wantedPlay) => {
    if (active !== file) return;
    useMusicBox(["The video can't play here, so here's a music box."]);
    if (wantedPlay) box.play();
    paint();
  }, () => paint());

  const load = (i, play = false) => {
    index = (i + list.length) % list.length;
    const own = list[index].video, id = youtubeId(list[index].youtube);
    active?.pause();
    if (own || id) {
      active = own ? file : youtube;
      $("#music-box").hidden = true;
      $("#song-video").hidden = !own;
      $("#song-title").textContent = list[index].title || "";
      $("#song-artist").textContent = list[index].artist || "";
      active.load(own || id, play);
    } else {
      useMusicBox(["♪ your song goes here ♪"]);
      if (play) box.play();
    }
    heart.setAttribute("aria-pressed", String(!!liked[likeKey()]));
    paint();
  };

  playButton.addEventListener("click", () => { active.playing() ? active.pause() : active.play(); paint(); });
  // Previous restarts the song first, like a normal music player.
  $("#c-prev").addEventListener("click", () => {
    const play = active.playing();
    if (active.time() > 3 || list.length === 1) { active.seek(0); paint(); }
    else load(index - 1, play);
  });
  $("#c-next").addEventListener("click", () => {
    if (list.length === 1) { active.seek(0); active.play(); paint(); }
    else load(index + 1, active.playing());
  });
  repeat.addEventListener("click", () => repeat.setAttribute("aria-pressed", String(!isOn(repeat))));
  heart.addEventListener("click", () => {
    const on = !isOn(heart);
    heart.setAttribute("aria-pressed", String(on));
    liked[likeKey()] = on;
    try { localStorage.setItem("liked-songs", JSON.stringify(liked)); } catch { /* see above */ }
    if (on) floatHearts(heart, 9);
  });
  seek.addEventListener("input", () => { dragging = true; paint(); });
  seek.addEventListener("change", () => { active.seek((seek.value / 1000) * active.length()); dragging = false; });

  hooks.song = {
    enter() {
      // The song starts by itself each time this page opens.
      if (!opened) { opened = true; load(0, true); }
      else active.play();
      ticker = setInterval(paint, 250);
      paint();
    },
    leave() { clearInterval(ticker); active.pause(); paint(); },
  };
}

/* ==========================================================
   START
   ========================================================== */
$$("[data-config]").forEach((el) => { el.textContent = CONFIG[el.dataset.config]; });
$$("[data-photo]").forEach((el) => fillPhoto(el, CONFIG[el.dataset.photo]));
setupCorners();
setupStars();
setupScallops();
setupBackgroundSound();
setupLock();
setupRansom();
setupDialogs();
setupMemories();
setupLetter();
setupSong();
setupTornPaper();
