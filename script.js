(() => {
  const canvas = document.getElementById("scene");
  const ctx = canvas.getContext("2d");
  const stage = document.getElementById("stage");
  const progressBar = document.getElementById("progressBar");
  const introLayer = document.getElementById("introLayer");
  const letterLayer = document.getElementById("letterLayer");
  const slideSixLayer = document.getElementById("slideSixLayer");
  const slideSevenLayer = document.getElementById("slideSevenLayer");
  const finalLayer = document.getElementById("finalLayer");
  const prevBtn = document.getElementById("prevBtn");
  const nextBtn = document.getElementById("nextBtn");
  const replayBtn = document.getElementById("replayBtn");
  const bgMusic = document.getElementById("bgMusic");
  const musicBtn = document.getElementById("musicBtn");
  const musicLabel = document.getElementById("musicLabel");

  let userPausedMusic = false;
  let musicMissing = false;

  if (bgMusic) {
    bgMusic.volume = 0.65;
    bgMusic.addEventListener("play", () => {
      musicBtn.classList.add("playing");
      musicBtn.setAttribute("aria-pressed", "true");
      if (musicLabel) musicLabel.textContent = "Playing";
    });
    bgMusic.addEventListener("pause", () => {
      musicBtn.classList.remove("playing");
      musicBtn.setAttribute("aria-pressed", "false");
      if (musicLabel && !musicMissing) musicLabel.textContent = "Music";
    });
    bgMusic.addEventListener("ended", () => {
      if (!userPausedMusic) {
        bgMusic.currentTime = 0;
        const p = bgMusic.play();
        if (p && typeof p.catch === "function") p.catch(() => {});
      }
    });
    bgMusic.addEventListener("error", () => {
      musicMissing = true;
      musicBtn.classList.remove("playing");
      musicBtn.setAttribute("aria-pressed", "false");
      musicBtn.title = "Place your MP3 named song.mp3 in the same folder";
      if (musicLabel) musicLabel.textContent = "Add MP3";
    });
  }

  function tryStartMusic() {
    if (!bgMusic || userPausedMusic || musicMissing) return;
    if (bgMusic.paused) {
      const p = bgMusic.play();
      if (p && typeof p.catch === "function") p.catch(() => {});
    }
  }

  if (musicBtn) {
    musicBtn.addEventListener("click", () => {
      if (!bgMusic || musicMissing) return;
      if (bgMusic.paused) {
        userPausedMusic = false;
        const p = bgMusic.play();
        if (p && typeof p.catch === "function") p.catch(() => {});
      } else {
        userPausedMusic = true;
        bgMusic.pause();
      }
    });
  }

  const TOTAL_SLIDES = 9;
  let currentSlide = 0;
  let lastFrame = performance.now();
  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  let flapOpen = 0;
  let letterRise = 0;
  let roseScale = 1;
  let envAlpha = 0;
  let roseAlpha = 0;
  let bloomAlpha = 0;
  let bloomTime = 0;
  let sparkAlpha = 1;

  function seededRand(seed) {
    const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  }

  const bgStars = Array.from({ length: 65 }, (_, i) => ({
    x: seededRand(i + 1),
    y: seededRand(i + 101),
    r: 0.65 + seededRand(i + 201) * 1.25,
    phase: seededRand(i + 301) * Math.PI * 2,
    speed: 0.7 + seededRand(i + 401) * 1.5
  }));

  const petals = Array.from({ length: 22 }, (_, i) => ({
    x: seededRand(i + 11) * 1.2 - 0.1,
    y: seededRand(i + 51) * 1.2 - 0.1,
    size: 7 + seededRand(i + 81) * 11,
    rot: seededRand(i + 121) * Math.PI * 2,
    rotSpeed: (seededRand(i + 151) - 0.5) * 1.4,
    vx: (seededRand(i + 181) - 0.5) * 0.025,
    vy: 0.02 + seededRand(i + 211) * 0.045,
    swayAmp: 0.015 + seededRand(i + 241) * 0.03,
    swayFreq: 1.0 + seededRand(i + 271) * 1.5,
    phase: seededRand(i + 301) * Math.PI * 2,
    isHeart: i % 3 === 0
  }));

  const whiteParticles = Array.from({ length: 34 }, (_, i) => ({
    x: seededRand(i + 501),
    y: seededRand(i + 601),
    size: 2.5 + seededRand(i + 701) * 5.5,
    vy: 0.015 + seededRand(i + 801) * 0.032,
    sway: seededRand(i + 901) * 0.025,
    phase: seededRand(i + 1001) * Math.PI * 2,
    kind: i % 4 === 0 ? "heart" : "dot"
  }));

  // Slides 4 & 5: 2D dot-matrix rose
  const roseDots = [];
  function buildRoseModel() {
    roseDots.length = 0;
    let idx = 0;
    const rings = [
      { r: 10, count: 16, color: "#5e060e" },
      { r: 20, count: 28, color: "#8c0b16" },
      { r: 30, count: 40, color: "#b81220" },
      { r: 41, count: 52, color: "#d91c2b" },
      { r: 52, count: 64, color: "#ff3344" },
      { r: 62, count: 72, color: "#c91422" },
      { r: 72, count: 78, color: "#e62233" },
      { r: 81, count: 82, color: "#ff4f5e" }
    ];
    rings.forEach((ring, ri) => {
      for (let i = 0; i < ring.count; i++) {
        const a = (i / ring.count) * Math.PI * 2;
        const lobeCount = ri < 3 ? 3 : 5;
        const petalWave = 1 + 0.14 * Math.sin(a * lobeCount + ri * 0.85);
        const ySquash = 0.82 - ri * 0.012;
        const x = Math.cos(a) * ring.r * petalWave;
        const y = Math.sin(a) * ring.r * petalWave * ySquash - 68;
        const rimHighlight = Math.sin(a * lobeCount + ri * 0.85) > 0.65;
        roseDots.push({
          x, y,
          size: 1.9 + seededRand(idx++) * 1.4,
          color: rimHighlight ? "#ff808c" : ring.color,
          phase: seededRand(idx + 500) * Math.PI * 2,
          part: "head"
        });
      }
    });
    for (let t = 0; t < 48; t++) {
      const theta = t * 0.38;
      const rad = 1.6 + t * 0.62;
      roseDots.push({
        x: Math.cos(theta) * rad,
        y: Math.sin(theta) * rad * 0.72 - 70,
        size: 1.8 + (t % 3) * 0.4,
        color: t < 16 ? "#420309" : t % 2 === 0 ? "#ff5c6a" : "#b80d1d",
        phase: t * 0.25,
        part: "head"
      });
    }
    for (let i = 0; i < 36; i++) {
      const t = (i / 35) * 2 - 1;
      roseDots.push({
        x: t * 34,
        y: -12 + Math.abs(t) * 14 + Math.sin(t * Math.PI * 2) * 3,
        size: 2.0,
        color: i % 2 === 0 ? "#48e069" : "#249c3e",
        phase: i * 0.2,
        part: "stem"
      });
    }
    for (let row = 0; row < 46; row++) {
      const p = row / 45;
      const cy = -4 + p * 168;
      const cx = Math.sin(p * 1.4) * 10 - p * 4;
      const thickness = 3;
      for (let col = -thickness; col <= thickness; col++) {
        if (Math.abs(col) === thickness && row % 2 === 0) continue;
        roseDots.push({
          x: cx + col * 2.1, y: cy,
          size: 1.8 + (col === 0 ? 0.5 : 0),
          color: col < 0 ? "#5ff07e" : col === 0 ? "#2db84e" : "#186b2b",
          phase: row * 0.14 + col,
          part: "stem"
        });
      }
    }
    function addLeaf(baseX, baseY, angle, len, widthLeaf, phaseOffset) {
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      for (let u = 0; u <= 1; u += 0.055) {
        const localW = Math.sin(u * Math.PI) * widthLeaf * (1 - 0.15 * u);
        const steps = Math.max(1, Math.round(localW / 3.8));
        for (let v = -steps; v <= steps; v++) {
          const frac = steps === 0 ? 0 : v / steps;
          const lx = u * len;
          const ly = frac * localW;
          const wx = baseX + lx * cos - ly * sin;
          const wy = baseY + lx * sin + ly * cos;
          const isVein = Math.abs(frac) < 0.18 || Math.abs(frac) > 0.88;
          roseDots.push({
            x: wx, y: wy,
            size: isVein ? 2.1 : 1.75,
            color: isVein ? "#6df589" : (v > 0 ? "#239e3f" : "#32c752"),
            phase: phaseOffset + u * 2.4 + frac,
            part: "leaf"
          });
        }
      }
    }
    addLeaf(0, 62, -2.55, 68, 22, 0.2);
    addLeaf(4, 78, -0.52, 62, 20, 1.4);
  }
  buildRoseModel();

  // Slide 7: High-density 3D layered point-cloud rose matching 163691.mp4
  // Stages:
  //  - Bud (closed layered cylinder/cup)
  //  - Opening (petals curl outward & ruffle into concentric 3D tiers)
  //  - Full bloom (dense stippled rose-pink petals, veined leaves, curved stem, mirror reflection)
  const videoRosePoints = [];
  function buildVideoRoseModel() {
    videoRosePoints.length = 0;
    const petalColors = ["#ffd9e4", "#f5a3ba", "#e87898", "#d4557a", "#b53a60", "#8a2344"];
    const leafColors = ["#7be09a", "#48b86d", "#2c8a4d", "#1c5e35"];

    // 7 concentric ruffled petal shells (inner heart -> outer peony/rose tiers)
    const tiers = [
      { petals: 3,  budR: 12,  openR: 26,  budH: -74, openH: -56, cup: 24, ruffle: 0.22, count: 220, tierIdx: 0 },
      { petals: 5,  budR: 20,  openR: 46,  budH: -68, openH: -48, cup: 32, ruffle: 0.30, count: 340, tierIdx: 1 },
      { petals: 6,  budR: 28,  openR: 68,  budH: -60, openH: -38, cup: 38, ruffle: 0.36, count: 440, tierIdx: 2 },
      { petals: 7,  budR: 35,  openR: 88,  budH: -50, openH: -26, cup: 42, ruffle: 0.42, count: 520, tierIdx: 3 },
      { petals: 8,  budR: 40,  openR: 106, budH: -38, openH: -12, cup: 44, ruffle: 0.46, count: 580, tierIdx: 4 },
      { petals: 9,  budR: 43,  openR: 118, budH: -24, openH: 4,   cup: 36, ruffle: 0.50, count: 520, tierIdx: 5 }
    ];

    let seed = 4000;
    tiers.forEach((tier) => {
      for (let i = 0; i < tier.count; i++) {
        seed++;
        const u = seededRand(seed);          // across petal width (0..1)
        const v = seededRand(seed + 9000);   // along petal height/curl (0..1)
        const pIdx = Math.floor(seededRand(seed + 18000) * tier.petals);
        const petalCenter = (pIdx / tier.petals) * Math.PI * 2 + tier.tierIdx * 0.42;
        const petalSpan = (Math.PI * 2 / tier.petals) * 1.28;
        const localAngle = (u - 0.5) * petalSpan;
        const theta = petalCenter + localAngle;

        // Scalloped / ruffled lip profile
        const edgeFactor = Math.cos(localAngle / (petalSpan * 0.5) * (Math.PI * 0.5));
        const scallop = 1 + Math.sin(u * Math.PI * 3) * 0.09 * v;
        const ruffleOffset = Math.sin(u * Math.PI * 5 + v * 3.2) * tier.ruffle * v * 14;

        // Bud position (tall, upright, slightly closed)
        const budRadius = tier.budR * (0.45 + 0.55 * v) * (0.78 + 0.22 * edgeFactor);
        const budX = Math.cos(theta) * budRadius;
        const budZ = Math.sin(theta) * budRadius;
        const budY = tier.budH - v * 46 * (0.65 + 0.35 * edgeFactor);

        // Open bloom position (3D curved petal cup + outward roll)
        const radProfile = Math.pow(v, 0.72) * tier.openR * scallop;
        const curlOut = Math.pow(v, 2.2) * 18;
        const openR = Math.max(2, radProfile + curlOut);
        const openX = Math.cos(theta) * openR + Math.cos(theta) * ruffleOffset * 0.35;
        const openZ = Math.sin(theta) * openR + Math.sin(theta) * ruffleOffset * 0.35;
        const openY = tier.openH - Math.sin(v * Math.PI * 0.85) * tier.cup + (1 - edgeFactor) * 10 * v + ruffleOffset * 0.25;

        // Color shading: brighter on outer rim & sunlit ridges, deeper rose in folds
        const shade = Math.min(1, Math.max(0, v * 0.75 + edgeFactor * 0.35 + (seededRand(seed + 27000) - 0.5) * 0.25));
        const cIdx = Math.min(petalColors.length - 1, Math.floor((1 - shade) * petalColors.length));
        const color = (v > 0.88 && edgeFactor > 0.7 && seededRand(seed + 31000) > 0.55)
          ? "#ffe8ef"
          : petalColors[cIdx];

        // Horizontal streak convergence origin
        const dir = seededRand(seed + 40000) > 0.5 ? 1 : -1;
        const startX = dir * (280 + seededRand(seed + 45000) * 420);
        const startY = openY + (seededRand(seed + 50000) - 0.5) * 90;
        const delay = seededRand(seed + 55000) * 0.28;

        videoRosePoints.push({
          budX, budY, budZ,
          openX, openY, openZ,
          startX, startY,
          delay,
          color,
          size: 1.05 + seededRand(seed + 60000) * 1.15,
          phase: seededRand(seed + 65000) * Math.PI * 2,
          part: "petal"
        });
      }
    });

    // Stem (slightly curved, stippled green)
    for (let i = 0; i < 320; i++) {
      const t = i / 319;
      const y = -28 + t * 185;
      const x = Math.sin(t * 2.1) * 9 + (seededRand(i + 70000) - 0.5) * 5.2;
      const z = Math.cos(t * 2.1) * 5 + (seededRand(i + 72000) - 0.5) * 5.2;
      const dir = seededRand(i + 74000) > 0.5 ? 1 : -1;
      videoRosePoints.push({
        budX: x, budY: y, budZ: z,
        openX: x, openY: y, openZ: z,
        startX: dir * (220 + seededRand(i + 76000) * 280),
        startY: y + (seededRand(i + 78000) - 0.5) * 35,
        delay: seededRand(i + 80000) * 0.22,
        color: leafColors[Math.min(leafColors.length - 1, Math.floor(seededRand(i + 82000) * leafColors.length))],
        size: 1.15 + seededRand(i + 84000) * 0.85,
        phase: i * 0.12,
        part: "stem"
      });
    }

    // Two veined stippled leaves along the stem
    function addStippledLeaf(baseX, baseY, yawAngle, length, widthLeaf, count) {
      for (let i = 0; i < count; i++) {
        const u = seededRand(i + 90000 + Math.floor(baseY * 10));
        const v = (seededRand(i + 95000 + Math.floor(baseY * 10)) - 0.5) * 2;
        const profile = Math.sin(u * Math.PI);
        const lx = u * length;
        const ly = v * widthLeaf * profile * 0.5 - profile * 10;
        const lz = Math.sin(u * Math.PI) * 6 * (1 - Math.abs(v));
        const cosA = Math.cos(yawAngle);
        const sinA = Math.sin(yawAngle);
        const wx = baseX + lx * cosA - lz * sinA;
        const wz = lx * sinA + lz * cosA;
        const wy = baseY + ly;
        const isVein = Math.abs(v) < 0.08 || Math.abs(u - 0.5) < 0.02;
        const dir = seededRand(i + 99000) > 0.5 ? 1 : -1;

        videoRosePoints.push({
          budX: baseX, budY: baseY, budZ: 0,
          openX: wx, openY: wy, openZ: wz,
          startX: dir * (240 + seededRand(i + 101000) * 260),
          startY: wy + (seededRand(i + 103000) - 0.5) * 30,
          delay: 0.15 + seededRand(i + 105000) * 0.25,
          color: isVein ? "#9cf5b8" : leafColors[Math.min(leafColors.length - 1, Math.floor((1 - Math.abs(v) * 0.6) * leafColors.length))],
          size: isVein ? 1.25 : 1.05,
          phase: i * 0.19,
          part: "leaf"
        });
      }
    }

    addStippledLeaf(-2, 72, 2.55, 76, 36, 240);
    addStippledLeaf(4, 98, 0.45, 68, 32, 210);
  }
  buildVideoRoseModel();

  for (let i = 0; i < TOTAL_SLIDES; i++) {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "progress-dot" + (i === 0 ? " active" : "");
    dot.setAttribute("aria-label", `Go to slide ${i + 1}`);
    dot.addEventListener("click", () => goToSlide(i));
    progressBar.appendChild(dot);
  }

  function updateUI() {
    const dots = progressBar.querySelectorAll(".progress-dot");
    dots.forEach((d, idx) => d.classList.toggle("active", idx === currentSlide));

    introLayer.classList.toggle("visible", currentSlide === 0);
    letterLayer.classList.toggle("visible", currentSlide === 3);
    slideSixLayer.classList.toggle("visible", currentSlide === 6);
    slideSevenLayer.classList.toggle("visible", currentSlide === 7);
    finalLayer.classList.toggle("visible", currentSlide === 8);

    prevBtn.classList.toggle("hidden", currentSlide === 0);
    nextBtn.classList.toggle("hidden", currentSlide === TOTAL_SLIDES - 1);
    replayBtn.classList.toggle("hidden", currentSlide !== TOTAL_SLIDES - 1);
  }

  function goToSlide(index) {
    tryStartMusic();
    currentSlide = Math.max(0, Math.min(TOTAL_SLIDES - 1, index));
    if (currentSlide === 0) {
      introLayer.classList.remove("visible");
      void introLayer.offsetWidth;
    }
    if (currentSlide === 6) {
      slideSixLayer.classList.remove("visible");
      void slideSixLayer.offsetWidth;
    }
    if (currentSlide === 7) {
      bloomTime = 0;
    }
    updateUI();
  }

  nextBtn.addEventListener("click", () => goToSlide(currentSlide + 1));
  prevBtn.addEventListener("click", () => goToSlide(currentSlide - 1));
  replayBtn.addEventListener("click", () => goToSlide(0));

  window.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === " ") {
      e.preventDefault();
      if (currentSlide < TOTAL_SLIDES - 1) goToSlide(currentSlide + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      if (currentSlide > 0) goToSlide(currentSlide - 1);
    }
  });

  let touchStartX = null;
  let touchStartY = null;
  stage.addEventListener("touchstart", (e) => {
    if (e.touches.length !== 1) return;
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
  }, { passive: true });

  stage.addEventListener("touchend", (e) => {
    if (touchStartX === null || touchStartY === null) return;
    if (e.target.closest("button")) {
      touchStartX = null;
      touchStartY = null;
      return;
    }
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    touchStartX = null;
    touchStartY = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0 && currentSlide < TOTAL_SLIDES - 1) goToSlide(currentSlide + 1);
      else if (dx > 0 && currentSlide > 0) goToSlide(currentSlide - 1);
    }
  }, { passive: true });

  function getViewportSize() {
    if (window.visualViewport) {
      return { w: Math.round(window.visualViewport.width), h: Math.round(window.visualViewport.height) };
    }
    return { w: window.innerWidth, h: window.innerHeight };
  }

  function resize() {
    const vp = getViewportSize();
    width = vp.w;
    height = vp.h;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resize);
  window.addEventListener("orientationchange", () => setTimeout(resize, 120));
  if (window.visualViewport) window.visualViewport.addEventListener("resize", resize);
  resize();
  updateUI();

  function drawDotLine(x1, y1, x2, y2, spacing, size, colorA, colorB, time, phaseShift = 0) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    const steps = Math.max(2, Math.floor(dist / spacing));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = x1 + dx * t;
      const y = y1 + dy * t;
      const pulse = 0.72 + 0.28 * Math.sin(time * 3.1 + i * 0.35 + phaseShift);
      ctx.globalAlpha = pulse;
      ctx.fillStyle = (i % 2 === 0) ? colorA : colorB;
      ctx.fillRect(x - size / 2, y - size / 2, size, size);
    }
    ctx.globalAlpha = 1;
  }

  function drawEnvelopeFill(x, y, w, h, time) {
    const step = Math.max(7, Math.floor(w / 32));
    for (let gx = x + step; gx < x + w - step * 0.5; gx += step) {
      for (let gy = y + step; gy < y + h - step * 0.5; gy += step) {
        const shimmer = 0.14 + 0.12 * Math.sin(time * 2.2 + gx * 0.05 + gy * 0.05);
        ctx.globalAlpha = shimmer;
        ctx.fillStyle = "#f5c242";
        ctx.fillRect(gx - 1, gy - 1, 2, 2);
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawWaxSeal(cx, cy, r, time) {
    const grad = ctx.createRadialGradient(cx, cy, r * 0.15, cx, cy, r * 1.45);
    grad.addColorStop(0, "rgba(210, 26, 38, 0.42)");
    grad.addColorStop(1, "rgba(210, 26, 38, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.45, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#3a0509";
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.96, 0, Math.PI * 2);
    ctx.fill();

    const step = Math.max(3.2, r / 6.2);
    for (let dy = -r; dy <= r; dy += step) {
      for (let dx = -r; dx <= r; dx += step) {
        const d = Math.hypot(dx, dy);
        if (d <= r + Math.sin(Math.atan2(dy, dx) * 7) * 1.4) {
          const twinkle = 0.8 + 0.2 * Math.sin(time * 3.5 + dx * 0.2 + dy * 0.2);
          ctx.globalAlpha = twinkle;
          if (d > r * 0.72) ctx.fillStyle = "#7a0c15";
          else if (d < r * 0.26) ctx.fillStyle = "#ff5e69";
          else ctx.fillStyle = "#c41624";
          ctx.fillRect(cx + dx - 1.5, cy + dy - 1.5, 3, 3);
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawHeart(cx, cy, size, color, alpha, rot = 0) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, size * 0.32);
    ctx.bezierCurveTo(-size * 0.9, -size * 0.35, -size * 0.5, -size * 0.95, 0, -size * 0.38);
    ctx.bezierCurveTo(size * 0.5, -size * 0.95, size * 0.9, -size * 0.35, 0, size * 0.32);
    ctx.fill();
    ctx.restore();
  }

  function drawPetal(cx, cy, size, rot, color, alpha) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, 0, size, size * 0.58, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255, 130, 145, 0.38)";
    ctx.beginPath();
    ctx.ellipse(-size * 0.2, -size * 0.14, size * 0.35, size * 0.18, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawEnvelopeScene(time, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;

    const isShort = height < 500;
    const bobAmp = isShort ? 4 : 7;
    const bobY = Math.sin(time * 2.1) * bobAmp;
    const tilt = Math.sin(time * 1.4) * 0.016;

    const maxWByHeight = currentSlide === 3
      ? (isShort ? height * 0.62 : height * 0.58)
      : (isShort ? height * 0.72 : height * 0.78);
    const envW = Math.max(196, Math.min(width * 0.80, maxWByHeight, 410));
    const envH = envW * 0.62;
    const cx = width / 2;
    const cy = height * (currentSlide === 3 ? (isShort ? 0.59 : 0.56) : (isShort ? 0.49 : 0.47)) + bobY;

    ctx.translate(cx, cy);
    ctx.rotate(tilt);

    const left = -envW / 2, right = envW / 2, top = -envH / 2, bottom = envH / 2;
    const spacing = Math.max(5.0, envW / 54);
    const dotSize = Math.max(2.2, Math.min(3.2, envW / 120));

    ctx.fillStyle = "rgba(10, 8, 6, 0.9)";
    ctx.fillRect(left, top, envW, envH);

    const flapTipClosedY = top + envH * 0.52;
    const flapTipOpenY = top - envH * 0.54;
    const flapTipY = flapTipClosedY + (flapTipOpenY - flapTipClosedY) * flapOpen;

    if (flapOpen > 0.48) {
      drawDotLine(left, top, 0, flapTipY, spacing, dotSize * 0.92, "#ffe680", "#f0b429", time, 1.2);
      drawDotLine(right, top, 0, flapTipY, spacing, dotSize * 0.92, "#ffe680", "#f0b429", time, 2.1);
    }

    const cardW = envW * 0.86, cardH = envH * 0.96;
    const cardLeft = -cardW / 2;
    const cardTop = top + envH * 0.14 - letterRise * (envH * 0.62);

    if (letterRise > 0.02) {
      ctx.fillStyle = "rgba(8, 8, 10, 0.96)";
      ctx.fillRect(cardLeft, cardTop, cardW, cardH);

      drawDotLine(cardLeft, cardTop, cardLeft + cardW, cardTop, spacing, dotSize * 0.84, "#fff2ad", "#f0b429", time, 0.2);
      drawDotLine(cardLeft, cardTop, cardLeft, cardTop + cardH, spacing, dotSize * 0.84, "#ffe680", "#d49a20", time, 0.9);
      drawDotLine(cardLeft + cardW, cardTop, cardLeft + cardW, cardTop + cardH, spacing, dotSize * 0.84, "#ffe680", "#d49a20", time, 1.5);

      const visibleCardTop = cardTop;
      const visibleCardBottom = Math.min(cardTop + cardH, top + envH * 0.52);
      const textCenterLocalY = (visibleCardTop + visibleCardBottom) / 2 - 4;
      const textScreenX = cx - Math.sin(tilt) * textCenterLocalY;
      const textScreenY = cy + Math.cos(tilt) * textCenterLocalY;
      letterLayer.style.left = `${textScreenX}px`;
      letterLayer.style.top = `${textScreenY}px`;
      letterLayer.style.width = `${Math.max(140, cardW - 22)}px`;
    }

    drawEnvelopeFill(left, top, envW, envH, time);

    drawDotLine(left, top, 0, top + envH * 0.54, spacing, dotSize * 0.92, "#ffe680", "#d49a20", time, 0.4);
    drawDotLine(right, top, 0, top + envH * 0.54, spacing, dotSize * 0.92, "#ffe680", "#d49a20", time, 1.1);
    drawDotLine(left, bottom, 0, top + envH * 0.50, spacing, dotSize * 0.92, "#f0b429", "#b87b12", time, 1.8);
    drawDotLine(right, bottom, 0, top + envH * 0.50, spacing, dotSize * 0.92, "#f0b429", "#b87b12", time, 2.5);

    drawDotLine(left, top, right, top, spacing, dotSize, "#fff0a6", "#f0b429", time, 0.0);
    drawDotLine(left, bottom, right, bottom, spacing, dotSize, "#ffe680", "#d49a20", time, 0.7);
    drawDotLine(left, top, left, bottom, spacing, dotSize, "#ffe680", "#f0b429", time, 1.4);
    drawDotLine(right, top, right, bottom, spacing, dotSize, "#ffe680", "#f0b429", time, 2.2);

    if (flapOpen <= 0.48) {
      drawDotLine(left, top, 0, flapTipY, spacing, dotSize * 0.96, "#fff0a6", "#f0b429", time, 1.2);
      drawDotLine(right, top, 0, flapTipY, spacing, dotSize * 0.96, "#fff0a6", "#f0b429", time, 2.1);
    }

    const sealY = top + envH * (0.50 + flapOpen * 0.09);
    drawWaxSeal(0, sealY, Math.max(16, envW * 0.092), time);

    ctx.restore();
  }

  function drawRoseScene(time, alpha, scaleMult) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;

    const activePetalCount = currentSlide === 5 ? petals.length : 12;
    const petalScale = Math.max(0.68, Math.min(1.15, Math.min(width, height) / 480));
    for (let i = 0; i < activePetalCount; i++) {
      const p = petals[i];
      const px = ((p.x + time * p.vx + Math.sin(time * p.swayFreq + p.phase) * p.swayAmp) % 1.2 + 1.2) % 1.2 - 0.1;
      const py = ((p.y + time * p.vy) % 1.2 + 1.2) % 1.2 - 0.1;
      const rot = p.rot + time * p.rotSpeed;
      const color = i % 2 === 0 ? "#ff3b4d" : "#b80d1e";
      if (p.isHeart) drawHeart(px * width, py * height, p.size * 0.9 * petalScale, color, 0.72 * alpha, rot * 0.35);
      else drawPetal(px * width, py * height, p.size * petalScale, rot, color, 0.78 * alpha);
    }

    const usableH = Math.max(180, height - 130);
    const usableW = Math.max(180, width - 36);
    const fitScale = Math.min(usableW / 240, usableH / 340);
    const finalScale = Math.max(0.48, Math.min(1.42, fitScale)) * scaleMult;

    const cx = width / 2;
    const cy = height * 0.48 + Math.sin(time * 1.8) * Math.min(5, height * 0.01);
    const sway = Math.sin(time * 1.35) * 0.048;

    ctx.translate(cx, cy + 56 * finalScale);
    ctx.rotate(sway);
    ctx.scale(finalScale, finalScale);
    ctx.translate(0, -56);

    const aura = ctx.createRadialGradient(0, -68, 12, 0, -68, 118);
    aura.addColorStop(0, "rgba(255, 45, 65, 0.24)");
    aura.addColorStop(1, "rgba(255, 45, 65, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -68, 118, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < roseDots.length; i++) {
      const d = roseDots[i];
      const twinkle = 0.76 + 0.24 * Math.sin(time * 3.0 + d.phase);
      let ox = d.x, oy = d.y;
      if (d.part === "head") {
        const breathe = 1 + 0.025 * Math.sin(time * 2.1);
        ox *= breathe;
        oy = -68 + (oy + 68) * breathe;
      } else if (d.part === "leaf") {
        oy += Math.sin(time * 2.4 + d.phase) * 1.8;
      }
      ctx.globalAlpha = twinkle * alpha;
      ctx.fillStyle = d.color;
      ctx.fillRect(ox - d.size / 2, oy - d.size / 2, d.size, d.size);
    }

    ctx.restore();
  }

  // Slide 7: Video-faithful 3D rose formation (streaks -> bud -> open bloom -> mirror reflection)
  function drawVideoRoseScene(time, alpha, tBloom) {
    if (alpha <= 0.01) return;
    ctx.save();

    // Timeline phases inside Slide 7:
    // 0.0 .. 1.6s: horizontal streaks converge into bud
    // 1.6 .. 5.2s: bud opens into full layered 3D rose
    // 5.2s+: gentle pull-back & rotation with reflection
    const convergeRaw = Math.min(1, Math.max(0, tBloom / 1.65));
    const converge = 1 - Math.pow(1 - convergeRaw, 3);

    const openRaw = Math.min(1, Math.max(0, (tBloom - 1.35) / 3.8));
    const openEase = openRaw < 0.5
      ? 4 * openRaw * openRaw * openRaw
      : 1 - Math.pow(-2 * openRaw + 2, 3) / 2;

    const pullBack = Math.min(1, Math.max(0, (tBloom - 5.2) / 2.2));
    const pullEase = 1 - Math.pow(1 - pullBack, 2);

    const yaw = -0.35 + Math.max(0, tBloom - 1.2) * 0.24 + Math.sin(time * 0.5) * 0.08;
    const pitch = 0.24 - openEase * 0.14 + pullEase * 0.16;
    const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
    const cosP = Math.cos(pitch), sinP = Math.sin(pitch);

    const fov = 420;
    const cx = width / 2;
    const horizonY = height * (0.64 + pullEase * 0.06);
    const baseScale = Math.max(0.75, Math.min(1.65, Math.min(width / 360, height / 520))) * (1 - pullEase * 0.26);

    // Subtle warm-rose glow (no harsh purple)
    const aura = ctx.createRadialGradient(cx, horizonY - 120 * baseScale, 12, cx, horizonY - 120 * baseScale, 165 * baseScale);
    aura.addColorStop(0, `rgba(235, 115, 150, ${0.13 * alpha * converge})`);
    aura.addColorStop(1, "rgba(235, 115, 150, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, horizonY - 120 * baseScale, 165 * baseScale, 0, Math.PI * 2);
    ctx.fill();

    // Subtle reflection line
    ctx.globalAlpha = 0.18 * alpha * converge;
    ctx.strokeStyle = "rgba(255, 200, 215, 0.35)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - 110 * baseScale, horizonY + 8);
    ctx.lineTo(cx + 110 * baseScale, horizonY + 8);
    ctx.stroke();

    const projected = [];
    for (let i = 0; i < videoRosePoints.length; i++) {
      const p = videoRosePoints[i];
      const localC = Math.min(1, Math.max(0, (tBloom - p.delay) / 1.45));
      const cEase = 1 - Math.pow(1 - localC, 3);

      let mx = p.budX * (1 - openEase) + p.openX * openEase;
      let my = p.budY * (1 - openEase) + p.openY * openEase;
      let mz = p.budZ * (1 - openEase) + p.openZ * openEase;

      // 3D rotation around Y then X
      const x1 = mx * cosY - mz * sinY;
      const z1 = mx * sinY + mz * cosY;
      const y2 = my * cosP - z1 * sinP;
      const z2 = my * sinP + z1 * cosP;

      const persp = fov / (fov + z2 + 250);
      const targetX = cx + x1 * persp * baseScale;
      const targetY = horizonY - 46 * baseScale + y2 * persp * baseScale;

      const x = p.startX * (1 - cEase) + targetX * cEase;
      const y = p.startY * (1 - cEase) + targetY * cEase;

      projected.push({
        x, y, z: z2,
        size: p.size * persp * baseScale,
        color: p.color,
        streakLen: (1 - cEase) * (p.startX - targetX) * 0.22,
        cEase,
        phase: p.phase
      });
    }

    projected.sort((a, b) => a.z - b.z);

    // Additive-like crisp point cloud pass
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < projected.length; i++) {
      const pt = projected[i];
      const shimmer = 0.78 + 0.22 * Math.sin(time * 2.6 + pt.phase);
      ctx.globalAlpha = shimmer * alpha * (0.35 + 0.65 * pt.cEase);
      ctx.fillStyle = pt.color;

      if (Math.abs(pt.streakLen) > 3) {
        const sx = Math.min(pt.x, pt.x + pt.streakLen);
        ctx.fillRect(sx, pt.y - pt.size * 0.35, Math.abs(pt.streakLen) + pt.size, pt.size * 0.7);
      } else {
        ctx.fillRect(pt.x - pt.size * 0.5, pt.y - pt.size * 0.5, pt.size, pt.size);
      }
    }

    // Soft mirror reflection below horizon
    for (let i = 0; i < projected.length; i += 2) {
      const pt = projected[i];
      const distAbove = (horizonY + 8) - pt.y;
      if (distAbove <= 0) continue;
      const refY = horizonY + 8 + distAbove * 0.56;
      const fade = Math.max(0, 1 - distAbove / (240 * baseScale));
      ctx.globalAlpha = alpha * 0.16 * fade * openEase;
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size * 0.55, refY, pt.size * 1.1, pt.size * 0.85);
    }

    ctx.globalCompositeOperation = "source-over";
    ctx.restore();
  }

  function drawWhiteSparkles(time, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    for (let i = 0; i < whiteParticles.length; i++) {
      const p = whiteParticles[i];
      const y = 1.08 - ((p.y + time * p.vy) % 1.16);
      const x = p.x + Math.sin(time * 1.4 + p.phase) * p.sway;
      const fade = Math.sin(Math.min(1, Math.max(0, y)) * Math.PI);
      if (p.kind === "heart") {
        drawHeart(x * width, y * height, p.size * 1.15, "#ffffff", 0.28 * fade * alpha, Math.sin(time + p.phase) * 0.2);
      } else {
        ctx.globalAlpha = 0.35 * fade * alpha;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(x * width - p.size * 0.35, y * height - p.size * 0.35, p.size * 0.7, p.size * 0.7);
      }
    }
    ctx.restore();
  }

  function animate(now) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    const time = now / 1000;

    const targetEnvAlpha = currentSlide >= 1 && currentSlide <= 3 ? 1 : 0;
    const targetFlap = currentSlide >= 2 && currentSlide <= 3 ? 1 : 0;
    const targetLetter = currentSlide === 3 ? 1 : 0;
    const targetRoseAlpha = (currentSlide === 4 || currentSlide === 5) ? 1 : 0;
    const targetRoseScale = currentSlide === 5 ? 1.15 : 1.0;
    const targetBloomAlpha = currentSlide === 7 ? 1 : 0;
    const targetSparkAlpha = (currentSlide === 0 || currentSlide === 6 || currentSlide === 8) ? 1 : 0;

    const ease = 1 - Math.exp(-5.0 * dt);
    envAlpha += (targetEnvAlpha - envAlpha) * ease;
    flapOpen += (targetFlap - flapOpen) * (1 - Math.exp(-4.0 * dt));
    letterRise += (targetLetter - letterRise) * (1 - Math.exp(-3.4 * dt));
    roseAlpha += (targetRoseAlpha - roseAlpha) * ease;
    roseScale += (targetRoseScale - roseScale) * (1 - Math.exp(-3.2 * dt));
    bloomAlpha += (targetBloomAlpha - bloomAlpha) * ease;
    sparkAlpha += (targetSparkAlpha - sparkAlpha) * ease;

    if (currentSlide === 7) {
      bloomTime += dt;
    }

    ctx.fillStyle = "#030304";
    ctx.fillRect(0, 0, width, height);

    for (let i = 0; i < bgStars.length; i++) {
      const s = bgStars[i];
      const tw = 0.08 + 0.25 * (0.5 + 0.5 * Math.sin(time * s.speed + s.phase));
      ctx.globalAlpha = tw;
      ctx.fillStyle = (currentSlide === 0 || currentSlide >= 6) ? "#ffffff" : "#ffe6c0";
      ctx.fillRect(s.x * width, s.y * height, s.r, s.r);
    }
    ctx.globalAlpha = 1;

    drawEnvelopeScene(time, envAlpha);
    drawRoseScene(time, roseAlpha, roseScale);
    drawVideoRoseScene(time, bloomAlpha, bloomTime);
    drawWhiteSparkles(time, sparkAlpha);

    requestAnimationFrame(animate);
  }

  requestAnimationFrame(animate);
})();
