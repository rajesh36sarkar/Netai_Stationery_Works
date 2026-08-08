// =========================================================================
// main.js — shared site behaviour, loaded on every public page
//   - injects header / footer / floating-buttons partials
//   - highlights the active nav link
//   - wires up the mobile off-canvas menu
//   - hides the preloader once the page is ready
//   - runs the IntersectionObserver scroll-reveal animation
// =========================================================================

async function loadPartial(selector, url) {
  const el = document.querySelector(selector);
  if (!el) return;
  const res = await fetch(url);
  el.innerHTML = await res.text();
  // Execute any <script> tags inside the injected partial (innerHTML scripts don't auto-run)
  el.querySelectorAll("script").forEach((oldScript) => {
    const newScript = document.createElement("script");
    if (oldScript.src) newScript.src = oldScript.src;
    else newScript.textContent = oldScript.textContent;
    oldScript.replaceWith(newScript);
  });
}

function highlightActiveNav() {
  const current = document.body.getAttribute("data-page");
  document.querySelectorAll("[data-page]").forEach((link) => {
    if (link.getAttribute("data-page") === current) {
      link.classList.add("active-page");
    }
  });
}

function wireMobileMenu() {
  const toggleBtn = document.getElementById("menuToggleBtn");
  const closeBtn = document.getElementById("menuCloseBtn");
  const menu = document.getElementById("mobileMenu");
  const overlay = document.getElementById("mobileMenuOverlay");
  if (!toggleBtn || !menu || !overlay) return;

  const open = () => {
    overlay.classList.remove("hidden");
    requestAnimationFrame(() => menu.classList.remove("translate-x-full"));
    document.body.style.overflow = "hidden";
  };
  const close = () => {
    menu.classList.add("translate-x-full");
    document.body.style.overflow = "";
    setTimeout(() => overlay.classList.add("hidden"), 300);
  };

  toggleBtn.addEventListener("click", open);
  closeBtn?.addEventListener("click", close);
  overlay.addEventListener("click", close);
  menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", close));
}

function hidePreloader() {
  const loader = document.getElementById("preloader");
  if (!loader) return;
  loader.style.opacity = "0";
  setTimeout(() => (loader.style.display = "none"), 500);
}

function initScrollReveal() {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) entry.target.classList.add("animate-in");
      });
    },
    { threshold: 0.15, rootMargin: "0px 0px -60px 0px" }
  );
  document.querySelectorAll(".animate-on-scroll").forEach((el) => observer.observe(el));
}

// Cards inside a `.stagger-grid` reveal in sequence, like flipping through
// pages, instead of popping in all at once.
function initStaggerReveal() {
  document.querySelectorAll(".stagger-grid").forEach((grid) => {
    Array.from(grid.children).forEach((child, i) => {
      child.classList.add("stagger-item");
      child.style.setProperty("--stagger-i", i);
    });
  });
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) entry.target.classList.add("animate-in");
      });
    },
    { threshold: 0.1, rootMargin: "0px 0px -40px 0px" }
  );
  document.querySelectorAll(".stagger-item").forEach((el) => observer.observe(el));
}

// Numbers with data-countup="500" (optional data-suffix="+") tick up once
// they scroll into view — used for the credibility stats across the site.
function initCountUp() {
  const targets = document.querySelectorAll("[data-countup]");
  if (!targets.length) return;
  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        obs.unobserve(el);
        const end = parseInt(el.getAttribute("data-countup"), 10) || 0;
        const suffix = el.getAttribute("data-suffix") || "";
        const duration = 1200;
        const start = performance.now();
        function tick(now) {
          const progress = Math.min((now - start) / duration, 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          el.textContent = Math.round(eased * end) + suffix;
          if (progress < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      });
    },
    { threshold: 0.4 }
  );
  targets.forEach((el) => observer.observe(el));
}

// Header picks up a soft shadow once the page has scrolled past the hero,
// and the back-to-top mark fades in.
function initScrollChrome() {
  const backToTop = document.getElementById("backToTop");
  function onScroll() {
    const headerEl = document.querySelector("#site-header header");
    if (headerEl) headerEl.classList.toggle("is-scrolled", window.scrollY > 40);
    if (backToTop) backToTop.classList.toggle("visible", window.scrollY > 600);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  backToTop?.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
}

async function initLayout() {
  await Promise.all([
    loadPartial("#site-header", "assets/partials/header.html"),
    loadPartial("#site-footer", "assets/partials/footer.html"),
    loadPartial("#floating-buttons", "assets/partials/floating-buttons.html"),
  ]);
  highlightActiveNav();
  wireMobileMenu();
  hidePreloader();
  initScrollReveal();
  initStaggerReveal();
  initCountUp();
  initScrollChrome();
  window.dispatchEvent(new Event("layoutReady"));
}

document.addEventListener("DOMContentLoaded", initLayout);
