/*!
 * sections.js — các phần còn lại của thiệp (dữ liệu lấy từ wedding.json qua window.weddingReady)
 *   1. Màn mở thiệp (phong bì + dấu niêm trăng sao) + tên khách mời từ link ?to=Tên
 *   2. Nhạc nền (music.audio) + nút bật/tắt
 *   3. RSVP — gửi về Google Apps Script (rsvp.endpoint)
 *   4. Mừng cưới — QR + số tài khoản (gift.groom / gift.bride), nút sao chép
 */
(function () {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const hasGsap = typeof window.gsap !== "undefined";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  /* ==================================================================
     1. MÀN MỞ THIỆP
     ================================================================== */
  function setupOpener(data) {
    const op = $("#opener");
    let doneCalled = false;
    const done = () => {
      if (doneCalled) return;
      doneCalled = true;
      if (window.__resolveOpener) window.__resolveOpener();
    };
    if (!op) return done();

    // tên khách mời: thiep.html?to=Anh%20Minh
    const to = new URLSearchParams(location.search).get("to");
    if (to) {
      const g = $("#op-guest");
      g.querySelector("b").textContent = to.slice(0, 60);
      g.hidden = false;
    }

    document.documentElement.classList.add("is-locked");
    const btn = $("#op-open");
    let opened = false;
    let introTl = null;

    /* ---------- dựng viền ren cho 2 cánh bên theo kích thước thật của cổng ---------- */
    const SVGNS = "http://www.w3.org/2000/svg";
    function buildLace() {
      const W = op.clientWidth;
      const H = op.clientHeight;
      const top = { x: W * 0.14, y: -24 }; // mép cánh chạm cạnh trên
      const tip = { x: W * 0.56, y: H * 0.5 }; // mũi cánh (vượt quá trục giữa 1 chút, nằm dưới dấu sáp)
      const bot = { x: W * 0.14, y: H + 24 }; // mép cánh chạm cạnh dưới
      const SCALLOP = Math.max(20, W * 0.062); // bề rộng 1 lá ren
      const TIP_D = W * 0.085; // độ lớn lá ở mũi
      const HOLE_IN = 6.5; // lỗ đục cách mép ren
      const HOLE_GAP = 6.2; // khoảng cách giữa 2 lỗ
      const pts = [];
      const holes = [];
      const inner = []; // đường chỉ nổi phía trong hàng lỗ

      // thêm 1 cung tròn (lá ren) từ P tới Q, phình ra phía +x (ra ngoài cánh)
      function lobe(P, Q, bulge) {
        const C = { x: (P.x + Q.x) / 2, y: (P.y + Q.y) / 2 };
        const r = Math.hypot(Q.x - P.x, Q.y - P.y) / 2;
        const a0 = Math.atan2(P.y - C.y, P.x - C.x);
        // chọn chiều quét sao cho điểm giữa cung nằm về phía "bulge"
        const mid = a0 + Math.PI / 2;
        const s = Math.cos(mid) * bulge.x + Math.sin(mid) * bulge.y > 0 ? 1 : -1;
        const N = Math.max(8, Math.round(r / 2));
        for (let i = 1; i <= N; i++) {
          const a = a0 + s * Math.PI * (i / N);
          pts.push({ x: C.x + Math.cos(a) * r, y: C.y + Math.sin(a) * r });
        }
        // lỗ đục trên cung đồng tâm phía trong
        const rh = r - HOLE_IN;
        if (rh > 2) {
          const n = Math.max(2, Math.round((Math.PI * rh) / HOLE_GAP));
          for (let i = 1; i < n; i++) {
            const a = a0 + s * Math.PI * (i / n);
            holes.push({ x: C.x + Math.cos(a) * rh, y: C.y + Math.sin(a) * rh });
          }
        }
        const ri = r - HOLE_IN * 1.9;
        if (ri > 2) {
          for (let i = 0; i <= 10; i++) {
            const a = a0 + s * Math.PI * (i / 10);
            inner.push({ x: C.x + Math.cos(a) * ri, y: C.y + Math.sin(a) * ri });
          }
        }
      }

      // 1 cạnh thẳng A→B chia thành nhiều lá ren bằng nhau
      function edge(A, B) {
        const L = Math.hypot(B.x - A.x, B.y - A.y);
        const n = Math.max(1, Math.round(L / SCALLOP));
        const ux = (B.x - A.x) / L;
        const uy = (B.y - A.y) / L;
        // pháp tuyến hướng ra ngoài cánh (phía +x)
        let nx = uy;
        let ny = -ux;
        if (nx < 0) {
          nx = -nx;
          ny = -ny;
        }
        for (let i = 0; i < n; i++) {
          const P = { x: A.x + (B.x - A.x) * (i / n), y: A.y + (B.y - A.y) * (i / n) };
          const Q = { x: A.x + (B.x - A.x) * ((i + 1) / n), y: A.y + (B.y - A.y) * ((i + 1) / n) };
          lobe(P, Q, { x: nx, y: ny });
        }
      }

      // điểm cắt 2 cạnh trước mũi để chừa chỗ cho 1 lá lớn ở mũi
      const back = (from, d) => {
        const L = Math.hypot(tip.x - from.x, tip.y - from.y);
        return { x: tip.x + ((from.x - tip.x) / L) * d, y: tip.y + ((from.y - tip.y) / L) * d };
      };
      const t1 = back(top, TIP_D);
      const t2 = back(bot, TIP_D);

      pts.push(top);
      edge(top, t1);
      lobe(t1, t2, { x: 1, y: 0 }); // lá duy nhất ở mũi
      edge(t2, bot);

      const f = (n) => n.toFixed(1);
      const rim = "M" + pts.map((p) => `${f(p.x)} ${f(p.y)}`).join(" L");
      const shape = `${rim} L-40 ${f(H + 40)} L-40 -40 Z`;
      const innerD = "M" + inner.map((p) => `${f(p.x)} ${f(p.y)}`).join(" L");

      $$(".op-wing", op).forEach((wing) => {
        wing.querySelector(".op-face").style.setProperty("--lace", `path("${shape}")`);
        const svg = wing.querySelector(".op-lace");
        svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
        svg.innerHTML = "";
        const mk = (tag, attrs) => {
          const el = document.createElementNS(SVGNS, tag);
          Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
          svg.appendChild(el);
          return el;
        };
        mk("path", { d: rim, class: "rim-shadow" });
        mk("path", { d: rim, class: "rim-light" });
        mk("path", { d: innerD, class: "rim-inner" });
        // mỗi lỗ đục: gờ sáng lệch xuống dưới + lõm tối
        holes.forEach((h) => {
          mk("circle", { cx: f(h.x + 0.4), cy: f(h.y + 0.6), r: "1.75", class: "hole-lip" });
          mk("circle", { cx: f(h.x), cy: f(h.y), r: "1.55", class: "hole" });
        });
      });
    }
    buildLace();
    window.addEventListener("resize", () => op.isConnected && !opened && buildLace());

    function finish() {
      op.remove();
      document.documentElement.classList.remove("is-locked");
      done();
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    }

    function open() {
      if (opened) return;
      opened = true;
      playMusic();
      if (!hasGsap || reduce) {
        op.classList.add("is-open");
        setTimeout(finish, 1700);
        return;
      }
      if (introTl) introTl.kill();
      gsap.killTweensOf(".op-seal");
      gsap
        .timeline({ onComplete: finish })
        // chữ trên cổng tan đi, dấu sáp nhấn xuống rồi mờ dần
        .to(".op-head, .op-foot", { opacity: 0, duration: 0.6, ease: "power1.out" }, 0)
        .to(".op-seal", { scale: 0.9, duration: 0.18, ease: "power1.in" }, 0)
        .to(".op-seal", { scale: 1.2, opacity: 0, duration: 0.7, ease: "power2.out" }, 0.18)
        // 4 cánh TỪ TỪ mở ra 4 phía: khe hở ở giữa rộng dần, thiệp hiện ra qua khe
        .to(".op-wing--l", { xPercent: -62, duration: 3.2, ease: "power2.inOut" }, 0.45)
        .to(".op-wing--r", { xPercent: 62, duration: 3.2, ease: "power2.inOut" }, 0.45)
        .to(".op-flap--t", { yPercent: -102, duration: 3.0, ease: "power2.inOut" }, 0.9)
        .to(".op-flap--b", { yPercent: 102, duration: 3.0, ease: "power2.inOut" }, 0.9)
        // chữ hero bắt đầu khi khe hở đã đủ rộng để nhìn thấy
        .add(done, 1.9)
        .to(op, { opacity: 0, duration: 0.5 }, 3.5);
    }

    btn.addEventListener("click", open);

    if (hasGsap && !reduce) {
      introTl = gsap
        .timeline({ delay: 0.1 })
        .from(".op-flap--t", { yPercent: -20, opacity: 0, duration: 1, ease: "power3.out" })
        .from(".op-flap--b", { yPercent: 20, opacity: 0, duration: 1, ease: "power3.out" }, 0)
        .from(".op-wing--l", { xPercent: -18, opacity: 0, duration: 1.1, ease: "power3.out" }, 0.2)
        .from(".op-wing--r", { xPercent: 18, opacity: 0, duration: 1.1, ease: "power3.out" }, 0.2)
        .from(".op-seal", { scale: 0.4, opacity: 0, rotate: -30, duration: 0.9, ease: "back.out(1.8)" }, 0.7)
        .from(".op-kicker, .op-names, .op-date, .op-guest, .op-hint", { opacity: 0, y: 14, duration: 0.8, stagger: 0.1, ease: "power2.out" }, 0.9)
        // dấu sáp "thở" nhẹ mời chạm
        .to(".op-seal", { scale: 1.05, duration: 1.4, ease: "sine.inOut", yoyo: true, repeat: -1 }, 1.7);
    }
  }

  /* ==================================================================
     2. NHẠC NỀN
     ================================================================== */
  const audio = $("#bgm");
  const musicBtn = $("#music-btn");

  function playMusic() {
    if (!audio || !audio.getAttribute("src")) return;
    audio.volume = 0.6;
    audio
      .play()
      .then(() => musicBtn && musicBtn.classList.add("is-playing"))
      .catch((err) => console.error("[music] Trình duyệt chặn phát nhạc:", err));
    if (musicBtn) musicBtn.hidden = false;
  }

  function setupMusic() {
    if (!audio || !musicBtn) return;
    if (!audio.getAttribute("src")) {
      musicBtn.remove();
      return;
    }
    musicBtn.addEventListener("click", () => {
      if (audio.paused) {
        audio.play().then(() => musicBtn.classList.add("is-playing")).catch((err) => console.error("[music]", err));
      } else {
        audio.pause();
        musicBtn.classList.remove("is-playing");
      }
    });
    // tạm dừng khi rời tab, bật lại khi quay về (nếu đang phát)
    let wasPlaying = false;
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        wasPlaying = !audio.paused;
        audio.pause();
      } else if (wasPlaying) {
        audio.play().catch(() => {});
      }
    });
  }

  /* ==================================================================
     3. RSVP
     ================================================================== */
  function setupRsvp(data) {
    const form = $("#rsvp-form");
    if (!form) return;
    const status = $(".rsvp-status", form);
    const submit = $(".rsvp-submit", form);
    const extra = $("#rsvp-extra");
    const thanks = $("#rsvp-thanks");
    const endpoint = data && data.rsvp && data.rsvp.endpoint;

    // "Bạn là khách" lấy theo locations (Nhà trai / Nhà gái)
    const sideSel = form.elements.side;
    const sides = ((data && data.locations) || []).map((l) => l && l.label).filter(Boolean);
    if (sides.length) sideSel.innerHTML = sides.map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join("");

    form.addEventListener("change", (e) => {
      if (e.target.name !== "attend") return;
      const yes = form.elements.attend.value === "yes";
      extra.classList.toggle("is-off", !yes);
      $$("select", extra).forEach((s) => (s.disabled = !yes));
    });

    function openThanks(text) {
      $(".rt-text", thanks).textContent = text;
      thanks.hidden = false;
      document.documentElement.classList.add("is-locked");
      if (hasGsap && !reduce) {
        gsap.fromTo(thanks, { opacity: 0 }, { opacity: 1, duration: 0.4 });
        gsap.fromTo(".rt-card", { y: 30, scale: 0.94, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.7, ease: "back.out(1.6)" });
        gsap.fromTo(".rt-card .c-lines path", { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.4, ease: "power2.out", delay: 0.2 });
        gsap.fromTo(".rt-card .c-stars circle", { scale: 0, transformOrigin: "50% 50%" }, { scale: 1, duration: 0.5, stagger: 0.08, ease: "back.out(3)", delay: 0.3 });
      }
      $("[data-close]", thanks).focus();
    }
    function closeThanks() {
      thanks.hidden = true;
      document.documentElement.classList.remove("is-locked");
      submit.focus();
    }
    thanks.addEventListener("click", (e) => {
      if (e.target === thanks || e.target.closest("[data-close]")) closeThanks();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !thanks.hidden) closeThanks();
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (form.elements.website.value) return; // bot điền ô ẩn
      const fd = Object.fromEntries(new FormData(form));
      const name = (fd.guestName || "").trim();
      if (!name) {
        status.textContent = "Bạn vui lòng nhập tên nhé.";
        form.elements.guestName.focus();
        return;
      }
      if (!endpoint) {
        status.textContent = "Thiệp chưa kết nối nơi nhận phản hồi.";
        console.error("[rsvp] Thiếu rsvp.endpoint trong wedding.json");
        return;
      }
      const yes = fd.attend === "yes";
      const payload = {
        name,
        attend: yes ? "Tham dự" : "Không tham dự",
        side: yes ? fd.side || "" : "",
        guests: yes ? fd.guests || "" : "",
        message: (fd.message || "").trim(),
      };
      submit.disabled = true;
      status.textContent = "Đang gửi…";
      try {
        await fetch(endpoint, { method: "POST", mode: "no-cors", body: new URLSearchParams(payload) });
        status.textContent = "";
        if (payload.message) wishUI.add({ name: payload.name, message: payload.message, side: payload.side });
        form.reset();
        extra.classList.remove("is-off");
        $$("select", extra).forEach((s) => (s.disabled = false));
        openThanks(
          yes
            ? `${name} ơi, cảm ơn bạn đã xác nhận. Chúng mình rất mong được gặp bạn trong ngày vui!`
            : `${name} ơi, cảm ơn lời chúc của bạn. Tiếc là không được gặp, nhưng chúng mình luôn trân trọng tấm lòng ấy.`,
        );
      } catch (err) {
        console.error("[rsvp]", err);
        status.textContent = "Chưa gửi được, bạn thử lại giúp chúng mình nhé.";
      } finally {
        submit.disabled = false;
      }
    });
  }

  /* ==================================================================
     4. MỪNG CƯỚI
     ================================================================== */
  function setupGift(data) {
    const sec = $("#gift");
    if (!sec) return;
    const gift = (data && data.gift) || {};
    const who = [
      ["groom", "Chú rể", data && data.couple && data.couple.groom && data.couple.groom.name],
      ["bride", "Cô dâu", data && data.couple && data.couple.bride && data.couple.bride.name],
    ].filter(([k]) => gift[k] && (gift[k].qr || gift[k].accountNumber));
    if (!who.length) {
      sec.hidden = true;
      return;
    }
    const tabs = $("#gift-tabs");
    const card = $("#gift-card");
    tabs.innerHTML = who
      .map(([k, role, name], i) =>
        `<button type="button" role="tab" class="gift-tab" data-k="${k}" aria-selected="${i === 0}"><span>${role}</span><b>${esc(name || "")}</b></button>`)
      .join("");

    function show(k, animate) {
      const g = gift[k];
      $$(".gift-tab", tabs).forEach((b) => b.setAttribute("aria-selected", String(b.dataset.k === k)));
      card.innerHTML = `
        ${g.qr ? `<div class="gift-qr"><img src="${esc(g.qr)}" alt="Mã QR chuyển khoản ${esc(g.bank || "")}" loading="lazy" /></div>` : ""}
        <p class="gift-bank">${esc(g.bank || "")}</p>
        <p class="gift-holder">${esc(g.holder || "")}</p>
        ${g.accountNumber ? `<div class="gift-acc"><span>${esc(g.accountNumber)}</span><button type="button" class="gift-copy" data-copy="${esc(g.accountNumber)}">Sao chép</button></div>` : ""}`;
      if (animate && hasGsap && !reduce) gsap.from(card.children, { opacity: 0, y: 14, duration: 0.5, stagger: 0.07, ease: "power2.out" });
    }
    tabs.addEventListener("click", (e) => {
      const b = e.target.closest(".gift-tab");
      if (b && b.getAttribute("aria-selected") !== "true") show(b.dataset.k, true);
    });
    card.addEventListener("click", async (e) => {
      const b = e.target.closest(".gift-copy");
      if (!b) return;
      try {
        await navigator.clipboard.writeText(b.dataset.copy);
        b.textContent = "Đã chép ✓";
      } catch (err) {
        console.error("[gift] Không sao chép được:", err);
        b.textContent = "Hãy chép tay";
      }
      setTimeout(() => (b.textContent = "Sao chép"), 1800);
    });
    show(who[0][0], false);
  }

  /* ==================================================================
     Hiệu ứng cuộn cho RSVP / Mừng cưới / Lời cảm ơn
     ================================================================== */
  function scrollFx() {
    if (!hasGsap || reduce || !window.ScrollTrigger) return;
    const reveal = (trigger, targets, vars) => {
      const els = $$(targets);
      if (!els.length) return;
      gsap.from(els, {
        opacity: 0, y: 26, duration: 0.8, ease: "power3.out", stagger: 0.1, ...vars,
        scrollTrigger: { trigger, start: "top 82%", once: true },
      });
    };
    reveal(".rsvp-form", ".rsvp-lead, .rsvp-form > *:not(.hp)");
    reveal(".gift-box", ".gift-lead, .gift-tabs, .gift-box");
    // ngày ở đáy trang: kích hoạt theo cả khối (vì đáy trang không bao giờ cuộn lên tới 85% màn hình)
    if ($(".wf-date")) {
      gsap.from(".wf-date", {
        opacity: 0, letterSpacing: "0.1em", duration: 1.6, ease: "expo.out",
        scrollTrigger: { trigger: ".wfoot", start: "top 45%", once: true },
      });
    }
    // lời cảm ơn: ảnh phóng nhẹ theo cuộn (cảm giác chuyển động như poster phim)
    if ($(".wf-photo img")) {
      gsap.fromTo(".wf-photo img", { scale: 1.15, yPercent: -4 }, {
        scale: 1, yPercent: 4, ease: "none",
        scrollTrigger: { trigger: ".wfoot", start: "top bottom", end: "bottom bottom", scrub: 0.8 },
      });
    }
  }


  /* ==================================================================
     5. SỔ LỜI CHÚC "THƯ TAY" — đọc lời chúc từ Google Sheet (GET rsvp.endpoint?action=wishes)
        Apps Script cần có hàm doGet trả về JSON (dán đoạn mã trong file apps-script-doGet.gs ở thư mục thiệp).
        Chấp nhận nhiều dạng dữ liệu: [{...}] hoặc {data:[...]} hoặc {wishes:[...]};
        tên cột linh hoạt: name/ten/Tên…, message/loichuc/Lời chúc…, time/timestamp/Thời gian…
     ================================================================== */
  const wishUI = { add: () => {} };

  function setupWishes(data) {
    const track = $("#wishes-list");
    if (!track) return;
    const countEl = $("#wishes-count");
    const dotsEl = $("#wl-dots");
    const endpoint = data && data.rsvp && data.rsvp.endpoint;
    const dateTag = data && data.event && data.event.day ? `${data.event.day}·${data.event.monthNum}` : "";
    let total = 0;
    let index = 0;

    const pickKey = (o, words) => {
      const k = Object.keys(o).find((key) => {
        const n = key.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d");
        return words.some((w) => n.includes(w));
      });
      return k ? o[k] : "";
    };
    const norm = (o) => ({
      name: String(pickKey(o, ["name", "ten", "ho ten"]) || "").trim(),
      message: String(pickKey(o, ["message", "loi chuc", "loichuc", "chuc", "wish"]) || "").trim(),
      side: String(pickKey(o, ["side", "khach cua", "ben"]) || "").trim(),
      time: pickKey(o, ["time", "timestamp", "thoi gian", "ngay"]),
    });
    const ago = (t) => {
      const d = new Date(t);
      if (!t || isNaN(d)) return "";
      const s = (Date.now() - d) / 1000;
      if (s < 60) return "vừa xong";
      if (s < 3600) return Math.floor(s / 60) + " phút trước";
      if (s < 86400) return Math.floor(s / 3600) + " giờ trước";
      if (s < 86400 * 30) return Math.floor(s / 86400) + " ngày trước";
      return d.toLocaleDateString("vi-VN");
    };
    // vài chòm sao nhỏ trang trí góc thiệp (luân phiên)
    const CONST = [
      '<path d="M4 30 L16 18 L30 24 L44 8 L58 14"/><circle cx="4" cy="30" r="1.6"/><circle cx="16" cy="18" r="1.8"/><circle cx="30" cy="24" r="1.4"/><circle cx="44" cy="8" r="2.2"/><circle cx="58" cy="14" r="1.4"/>',
      '<path d="M6 10 L20 22 L34 16 L50 28 M20 22 L18 34"/><circle cx="6" cy="10" r="1.6"/><circle cx="20" cy="22" r="2"/><circle cx="34" cy="16" r="1.5"/><circle cx="50" cy="28" r="1.8"/><circle cx="18" cy="34" r="1.3"/>',
      '<path d="M30 4 L13 14 L8 28 L30 36 L52 28 L47 14 Z"/><circle cx="30" cy="4" r="1.6"/><circle cx="13" cy="14" r="1.4"/><circle cx="8" cy="28" r="1.4"/><circle cx="30" cy="36" r="2.2"/><circle cx="52" cy="28" r="1.4"/><circle cx="47" cy="14" r="1.4"/>',
    ];
    let n = 0;
    const cardHTML = (w, isNew) => {
      const side = w.side ? w.side.replace(/^Nhà\s*/i, "Nhà ") : "Thân gửi";
      const c = CONST[n++ % CONST.length];
      return `<article class="wl-card${isNew ? " is-new" : ""}">
          <span class="wl-seal" aria-hidden="true">✦</span>
          <span class="wl-stamp" aria-hidden="true"><b>${esc(side)}</b>${dateTag ? `<i>${esc(dateTag)}</i>` : ""}</span>
          <p class="wl-q" aria-hidden="true">“</p>
          <p class="wl-text">${esc(w.message)}</p>
          <div class="wl-sign"><span class="wl-name">${esc(w.name)}</span><span class="wl-time">${esc(ago(w.time) || side)}</span></div>
          <svg class="wl-const" viewBox="0 0 62 40" aria-hidden="true">${c}</svg>
        </article>`;
    };
    const emptyHTML = `<article class="wl-card is-empty"><span class="wl-seal" aria-hidden="true">✦</span>
        <p class="wl-q" aria-hidden="true">“</p><p class="wl-text">Chưa có lời chúc nào.<br>Hãy là người đầu tiên gửi đến chúng mình nhé!</p></article>`;

    const cards = () => [...track.children];

    // thiệp ở giữa đứng thẳng, thiệp hai bên nghiêng + mờ (cập nhật theo vị trí vuốt)
    let raf = 0;
    function updateCards() {
      raf = 0;
      const mid = track.scrollLeft + track.clientWidth / 2;
      let best = 0;
      let bestD = Infinity;
      cards().forEach((el, i) => {
        const c = el.offsetLeft + el.offsetWidth / 2;
        const d = Math.abs(c - mid);
        const k = Math.max(0, 1 - d / el.offsetWidth);
        el.style.setProperty("--k", k.toFixed(3));
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      });
      if (best !== index) {
        index = best;
        renderNav();
      }
    }
    track.addEventListener("scroll", () => {
      if (!raf) raf = requestAnimationFrame(updateCards);
    }, { passive: true });
    window.addEventListener("resize", () => requestAnimationFrame(updateCards));

    function renderNav() {
      countEl.textContent = total ? `${String(index + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}` : "Lời chúc";
      const N = Math.min(total, 7);
      // tối đa 7 chấm; chấm sáng là vị trí tương đối
      const on = total ? Math.round((index / Math.max(1, total - 1)) * (N - 1)) : 0;
      dotsEl.innerHTML = Array.from({ length: N }, (_, i) => `<i${i === on ? ' class="on"' : ""}></i>`).join("");
    }

    function go(i, smooth = true) {
      const list = cards();
      if (!list.length) return;
      index = (i + list.length) % list.length;
      const el = list[index];
      track.scrollTo({ left: el.offsetLeft - (track.clientWidth - el.offsetWidth) / 2, behavior: smooth ? "smooth" : "auto" });
      renderNav();
    }
    $$(".wl-arrow").forEach((b) => b.addEventListener("click", () => {
      pause();
      go(index + Number(b.dataset.dir));
    }));

    // tự chuyển thiệp mỗi 5,5 giây khi đang nhìn thấy; khách chạm/vuốt thì nghỉ 10 giây
    let timer = 0;
    let idle = 0;
    let visible = false;
    const tick = () => {
      if (visible && total > 1 && Date.now() > idle) go(index + 1);
    };
    const pause = () => (idle = Date.now() + 10000);
    ["pointerdown", "touchstart", "wheel", "focusin"].forEach((ev) => track.addEventListener(ev, pause, { passive: true }));
    new IntersectionObserver(([e]) => (visible = e.isIntersecting), { threshold: 0.4 }).observe(track);
    if (!reduce) timer = setInterval(tick, 5500);

    function render(items) {
      const ws = items.map(norm).filter((w) => w.name && w.message);
      ws.sort((a, b) => (new Date(b.time) || 0) - (new Date(a.time) || 0));
      total = ws.length;
      track.innerHTML = total ? ws.map((w) => cardHTML(w, false)).join("") : emptyHTML;
      index = 0;
      renderNav();
      requestAnimationFrame(() => {
        go(0, false);
        updateCards();
      });
      if (hasGsap && !reduce && window.ScrollTrigger) {
        gsap.from(cards().slice(0, 3), {
          opacity: 0, y: 40, rotate: (i) => (i % 2 ? 8 : -8), duration: 0.9, stagger: 0.12, ease: "back.out(1.4)",
          clearProps: "opacity,transform",
          scrollTrigger: { trigger: track, start: "top 82%", once: true },
        });
      }
    }

    // thêm ngay lời chúc khách vừa gửi lên đầu và lật tới thiệp đó
    wishUI.add = (w) => {
      if (!w.name || !w.message) return;
      if (!total) track.innerHTML = "";
      total++;
      track.insertAdjacentHTML("afterbegin", cardHTML({ ...w, time: new Date().toISOString() }, true));
      requestAnimationFrame(() => {
        go(0, false);
        updateCards();
        if (hasGsap && !reduce) gsap.from(track.firstElementChild, { y: -60, rotate: -12, opacity: 0, duration: 0.9, ease: "back.out(1.6)", clearProps: "opacity,transform" });
      });
      pause();
    };

    if (!endpoint) {
      console.error("[wishes] Thiếu rsvp.endpoint trong wedding.json");
      render([]);
      return;
    }
    const url = endpoint + (endpoint.includes("?") ? "&" : "?") + "action=wishes";
    fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then((j) => render(Array.isArray(j) ? j : j.data || j.wishes || j.rows || []))
      .catch((err) => {
        console.error("[wishes] Không đọc được lời chúc từ Google Sheet:", err);
        render([]);
      });
  }

  (async function init() {
    const data = await (window.weddingReady || Promise.resolve(null));
    setupMusic();
    setupOpener(data);
    setupRsvp(data);
    setupGift(data);
    setupWishes(data);
    (window.openerReady || Promise.resolve()).then(scrollFx);
  })();
})();
