/* =====================================================================
   invitation.js
   1. Khoá chiều cao màn hình (--app-h) để khung không giật trên mobile
   2. Hiện dần phần tử có data-reveal (tùy chọn)
   3. Cấu hình GSAP/ScrollTrigger nếu bạn dùng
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
function safeRun(fn) {
  try {
    fn();
  } catch (err) {
    console.error("[" + fn.name + "]", err);
  }
}

[setupGsap, setupReveal].forEach(safeRun);
