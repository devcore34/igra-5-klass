// Генератор наглядных SVG-фигур для вопросов по геометрии (5 класс)
// Работает полностью офлайн, чётко масштабируется на интерактивной доске.

(function () {
  "use strict";

  function renderGeometryVisual(visual) {
    if (!visual || !visual.type) return "";
    if (visual.type === "triangle") {
      return renderTriangleSVG(visual.variant);
    }
    if (visual.type === "cubes") {
      return renderCubesSVG(visual);
    }
    if (visual.type === "formula") {
      return renderFormulaSVG(visual.variant);
    }
    if (visual.type === "solid") {
      return renderSolidSVG(visual);
    }
    return "";
  }

  // ==================== ТРЕУГОЛЬНИКИ ====================

  function tickMark(x1, y1, x2, y2, count = 1, color = "#fde047") {
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const ux = dx / len;
    const uy = dy / len;

    const halfTick = 10;
    const spacing = 7;
    let lines = "";
    const startOffset = -((count - 1) * spacing) / 2;

    for (let i = 0; i < count; i++) {
      const off = startOffset + i * spacing;
      const cx = mx + ux * off;
      const cy = my + uy * off;
      const ax = (cx - nx * halfTick).toFixed(1);
      const ay = (cy - ny * halfTick).toFixed(1);
      const bx = (cx + nx * halfTick).toFixed(1);
      const by = (cy + ny * halfTick).toFixed(1);
      lines += `<line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" stroke="${color}" stroke-width="3.5" stroke-linecap="round" />`;
    }
    return lines;
  }

  function angleArc(vx, vy, p1x, p1y, p2x, p2y, r, fill, stroke) {
    const a1 = Math.atan2(p1y - vy, p1x - vx);
    const a2 = Math.atan2(p2y - vy, p2x - vx);
    let diff = a2 - a1;
    while (diff <= -Math.PI) diff += Math.PI * 2;
    while (diff > Math.PI) diff -= Math.PI * 2;

    const sx = (vx + r * Math.cos(a1)).toFixed(1);
    const sy = (vy + r * Math.sin(a1)).toFixed(1);
    const ex = (vx + r * Math.cos(a2)).toFixed(1);
    const ey = (vy + r * Math.sin(a2)).toFixed(1);
    const sweep = diff >= 0 ? 1 : 0;

    return `
      <path d="M ${vx} ${vy} L ${sx} ${sy} A ${r} ${r} 0 0 ${sweep} ${ex} ${ey} Z" fill="${fill}" />
      <path d="M ${sx} ${sy} A ${r} ${r} 0 0 ${sweep} ${ex} ${ey}" fill="none" stroke="${stroke}" stroke-width="3.2" />
    `;
  }

  function renderTriangleSVG(variant) {
    const commonOpen = `<svg class="geo-svg" viewBox="0 0 420 230" xmlns="http://www.w3.org/2000/svg" role="img">`;
    const commonClose = `</svg>`;

    // 1. Равносторонний треугольник (5 см, 5 см, 5 см)
    if (variant === "equilateral") {
      const A = [210, 26];
      const B = [110, 198];
      const C = [310, 198];
      return (
        commonOpen +
        `
        <polygon points="${A} ${B} ${C}" fill="rgba(139, 92, 246, 0.25)" stroke="#c4b5fd" stroke-width="5" stroke-linejoin="round" />
        ${tickMark(A[0], A[1], B[0], B[1], 1)}
        ${tickMark(A[0], A[1], C[0], C[1], 1)}
        ${tickMark(B[0], B[1], C[0], C[1], 1)}
        <text x="128" y="112" fill="#fde047" font-size="22" font-weight="800" text-anchor="end">5 см</text>
        <text x="292" y="112" fill="#fde047" font-size="22" font-weight="800" text-anchor="start">5 см</text>
        <text x="210" y="224" fill="#fde047" font-size="22" font-weight="800" text-anchor="middle">5 см</text>
        ` +
        commonClose
      );
    }

    // 2. Прямоугольный треугольник (прямой угол 90°)
    if (variant === "right") {
      const A = [110, 34];
      const B = [110, 196];
      const C = [325, 196];
      return (
        commonOpen +
        `
        <polygon points="${A} ${B} ${C}" fill="rgba(59, 130, 246, 0.25)" stroke="#93c5fd" stroke-width="5" stroke-linejoin="round" />
        <rect x="110" y="164" width="32" height="32" fill="rgba(251, 191, 36, 0.28)" stroke="#fde047" stroke-width="3.5" />
        <circle cx="126" cy="180" r="3.5" fill="#fde047" />
        <text x="150" y="156" fill="#fde047" font-size="23" font-weight="900">90°</text>
        ` +
        commonClose
      );
    }

    // 3. Равнобедренный треугольник (две стороны 6 см, основание 4 см)
    if (variant === "isosceles") {
      const A = [210, 24];
      const B = [140, 196];
      const C = [280, 196];
      return (
        commonOpen +
        `
        <polygon points="${A} ${B} ${C}" fill="rgba(236, 72, 153, 0.24)" stroke="#f9a8d4" stroke-width="5" stroke-linejoin="round" />
        ${tickMark(A[0], A[1], B[0], B[1], 2, "#fde047")}
        ${tickMark(A[0], A[1], C[0], C[1], 2, "#fde047")}
        <text x="150" y="114" fill="#fde047" font-size="22" font-weight="800" text-anchor="end">6 см</text>
        <text x="270" y="114" fill="#fde047" font-size="22" font-weight="800" text-anchor="start">6 см</text>
        <text x="210" y="224" fill="#cbd5e1" font-size="22" font-weight="800" text-anchor="middle">4 см</text>
        ` +
        commonClose
      );
    }

    // 4. Остроугольный треугольник (все углы острые: 65°, 60°, 55°)
    if (variant === "acute") {
      const A = [195, 28];
      const B = [100, 196];
      const C = [322, 196];
      return (
        commonOpen +
        `
        <polygon points="${A} ${B} ${C}" fill="rgba(16, 185, 129, 0.22)" stroke="#6ee7b7" stroke-width="5" stroke-linejoin="round" />
        ${angleArc(A[0], A[1], B[0], B[1], C[0], C[1], 32, "rgba(52, 211, 153, 0.35)", "#34d399")}
        ${angleArc(B[0], B[1], C[0], C[1], A[0], A[1], 34, "rgba(52, 211, 153, 0.35)", "#34d399")}
        ${angleArc(C[0], C[1], A[0], A[1], B[0], B[1], 34, "rgba(52, 211, 153, 0.35)", "#34d399")}
        <text x="197" y="84" fill="#ffffff" font-size="20" font-weight="900" text-anchor="middle">65°</text>
        <text x="148" y="182" fill="#ffffff" font-size="20" font-weight="900" text-anchor="middle">60°</text>
        <text x="266" y="182" fill="#ffffff" font-size="20" font-weight="900" text-anchor="middle">55°</text>
        ` +
        commonClose
      );
    }

    // 5. Тупоугольный треугольник (тупой угол 120°)
    if (variant === "obtuse") {
      const A = [155, 112]; // вершина тупого угла
      const B = [64, 196];
      const C = [362, 196];
      return (
        commonOpen +
        `
        <polygon points="${A} ${B} ${C}" fill="rgba(245, 158, 11, 0.22)" stroke="#fcd34d" stroke-width="5" stroke-linejoin="round" />
        ${angleArc(A[0], A[1], B[0], B[1], C[0], C[1], 34, "rgba(239, 68, 68, 0.45)", "#f87171")}
        <text x="164" y="164" fill="#fca5a5" font-size="22" font-weight="900" text-anchor="middle">120°</text>
        <text x="108" y="188" fill="#cbd5e1" font-size="18" font-weight="800" text-anchor="middle">35°</text>
        <text x="292" y="188" fill="#cbd5e1" font-size="18" font-weight="800" text-anchor="middle">25°</text>
        ` +
        commonClose
      );
    }

    return "";
  }

  // ==================== 3D ЕДИНИЧНЫЕ КУБЫ ====================

  function renderCubesSVG(cfg) {
    const mode = cfg.mode || "grid";

    // Одиночный большой единичный куб с подписями рёбер 1 см
    if (mode === "single-labeled" || mode === "single-volume") {
      const cx = 210;
      const cy = 112;
      const dx = 62;
      const dy = 32;
      const dz = 68;

      const top = [
        [cx, cy - dz],
        [cx + dx, cy - dz + dy],
        [cx, cy - dz + 2 * dy],
        [cx - dx, cy - dz + dy]
      ];
      const left = [
        [cx - dx, cy - dz + dy],
        [cx, cy - dz + 2 * dy],
        [cx, cy + 2 * dy],
        [cx - dx, cy + dy]
      ];
      const right = [
        [cx, cy - dz + 2 * dy],
        [cx + dx, cy - dz + dy],
        [cx + dx, cy + dy],
        [cx, cy + 2 * dy]
      ];

      const pts = (arr) => arr.map((p) => p.join(",")).join(" ");
      const volumeBadge =
        mode === "single-volume"
          ? `<text x="${cx}" y="${cy - dz + dy + 8}" fill="#0f172a" font-size="24" font-weight="900" text-anchor="middle">V = ?</text>`
          : "";

      return `
        <svg class="geo-svg" viewBox="0 0 420 230" xmlns="http://www.w3.org/2000/svg" role="img">
          <polygon points="${pts(top)}" fill="#6ee7b7" stroke="#064e3b" stroke-width="3.5" stroke-linejoin="round" />
          <polygon points="${pts(left)}" fill="#10b981" stroke="#064e3b" stroke-width="3.5" stroke-linejoin="round" />
          <polygon points="${pts(right)}" fill="#047857" stroke="#064e3b" stroke-width="3.5" stroke-linejoin="round" />
          ${volumeBadge}
          <!-- Подписи рёбер 1 см -->
          <text x="${cx - dx - 14}" y="${cy - dz / 2 + dy + 6}" fill="#fde047" font-size="22" font-weight="900" text-anchor="end">1 см</text>
          <text x="${cx - dx / 2 - 14}" y="${cy + 1.5 * dy + 22}" fill="#fde047" font-size="22" font-weight="900" text-anchor="end">1 см</text>
          <text x="${cx + dx / 2 + 14}" y="${cy + 1.5 * dy + 22}" fill="#fde047" font-size="22" font-weight="900" text-anchor="start">1 см</text>
        </svg>
      `;
    }

    // Изометрическая фигура из единичных кубов: cols × rows × layers
    const cols = cfg.cols || 3;
    const rows = cfg.rows || 3;
    const layers = cfg.layers || 1;

    // Размер одного куба подбирается так, чтобы вся фигура была крупной и чёткой
    const span = cols + rows;
    const dx = span >= 7 ? 24 : span >= 6 ? 28 : 34;
    const dy = Math.round(dx * 0.52);
    const dz = Math.round(dx * 1.12);

    // Проекция угла (x, y, z) в 2D
    const proj = (x, y, z) => [
      (x - y) * dx,
      (x + y) * dy - z * dz
    ];

    // Собираем кубы и считаем bounding box
    const cubes = [];
    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity;

    for (let z = 0; z < layers; z++) {
      for (let x = 0; x < cols; x++) {
        for (let y = 0; y < rows; y++) {
          cubes.push({ x, y, z });
          const corners = [
            proj(x, y, z + 1),
            proj(x + 1, y, z + 1),
            proj(x + 1, y + 1, z + 1),
            proj(x, y + 1, z + 1),
            proj(x + 1, y, z),
            proj(x + 1, y + 1, z),
            proj(x, y + 1, z)
          ];
          corners.forEach(([px, py]) => {
            if (px < minX) minX = px;
            if (px > maxX) maxX = px;
            if (py < minY) minY = py;
            if (py > maxY) maxY = py;
          });
        }
      }
    }

    // Сортировка от дальних к ближним (алгоритм художника)
    cubes.sort((a, b) => a.z - b.z || a.x + a.y - (b.x + b.y));

    const padX = 48;
    const padY = 26;
    const vbX = Math.floor(minX - padX);
    const vbY = Math.floor(minY - padY);
    const vbW = Math.ceil(maxX - minX + padX * 2);
    const vbH = Math.ceil(maxY - minY + padY * 2 + 12);

    const pts = (arr) => arr.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");

    let shapes = "";
    cubes.forEach(({ x, y, z }) => {
      // Верхняя грань (z + 1)
      const top = [
        proj(x, y, z + 1),
        proj(x + 1, y, z + 1),
        proj(x + 1, y + 1, z + 1),
        proj(x, y + 1, z + 1)
      ];
      // Правая видимая грань (x + 1)
      const right = [
        proj(x + 1, y, z + 1),
        proj(x + 1, y + 1, z + 1),
        proj(x + 1, y + 1, z),
        proj(x + 1, y, z)
      ];
      // Левая видимая грань (y + 1)
      const left = [
        proj(x, y + 1, z + 1),
        proj(x + 1, y + 1, z + 1),
        proj(x + 1, y + 1, z),
        proj(x, y + 1, z)
      ];

      // Чередуем чуть-чуть оттенок по слоям, чтобы 2 слоя были визуально заметны
      const topFill = z % 2 === 0 ? "#6ee7b7" : "#93c5fd";
      const leftFill = z % 2 === 0 ? "#10b981" : "#3b82f6";
      const rightFill = z % 2 === 0 ? "#047857" : "#1d4ed8";

      shapes += `
        <polygon points="${pts(top)}" fill="${topFill}" stroke="#0b1126" stroke-width="2.2" stroke-linejoin="round" />
        <polygon points="${pts(left)}" fill="${leftFill}" stroke="#0b1126" stroke-width="2.2" stroke-linejoin="round" />
        <polygon points="${pts(right)}" fill="${rightFill}" stroke="#0b1126" stroke-width="2.2" stroke-linejoin="round" />
      `;
    });

    // Подписи размеров (если нужно подсказать наглядно)
    let labels = "";
    if (cfg.showDims) {
      // Длина по оси X (вдоль передней левой грани y = rows)
      const [lx1, ly1] = proj(0, rows, 0);
      const [lx2, ly2] = proj(cols, rows, 0);
      labels += `<text x="${((lx1 + lx2) / 2 - 14).toFixed(1)}" y="${((ly1 + ly2) / 2 + 24).toFixed(1)}" fill="#fde047" font-size="18" font-weight="900" text-anchor="middle">${cols} см</text>`;

      if (rows > 1) {
        // Ширина по оси Y (вдоль передней правой грани x = cols)
        const [rx1, ry1] = proj(cols, 0, 0);
        const [rx2, ry2] = proj(cols, rows, 0);
        labels += `<text x="${((rx1 + rx2) / 2 + 18).toFixed(1)}" y="${((ry1 + ry2) / 2 + 24).toFixed(1)}" fill="#fde047" font-size="18" font-weight="900" text-anchor="middle">${rows} см</text>`;
      }

      if (layers > 1) {
        // Высота по оси Z (справа сзади)
        const [hx, hy1] = proj(cols, 0, 0);
        const [, hy2] = proj(cols, 0, layers);
        labels += `<text x="${(hx + 24).toFixed(1)}" y="${((hy1 + hy2) / 2 + 6).toFixed(1)}" fill="#fde047" font-size="18" font-weight="900" text-anchor="start">${layers} см</text>`;
      }
    }

    return `<svg class="geo-svg" viewBox="${vbX} ${vbY} ${vbW} ${vbH}" xmlns="http://www.w3.org/2000/svg" role="img">${shapes}${labels}</svg>`;
  }

  // ==================== ФИГУРЫ ДЛЯ ФОРМУЛ (S и P) ====================

  function renderFormulaSVG(variant) {
    const open = `<svg class="geo-svg" viewBox="0 0 420 230" xmlns="http://www.w3.org/2000/svg" role="img">`;
    const close = `</svg>`;

    // 1. Периметр квадрата (сторона a, выделен контур)
    if (variant === "square-p") {
      return (
        open +
        `
        <rect x="135" y="40" width="150" height="150" fill="rgba(236, 72, 153, 0.14)" stroke="#fde047" stroke-width="6" rx="4" />
        <text x="210" y="30" fill="#fde047" font-size="24" font-weight="900" font-style="italic" text-anchor="middle">a</text>
        <text x="210" y="216" fill="#fde047" font-size="24" font-weight="900" font-style="italic" text-anchor="middle">a</text>
        <text x="116" y="122" fill="#fde047" font-size="24" font-weight="900" font-style="italic" text-anchor="end">a</text>
        <text x="304" y="122" fill="#fde047" font-size="24" font-weight="900" font-style="italic" text-anchor="start">a</text>
        <text x="210" y="124" fill="#ffffff" font-size="30" font-weight="900" text-anchor="middle">P = ?</text>
        ` +
        close
      );
    }

    // 2. Площадь квадрата (сторона a, закрашена внутренняя область)
    if (variant === "square-s") {
      return (
        open +
        `
        <defs>
          <pattern id="sqGrid" width="30" height="30" patternUnits="userSpaceOnUse">
            <path d="M 30 0 L 0 0 0 30" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="1.5" />
          </pattern>
        </defs>
        <rect x="135" y="40" width="150" height="150" fill="rgba(236, 72, 153, 0.36)" stroke="#f9a8d4" stroke-width="5" rx="4" />
        <rect x="135" y="40" width="150" height="150" fill="url(#sqGrid)" rx="4" />
        <text x="210" y="216" fill="#fde047" font-size="25" font-weight="900" font-style="italic" text-anchor="middle">a</text>
        <text x="116" y="122" fill="#fde047" font-size="25" font-weight="900" font-style="italic" text-anchor="end">a</text>
        <text x="210" y="125" fill="#ffffff" font-size="32" font-weight="900" text-anchor="middle">S = ?</text>
        ` +
        close
      );
    }

    // 3. Периметр треугольника (стороны a, b, c)
    if (variant === "triangle-p") {
      const A = [188, 32];
      const B = [98, 194];
      const C = [322, 194];
      return (
        open +
        `
        <polygon points="${A} ${B} ${C}" fill="rgba(236, 72, 153, 0.14)" stroke="#fde047" stroke-width="6" stroke-linejoin="round" />
        <text x="122" y="114" fill="#fde047" font-size="25" font-weight="900" font-style="italic" text-anchor="end">a</text>
        <text x="278" y="114" fill="#fde047" font-size="25" font-weight="900" font-style="italic" text-anchor="start">b</text>
        <text x="210" y="222" fill="#fde047" font-size="25" font-weight="900" font-style="italic" text-anchor="middle">c</text>
        <text x="200" y="156" fill="#ffffff" font-size="28" font-weight="900" text-anchor="middle">P = ?</text>
        ` +
        close
      );
    }

    // 4. Площадь прямоугольного треугольника (катеты a и b)
    if (variant === "right-triangle-s") {
      const A = [115, 34];
      const B = [115, 194];
      const C = [325, 194];
      return (
        open +
        `
        <polygon points="${A} ${B} ${C}" fill="rgba(236, 72, 153, 0.34)" stroke="#f9a8d4" stroke-width="5" stroke-linejoin="round" />
        <rect x="115" y="166" width="28" height="28" fill="rgba(253, 224, 71, 0.25)" stroke="#fde047" stroke-width="3" />
        <text x="96" y="122" fill="#fde047" font-size="26" font-weight="900" font-style="italic" text-anchor="end">a</text>
        <text x="220" y="222" fill="#fde047" font-size="26" font-weight="900" font-style="italic" text-anchor="middle">b</text>
        <text x="190" y="152" fill="#ffffff" font-size="28" font-weight="900" text-anchor="middle">S = ?</text>
        ` +
        close
      );
    }

    // 5. Площадь треугольника через основание a и высоту h
    if (variant === "triangle-ah-s") {
      const A = [235, 30];
      const B = [88, 194];
      const C = [334, 194];
      return (
        open +
        `
        <polygon points="${A} ${B} ${C}" fill="rgba(236, 72, 153, 0.32)" stroke="#f9a8d4" stroke-width="5" stroke-linejoin="round" />
        <line x1="235" y1="30" x2="235" y2="194" stroke="#fde047" stroke-width="4" stroke-dasharray="9 6" />
        <rect x="235" y="172" width="22" height="22" fill="none" stroke="#fde047" stroke-width="3" />
        <text x="252" y="122" fill="#fde047" font-size="26" font-weight="900" font-style="italic" text-anchor="start">h</text>
        <text x="210" y="222" fill="#fde047" font-size="26" font-weight="900" font-style="italic" text-anchor="middle">a</text>
        <text x="174" y="156" fill="#ffffff" font-size="26" font-weight="900" text-anchor="middle">S = ?</text>
        ` +
        close
      );
    }

    return "";
  }

  // ==================== 3D КУБ И КУБОИД (НАХОЖДЕНИЕ ОБЪЁМА) ====================

  function renderSolidSVG(cfg) {
    const isCube = cfg.variant === "cube";
    const aLabel = cfg.aLabel || "a";
    const bLabel = cfg.bLabel || (isCube ? aLabel : "b");
    const cLabel = cfg.cLabel || (isCube ? aLabel : "c");

    // Пропорции изометрической проекции (для кубоида делаем вытянутую форму)
    const cx = 215;
    const cy = 104;
    const lx = isCube ? 62 : 84;  // длина вдоль передней левой грани (a)
    const ly = isCube ? 32 : 42;
    const wx = isCube ? 62 : 52;  // ширина вдоль передней правой грани (b)
    const wy = isCube ? 32 : 26;
    const h = isCube ? 72 : 58;   // высота (c)

    // 8 вершин параллелепипеда
    const backTop = [cx + wx - lx, cy - h];
    const rightTop = [cx + wx, cy - h + ly];
    const frontTop = [cx, cy - h + ly + wy];
    const leftTop = [cx - lx, cy - h + wy];

    const backBot = [backTop[0], backTop[1] + h];
    const rightBot = [rightTop[0], rightTop[1] + h];
    const frontBot = [frontTop[0], frontTop[1] + h];
    const leftBot = [leftTop[0], leftTop[1] + h];

    const pts = (arr) => arr.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");

    // Цвета: яркий бирюзовый (cyan) для кубоида и голубо-бирюзовый для куба
    const topFill = isCube ? "#67e8f9" : "#a5f3fc";
    const leftFill = isCube ? "#06b6d4" : "#0891b2";
    const rightFill = isCube ? "#0e7490" : "#155e75";

    const vLabel = cfg.showV
      ? `<text x="${((backTop[0] + frontTop[0]) / 2).toFixed(1)}" y="${((backTop[1] + frontTop[1]) / 2 + 8).toFixed(1)}" fill="#083344" font-size="23" font-weight="900" text-anchor="middle">V = ?</text>`
      : "";

    const italicStyle = /^[a-z]$/i.test(aLabel) ? ' font-style="italic"' : "";

    return `
      <svg class="geo-svg" viewBox="0 0 430 230" xmlns="http://www.w3.org/2000/svg" role="img">
        <!-- Видимые грани -->
        <polygon points="${pts([backTop, rightTop, frontTop, leftTop])}" fill="${topFill}" stroke="#083344" stroke-width="3.2" stroke-linejoin="round" />
        <polygon points="${pts([leftTop, frontTop, frontBot, leftBot])}" fill="${leftFill}" stroke="#083344" stroke-width="3.2" stroke-linejoin="round" />
        <polygon points="${pts([frontTop, rightTop, rightBot, frontBot])}" fill="${rightFill}" stroke="#083344" stroke-width="3.2" stroke-linejoin="round" />

        <!-- Пунктирные скрытые рёбра (как в учебнике) -->
        <line x1="${backTop[0].toFixed(1)}" y1="${backTop[1].toFixed(1)}" x2="${backBot[0].toFixed(1)}" y2="${backBot[1].toFixed(1)}" stroke="rgba(255,255,255,0.35)" stroke-width="2" stroke-dasharray="6 5" />
        <line x1="${backBot[0].toFixed(1)}" y1="${backBot[1].toFixed(1)}" x2="${leftBot[0].toFixed(1)}" y2="${leftBot[1].toFixed(1)}" stroke="rgba(255,255,255,0.35)" stroke-width="2" stroke-dasharray="6 5" />
        <line x1="${backBot[0].toFixed(1)}" y1="${backBot[1].toFixed(1)}" x2="${rightBot[0].toFixed(1)}" y2="${rightBot[1].toFixed(1)}" stroke="rgba(255,255,255,0.35)" stroke-width="2" stroke-dasharray="6 5" />

        ${vLabel}

        <!-- Подписи размеров: длина a (слева внизу), ширина b (справа внизу), высота c (справа сбоку) -->
        <text x="${((leftBot[0] + frontBot[0]) / 2 - 14).toFixed(1)}" y="${((leftBot[1] + frontBot[1]) / 2 + 24).toFixed(1)}" fill="#fde047" font-size="22" font-weight="900"${italicStyle} text-anchor="end">${aLabel}</text>
        <text x="${((frontBot[0] + rightBot[0]) / 2 + 14).toFixed(1)}" y="${((frontBot[1] + rightBot[1]) / 2 + 24).toFixed(1)}" fill="#fde047" font-size="22" font-weight="900"${italicStyle} text-anchor="start">${bLabel}</text>
        <text x="${(rightBot[0] + 16).toFixed(1)}" y="${((rightTop[1] + rightBot[1]) / 2 + 7).toFixed(1)}" fill="#fde047" font-size="22" font-weight="900"${italicStyle} text-anchor="start">${cLabel}</text>
      </svg>
    `;
  }

  window.renderGeometryVisual = renderGeometryVisual;
})();
