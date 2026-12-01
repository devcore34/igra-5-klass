// Бесконечная плавная геометрическая анимация на фоне (Canvas 2D, 60fps, полностью офлайн)
// Рисует вращающиеся 3D-кубы, треугольники, многоугольники и светящиеся геометрические связи.

(function () {
  "use strict";

  const canvas = document.getElementById("geoBgCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let intensity = 1; // 1.0 на стартовом экране, 0.52 во время игры (чтобы не отвлекать)
  let targetIntensity = 1;
  let rafId = null;

  const COLORS = [
    { r: 96, g: 165, b: 250 },  // голубой
    { r: 52, g: 211, b: 153 },  // изумрудный
    { r: 192, g: 132, b: 252 }, // сиреневый
    { r: 251, g: 191, b: 36 },  // золотой
    { r: 244, g: 114, b: 182 }  // розовый
  ];

  // Вершины и рёбра 3D-куба
  const CUBE_VERTS = [
    [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
    [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]
  ];
  const CUBE_EDGES = [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [4, 5], [5, 6], [6, 7], [7, 4],
    [0, 4], [1, 5], [2, 6], [3, 7]
  ];

  // Вершины и рёбра 3D-пирамиды (тетраэдра)
  const TETRA_VERTS = [
    [0, -1.25, 0],
    [-1.1, 0.85, -0.8],
    [1.1, 0.85, -0.8],
    [0, 0.85, 1.15]
  ];
  const TETRA_EDGES = [
    [0, 1], [0, 2], [0, 3],
    [1, 2], [2, 3], [3, 1]
  ];

  // Вершины и рёбра 3D-октаэдра
  const OCTA_VERTS = [
    [0, -1.35, 0], [0, 1.35, 0],
    [-1.1, 0, 0], [1.1, 0, 0],
    [0, 0, -1.1], [0, 0, 1.1]
  ];
  const OCTA_EDGES = [
    [0, 2], [0, 3], [0, 4], [0, 5],
    [1, 2], [1, 3], [1, 4], [1, 5],
    [2, 4], [4, 3], [3, 5], [5, 2]
  ];

  let shapes3D = [];
  let shapes2D = [];
  let nodes = [];

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (shapes3D.length === 0) {
      initScene();
    }
  }

  function initScene() {
    shapes3D = [];
    shapes2D = [];
    nodes = [];

    // 1. Вращающиеся 3D-фигуры (кубы, тетраэдры, октаэдры)
    const kinds = ["cube", "tetra", "octa"];
    for (let i = 0; i < 11; i++) {
      const col = COLORS[i % COLORS.length];
      shapes3D.push({
        kind: kinds[i % kinds.length],
        x: rand(0.06, 0.94) * width,
        y: rand(0.08, 0.92) * height,
        vx: rand(-0.28, 0.28),
        vy: rand(-0.22, 0.22),
        size: rand(28, 56),
        rx: rand(0, Math.PI * 2),
        ry: rand(0, Math.PI * 2),
        rz: rand(0, Math.PI * 2),
        vrx: rand(-0.006, 0.006) || 0.004,
        vry: rand(-0.008, 0.008) || 0.005,
        vrz: rand(-0.004, 0.004),
        color: col,
        pulsePhase: rand(0, Math.PI * 2)
      });
    }

    // 2. Плоские светящиеся треугольники, квадраты и шестиугольники
    const polySides = [3, 4, 6];
    for (let i = 0; i < 14; i++) {
      const col = COLORS[(i + 2) % COLORS.length];
      shapes2D.push({
        sides: polySides[i % polySides.length],
        x: rand(0, width),
        y: rand(0, height),
        vx: rand(-0.32, 0.32),
        vy: rand(-0.28, 0.28),
        radius: rand(14, 34),
        angle: rand(0, Math.PI * 2),
        vAngle: rand(-0.009, 0.009),
        color: col,
        filled: i % 3 === 0
      });
    }

    // 3. Узлы созвездия (связанные линиями)
    const nodeCount = Math.min(34, Math.max(20, Math.floor((width * height) / 48000)));
    for (let i = 0; i < nodeCount; i++) {
      nodes.push({
        x: rand(0, width),
        y: rand(0, height),
        vx: rand(-0.35, 0.35),
        vy: rand(-0.35, 0.35),
        r: rand(1.8, 3.4),
        color: COLORS[i % COLORS.length]
      });
    }
  }

  function wrapCoord(obj, margin) {
    if (obj.x < -margin) obj.x = width + margin;
    if (obj.x > width + margin) obj.x = -margin;
    if (obj.y < -margin) obj.y = height + margin;
    if (obj.y > height + margin) obj.y = -margin;
  }

  function rotate3D(v, rx, ry, rz) {
    let [x, y, z] = v;

    // X rotation
    const cosX = Math.cos(rx), sinX = Math.sin(rx);
    let y1 = y * cosX - z * sinX;
    let z1 = y * sinX + z * cosX;
    y = y1; z = z1;

    // Y rotation
    const cosY = Math.cos(ry), sinY = Math.sin(ry);
    let x1 = x * cosY + z * sinY;
    z1 = -x * sinY + z * cosY;
    x = x1; z = z1;

    // Z rotation
    const cosZ = Math.cos(rz), sinZ = Math.sin(rz);
    x1 = x * cosZ - y * sinZ;
    y1 = x * sinZ + y * cosZ;
    return [x1, y1, z];
  }

  function draw3DShape(s, time) {
    const verts = s.kind === "cube" ? CUBE_VERTS : s.kind === "tetra" ? TETRA_VERTS : OCTA_VERTS;
    const edges = s.kind === "cube" ? CUBE_EDGES : s.kind === "tetra" ? TETRA_EDGES : OCTA_EDGES;

    const pulse = 1 + 0.06 * Math.sin(time * 0.0014 + s.pulsePhase);
    const scale = s.size * pulse;

    const projected = verts.map((v) => {
      const [rx, ry, rz] = rotate3D(v, s.rx, s.ry, s.rz);
      const persp = 3.6 / (3.6 - rz * 0.65);
      return [s.x + rx * scale * persp, s.y + ry * scale * persp];
    });

    const { r, g, b } = s.color;
    const alpha = 0.36 * intensity;

    ctx.beginPath();
    for (let i = 0; i < edges.length; i++) {
      const [a, bIdx] = edges[i];
      ctx.moveTo(projected[a][0], projected[a][1]);
      ctx.lineTo(projected[bIdx][0], projected[bIdx][1]);
    }
    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Светящиеся вершины
    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${(alpha * 1.35).toFixed(3)})`;
    for (let i = 0; i < projected.length; i++) {
      ctx.beginPath();
      ctx.arc(projected[i][0], projected[i][1], 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function draw2DPoly(p) {
    const { r, g, b } = p.color;
    const alpha = 0.24 * intensity;

    ctx.beginPath();
    for (let i = 0; i < p.sides; i++) {
      const a = p.angle + (i * Math.PI * 2) / p.sides;
      const px = p.x + Math.cos(a) * p.radius;
      const py = p.y + Math.sin(a) * p.radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();

    if (p.filled) {
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${(alpha * 0.35).toFixed(3)})`;
      ctx.fill();
    }
    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  function drawAuroraOrbs(time) {
    const t = time * 0.00035;
    const orbs = [
      {
        x: width * (0.2 + 0.08 * Math.sin(t)),
        y: height * (0.22 + 0.07 * Math.cos(t * 1.2)),
        rad: Math.max(width, height) * 0.34,
        color: `rgba(59, 130, 246, ${(0.18 * intensity).toFixed(3)})`
      },
      {
        x: width * (0.8 + 0.07 * Math.cos(t * 0.9)),
        y: height * (0.76 + 0.08 * Math.sin(t * 1.1)),
        rad: Math.max(width, height) * 0.36,
        color: `rgba(168, 85, 247, ${(0.16 * intensity).toFixed(3)})`
      },
      {
        x: width * (0.52 + 0.1 * Math.sin(t * 0.7 + 2)),
        y: height * (0.5 + 0.09 * Math.cos(t * 0.8 + 1)),
        rad: Math.max(width, height) * 0.28,
        color: `rgba(16, 185, 129, ${(0.1 * intensity).toFixed(3)})`
      }
    ];

    for (let i = 0; i < orbs.length; i++) {
      const o = orbs[i];
      const grad = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.rad);
      grad.addColorStop(0, o.color);
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    }
  }

  function drawGridWaves(time) {
    // Тонкая перспективная геометрическая сетка, мягко дышащая на фоне
    const spacing = 72;
    const offset = (time * 0.015) % spacing;
    ctx.strokeStyle = `rgba(148, 163, 184, ${(0.045 * intensity).toFixed(3)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = offset; x < width; x += spacing) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = offset; y < height; y += spacing) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
  }

  function frame(time) {
    intensity += (targetIntensity - intensity) * 0.05;

    ctx.clearRect(0, 0, width, height);
    drawAuroraOrbs(time);
    drawGridWaves(time);

    // Линии-связи между ближайшими узлами созвездия
    const linkDist = 165;
    const linkDistSq = linkDist * linkDist;
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      a.x += a.vx;
      a.y += a.vy;
      wrapCoord(a, 20);

      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dSq = dx * dx + dy * dy;
        if (dSq < linkDistSq) {
          const factor = 1 - Math.sqrt(dSq) / linkDist;
          ctx.strokeStyle = `rgba(147, 197, 253, ${(factor * 0.22 * intensity).toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }

      const { r, g, b: bl } = a.color;
      ctx.fillStyle = `rgba(${r}, ${g}, ${bl}, ${(0.45 * intensity).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2D-многоугольники
    for (let i = 0; i < shapes2D.length; i++) {
      const p = shapes2D[i];
      p.x += p.vx;
      p.y += p.vy;
      p.angle += p.vAngle;
      wrapCoord(p, 50);
      draw2DPoly(p);
    }

    // 3D-фигуры (кубы, пирамиды, октаэдры)
    for (let i = 0; i < shapes3D.length; i++) {
      const s = shapes3D[i];
      s.x += s.vx;
      s.y += s.vy;
      s.rx += s.vrx;
      s.ry += s.vry;
      s.rz += s.vrz;
      wrapCoord(s, 80);
      draw3DShape(s, time);
    }

    rafId = requestAnimationFrame(frame);
  }

  window.geoBg = {
    setMode(mode) {
      // "hero" — ярче на стартовом экране; "board" — спокойнее во время игры
      targetIntensity = mode === "hero" ? 1.0 : 0.48;
    }
  };

  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    } else if (!document.hidden && !rafId) {
      rafId = requestAnimationFrame(frame);
    }
  });

  resize();
  rafId = requestAnimationFrame(frame);
})();
