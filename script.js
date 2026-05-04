/* ═══════════════════════════════════════════════════
   MÉTÉO VIVANTE — script.js
   ═══════════════════════════════════════════════════ */

"use strict";

/* ── DOM REFS ────────────────────────────────────── */
const inputEl      = document.getElementById("input");
const buttonEl     = document.getElementById("button");
const resultDiv    = document.getElementById("div");
const loadingDiv   = document.getElementById("loadingDiv");
const clockEl      = document.getElementById("clock");
const yrEl         = document.getElementById("yr");
const introScreen  = document.getElementById("intro-screen");
const appEl        = document.getElementById("app");
const skyEl        = document.getElementById("sky");
const sunWrap      = document.getElementById("sunWrap");
const cloudsLayer  = document.getElementById("cloudsLayer");
const rainCanvas   = document.getElementById("rainCanvas");
const fogEl        = document.getElementById("fog");
const lightningEl  = document.getElementById("lightning");
const rainCtx      = rainCanvas.getContext("2d");

/* ── API ─────────────────────────────────────────── */
const API_KEY  = '4eb3703790b356562054106543b748b2';
const BASE_URL = 'https://api.openweathermap.org/data/2.5/weather';

/* ═══════════════════════════════════════════════════
   1. CINEMATIC INTRO
   ═══════════════════════════════════════════════════ */
(function runIntro() {
  const canvas = document.getElementById("introCanvas");
  const ctx    = canvas.getContext("2d");
  let   t      = 0;
  let   rafId;

  /* Resize canvas */
  function resize() {
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener("resize", resize);

  /* Stars */
  const stars = Array.from({ length: 90 }, () => ({
    x: Math.random(), y: Math.random() * 0.6,
    r: 0.4 + Math.random() * 1.3,
    phase: Math.random() * Math.PI * 2
  }));

  /* Intro rain drops (appear later) */
  const introDrops = Array.from({ length: 60 }, () => ({
    x: Math.random(), y: Math.random(),
    speed: 0.006 + Math.random() * 0.006,
    len: 0.02 + Math.random() * 0.025,
    alpha: 0.3 + Math.random() * 0.5
  }));

  /* Intro clouds */
  const introClouds = [
    { x: -0.4, y: 0.12, w: 0.35, h: 0.1, speed: 0.00025, alpha: 0 },
    { x: -0.2, y: 0.22, w: 0.28, h: 0.08, speed: 0.0002,  alpha: 0 },
    { x: -0.6, y: 0.08, w: 0.40, h: 0.11, speed: 0.00018, alpha: 0 },
    { x:  0.6, y: 0.18, w: 0.32, h: 0.09, speed: 0.00022, alpha: 0 },
    { x:  0.8, y: 0.28, w: 0.25, h: 0.07, speed: 0.00028, alpha: 0 },
  ];

  function lerp(a, b, t) { return a + (b - a) * Math.min(t, 1); }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  /* Timeline (0 → 1 over ~4s at 60fps) */
  const TOTAL = 240; // frames

  function draw() {
    t++;
    const p = t / TOTAL; // 0..1
    const W = canvas.width, H = canvas.height;

    /* Sky gradient: night → dawn → cloudy */
    let c0, c1, c2;
    if (p < 0.3) {
      // Night → dawn
      const q = p / 0.3;
      c0 = `rgb(${lerp(5,35,q)},${lerp(5,25,q)},${lerp(35,80,q)})`;
      c1 = `rgb(${lerp(10,80,q)},${lerp(10,40,q)},${lerp(50,100,q)})`;
      c2 = `rgb(${lerp(15,160,q)},${lerp(10,80,q)},${lerp(40,40,q)})`;
    } else if (p < 0.65) {
      // Dawn → sunny
      const q = (p - 0.3) / 0.35;
      c0 = `rgb(${lerp(35,30,q)},${lerp(25,90,q)},${lerp(80,180,q)})`;
      c1 = `rgb(${lerp(80,100,q)},${lerp(40,160,q)},${lerp(100,220,q)})`;
      c2 = `rgb(${lerp(160,250,q)},${lerp(80,200,q)},${lerp(40,60,q)})`;
    } else {
      // Sunny → cloudy/rainy
      const q = (p - 0.65) / 0.35;
      c0 = `rgb(${lerp(30,30,q)},${lerp(90,60,q)},${lerp(180,90,q)})`;
      c1 = `rgb(${lerp(100,90,q)},${lerp(160,120,q)},${lerp(220,150,q)})`;
      c2 = `rgb(${lerp(250,140,q)},${lerp(200,150,q)},${lerp(60,100,q)})`;
    }

    const grad = ctx.createLinearGradient(0, 0, W * 0.3, H);
    grad.addColorStop(0,   c0);
    grad.addColorStop(0.5, c1);
    grad.addColorStop(1,   c2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    /* Stars fade out after p=0.35 */
    if (p < 0.5) {
      const starAlpha = clamp(1 - p / 0.4, 0, 1);
      stars.forEach(s => {
        s.phase += 0.04;
        const a = starAlpha * (0.5 + 0.5 * Math.sin(s.phase));
        ctx.beginPath();
        ctx.arc(s.x * W, s.y * H, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${a})`;
        ctx.fill();
      });
    }

    /* Sun — rises from p=0.3, hidden by p=0.72 */
    if (p > 0.25 && p < 0.8) {
      const sunRise   = clamp((p - 0.25) / 0.2, 0, 1);
      const sunHide   = p > 0.65 ? clamp((p - 0.65) / 0.15, 0, 1) : 0;
      const sunAlpha  = sunRise * (1 - sunHide);
      const sunY      = lerp(H * 0.85, H * 0.22, sunRise);
      const sunX      = W * 0.5;
      const sunR      = lerp(10, 48, sunRise);
      const glowR     = sunR * 3.5;

      // Bloom
      const bloom = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, glowR * 2);
      bloom.addColorStop(0,   `rgba(255,240,160,${0.22 * sunAlpha})`);
      bloom.addColorStop(0.4, `rgba(255,180,60,${0.1 * sunAlpha})`);
      bloom.addColorStop(1,   `rgba(255,100,0,0)`);
      ctx.fillStyle = bloom;
      ctx.fillRect(0, 0, W, H);

      // Glow ring
      const glow = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, glowR);
      glow.addColorStop(0,   `rgba(255,250,200,${0.9 * sunAlpha})`);
      glow.addColorStop(0.3, `rgba(255,220,80,${0.5 * sunAlpha})`);
      glow.addColorStop(1,   `rgba(255,150,30,0)`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sunX, sunY, glowR, 0, Math.PI * 2);
      ctx.fill();

      // Core
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,220,${sunAlpha})`;
      ctx.fill();

      // Rays (rotate with time)
      if (sunRise > 0.5 && sunHide < 0.3) {
        const rayAlpha = (sunRise - 0.5) / 0.5 * (1 - sunHide / 0.3);
        ctx.save();
        ctx.translate(sunX, sunY);
        ctx.rotate(t * 0.008);
        for (let i = 0; i < 12; i++) {
          ctx.rotate(Math.PI * 2 / 12);
          ctx.beginPath();
          ctx.moveTo(sunR + 6, 0);
          ctx.lineTo(sunR + 22 + Math.sin(t * 0.05 + i) * 4, 0);
          ctx.strokeStyle = `rgba(255,230,100,${rayAlpha * 0.6})`;
          ctx.lineWidth = 2;
          ctx.lineCap = 'round';
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    /* Intro clouds — appear from p=0.55 */
    if (p > 0.5) {
      const cloudFade = clamp((p - 0.5) / 0.25, 0, 1);
      introClouds.forEach((c, i) => {
        c.x += c.speed;
        if (c.x > 1.2) c.x = -0.5;
        c.alpha = cloudFade * (0.6 + i * 0.06);
        drawIntroCloud(ctx, c.x * W, c.y * H, c.w * W, c.h * H, c.alpha, p > 0.72);
      });
    }

    /* Rain drops — appear from p=0.72 */
    if (p > 0.7) {
      const rainAlpha = clamp((p - 0.7) / 0.2, 0, 1);
      introDrops.forEach(d => {
        d.y += d.speed;
        if (d.y > 1) d.y = -d.len;
        ctx.beginPath();
        ctx.moveTo(d.x * W, d.y * H);
        ctx.lineTo(d.x * W - 1, (d.y + d.len) * H);
        ctx.strokeStyle = `rgba(180,210,240,${d.alpha * rainAlpha})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      });
    }

    rafId = requestAnimationFrame(draw);
  }

  function drawIntroCloud(ctx, x, y, w, h, alpha, stormy) {
    const col = stormy ? `rgba(100,120,140,${alpha})` : `rgba(255,255,255,${alpha})`;
    ctx.save();
    ctx.filter = 'blur(3px)';
    ctx.fillStyle = col;
    // Main body
    roundRect(ctx, x, y, w, h, h / 2);
    ctx.fill();
    // Puff 1
    ctx.beginPath();
    ctx.arc(x + w * 0.25, y, h * 0.75, 0, Math.PI * 2);
    ctx.fill();
    // Puff 2
    ctx.beginPath();
    ctx.arc(x + w * 0.55, y - h * 0.15, h * 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  draw();

  /* Reveal app after TOTAL frames */
  setTimeout(() => {
    cancelAnimationFrame(rafId);
    introScreen.classList.add("out");
    appEl.classList.remove("app-hidden");
    setTimeout(() => appEl.classList.add("app-visible"), 60);
  }, (TOTAL / 60) * 1000 + 400);
})();

/* ═══════════════════════════════════════════════════
   2. RAIN ENGINE
   ═══════════════════════════════════════════════════ */
let rainDrops = [];
let rainRAF   = null;
let rainActive = false;

function initRain(intensity = 80) {
  rainCanvas.width  = window.innerWidth;
  rainCanvas.height = window.innerHeight;

  rainDrops = Array.from({ length: intensity }, () => ({
    x:     Math.random() * rainCanvas.width,
    y:     Math.random() * rainCanvas.height,
    len:   15 + Math.random() * 20,
    speed: 8 + Math.random() * 10,
    alpha: 0.2 + Math.random() * 0.5,
    width: 0.8 + Math.random() * 0.8
  }));
}

function drawRain() {
  rainCtx.clearRect(0, 0, rainCanvas.width, rainCanvas.height);
  rainDrops.forEach(d => {
    d.y += d.speed;
    d.x -= d.speed * 0.15; // slight wind angle
    if (d.y > rainCanvas.height) {
      d.y = -d.len;
      d.x = Math.random() * rainCanvas.width;
    }
    rainCtx.beginPath();
    rainCtx.moveTo(d.x, d.y);
    rainCtx.lineTo(d.x - 1.5, d.y + d.len);
    rainCtx.strokeStyle = `rgba(180,215,240,${d.alpha})`;
    rainCtx.lineWidth   = d.width;
    rainCtx.lineCap     = 'round';
    rainCtx.stroke();
  });
  if (rainActive) rainRAF = requestAnimationFrame(drawRain);
}

function startRain(intensity = 80) {
  if (rainActive) return;
  initRain(intensity);
  rainActive = true;
  rainCanvas.classList.add("raining");
  drawRain();
}

function stopRain() {
  rainActive = false;
  cancelAnimationFrame(rainRAF);
  rainCanvas.classList.remove("raining");
  setTimeout(() => rainCtx.clearRect(0, 0, rainCanvas.width, rainCanvas.height), 1000);
}

window.addEventListener("resize", () => {
  if (rainActive) initRain();
});

/* ═══════════════════════════════════════════════════
   3. LIGHTNING
   ═══════════════════════════════════════════════════ */
let lightningInterval = null;

function startLightning() {
  if (lightningInterval) return;
  lightningInterval = setInterval(() => {
    if (Math.random() > 0.65) {
      lightningEl.classList.add("flash");
      setTimeout(() => lightningEl.classList.remove("flash"), 80);
      if (Math.random() > 0.5) {
        setTimeout(() => {
          lightningEl.classList.add("flash");
          setTimeout(() => lightningEl.classList.remove("flash"), 60);
        }, 130);
      }
    }
  }, 3200);
}

function stopLightning() {
  clearInterval(lightningInterval);
  lightningInterval = null;
  lightningEl.classList.remove("flash");
}

/* ═══════════════════════════════════════════════════
   4. WEATHER-REACTIVE SCENE
   ═══════════════════════════════════════════════════ */
function applyScene(weatherId, description) {
  /* Weather ID ranges: https://openweathermap.org/weather-conditions */
  const clouds = cloudsLayer.querySelectorAll(".cloud");

  // Reset classes
  skyEl.className    = "sky";
  fogEl.className    = "fog";
  sunWrap.className  = "sun-wrap";
  clouds.forEach(c  => { c.className = `cloud ${c.classList[1]}`; c.classList.add("show"); });
  stopRain();
  stopLightning();

  if (weatherId >= 200 && weatherId < 300) {
    // Thunderstorm
    skyEl.classList.add("rainy");
    sunWrap.classList.add("hidden-sun");
    clouds.forEach(c => c.classList.add("stormy", "dark"));
    fogEl.classList.add("show");
    startRain(110);
    startLightning();

  } else if (weatherId >= 300 && weatherId < 400) {
    // Drizzle
    skyEl.classList.add("cloudy");
    sunWrap.classList.add("hidden-sun");
    clouds.forEach(c => c.classList.add("stormy"));
    startRain(40);

  } else if (weatherId >= 500 && weatherId < 600) {
    // Rain
    skyEl.classList.add("rainy");
    sunWrap.classList.add("hidden-sun");
    clouds.forEach(c => c.classList.add("stormy"));
    fogEl.classList.add("show");
    const intensity = weatherId === 511 ? 60 : 85;
    startRain(intensity);

  } else if (weatherId >= 600 && weatherId < 700) {
    // Snow
    skyEl.classList.add("cloudy");
    sunWrap.classList.add("hidden-sun");
    clouds.forEach(c => c.classList.add("stormy"));
    // Light snow — white rain
    startRain(30);

  } else if (weatherId >= 700 && weatherId < 800) {
    // Atmosphere (fog, mist, haze…)
    skyEl.classList.add("cloudy");
    sunWrap.classList.add("hidden-sun");
    fogEl.classList.add("show");
    clouds.forEach((c, i) => { if (i < 3) c.classList.add("stormy"); });

  } else if (weatherId === 800) {
    // Clear sky
    // Default: sunny, no clouds
    clouds.forEach(c => c.classList.remove("show"));
    fogEl.classList.remove("show");

  } else if (weatherId === 801 || weatherId === 802) {
    // Few/scattered clouds
    clouds.forEach((c, i) => { if (i > 3) c.classList.remove("show"); });

  } else if (weatherId === 803 || weatherId === 804) {
    // Broken/overcast
    skyEl.classList.add("cloudy");
    sunWrap.classList.add("hidden-sun");
    clouds.forEach(c => c.classList.add("stormy"));
  }
}

/* ═══════════════════════════════════════════════════
   5. CLOCK
   ═══════════════════════════════════════════════════ */
if (yrEl) yrEl.textContent = new Date().getFullYear();

function tick() {
  const n = new Date();
  const h = String(n.getHours()).padStart(2,"0");
  const m = String(n.getMinutes()).padStart(2,"0");
  const s = String(n.getSeconds()).padStart(2,"0");
  clockEl.textContent = `${h} : ${m} : ${s}`;
}
tick();
setInterval(tick, 1000);

/* ═══════════════════════════════════════════════════
   6. WEATHER FETCH & RENDER
   ═══════════════════════════════════════════════════ */
function showLoading(v) {
  if (v) {
    loadingDiv.classList.remove("hidden");
    resultDiv.classList.add("hidden");
    resultDiv.innerHTML = "";
  } else {
    loadingDiv.classList.add("hidden");
  }
}

function renderCard(data) {
  resultDiv.innerHTML = "";
  resultDiv.classList.remove("hidden");

  const temp    = Math.round(data.main.temp);
  const feels   = Math.round(data.main.feels_like);
  const humidity = data.main.humidity;
  const windMs  = data.wind.speed;
  const windKmh = Math.round(windMs * 3.6);
  const desc    = data.weather[0].description;
  const icon    = data.weather[0].icon;
  const wId     = data.weather[0].id;
  const city    = data.name;
  const country = data.sys?.country || "";

  // Apply scene
  applyScene(wId, desc);

  const card = document.createElement("div");
  card.className = "wc-inner";
  card.innerHTML = `
    <div class="wc-top">
      <div class="wc-location">
        <div class="wc-city-name">${city}</div>
        <div class="wc-country">${country}</div>
      </div>
      <div class="wc-icon-wrap">
        <img class="wc-icon"
          src="https://openweathermap.org/img/wn/${icon}@2x.png"
          alt="${desc}"/>
      </div>
    </div>

    <div class="wc-temp-row">
      <div class="wc-temp">${temp}<sup>°C</sup></div>
      <div class="wc-desc">${desc}</div>
    </div>

    <div class="wc-stats">
      <div class="wc-stat">
        <div class="wc-stat-label">Ressenti</div>
        <div class="wc-stat-val">${feels}°</div>
      </div>
      <div class="wc-stat">
        <div class="wc-stat-label">Humidité</div>
        <div class="wc-stat-val">${humidity}<span class="wc-stat-unit">%</span></div>
      </div>
      <div class="wc-stat">
        <div class="wc-stat-label">Vent</div>
        <div class="wc-stat-val">${windKmh}<span class="wc-stat-unit">km/h</span></div>
      </div>
    </div>
  `;

  resultDiv.appendChild(card);
}

function renderError(msg) {
  resultDiv.innerHTML = `<div class="wc-error">⚠ ${msg}</div>`;
  resultDiv.classList.remove("hidden");
}

async function fetchWeather() {
  const city = inputEl.value.trim();
  if (!city) { renderError("Veuillez entrer le nom d'une ville."); return; }

  showLoading(true);
  try {
    const url  = `${BASE_URL}?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric&lang=fr`;
    const res  = await fetch(url);
    const data = await res.json();
    showLoading(false);

    if (data.cod === "404" || data.cod === 404) {
      renderError("Ville introuvable. Vérifiez l'orthographe.");
      return;
    }
    if (data.cod !== 200) {
      renderError("Une erreur est survenue. Réessayez.");
      return;
    }

    renderCard(data);

  } catch (err) {
    console.error(err);
    showLoading(false);
    renderError("Erreur réseau. Vérifiez votre connexion.");
  }
}

/* ── EVENTS ──────────────────────────────────────── */
buttonEl.addEventListener("click", fetchWeather);
inputEl.addEventListener("keydown", e => { if (e.key === "Enter") fetchWeather(); });
