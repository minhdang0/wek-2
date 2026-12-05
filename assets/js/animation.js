/* =====================================================================
   animation.js — hiệu ứng chữ bằng GSAP cho thiệp wek-2
   Cần: gsap.min.js, SplitText.min.js, ScrollTrigger.min.js (khai báo
   trong index.html, đứng TRƯỚC file này).

   HERO (chạy một lần khi mở trang):
     1. "We Got Married"  — từng chữ cái hiện ra từ sương mờ, rơi nhẹ
                            xuống như bụi sao; sau đó có vệt sáng lướt
                            qua chữ "Married".
     2. Chữ ký tên        — nét chữ hiện dần từ trái sang phải như đang
                            ký bằng bút, rồi gạch dưới vẽ theo.
     3. Save the Date     — chữ giãn rộng ra từ giữa, hai ngôi sao xoay vào.
     4. Ngày / tháng      — "20" rơi từ trên xuống, "12" bay từ dưới lên,
                            nảy nhẹ; gạch chéo vẽ theo; sau đó trôi lơ lửng.
     5. Chủ Nhật + câu    — hai gạch mảnh vươn ra, câu chữ hiện từng từ.

   THÊM:
     6. Sao băng   — lướt chéo qua trời sau khi ngày tháng hiện, lặp 7–13s/lần.
     7. Chiều sâu  — khi cuộn, "We Got Married" và chòm sao trôi chậm hơn ảnh.
     8. Chạm ngày  — chạm vào ngày cưới: trái tim sáng bừng, đốm sáng bung ra.

   DÙNG LẠI CHO SECTION KHÁC (gắn thuộc tính vào thẻ chữ):
     data-anim="stardust"   từng chữ cái hiện từ sương mờ (tiêu đề script)
     data-anim="words"      từng từ trượt lên (đoạn văn, câu dẫn)
     data-anim="spread"     chữ giãn rộng từ giữa (dòng chữ in hoa nhỏ)
     data-anim="sign"       hiện dần trái → phải như đang ký
     data-anim="glow"       sáng lên từ mờ, có quầng sáng (con số, tên)
   Tùy chọn: data-delay="0.3" để chạy trễ hơn.
   ===================================================================== */

(function () {
  "use strict";

  if (!window.gsap) return; // không có GSAP → CSS tự lo phần hiện chữ

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) {
    document.documentElement.classList.remove("gsap-on");
    return;
  }

  const hasSplit = typeof window.SplitText !== "undefined";
  const hasST = typeof window.ScrollTrigger !== "undefined";
  if (hasSplit) gsap.registerPlugin(SplitText);
  if (hasST) gsap.registerPlugin(ScrollTrigger);

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ------------------------------------------------------------------
     Các hiệu ứng (mỗi hàm trả về một tween/timeline)
     ------------------------------------------------------------------ */

  // Từng chữ cái hiện ra từ sương mờ, rơi nhẹ như bụi sao
  function stardust(el, opts = {}) {
    // tách theo từ trước rồi mới tới chữ cái → không bị ngắt dòng giữa một từ
    const targets = hasSplit ? new SplitText(el, { type: "words,chars", charsClass: "a-char" }).chars : [el];
    return gsap.from(targets, {
      opacity: 0,
      y: opts.y ?? -18,
      rotate: () => gsap.utils.random(-14, 14),
      scale: 0.6,
      filter: "blur(8px)",
      duration: 1.1,
      ease: "power3.out",
      stagger: { each: opts.each ?? 0.06, from: opts.from ?? "start" },
      clearProps: "filter",
    });
  }

  // Từng từ trượt lên từ dưới
  function words(el) {
    const targets = hasSplit ? new SplitText(el, { type: "words" }).words : [el];
    return gsap.from(targets, {
      opacity: 0,
      yPercent: 80,
      duration: 0.8,
      ease: "power3.out",
      stagger: 0.07,
    });
  }

  // Chữ giãn rộng ra từ giữa
  function spread(el) {
    return gsap.from(el, {
      opacity: 0,
      letterSpacing: "0em",
      duration: 1.4,
      ease: "expo.out",
    });
  }

  // Hiện dần trái → phải như nét bút đang ký
  function sign(el) {
    return gsap.fromTo(
      el,
      { clipPath: "inset(-20% 100% -20% 0)", opacity: 1 },
      { clipPath: "inset(-20% 0% -20% 0)", duration: 1.6, ease: "power2.inOut", clearProps: "clipPath" },
    );
  }

  // Sáng lên từ mờ, có quầng sáng
  function glow(el) {
    return gsap.from(el, {
      opacity: 0,
      scale: 0.85,
      filter: "blur(10px) brightness(2)",
      duration: 1.4,
      ease: "power2.out",
      clearProps: "filter",
    });
  }

  // Làn sáng chạy lần lượt qua từng chữ cái rồi tắt dần
  function shine(el) {
    const chars = el.querySelectorAll(".a-char");
    const targets = chars.length ? chars : [el];
    return gsap.to(targets, {
      color: "#fffaf0",
      textShadow: "0 0 16px rgba(255, 236, 180, 1), 0 0 4px rgba(255, 255, 255, 0.9)",
      duration: 0.28,
      ease: "sine.inOut",
      stagger: 0.06,
      yoyo: true,
      repeat: 1,
    });
  }

  /* ------------------------------------------------------------------
     HERO
     ------------------------------------------------------------------ */
  function heroIntro() {
    const hero = $(".hero");
    if (!hero) return;

    const wish = $$(".hero-wish span");
    const signs = $$(".sign");
    const kicker = $(".hero-date-kicker");
    const kickerStars = $$(".hero-date-kicker i");
    const date = $(".hero-date .date");
    const month = $(".hero-date .month");
    const sep = $(".hero-date .sep");
    const day = $(".hero-date-day");
    const line = $(".hero-date-line");

    // hiện lại các khối mà CSS đang ẩn chờ GSAP
    gsap.set([".hero-wish", ".sign", ".hero-date"], { opacity: 1 });

    const tl = gsap.timeline({ delay: 1.2, defaults: { ease: "power3.out" } });

    // 1. We Got Married
    if (wish[0]) tl.add(stardust(wish[0], { each: 0.07 }), 0);
    if (wish[1]) tl.add(stardust(wish[1], { each: 0.08, y: -26 }), 0.45);
    if (wish[1]) tl.add(shine(wish[1]), 1.7);

    // 2. Chữ ký tên (gạch dưới là ::after nên vẽ cùng nét chữ)
    signs.forEach((s, i) => tl.add(sign(s), 1.2 + i * 0.45));

    // 3. Save the Date
    if (kicker) tl.add(spread(kicker), 2.2);
    if (kickerStars.length)
      tl.from(kickerStars, { rotate: -180, scale: 0, opacity: 0, duration: 1, ease: "back.out(2.5)", stagger: 0.12 }, 2.3);

    // 4. Ngày / tháng
    if (date)
      tl.from(date, { yPercent: -120, opacity: 0, rotate: -10, scale: 0.8, duration: 1.3, ease: "elastic.out(1, 0.6)" }, 2.5);
    if (month)
      tl.from(month, { yPercent: 120, opacity: 0, rotate: 10, scale: 0.8, duration: 1.3, ease: "elastic.out(1, 0.6)" }, 2.7);
    if (sep) tl.from(sep, { scaleY: 0, opacity: 0, duration: 0.8, ease: "power2.out" }, 2.9);

    // 5. Chủ Nhật + câu dưới
    if (day) {
      tl.from(day, { opacity: 0, letterSpacing: "0.1em", duration: 1, ease: "expo.out" }, 3.2);
      tl.fromTo(day, { "--rule": 0 }, { "--rule": 1, duration: 1, ease: "power2.out" }, 3.2);
    }
    if (line) tl.add(words(line), 3.45);

    // Sao băng đầu tiên ngay khi ngày tháng vừa hiện xong
    tl.add(() => shootingStars(hero), 3.6);

    // Sau khi hiện xong: ngày tháng trôi lơ lửng, "Married" thỉnh thoảng lóe sáng
    tl.add(() => {
      if (date) gsap.to(date, { y: -4, duration: 2.6, ease: "sine.inOut", yoyo: true, repeat: -1 });
      if (month) gsap.to(month, { y: 4, duration: 2.6, ease: "sine.inOut", yoyo: true, repeat: -1, delay: 0.4 });
      if (wish[1]) {
        gsap.timeline({ repeat: -1, repeatDelay: 4.5 }).add(shine(wish[1]));
      }
    });
  }

  /* ------------------------------------------------------------------
     SAO BĂNG: lướt chéo từ trên phải xuống dưới trái, lặp ngẫu nhiên
     ------------------------------------------------------------------ */
  function shootingStars(hero) {
    function fire() {
      const star = document.createElement("i");
      star.className = "shooting-star";
      hero.appendChild(star);
      const W = hero.clientWidth;
      const H = Math.min(hero.clientHeight, window.innerHeight);
      const angle = gsap.utils.random(150, 162); // độ, hướng xuống trái
      const dist = W * gsap.utils.random(0.7, 1);
      const rad = (angle * Math.PI) / 180;
      const x0 = W * gsap.utils.random(0.55, 0.95);
      const y0 = H * gsap.utils.random(0.04, 0.3);
      // đầu sao (mép phải của vệt) hướng theo chiều bay
      gsap.set(star, { x: x0, y: y0, rotate: angle, scaleX: 0.2 });
      gsap
        .timeline({ onComplete: () => star.remove() })
        .to(star, { opacity: 1, scaleX: 1, duration: 0.25, ease: "power1.out" })
        .to(star, { x: x0 + Math.cos(rad) * dist, y: y0 + Math.sin(rad) * dist, duration: 1.1, ease: "power2.in" }, 0)
        .to(star, { opacity: 0, scaleX: 0.3, duration: 0.35, ease: "power1.in" }, 0.8);
      gsap.delayedCall(gsap.utils.random(7, 13), fire);
    }
    fire();
  }

  /* ------------------------------------------------------------------
     CUỘN: "We Got Married" trôi chậm hơn ảnh (hiệu ứng chiều sâu)
     ------------------------------------------------------------------ */
  function heroParallax() {
    const wish = $(".hero-wish");
    const hero = $(".hero");
    if (!wish || !hero || !hasST) return;
    // GSAP quản lý transform: giữ canh giữa bằng xPercent thay cho CSS translateX(-50%)
    gsap.set(wish, { xPercent: -50, x: 0 });
    gsap.to(wish, {
      y: () => hero.offsetHeight * 0.35,
      ease: "none",
      scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: 0.6, invalidateOnRefresh: true },
    });
    // các chòm sao cũng trôi chậm hơn một chút
    gsap.to(".constellation--tl, .constellation--r, .constellation--l", {
      y: () => hero.offsetHeight * 0.15,
      ease: "none",
      scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: 0.8, invalidateOnRefresh: true },
    });
  }

  /* ------------------------------------------------------------------
     CHẠM VÀO NGÀY CƯỚI: chòm sao trái tim sáng bừng + đốm sáng bung ra
     ------------------------------------------------------------------ */
  function dateTouch() {
    const nums = $(".hero-date-nums");
    const box = $(".hero-date");
    const heart = $(".constellation--heart");
    if (!nums || !box) return;
    let busy = false;
    // GSAP quản lý transform của trái tim: giữ canh giữa bằng xPercent
    if (heart) gsap.set(heart, { xPercent: -50, x: 0 });

    nums.addEventListener("click", () => {
      if (busy) return;
      busy = true;

      // trái tim sáng bừng rồi dịu lại
      if (heart) {
        gsap
          .timeline()
          .to(heart, { scale: 1.35, filter: "drop-shadow(0 0 8px rgba(255, 225, 160, 0.9))", duration: 0.45, ease: "back.out(2)" })
          .to(heart.querySelectorAll(".c-lines path"), { stroke: "rgba(255, 236, 190, 1)", strokeWidth: 1.4, duration: 0.3 }, 0)
          .to(heart, { scale: 1, filter: "drop-shadow(0 0 0px rgba(255, 225, 160, 0))", duration: 1.2, ease: "power2.out" }, 0.9)
          .to(heart.querySelectorAll(".c-lines path"), { stroke: "rgba(243, 226, 179, 0.7)", strokeWidth: 0.7, duration: 1.2 }, 0.9);
      }

      // đốm sáng bung ra quanh ngày tháng
      const r = nums.getBoundingClientRect();
      const b = box.getBoundingClientRect();
      const cx = r.left - b.left + r.width / 2;
      const cy = r.top - b.top + r.height / 2;
      for (let i = 0; i < 16; i++) {
        const s = document.createElement("i");
        s.className = "date-spark" + (i % 3 === 0 ? " date-spark--gold" : "");
        box.appendChild(s);
        const ang = gsap.utils.random(0, Math.PI * 2);
        const dist = gsap.utils.random(r.width * 0.35, r.width * 0.75);
        gsap.fromTo(
          s,
          { left: cx, top: cy, scale: gsap.utils.random(0.5, 1.1), opacity: 1 },
          {
            x: Math.cos(ang) * dist,
            y: Math.sin(ang) * dist * 0.6,
            opacity: 0,
            scale: 0,
            duration: gsap.utils.random(0.9, 1.5),
            ease: "power2.out",
            onComplete: () => s.remove(),
          },
        );
      }

      gsap.delayedCall(1.4, () => (busy = false));
    });
  }

  /* ------------------------------------------------------------------
     GIỚI THIỆU: ảnh hiện dần từ dưới lên (cắt khung), gạch mảnh vẽ ra,
     mảng nền mờ trượt vào; khi cuộn ảnh trôi nhẹ tạo chiều sâu
     ------------------------------------------------------------------ */
  function introAnims() {
    if (!hasST) return;
    $$(".intro-row").forEach((row, i) => {
      const photo = row.querySelector(".intro-photo");
      const img = row.querySelector(".intro-photo img");
      const rule = row.querySelector(".intro-rule");
      const phon = row.querySelector(".intro-phon");
      const panel = row.querySelector(".intro-panel");
      const tl = gsap.timeline({ scrollTrigger: { trigger: row, start: "top 75%", once: true } });
      if (panel) tl.from(panel, { xPercent: -30, opacity: 0, duration: 1.2, ease: "power3.out" }, 0);
      tl.fromTo(photo, { clipPath: "inset(100% 0% 0% 0% round 12px)" }, { clipPath: "inset(0% 0% 0% 0% round 12px)", duration: 1.3, ease: "power3.inOut", clearProps: "clipPath" }, 0.1)
        .from(img, { scale: 1.25, duration: 1.8, ease: "power3.out" }, 0.1);
      if (phon) tl.from(phon, { opacity: 0, y: 8, duration: 0.8 }, 0.7);
      if (rule) tl.from(rule, { scaleX: 0, transformOrigin: "left center", duration: 1, ease: "power2.out" }, 0.8);
      gsap.to(photo, {
        yPercent: i % 2 ? -6 : -10,
        ease: "none",
        scrollTrigger: { trigger: row, start: "top bottom", end: "bottom top", scrub: 0.8 },
      });
    });
  }

  /* ------------------------------------------------------------------
     data-anim cho các section khác (chạy khi cuộn tới)
     ------------------------------------------------------------------ */
  const EFFECTS = { stardust, words, spread, sign, glow };

  function scrollAnims() {
    $$("[data-anim]").forEach((el) => {
      const fx = EFFECTS[el.dataset.anim];
      if (!fx) return;
      const anim = fx(el);
      anim.pause();
      anim.delay(parseFloat(el.dataset.delay) || 0);
      if (hasST) {
        ScrollTrigger.create({ trigger: el, start: "top 85%", once: true, onEnter: () => anim.play() });
      } else {
        anim.play();
      }
    });
  }

  function run() {
    heroIntro();
    heroParallax();
    dateTouch();
    introAnims();
    scrollAnims();
  }

  // Đợi font tải xong để SplitText cắt chữ đúng kích thước
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(run);
  else window.addEventListener("load", run);
})();
