/* =====================================================================
   invitation.js
   1. Khoá chiều cao màn hình (--app-h) để khung không giật trên mobile
   2. Hiện dần phần tử có data-reveal (tùy chọn)
   3. Cấu hình GSAP/ScrollTrigger nếu bạn dùng
   4. Nạp dữ liệu từ assets/data/wedding.json và gắn vào HTML
   Thêm hàm của từng section ở cuối file, rồi đưa vào danh sách khởi chạy.
   ===================================================================== */

document.documentElement.classList.add("js");

if ("scrollRestoration" in history) history.scrollRestoration = "manual";

/* ---------------------------------------------------------------------
   1. CHIỀU CAO KHÔNG GIẬT
   Trên điện thoại, thanh địa chỉ co/giãn khi cuộn làm innerHeight đổi liên
   tục. Nếu section cao theo 100vh, bố cục sẽ nhảy. Ở đây chỉ cập nhật
   --app-h khi CHIỀU RỘNG đổi (xoay máy, đổi cỡ cửa sổ), còn thay đổi chỉ
   do thanh công cụ thì bỏ qua.
   --------------------------------------------------------------------- */
(function lockAppHeight() {
  let lastW = 0;

  function setAppHeight() {
    const w = window.innerWidth;
    if (w === lastW) return;
    lastW = w;
    const h = Math.min(
      window.innerHeight,
      document.documentElement.clientHeight || 9999,
    );
    document.documentElement.style.setProperty("--app-h", h + "px");
  }

  setAppHeight();
  window.addEventListener("resize", setAppHeight);
  window.addEventListener("orientationchange", () => {
    lastW = 0;
    setTimeout(setAppHeight, 300); // chờ trình duyệt xoay xong mới đo
  });
})();

/* ---------------------------------------------------------------------
   2. HIỆN DẦN KHI CUỘN TỚI  (dùng: <div data-reveal>...</div>)
   --------------------------------------------------------------------- */
function setupReveal() {
  const items = document.querySelectorAll("[data-reveal]");
  if (!items.length) return;

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("is-in"));
    return;
  }

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        io.unobserve(entry.target);
      });
    },
    { threshold: 0.15 },
  );
  items.forEach((el) => io.observe(el));
}

/* ---------------------------------------------------------------------
   3. GSAP (chỉ chạy khi bạn đã thêm thẻ script GSAP trong index.html)
   ignoreMobileResize: ScrollTrigger không tính lại vị trí mỗi lần thanh
   địa chỉ co giãn. Chỉ refresh khi chiều rộng thật sự đổi.
   --------------------------------------------------------------------- */
function setupGsap() {
  if (!window.gsap || !window.ScrollTrigger) return;

  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({
    ignoreMobileResize: true,
    autoRefreshEvents: "visibilitychange,DOMContentLoaded,load",
  });

  let w0 = window.innerWidth;
  let t0;
  window.addEventListener("resize", () => {
    if (window.innerWidth === w0) return;
    w0 = window.innerWidth;
    clearTimeout(t0);
    t0 = setTimeout(() => ScrollTrigger.refresh(), 250);
  });
}
/* ---------------------------------------------------------------------
   4. DỮ LIỆU THIỆP — assets/data/wedding.json (khuôn mẫu chung trong SKILL.md)
   Tên, ngày giờ, bố mẹ, địa điểm, ảnh album, mừng cưới... đều lấy từ file
   JSON. KHÔNG ghi dữ liệu thẳng vào HTML/JS.
   HTML gắn dữ liệu bằng:
     data-wedding="couple.groom.name"   → chữ
     data-wedding-src="stories.groom.image" → ảnh
   Các giá trị JS tự tính (không ghi tay trong JSON):
     event.day, event.monthNum, event.month, event.year, event.weekday,
     couple.dateDisplay  — lấy từ lễ CHÍNH (lễ muộn nhất trong ceremonies,
     hoặc event.date nếu thiệp chỉ có một lễ).
   animation.js và album.js chờ window.weddingReady rồi mới chạy.
   --------------------------------------------------------------------- */
let weddingData = null;

function getWeddingValue(path) {
  return path.split(".").reduce((v, k) => (v == null ? undefined : v[k]), weddingData);
}

// Mở thiệp xong mới chạy hiệu ứng hero (sections.js gọi __resolveOpener khi khách chạm phong bì)
window.openerReady = new Promise((resolve) => {
  window.__resolveOpener = resolve;
  if (!document.getElementById("opener")) resolve();
});

window.weddingReady = (async function loadWeddingData() {
  try {
    const res = await fetch("./assets/data/wedding.json");
    if (!res.ok) throw new Error("Máy chủ trả về mã lỗi " + res.status);
    weddingData = await res.json();
  } catch (err) {
    console.error("Không thể tải assets/data/wedding.json:", err);
    return null;
  }

  // Lễ chính: thiệp một lễ dùng event.date; thiệp hai lễ dùng lễ muộn nhất
  const ev = weddingData.event;
  const list = Object.values(ev.ceremonies || {}).filter(Boolean);
  const main = ev.date
    ? { date: ev.date, time: ev.time }
    : list.sort((a, b) => (a.date + a.time < b.date + b.time ? 1 : -1))[0];

  if (main && /^\d{4}-\d{2}-\d{2}$/.test(main.date)) {
    const [y, m, d] = main.date.split("-");
    const pad = (n) => String(n).padStart(2, "0");
    ev.day = pad(Number(d));
    ev.monthNum = pad(Number(m));
    ev.month = "Tháng " + Number(m);
    ev.year = y;
    ev.weekday = new Date(`${main.date}T12:00:00+07:00`)
      .toLocaleDateString("vi-VN", { weekday: "long", timeZone: "Asia/Ho_Chi_Minh" })
      .replace(/(^|\s)\S/g, (c) => c.toUpperCase());
    weddingData.couple.dateDisplay = `${pad(d)} · ${pad(m)} · ${y}`;
  } else {
    console.error("Không tìm thấy ngày cưới hợp lệ trong event.date / event.ceremonies.");
  }

  bindWeddingData();
  renderJourney();
  renderSaveTheDate();
  window.weddingData = weddingData;
  return weddingData;
})();

function bindWeddingData() {
  document.querySelectorAll("[data-wedding]").forEach((el) => {
    const v = getWeddingValue(el.dataset.wedding);
    if (typeof v === "string" || typeof v === "number") el.textContent = v;
    else console.error("Không tìm thấy dữ liệu:", el.dataset.wedding);
  });
  // ảnh nền CSS (biến --img), ví dụ lớp mờ phía sau ảnh hero
  document.querySelectorAll("[data-wedding-bg]").forEach((el) => {
    const v = getWeddingValue(el.dataset.weddingBg);
    if (typeof v === "string" && v) el.style.setProperty("--img", `url("${v}")`);
    else console.error("Đường dẫn ảnh nền không hợp lệ:", el.dataset.weddingBg);
  });
  document.querySelectorAll("[data-wedding-src]").forEach((el) => {
    const v = getWeddingValue(el.dataset.weddingSrc);
    if (typeof v === "string" && v) el.src = v;
    else console.error("Đường dẫn ảnh không hợp lệ:", el.dataset.weddingSrc);
  });
  if (weddingData.site && weddingData.site.title) document.title = weddingData.site.title;
}

/* ------------------------------------------------------------------
   THÔNG TIN LỄ CƯỚI — "Hành trình sao"
   Mỗi lễ trong event.ceremonies thành một điểm sao trên đường dọc.
   Địa chỉ + bản đồ lấy từ locations (khớp theo side).
   ------------------------------------------------------------------ */
const CEREMONY_LABELS = {
  groom: { side: "Nhà trai", rite: "Lễ Thành Hôn" },
  bride: { side: "Nhà gái", rite: "Lễ Vu Quy" },
};

function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function renderJourney() {
  const listEl = document.getElementById("journey-list");
  if (!listEl) return;
  const cers = (weddingData.event && weddingData.event.ceremonies) || {};
  const locs = weddingData.locations || [];
  const items = Object.entries(cers)
    .filter(([, c]) => c && /^\d{4}-\d{2}-\d{2}$/.test(c.date))
    .sort(([, a], [, b]) => (a.date + (a.time || "") < b.date + (b.time || "") ? -1 : 1));

  if (!items.length) {
    console.error("event.ceremonies trống — không dựng được phần thông tin lễ cưới.");
    document.getElementById("journey").hidden = true;
    return;
  }

  const pad = (n) => String(n).padStart(2, "0");
  listEl.innerHTML = items
    .map(([side, c], idx) => {
      const lb = CEREMONY_LABELS[side] || { side: side, rite: "Lễ cưới" };
      const loc = locs.find((l) => l && l.side === side) || {};
      const [, m, d] = c.date.split("-");
      const wd = new Date(`${c.date}T12:00:00+07:00`)
        .toLocaleDateString("vi-VN", { weekday: "long", timeZone: "Asia/Ho_Chi_Minh" })
        .replace(/(^|\s)\S/g, (ch) => ch.toUpperCase());
      const times = [
        ["Đón khách", c.arrival],
        ["Làm lễ", c.ceremony || c.time],
        ["Khai tiệc", c.banquet],
      ].filter(([, t]) => t);
      const isLast = idx === items.length - 1;
      return `
        <li class="jn-stop${isLast ? " is-main" : ""}">
          <span class="jn-dot" aria-hidden="true"></span>
          <p class="jn-kicker">${escapeHtml(wd)} · ${escapeHtml(loc.label || lb.side)}</p>
          <div class="jn-head">
            <span class="jn-date">${pad(Number(d))}<small>/${pad(Number(m))}</small></span>
            <h3 class="jn-rite">${escapeHtml(lb.rite)}</h3>
          </div>
          <div class="jn-times">
            ${times.map(([k, t]) => `<div><span>${k}</span><b>${escapeHtml(t)}</b></div>`).join("")}
          </div>
          ${loc.address ? `<p class="jn-addr">${escapeHtml(loc.address)}</p>` : ""}
          ${loc.mapUrl ? `<a class="jn-btn" href="${escapeHtml(loc.mapUrl)}" target="_blank" rel="noopener">Chỉ đường</a>` : ""}
        </li>`;
    })
    .join("");
}

/* ------------------------------------------------------------------
   SAVE THE DATE — ảnh lớn + đếm ngược chữ thuỷ tinh + dải tuần + nút lưu lịch
   ------------------------------------------------------------------ */
const VN_TZ = "+07:00";

function ceremonyList() {
  const cers = (weddingData.event && weddingData.event.ceremonies) || {};
  return Object.entries(cers)
    .filter(([, c]) => c && /^\d{4}-\d{2}-\d{2}$/.test(c.date))
    .map(([side, c]) => ({ side, ...c }))
    .sort((a, b) => (a.date + (a.time || "") < b.date + (b.time || "") ? -1 : 1));
}

function renderSaveTheDate() {
  const sec = document.getElementById("countdown");
  if (!sec) return;
  const ev = weddingData.event || {};
  const list = ceremonyList();
  const main = ev.date ? { date: ev.date, time: ev.time, side: "main" } : list[list.length - 1];
  if (!main) {
    console.error("Không có ngày cưới để đếm ngược.");
    sec.hidden = true;
    return;
  }
  const targetStr = ev.countdownTime || `${main.date}T${main.time || "00:00"}:00${VN_TZ}`;
  const target = new Date(targetStr);
  if (isNaN(target)) {
    console.error("event.countdownTime / ngày lễ không hợp lệ:", targetStr);
    sec.hidden = true;
    return;
  }
  const pad = (n) => String(n).padStart(2, "0");
  const [y, m, dd] = main.date.split("-").map(Number);

  /* ---- dải tuần chứa ngày cưới (Thứ Hai → Chủ Nhật) ---- */
  const marks = {};
  list.forEach((c) => (marks[c.date] = c));
  const mainUTC = Date.UTC(y, m - 1, dd);
  const dow = (new Date(mainUTC).getUTCDay() + 6) % 7; // 0 = Thứ Hai
  const names = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
  let week = "";
  for (let k = 0; k < 7; k++) {
    const day = new Date(mainUTC + (k - dow) * 86400000);
    const iso = day.toISOString().slice(0, 10);
    const cls = iso === main.date ? "is-main" : marks[iso] ? "is-sub" : "";
    const c = marks[iso];
    const title = c ? ` title="${escapeHtml((CEREMONY_LABELS[c.side] || { rite: "Lễ cưới" }).rite)}"` : "";
    week += `<div${cls ? ` class="${cls}"` : ""}${title}><i>${names[k]}</i><b>${day.getUTCDate()}</b></div>`;
  }
  document.getElementById("std-week").innerHTML = week;

  const wd = new Date(`${main.date}T12:00:00${VN_TZ}`)
    .toLocaleDateString("vi-VN", { weekday: "long", timeZone: "Asia/Ho_Chi_Minh" })
    .replace(/(^|\s)\S/g, (ch) => ch.toUpperCase());
  document.getElementById("std-date").textContent = `${wd}, ${dd} tháng ${m} năm ${y}`;

  /* ---- nút lưu vào Google Calendar ---- */
  const loc = (weddingData.locations || []).find((l) => l && l.side === main.side) || {};
  const toCal = (dt) => dt.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const end = new Date(target.getTime() + 3 * 3600 * 1000);
  const gcal = new URL("https://calendar.google.com/calendar/render");
  gcal.searchParams.set("action", "TEMPLATE");
  gcal.searchParams.set("text", `Đám cưới ${weddingData.couple.groom.name} & ${weddingData.couple.bride.name}`);
  gcal.searchParams.set("dates", `${toCal(target)}/${toCal(end)}`);
  if (loc.address) gcal.searchParams.set("location", loc.address);
  gcal.searchParams.set("details", (weddingData.site && weddingData.site.description) || "");
  document.getElementById("std-gcal").href = gcal.toString();

  /* ---- đếm ngược (đến giờ cưới thì dừng ở 00) ---- */
  const els = {};
  sec.querySelectorAll("[data-cd]").forEach((el) => (els[el.dataset.cd] = el));
  const DAY = 86400000;
  function tick() {
    const diff = Math.max(0, target - Date.now());
    const vals = {
      d: Math.floor(diff / DAY),
      h: Math.floor((diff % DAY) / 3600000),
      m: Math.floor((diff % 3600000) / 60000),
      s: Math.floor((diff % 60000) / 1000),
    };
    Object.entries(vals).forEach(([k, v]) => {
      const txt = pad(v);
      if (els[k] && els[k].textContent !== txt) {
        els[k].textContent = txt;
        els[k].dispatchEvent(new CustomEvent("cd-change"));
      }
    });
    return diff > 0;
  }
  if (tick()) {
    const timer = setInterval(() => {
      if (!tick()) clearInterval(timer);
    }, 1000);
  }
}

function safeRun(fn) {
  try {
    fn();
  } catch (err) {
    console.error("[" + fn.name + "]", err);
  }
}

[setupGsap, setupReveal].forEach(safeRun);
