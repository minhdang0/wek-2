/* =====================================================================
   album.js — album ảnh cưới thiệp wek-2
   Cần: gsap.min.js, Flip.min.js (khai báo trong index.html trước file này)
   Dữ liệu: images.gallery trong assets/data/wedding.json

   1. LƯỚI 3×3: 8 ảnh quanh ô "Save the Date".
      Cứ 5 giây: hai ảnh vừa lật vừa bay sang ĐỔI CHỖ cho nhau (GSAP Flip),
      đồng thời một ảnh khác LẬT tại chỗ để thay bằng ảnh chưa hiện.
   2. TRÌNH XEM ẢNH LỚN: chạm vào ảnh → slider thẻ chạy vòng vô tận
      (kiểu "Infinite card slider"): ảnh đang xem to ở giữa, các ảnh còn
      lại xếp hai bên nhỏ dần. Vuốt / kéo / nút ‹ › / phím ← → / Esc.
   ===================================================================== */

(async function () {
  "use strict";

  /* Danh sách ảnh lấy từ assets/data/wedding.json → images.gallery
     (chỉ dùng ảnh DỌC). Muốn thêm/bớt ảnh: sửa trong file JSON. */
  const data = await (window.weddingReady || Promise.resolve(null));
  const PHOTOS = (data && data.images && data.images.gallery) || [];
  if (PHOTOS.length < 8) {
    console.error("[album] images.gallery trong wedding.json cần ít nhất 8 ảnh.");
    return;
  }
  const GRID_COUNT = 8; // số ô ảnh trên lưới (ô giữa là chữ)
  const CYCLE = 5; // giây giữa mỗi lần đổi ảnh

  const grid = document.getElementById("album-grid");
  const center = grid && grid.querySelector(".album-center");
  if (!grid || !center) return;

  const G = window.gsap || null;
  const hasFlip = !!(G && window.Flip);
  if (hasFlip) G.registerPlugin(Flip);
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------------------------
     1. DỰNG LƯỚI
     ------------------------------------------------------------------ */
  // mỗi ô giữ "chỉ số ảnh" đang hiển thị trong PHOTOS
  const tiles = [];
  for (let i = 0; i < GRID_COUNT; i++) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "album-tile";
    btn.dataset.photo = String(i);
    btn.setAttribute("aria-label", "Xem ảnh " + (i + 1));
    const img = document.createElement("img");
    img.src = PHOTOS[i];
    img.alt = "";
    img.loading = "lazy";
    btn.appendChild(img);
    btn.addEventListener("click", () => openViewer(Number(btn.dataset.photo)));
    tiles.push(btn);
  }
  // ô thứ 5 của lưới 3×3 là chữ → chèn 4 ảnh trước, 4 ảnh sau
  tiles.slice(0, 4).forEach((t) => grid.insertBefore(t, center));
  tiles.slice(4).forEach((t) => grid.appendChild(t));

  // ảnh chưa hiện trên lưới (để lật vào thay)
  let pool = PHOTOS.map((_, i) => i).slice(GRID_COUNT);

  // hiện dần các ô khi cuộn tới
  if (G && window.ScrollTrigger && !reduce) {
    G.from([...grid.children], {
      opacity: 0,
      scale: 0.85,
      rotateY: -40,
      duration: 0.9,
      ease: "power3.out",
      stagger: { each: 0.08, grid: [3, 3], from: "center" },
      scrollTrigger: { trigger: grid, start: "top 80%", once: true },
    });
  }

  /* ------------------------------------------------------------------
     2. CỨ 5 GIÂY: hai ảnh đổi chỗ (lật + bay), một ảnh lật thay ảnh mới
     ------------------------------------------------------------------ */
  const pick = (arr, n) => arr.slice().sort(() => Math.random() - 0.5).slice(0, n);

  function swapTwo(a, b) {
    // đổi vị trí hai ô trong DOM rồi để Flip tạo chuyển động mượt từ chỗ cũ
    const state = Flip.getState([a, b]);
    const ph = document.createElement("i");
    a.replaceWith(ph);
    b.replaceWith(a);
    ph.replaceWith(b);
    Flip.from(state, { duration: 1.1, ease: "power3.inOut", zIndex: 5 });
    // vừa bay vừa lật một vòng
    G.fromTo([a, b], { rotateY: 0 }, { rotateY: 360, duration: 1.1, ease: "power2.inOut", clearProps: "rotateY" });
  }

  function flipNew(tile) {
    if (!pool.length) return;
    const img = tile.querySelector("img");
    const next = pool.shift();
    pool.push(Number(tile.dataset.photo)); // ảnh cũ quay về hàng chờ
    // tải trước ảnh mới để lật xong là thấy ngay
    const pre = new Image();
    pre.src = PHOTOS[next];
    G.timeline()
      .to(tile, { rotateY: 90, duration: 0.45, ease: "power2.in" })
      .add(() => {
        img.src = PHOTOS[next];
        tile.dataset.photo = String(next);
      })
      .fromTo(tile, { rotateY: -90 }, { rotateY: 0, duration: 0.55, ease: "power2.out", clearProps: "rotateY" });
  }

  let visible = false;
  let viewerOpen = false;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting), { threshold: 0.25 }).observe(grid);

  function cycle() {
    if (visible && !viewerOpen && !document.hidden) {
      const current = [...grid.querySelectorAll(".album-tile")];
      const [a, b, c] = pick(current, 3);
      if (hasFlip) swapTwo(a, b);
      else if (G) flipNew(b);
      if (G) G.delayedCall(0.6, () => flipNew(c));
    }
  }

  if (G && !reduce) setInterval(cycle, CYCLE * 1000);

  /* ------------------------------------------------------------------
     3. TRÌNH XEM ẢNH LỚN — slider thẻ chạy vòng vô tận
     ------------------------------------------------------------------ */
  const viewer = document.getElementById("viewer");
  const stage = document.getElementById("viewer-stage");
  const idxEl = document.getElementById("viewer-index");
  document.getElementById("viewer-total").textContent = String(PHOTOS.length).padStart(2, "0");

  const n = PHOTOS.length;
  const cards = PHOTOS.map((src, i) => {
    const card = document.createElement("div");
    card.className = "viewer-card";
    const img = document.createElement("img");
    img.alt = "Ảnh cưới " + (i + 1);
    img.dataset.src = src; // chỉ tải khi mở trình xem
    img.draggable = false;
    card.appendChild(img);
    stage.appendChild(card);
    return card;
  });

  const state = { pos: 0 };
  const mod = (v) => ((v % n) + n) % n;
  const wrapD = (d) => {
    d = mod(d);
    return d > n / 2 ? d - n : d;
  };

  function spacing() {
    return cards[0].offsetWidth * 0.62;
  }

  function layout() {
    const sp = spacing();
    const active = mod(Math.round(state.pos));
    cards.forEach((card, i) => {
      const d = wrapD(i - state.pos);
      const ad = Math.abs(d);
      if (ad > 3.5) {
        card.style.visibility = "hidden";
        return;
      }
      card.style.visibility = "visible";
      const scale = 1 - Math.min(ad, 3) * 0.17;
      const x = d * sp - (d > 0 ? 1 : -1) * Math.max(0, ad - 1) * sp * 0.25; // ảnh xa xếp sát lại
      card.style.transform = `translate(-50%, -50%) translateX(${x}px) rotateY(${-d * 14}deg) scale(${scale})`;
      card.style.opacity = String(Math.max(0, 1 - ad * 0.28));
      card.style.zIndex = String(100 - Math.round(ad * 10));
      card.style.filter = `brightness(${1 - Math.min(ad, 2) * 0.22})`;
      card.classList.toggle("is-active", i === active);
      // tải ảnh khi thẻ sắp vào khung nhìn
      const img = card.firstChild;
      if (ad < 3 && !img.src) img.src = img.dataset.src;
    });
    idxEl.textContent = String(active + 1).padStart(2, "0");
  }

  function goTo(target, dur = 0.7) {
    if (G) G.to(state, { pos: target, duration: dur, ease: "power3.out", onUpdate: layout, overwrite: true });
    else {
      state.pos = target;
      layout();
    }
  }

  function step(dir) {
    goTo(Math.round(state.pos) + dir);
  }

  function openViewer(photoIndex) {
    viewerOpen = true;
    viewer.hidden = false;
    document.body.classList.add("viewer-open");
    state.pos = photoIndex;
    layout();
    if (G && !reduce) {
      G.fromTo(viewer, { opacity: 0 }, { opacity: 1, duration: 0.35 });
      // các ảnh hai bên trượt vào sau
      G.fromTo(state, { pos: photoIndex - 0.6 }, { pos: photoIndex, duration: 0.8, ease: "power3.out", onUpdate: layout });
    }
    viewer.querySelector(".viewer-close").focus({ preventScroll: true });
  }

  function closeViewer() {
    const done = () => {
      viewer.hidden = true;
      viewerOpen = false;
      document.body.classList.remove("viewer-open");
    };
    if (G && !reduce) G.to(viewer, { opacity: 0, duration: 0.3, onComplete: done });
    else done();
  }

  viewer.addEventListener("click", (e) => {
    const s = e.target.closest("[data-step]");
    if (s) return step(Number(s.dataset.step));
    if (e.target.closest("[data-close]")) closeViewer();
  });

  document.addEventListener("keydown", (e) => {
    if (viewer.hidden) return;
    if (e.key === "Escape") closeViewer();
    if (e.key === "ArrowRight") step(1);
    if (e.key === "ArrowLeft") step(-1);
  });

  // Kéo / vuốt; chạm vào thẻ bên cạnh để chuyển tới thẻ đó
  let dragging = false;
  let startX = 0;
  let startPos = 0;
  let lastX = 0;
  let lastT = 0;
  let vel = 0;
  let moved = false;
  stage.addEventListener("pointerdown", (e) => {
    dragging = true;
    moved = false;
    vel = 0;
    startX = lastX = e.clientX;
    startPos = state.pos;
    lastT = performance.now();
    if (G) G.killTweensOf(state);
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const now = performance.now();
    if (Math.abs(e.clientX - startX) > 6) moved = true;
    state.pos = startPos - (e.clientX - startX) / spacing();
    vel = vel * 0.6 + (-(e.clientX - lastX) / spacing()) * (1000 / Math.max(1, now - lastT)) * 0.4;
    lastX = e.clientX;
    lastT = now;
    layout();
  });
  const release = (e) => {
    if (!dragging) return;
    dragging = false;
    if (!moved) {
      // chạm: ảnh bên trái/phải → chuyển sang ảnh đó
      const rect = stage.getBoundingClientRect();
      const off = (e.clientX - rect.left - rect.width / 2) / spacing();
      if (Math.abs(off) > 0.6) goTo(Math.round(state.pos + Math.sign(off) * Math.min(3, Math.round(Math.abs(off)) || 1)));
      return;
    }
    goTo(Math.round(state.pos + Math.max(-3, Math.min(3, vel * 0.25))), 0.8);
  };
  stage.addEventListener("pointerup", release);
  stage.addEventListener("pointercancel", release);

  addEventListener("resize", () => !viewer.hidden && layout());
})();
