// Реалистичная чёрная дыра Гаргантюа (точные геодезические уравнения Шварцшильда в WebGL GLSL)
// Настоящее гравитационное линзирование, двойная арка аккреционного диска,
// релятивистский эффект Доплера, пылающее фотонное кольцо, искривлённые звёзды,
// живое движение и гравитационная дрожь. 100% офлайн.

(function () {
  "use strict";

  const canvas = document.getElementById("geoBgCanvas");
  if (!canvas) return;

  let intensity = 1.0;
  let targetIntensity = 1.0;
  let warpBoost = 0.0;
  let mouseX = 0.0;
  let mouseY = 0.0;
  let smoothMouseX = 0.0;
  let smoothMouseY = 0.0;
  let rafId = null;

  window.addEventListener("mousemove", (e) => {
    mouseX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    mouseY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
  });

  window.blackHoleBg = {
    setMode(mode) {
      targetIntensity = mode === "hero" ? 1.0 : 0.25;
    },
    triggerWarp() {
      warpBoost = 1.0;
    }
  };
  window.geoBg = window.blackHoleBg;

  const gl =
    canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "high-performance" }) ||
    canvas.getContext("experimental-webgl", { alpha: false, antialias: false });

  if (!gl) {
    initFallback2D(canvas);
    return;
  }

  const VERT_SRC = `
    attribute vec2 a_pos;
    void main() {
      gl_Position = vec4(a_pos, 0.0, 1.0);
    }
  `;

  const FRAG_SRC = `
    precision highp float;

    uniform vec2 u_res;
    uniform float u_time;
    uniform float u_intensity;
    uniform float u_warp;
    uniform vec2 u_mouse;

    float hash21(vec2 p) {
      p = fract(p * vec2(234.34, 435.345));
      p += dot(p, p + 34.23);
      return fract(p.x * p.y);
    }

    float hash31(vec3 p) {
      p = fract(p * 0.1031);
      p += dot(p, p.yzx + 33.33);
      return fract((p.x + p.y) * p.z);
    }

    float noise2(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      float a = hash21(i);
      float b = hash21(i + vec2(1.0, 0.0));
      float c = hash21(i + vec2(0.0, 1.0));
      float d = hash21(i + vec2(1.0, 1.0));
      return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
    }

    float fbm(vec2 p) {
      float v = 0.0;
      float amp = 0.52;
      mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
      for (int i = 0; i < 4; i++) {
        v += amp * noise2(p);
        p = rot * p * 2.06 + vec2(1.7, 9.2);
        amp *= 0.5;
      }
      return v;
    }

    mat2 rot2D(float a) {
      float c = cos(a);
      float s = sin(a);
      return mat2(c, -s, s, c);
    }

    // Глубокое звёздное небо с космической пылью по искривлённому лучу
    vec3 starField(vec3 dir, float t) {
      vec3 col = vec3(0.006, 0.007, 0.014);

      // Едва заметная философская космическая дымка
      float band = exp(-abs(dir.y * 2.6 + dir.x * 0.45) * 3.4);
      float neb = fbm(dir.xz * 2.8 + vec2(t * 0.012, -t * 0.008));
      col += vec3(0.055, 0.036, 0.022) * band * neb * 0.75;
      col += vec3(0.018, 0.026, 0.055) * band * (1.0 - neb) * 0.55;

      // Чёткие точечные далёкие звёзды (круглые точки, не растягиваются)
      vec3 g1 = dir * 135.0;
      vec3 id1 = floor(g1);
      vec3 f1 = fract(g1) - 0.5;
      float h1 = hash31(id1);
      if (h1 > 0.968) {
        vec3 jitter = vec3(hash31(id1 + 11.3), hash31(id1 + 27.1), hash31(id1 + 53.7)) - 0.5;
        float d1 = length(f1 - jitter * 0.45);
        float dot1 = smoothstep(0.16, 0.02, d1);
        float twinkle = 0.68 + 0.32 * sin(t * 2.5 + h1 * 140.0);
        vec3 tint = mix(vec3(1.0, 0.88, 0.72), vec3(0.76, 0.88, 1.0), fract(h1 * 73.1));
        col += tint * dot1 * twinkle * 1.35;
      }

      vec3 g2 = dir * 72.0;
      vec3 id2 = floor(g2);
      vec3 f2 = fract(g2) - 0.5;
      float h2 = hash31(id2);
      if (h2 > 0.982) {
        vec3 jitter = vec3(hash31(id2 + 19.4), hash31(id2 + 41.2), hash31(id2 + 83.9)) - 0.5;
        float d2 = length(f2 - jitter * 0.42);
        float dot2 = smoothstep(0.14, 0.015, d2);
        float twinkle = 0.76 + 0.24 * sin(t * 1.8 + h2 * 95.0);
        vec3 tint = mix(vec3(1.0, 0.84, 0.58), vec3(0.96, 0.97, 1.0), fract(h2 * 41.7));
        col += tint * dot2 * twinkle * 1.9;
      }

      return col;
    }

    // Раскалённая турбулентная плазма аккреционного диска (r от 2.15 до 8.6)
    vec3 diskSample(vec3 hit, float r, float t) {
      float innerR = 2.15;
      float outerR = 8.6;
      float rn = clamp((r - innerR) / (outerR - innerR), 0.0, 1.0);

      // Дифференциальное вращение Кеплера (внутренние кольца крутятся быстрее)
      float ang = atan(hit.z, hit.x);
      float omega = 1.95 / pow(max(r * 0.5, 0.7), 1.15);
      float spiral = ang + t * omega + 3.2 * log(r);

      // Полярные спиральные волокна плазмы
      vec2 uv1 = vec2(r * 1.85 - t * 0.22, spiral * 1.6);
      vec2 uv2 = vec2(r * 4.2 - t * 0.36, spiral * 3.0 + 3.5);
      float n1 = fbm(uv1);
      float n2 = fbm(uv2);

      // Концентрические пылающие полосы + турбулентные вихри
      float bands = 0.55 + 0.45 * sin(r * 7.8 - t * 1.1 + n1 * 4.0);
      float wisps = smoothstep(0.16, 0.90, n1 * 0.62 + n2 * 0.50) * bands;

      // Плавное затухание на внутренней границе (ISCO) и внешнем крае
      float innerFade = smoothstep(innerR, innerR + 0.45, r);
      float outerFade = pow(1.0 - rn, 1.9);
      float density = innerFade * outerFade * (0.38 + 1.05 * wisps);

      // Кинематографичная палитра Гаргантюа (белое золото -> янтарь -> медь -> багровый край)
      vec3 whiteHot = vec3(1.85, 1.58, 1.18);
      vec3 brightGold = vec3(1.38, 0.80, 0.26);
      vec3 moltenAmber = vec3(0.86, 0.30, 0.06);
      vec3 darkCrimson = vec3(0.24, 0.04, 0.015);

      vec3 col = mix(whiteHot, brightGold, smoothstep(0.0, 0.24, rn));
      col = mix(col, moltenAmber, smoothstep(0.22, 0.64, rn));
      col = mix(col, darkCrimson, smoothstep(0.62, 1.0, rn));

      // Релятивистский эффект Доплера: приближающийся левый край значительно ярче и белее
      float doppler = clamp(-hit.x / max(r, 0.001), -1.0, 1.0);
      float beaming = mix(0.58, 1.68, 0.5 + 0.5 * doppler);
      col *= beaming;
      col += vec3(0.45, 0.38, 0.24) * max(0.0, doppler) * pow(1.0 - rn, 1.4) * 0.85;

      // Живое дыхание плазмы
      float flicker = 0.94 + 0.09 * sin(t * 2.5 - r * 1.2 + n2 * 3.5);
      return col * density * flicker;
    }

    vec3 acesToneMap(vec3 x) {
      float a = 2.51;
      float b = 0.03;
      float c = 2.43;
      float d = 0.59;
      float e = 0.14;
      return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
    }

    void main() {
      float t = u_time;
      float heroMix = smoothstep(0.32, 0.96, u_intensity);

      // Координаты экрана, чёрная дыра чуть выше центра — ровно между цитатой и кнопкой НАЧАТЬ
      vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / min(u_res.x, u_res.y);
      uv.y -= mix(0.0, 0.06, heroMix);

      // Живое плавное орбитальное движение + ощутимая гравитационная дрожь (tremor)
      float pulse = 0.45 + 0.55 * pow(0.5 + 0.5 * sin(t * 1.6), 2.0);
      float shakeStrength = (0.0042 + 0.0040 * pulse + 0.015 * u_warp) * heroMix;
      vec2 tremor = vec2(
        sin(t * 24.3) * 0.5 + sin(t * 43.1 + 1.3) * 0.35 + sin(t * 61.7) * 0.15,
        cos(t * 28.7 + 0.8) * 0.5 + cos(t * 39.5 + 2.1) * 0.35 + cos(t * 57.3) * 0.15
      ) * shakeStrength;

      vec2 drift = vec2(
        sin(t * 0.48) * 0.028 + cos(t * 0.23) * 0.011,
        cos(t * 0.39) * 0.018 + sin(t * 0.19) * 0.008
      ) * (0.3 + 0.7 * heroMix);

      uv += drift + tremor + u_mouse * (0.025 * heroMix);

      // Камера далеко в открытом космосе: вся двойная арка Гаргантюа целиком и величественно в кадре
      float camDist = mix(20.5, 17.8, heroMix) - u_warp * 2.5;
      float camElev = 2.05 + sin(t * 0.34) * 0.28;
      vec3 ro = vec3(sin(t * 0.18) * 0.65, camElev, -camDist);

      vec3 forward = normalize(-ro);
      vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), forward));
      vec3 up = cross(forward, right);

      // Кинематографический наклон горизонта диска (~11 градусов)
      float roll = 0.18 + sin(t * 0.26) * 0.025;
      vec2 ruv = rot2D(roll) * uv;

      vec3 rd = normalize(forward * 1.32 + right * ruv.x + up * ruv.y);

      // Удельный угловой момент луча h^2 = |ro x rd|^2 (инвариант Шварцшильда!)
      vec3 hVec = cross(ro, rd);
      float h2 = dot(hVec, hVec);

      vec3 pos = ro;
      vec3 accum = vec3(0.0);
      float minDist = 100.0;
      bool swallowed = false;

      // Точная интеграция светового луча в метрике Шварцшильда (Rs = 1.0, фотонная сфера = 1.5)
      for (int i = 0; i < 120; i++) {
        float r2 = dot(pos, pos);
        float r = sqrt(r2);
        minDist = min(minDist, r);

        if (r < 1.03) {
          swallowed = true;
          break;
        }
        if (r > 26.0 && dot(pos, rd) > 0.0) {
          break;
        }

        // Адаптивный шаг: крупный вдали, точный возле горизонта событий
        float dt = clamp(r * 0.082, 0.055, 0.58);

        // Точное ОТО-уравнение искривления света: a = -1.5 * h^2 * pos / r^5
        float r5 = r2 * r2 * r + 0.0001;
        vec3 accel = -1.5 * h2 * pos / r5;
        rd = normalize(rd + accel * dt);

        vec3 nextPos = pos + rd * dt;

        // Точное пересечение плоскости аккреционного диска (y = 0)
        // Лучи, обогнувшие дыру сверху и снизу, пересекают дальнюю сторону диска —
        // так автоматически рождается знаменитая двойная арка Гаргантюа!
        if (pos.y * nextPos.y <= 0.0) {
          float frac = abs(pos.y) / (abs(pos.y) + abs(nextPos.y) + 0.00001);
          vec3 hit = mix(pos, nextPos, frac);
          float hr = length(hit);
          if (hr > 2.05 && hr < 8.7) {
            accum += diskSample(hit, hr, t) * 1.15;
          }
        }

        // Тонкий объёмный ореол плазмы возле диска для реалистичной глубины
        if (abs(pos.y) < 0.34 && r > 2.15 && r < 8.4) {
          float vGlow = exp(-pow(pos.y / 0.14, 2.0));
          accum += diskSample(pos, r, t) * vGlow * dt * 0.16;
        }

        pos = nextPos;
      }

      // Искривлённое звёздное небо позади чёрной дыры; внутри горизонта событий — абсолютная чёрная бездна!
      vec3 bg = vec3(0.0);
      vec3 einsteinRing = vec3(0.0);
      vec3 corona = vec3(0.0);
      if (!swallowed) {
        bg = starField(rd, t);

        // Ослепительное тончайшее кольцо Эйнштейна строго по внешней кромке чёрного горизонта
        float edgeGlow = exp(-pow((minDist - 1.54) / 0.065, 2.0));
        float shimmer = 0.88 + 0.16 * sin(t * 4.8 + atan(ruv.y, ruv.x) * 4.0);
        einsteinRing = vec3(1.95, 1.42, 0.74) * edgeGlow * shimmer * 0.72;

        // Мягкая золотая корона только снаружи горизонта
        float halo = exp(-max(0.0, minDist - 1.55) * 0.75);
        corona = vec3(0.28, 0.13, 0.04) * halo * 0.22;
      }

      vec3 color = bg + accum + einsteinRing + corona;
      color *= (1.0 + u_warp * 0.65);

      // Кинематографичный ACES тонемаппинг
      color = acesToneMap(color * 1.12);
      color = pow(color, vec3(0.94));

      // Спокойный тёмный фон во время игры, 100% яркость на стартовом экране
      color *= mix(0.24, 1.0, heroMix);

      // Мягкая виньетка по углам
      vec2 vUv = gl_FragCoord.xy / u_res - 0.5;
      float vig = 1.0 - dot(vUv, vUv) * 0.52;
      color *= clamp(vig, 0.58, 1.0);

      gl_FragColor = vec4(color, 1.0);
    }
  `;

  function compileShader(type, source) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, source);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.warn("BlackHole shader error:", gl.getShaderInfoLog(sh));
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  const vs = compileShader(gl.VERTEX_SHADER, VERT_SRC);
  const fs = compileShader(gl.FRAGMENT_SHADER, FRAG_SRC);
  if (!vs || !fs) {
    initFallback2D(canvas);
    return;
  }

  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.warn("BlackHole link error:", gl.getProgramInfoLog(prog));
    initFallback2D(canvas);
    return;
  }

  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

  const aPos = gl.getAttribLocation(prog, "a_pos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const uRes = gl.getUniformLocation(prog, "u_res");
  const uTime = gl.getUniformLocation(prog, "u_time");
  const uIntensity = gl.getUniformLocation(prog, "u_intensity");
  const uWarp = gl.getUniformLocation(prog, "u_warp");
  const uMouse = gl.getUniformLocation(prog, "u_mouse");

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.max(1, Math.floor(window.innerWidth * dpr));
    const h = Math.max(1, Math.floor(window.innerHeight * dpr));
    canvas.width = w;
    canvas.height = h;
    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;
    gl.viewport(0, 0, w, h);
  }

  const startMs = performance.now();

  function render(now) {
    const t = (now - startMs) * 0.001;
    intensity += (targetIntensity - intensity) * 0.055;
    warpBoost *= 0.92;
    smoothMouseX += (mouseX - smoothMouseX) * 0.05;
    smoothMouseY += (mouseY - smoothMouseY) * 0.05;

    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uTime, t);
    gl.uniform1f(uIntensity, intensity);
    gl.uniform1f(uWarp, warpBoost);
    gl.uniform2f(uMouse, smoothMouseX, smoothMouseY);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    rafId = requestAnimationFrame(render);
  }

  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    } else if (!document.hidden && !rafId) {
      rafId = requestAnimationFrame(render);
    }
  });

  resize();
  rafId = requestAnimationFrame(render);

  // Резервная 2D-версия на случай, если на школьном ПК отключён WebGL
  function initFallback2D(cvs) {
    const ctx = cvs.getContext("2d");
    if (!ctx) return;
    let w = 0, h = 0;
    const stars = Array.from({ length: 160 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.6 + Math.random() * 1.6,
      p: Math.random() * Math.PI * 2
    }));

    function onResize() {
      w = window.innerWidth;
      h = window.innerHeight;
      cvs.width = w;
      cvs.height = h;
    }

    function draw2D(now) {
      const t = now * 0.001;
      intensity += (targetIntensity - intensity) * 0.05;
      ctx.fillStyle = "#04050a";
      ctx.fillRect(0, 0, w, h);

      stars.forEach((s) => {
        const a = (0.3 + 0.5 * Math.sin(t * 2 + s.p)) * intensity;
        ctx.fillStyle = `rgba(255,235,205,${a.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      });

      const shakeX = Math.sin(t * 25) * 2.5 * intensity;
      const shakeY = Math.cos(t * 29) * 2.5 * intensity;
      const cx = w * 0.5 + Math.sin(t * 0.5) * 16 + shakeX;
      const cy = h * 0.43 + Math.cos(t * 0.4) * 10 + shakeY;
      const rad = Math.min(w, h) * 0.14;

      // Верхняя и нижняя арки гравитационного линзирования
      const haloGrad = ctx.createRadialGradient(cx, cy, rad * 0.9, cx, cy, rad * 1.75);
      haloGrad.addColorStop(0, "rgba(255,240,200,0.95)");
      haloGrad.addColorStop(0.32, "rgba(235,148,45,0.65)");
      haloGrad.addColorStop(0.7, "rgba(150,48,12,0.22)");
      haloGrad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, rad * 1.75, 0, Math.PI * 2);
      ctx.fill();

      // Чёрный горизонт событий
      ctx.fillStyle = "#000000";
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();

      // Передний пояс аккреционного диска
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.18);
      ctx.scale(2.8, 0.32);
      const grad = ctx.createRadialGradient(0, 0, rad * 0.7, 0, 0, rad * 1.9);
      grad.addColorStop(0, "rgba(255,248,225,0.98)");
      grad.addColorStop(0.45, "rgba(245,158,11,0.75)");
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, rad * 1.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      requestAnimationFrame(draw2D);
    }

    window.addEventListener("resize", onResize);
    onResize();
    requestAnimationFrame(draw2D);
  }
})();
