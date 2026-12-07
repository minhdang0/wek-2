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

