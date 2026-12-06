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
    const done = () => window.__resolveOpener && window.__resolveOpener();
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
      gsap
        .timeline({ onComplete: finish })
        .to(".op-head, .op-foot", { opacity: 0, y: (i) => (i ? 16 : -16), duration: 0.45, ease: "power2.in" })
        // dấu sáp nhấn xuống rồi vỡ đôi bay đi
        .to(".op-seal", { scale: 0.9, duration: 0.15, ease: "power1.in" }, 0)
        .to(".op-seal", { scale: 1.35, opacity: 0, rotate: 25, duration: 0.55, ease: "power2.out" }, 0.15)
        // hai vạt phong bì tách ra trên / dưới
        .to(".op-flap--top", { yPercent: -102, duration: 1.2, ease: "power3.inOut" }, 0.35)
        .to(".op-flap--bot", { yPercent: 102, duration: 1.2, ease: "power3.inOut" }, 0.35)
        .to(".op-paper", { scale: 1.12, opacity: 0, duration: 1.1, ease: "power2.inOut" }, 0.75)
        .to(op, { backgroundColor: "rgba(0,0,0,0)", duration: 0.6 }, 1.1);
    }

    btn.addEventListener("click", open);

    if (hasGsap && !reduce) {
      introTl = gsap
        .timeline({ delay: 0.1 })
        .from(".op-flap--top", { yPercent: -30, opacity: 0, duration: 1.1, ease: "power3.out" })
        .from(".op-flap--bot", { yPercent: 30, opacity: 0, duration: 1.1, ease: "power3.out" }, 0)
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
