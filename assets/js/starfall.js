/*!
 * starfall.js — hiệu ứng SAO RƠI cho nền trời đêm
 * Vẽ bằng 1 canvas cố định phía sau nội dung (không chặn chạm).
 *  - Nhiều hình dạng sao: chấm sáng, sao 4 cánh, sao 5 cánh, sao 6 tia, chữ thập lấp lánh.
 *  - Sao nhỏ rơi chéo, vừa rơi vừa xoay và nhấp nháy.
 *  - Sao lấp lánh bất chợt loé lên tại chỗ rồi tắt.
 *  - Sao băng lớn có đuôi sáng bay ngang trời.
 * Vẽ ~30 khung/giây, tự dừng khi tab bị ẩn, tắt hẳn nếu người dùng chọn giảm chuyển động.
 */
(function () {
  "use strict";

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const CFG = {
    fall: 58, // số sao rơi trên màn hình
    glints: 7, // số sao lấp lánh loé tại chỗ cùng lúc
    meteorEvery: [1.6, 3.6], // giây giữa 2 sao băng (ngẫu nhiên trong khoảng)
    speed: 26, // px/giây
    angle: 18, // độ nghiêng (rơi chéo sang trái)
    colors: ["255,255,255", "214,224,255", "243,226,179", "205,190,255"],
    // tỉ lệ xuất hiện các hình dạng
    shapes: [
      ["dot", 0.34],
      ["spark4", 0.26],
      ["star5", 0.14],
      ["spark6", 0.12],
      ["cross", 0.14],
    ],
  };

  const canvas = document.createElement("canvas");
  canvas.className = "starfall";
  canvas.setAttribute("aria-hidden", "true");
  (document.querySelector(".page") || document.body).prepend(canvas);
  const ctx = canvas.getContext("2d");

  let W = 0;
  let H = 0;
  const rad = (CFG.angle * Math.PI) / 180;
  const dirX = -Math.sin(rad);
  const dirY = Math.cos(rad);
  const rand = (a, b) => a + Math.random() * (b - a);

  function pickShape() {
    let r = Math.random();
    for (const [name, w] of CFG.shapes) {
      if ((r -= w) <= 0) return name;
    }
    return "dot";
  }

  function pickColor() {
    const r = Math.random();
    return r < 0.5 ? CFG.colors[0] : r < 0.72 ? CFG.colors[1] : r < 0.9 ? CFG.colors[2] : CFG.colors[3];
  }

  /* ---------- vẽ sẵn mỗi hình dạng × mỗi màu thành ảnh nhỏ (sprite) ---------- */
  const S = 64; // kích thước sprite
  const sprites = {};

  function pathN(g, c, n, R, r) {
    g.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / n;
      const rr = i % 2 ? r : R;
      g.lineTo(c + rr * Math.cos(a), c + rr * Math.sin(a));
    }
    g.closePath();
  }

  function makeSprite(shape, col) {
    const cv = document.createElement("canvas");
    cv.width = cv.height = S;
    const g = cv.getContext("2d");
    const c = S / 2;
    // quầng sáng chung
    const halo = g.createRadialGradient(c, c, 0, c, c, c);
    halo.addColorStop(0, `rgba(${col},0.55)`);
    halo.addColorStop(0.25, `rgba(${col},0.16)`);
    halo.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = halo;
    g.fillRect(0, 0, S, S);
    g.fillStyle = `rgba(${col},1)`;
    g.strokeStyle = `rgba(${col},0.95)`;
    g.shadowColor = `rgba(${col},0.9)`;
    g.shadowBlur = 4;
    if (shape === "dot") {
      g.beginPath();
      g.arc(c, c, 3.2, 0, Math.PI * 2);
      g.fill();
    } else if (shape === "spark4") {
      pathN(g, c, 4, 20, 2.6); // sao 4 cánh thon (lấp lánh)
      g.fill();
    } else if (shape === "star5") {
      pathN(g, c, 5, 12, 5);
      g.fill();
    } else if (shape === "spark6") {
      pathN(g, c, 6, 16, 2.4); // sao 6 tia mảnh
      g.fill();
    } else if (shape === "cross") {
      // chữ thập lấp lánh: 2 tia dài + 2 tia ngắn chéo
      g.lineCap = "round";
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(c, c - 24);
      g.lineTo(c, c + 24);
      g.moveTo(c - 24, c);
      g.lineTo(c + 24, c);
      g.stroke();
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(c - 9, c - 9);
      g.lineTo(c + 9, c + 9);
      g.moveTo(c + 9, c - 9);
      g.lineTo(c - 9, c + 9);
      g.stroke();
      g.beginPath();
      g.arc(c, c, 2.4, 0, Math.PI * 2);
      g.fill();
    }
    return cv;
  }

  CFG.shapes.forEach(([shape]) => {
    CFG.colors.forEach((col) => (sprites[shape + col] = makeSprite(shape, col)));
  });

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const r = canvas.getBoundingClientRect();
    W = r.width;
    H = r.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /* ---------- các loại sao ---------- */
  function makeFall(initial) {
    const shape = pickShape();
    const big = shape !== "dot" && Math.random() < 0.22;
    return {
      shape,
      c: pickColor(),
      x: rand(0, W * 1.25),
      y: initial ? rand(0, H) : rand(-60, -10),
      size: shape === "dot" ? rand(5, 11) : big ? rand(20, 30) : rand(10, 18),
      v: CFG.speed * rand(0.55, 1.4),
      rot: rand(0, Math.PI * 2),
      vr: rand(-0.9, 0.9),
      tw: rand(0, Math.PI * 2),
      tws: rand(1.4, 3.4),
    };
  }

  function makeGlint() {
    return {
      shape: Math.random() < 0.6 ? "spark4" : "cross",
      c: pickColor(),
      x: rand(10, W - 10),
      y: rand(10, H - 10),
      size: rand(18, 34),
      life: 0,
      max: rand(1.2, 2.4),
      rot: rand(-0.3, 0.3),
      wait: rand(0, 3),
    };
  }

  function makeMeteor() {
    return {
      c: Math.random() < 0.35 ? CFG.colors[2] : CFG.colors[0],
      x: rand(W * 0.3, W * 1.15),
      y: rand(-30, H * 0.45),
      v: rand(220, 340),
      len: rand(80, 150),
      life: 0,
      max: rand(0.9, 1.5),
    };
  }

  function drawSprite(shape, c, x, y, size, rot, a) {
    const img = sprites[shape + c];
    ctx.globalAlpha = a;
    if (rot) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.drawImage(img, -size / 2, -size / 2, size, size);
      ctx.restore();
    } else {
      ctx.drawImage(img, x - size / 2, y - size / 2, size, size);
    }
  }

  const falls = [];
  const glints = [];
  const meteors = [];
  let nextMeteor = rand(1, 2.5);

  function render(dt) {
    ctx.clearRect(0, 0, W, H);

    // sao rơi
    for (const s of falls) {
      s.x += dirX * s.v * dt;
      s.y += dirY * s.v * dt;
      s.rot += s.vr * dt;
      s.tw += s.tws * dt;
      if (s.y > H + 30 || s.x < -30) Object.assign(s, makeFall(false));
      const tw = 0.5 + 0.5 * Math.sin(s.tw);
      const scale = s.shape === "dot" ? 1 : 0.75 + 0.35 * tw;
      drawSprite(s.shape, s.c, s.x, s.y, s.size * scale, s.shape === "dot" ? 0 : s.rot, 0.35 + 0.6 * tw);
    }

    // sao lấp lánh loé tại chỗ
    for (let i = 0; i < glints.length; i++) {
      const g = glints[i];
      if (g.wait > 0) {
        g.wait -= dt;
        continue;
      }
      g.life += dt;
      const p = g.life / g.max;
      if (p >= 1) {
        glints[i] = makeGlint();
        continue;
      }
      const k = Math.sin(p * Math.PI); // 0 → 1 → 0
      drawSprite(g.shape, g.c, g.x, g.y, g.size * (0.3 + 0.9 * k), g.rot + p * 0.6, k);
    }

    // sao băng
    nextMeteor -= dt;
    if (nextMeteor <= 0) {
      meteors.push(makeMeteor());
      if (Math.random() < 0.25) meteors.push(makeMeteor());
      nextMeteor = rand(CFG.meteorEvery[0], CFG.meteorEvery[1]);
    }
    ctx.lineCap = "round";
    for (let i = meteors.length - 1; i >= 0; i--) {
      const m = meteors[i];
      m.life += dt;
      const p = m.life / m.max;
      if (p >= 1) {
        meteors.splice(i, 1);
        continue;
      }
      m.x += dirX * 1.7 * m.v * dt;
      m.y += dirY * m.v * dt;
      const a = p < 0.15 ? p / 0.15 : 1 - (p - 0.15) / 0.85;
      const tx = m.x - dirX * 1.7 * m.len * 0.6;
      const ty = m.y - dirY * m.len * 0.6;
      const grad = ctx.createLinearGradient(m.x, m.y, tx, ty);
      grad.addColorStop(0, `rgba(${m.c},${0.9 * a})`);
      grad.addColorStop(1, `rgba(${m.c},0)`);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      drawSprite("cross", m.c, m.x, m.y, 26, 0, a);
    }
    ctx.globalAlpha = 1;
  }

  let last = 0;
  let skip = false;
  let running = false;

  function frame(t) {
    if (!running) return;
    // vẽ ~30 khung/giây: sao rơi chậm nên mắt không thấy khác, máy nhẹ hơn nhiều
    skip = !skip;
    if (!skip) {
      const dt = Math.min((t - last) / 1000 || 0, 0.1);
      last = t;
      render(dt);
    }
    requestAnimationFrame(frame);
  }

  function start() {
    if (running) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
  }

  resize();
  for (let i = 0; i < CFG.fall; i++) falls.push(makeFall(true));
  for (let i = 0; i < CFG.glints; i++) glints.push(makeGlint());
  window.addEventListener("resize", resize);

  let enabled = false;
  document.addEventListener("visibilitychange", () => {
    if (!enabled) return;
    document.hidden ? stop() : start();
  });
  // bắt đầu sau khi mở thiệp + hiệu ứng chữ hero chạy xong (tránh dồn việc làm giật), rồi hiện dần
  (window.openerReady || Promise.resolve()).then(() =>
    setTimeout(() => {
      enabled = true;
      start();
      canvas.classList.add("is-on");
    }, 3500),
  );
})();
