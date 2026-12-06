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
    // nạp sẵn ảnh tinh vân cho hiệu ứng mở thiệp
    const NEBULA = ["nebula-1", "nebula-2", "nebula-3"].map((n) => {
      const im = new Image();
      im.decoding = "async";
      im.src = `./assets/img/${n}.webp`;
      return im;
    });
    let opened = false;
    let introTl = null;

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
        setTimeout(finish, 450);
        return;
      }
      if (introTl) introTl.kill();
      gsap.killTweensOf(".op-seal");
      const page = $(".page");
      gsap
        .timeline({ onComplete: finish })
        // dấu sáp nhấn xuống rồi bung ra
        .to(".op-seal", { scale: 0.9, duration: 0.15, ease: "power1.in" })
        .to(".op-seal", { scale: 1.35, opacity: 0, rotate: 25, duration: 0.5, ease: "power2.out" })
        // 4 vạt tách ra 4 phía (như lúc đầu: trên lên, dưới xuống, trái sang trái, phải sang phải)
        .to(".op-flap--t", { yPercent: -104, duration: 1.15, ease: "power3.inOut" }, 0.35)
        .to(".op-flap--b", { yPercent: 104, duration: 1.15, ease: "power3.inOut" }, 0.35)
        .to(".op-flap--l", { xPercent: -104, duration: 1.15, ease: "power3.inOut" }, 0.45)
        .to(".op-flap--r", { xPercent: 104, duration: 1.15, ease: "power3.inOut" }, 0.45)
        // bay xuyên qua tinh vân: mây sắc màu và bụi sao lướt qua như lạc vào chốn tiên cảnh
        // (lớp tinh vân nằm SAU các vạt, chỉ bắt đầu bay khi vạt đã tách gần hết)
        .add(() => fairyland(op), 1.05)
        .to(".op-paper", { opacity: 0, duration: 0.8, ease: "power2.inOut" }, 1.2)
        .to(op, { backgroundColor: "rgba(0,0,0,0)", duration: 0.9 }, 2.6)
        // chữ hero bắt đầu chạy ngay khi thiệp đang hiện ra (không chờ màn mở biến mất hẳn)
        .add(done, 2.75)
        // thiệp chính hiện ra từ trong sương sáng, thu nhẹ về đúng chỗ
        .fromTo(
          page,
          { scale: 1.12, opacity: 0, filter: "blur(14px) brightness(1.5)", transformOrigin: "50% 50vh" },
          { scale: 1, opacity: 1, filter: "blur(0px) brightness(1)", duration: 1.8, ease: "expo.out", clearProps: "transform,filter,opacity" },
          2.35,
        );
    }

    /* CHỐN TIÊN CẢNH: "máy quay" bay về phía trước xuyên qua các đám tinh vân (ảnh nebula-1..3.webp)
       và bụi sao; mây lớn dần, lướt qua hai bên rồi tan, cuối cùng là một luồng sáng dịu mở ra thiệp. */
    function fairyland(host) {
      const cv = $(".op-swirl", host);
      if (!cv) return;
      const ctx = cv.getContext("2d");
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const W = cv.clientWidth;
      const H = cv.clientHeight;
      cv.width = W * dpr;
      cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const cx = W / 2;
      const cy = H * 0.52;
      const rnd = (a, b) => a + Math.random() * (b - a);

      const starImg = (() => {
        const c = document.createElement("canvas");
        c.width = c.height = 32;
        const g = c.getContext("2d");
        const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
        gr.addColorStop(0, "rgba(255,255,255,1)");
        gr.addColorStop(0.2, "rgba(240,235,255,0.8)");
        gr.addColorStop(0.5, "rgba(220,210,255,0.15)");
        gr.addColorStop(1, "rgba(220,210,255,0)");
        g.fillStyle = gr;
        g.fillRect(0, 0, 32, 32);
        return c;
      })();

      // vật thể trong không gian 3D: x, y (đơn vị màn hình), z (độ sâu, nhỏ = gần)
      const F = Math.min(W, H) * 0.9; // tiêu cự
      // các lớp tinh vân (ảnh thật, nạp sẵn từ lúc hiện cổng) đặt ở nhiều độ sâu khác nhau
      const clouds = [];
      for (let i = 0; i < 9; i++) {
        const ang = rnd(0, Math.PI * 2);
        const rad = i < 2 ? rnd(0, 0.15) * W : rnd(0.2, 0.75) * W;
        clouds.push({
          x: Math.cos(ang) * rad,
          y: Math.sin(ang) * rad * 1.3,
          z: 1.1 + i * 0.62 + rnd(-0.2, 0.2),
          size: rnd(1.6, 2.4) * W,
          img: NEBULA[i % NEBULA.length],
          rot: rnd(0, Math.PI * 2),
          spin: rnd(-0.25, 0.25),
        });
      }
      const dust = [];
      for (let i = 0; i < 260; i++) {
        const ang = rnd(0, Math.PI * 2);
        const rad = Math.pow(Math.random(), 0.6) * W * 1.3;
        dust.push({ x: Math.cos(ang) * rad, y: Math.sin(ang) * rad, z: rnd(0.4, 6), s: rnd(1.5, 4), gold: Math.random() < 0.25 });
      }

      const st = { p: 0 };
      gsap.to(st, {
        p: 1,
        duration: 2.7,
        ease: "power1.inOut",
        onUpdate() {
          const p = st.p;
          const travel = p * 5.2; // quãng đường "máy quay" đã bay
          ctx.clearRect(0, 0, W, H);

          // tinh vân: càng gần càng to, lướt ra ngoài rồi tan (pha sáng kiểu "screen" cho giống khí phát quang)
          ctx.globalCompositeOperation = "screen";
          for (const c of clouds) {
            const z = c.z - travel;
            if (z <= 0.15 || !c.img.complete || !c.img.naturalWidth) continue;
            const k = F / (z * F * 0.35);
            const x = cx + (c.x * k) / 2.2;
            const y = cy + (c.y * k) / 2.2;
            const s = c.size * k * 0.35;
            const near = z < 1.1 ? Math.pow(z / 1.1, 1.5) : 1; // tan khi lướt qua sát mắt
            const far = Math.min(1, (7 - z) / 2.2); // hiện dần từ xa
            ctx.globalAlpha = Math.max(0, near * far);
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(c.rot + p * c.spin);
            ctx.drawImage(c.img, -s / 2, -s / 2, s, s);
            ctx.restore();
          }

          // bụi sao: lao về phía người xem (cộng sáng cho lấp lánh)
          ctx.globalCompositeOperation = "lighter";
          for (const d of dust) {
            let z = d.z - travel * 0.9;
            while (z <= 0.08) z += 6; // sao bay qua thì quay lại phía xa
            const k = 1 / z;
            const x = cx + d.x * k * 0.55;
            const y = cy + d.y * k * 0.55;
            if (x < -20 || x > W + 20 || y < -20 || y > H + 20) continue;
            const size = Math.min(14, d.s * k * 1.4);
            const a = Math.min(1, (6 - z) / 2) * (0.5 + 0.5 * Math.min(1, k));
            ctx.globalAlpha = a * (p < 0.85 ? 1 : (1 - p) / 0.15);
            ctx.drawImage(starImg, x - size, y - size, size * 2, size * 2);
            if (d.gold) {
              ctx.globalAlpha *= 0.5;
              ctx.drawImage(starImg, x - size * 0.5, y - size * 0.5, size, size);
            }
          }

          // luồng sáng dịu ở cuối đường bay (cửa vào chốn tiên)
          const bloom = Math.max(0, Math.sin(Math.min(1, Math.max(0, (p - 0.45) / 0.55)) * Math.PI));
          if (bloom > 0) {
            const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * (0.3 + p * 0.7));
            g.addColorStop(0, `rgba(255,248,235,${0.45 * bloom})`);
            g.addColorStop(0.35, `rgba(225,210,255,${0.18 * bloom})`);
            g.addColorStop(1, "rgba(200,190,255,0)");
            ctx.globalAlpha = 1;
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, W, H);
          }
          ctx.globalCompositeOperation = "source-over";
        },
      });
    }

    btn.addEventListener("click", open);

    if (hasGsap && !reduce) {
      introTl = gsap
        .timeline({ delay: 0.1 })
        .from(".op-flap--l", { xPercent: -25, opacity: 0, duration: 1, ease: "power3.out" })
        .from(".op-flap--r", { xPercent: 25, opacity: 0, duration: 1, ease: "power3.out" }, 0)
        .from(".op-flap--b", { yPercent: 25, opacity: 0, duration: 1, ease: "power3.out" }, 0.15)
        .from(".op-flap--t", { yPercent: -25, opacity: 0, duration: 1, ease: "power3.out" }, 0.3)
        .from(".op-seal", { scale: 0.4, opacity: 0, rotate: -30, duration: 0.9, ease: "back.out(1.8)" }, 0.6)
        .from(".op-kicker, .op-names, .op-date, .op-guest, .op-hint", { opacity: 0, y: 14, duration: 0.8, stagger: 0.1, ease: "power2.out" }, 0.8)
        // dấu sáp "thở" nhẹ mời chạm
        .to(".op-seal", { scale: 1.05, duration: 1.4, ease: "sine.inOut", yoyo: true, repeat: -1 }, 1.6);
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

  (async function init() {
    const data = await (window.weddingReady || Promise.resolve(null));
    setupMusic();
    setupOpener(data);
    setupRsvp(data);
    setupGift(data);
    (window.openerReady || Promise.resolve()).then(scrollFx);
  })();
})();
