// Site behaviour shared by every page: menu, source tags, event tracking, filters.
(function () {
  var doc = document.documentElement;

  // Menu (below 1021px). Opening it locks the page scroll; Escape, a link or growing past the breakpoint closes it.
  var b = document.querySelector(".nav-toggle"), n = document.getElementById("site-nav");
  var wide = window.matchMedia("(min-width: 1021px)");
  function setMenu(open) {
    if (!b || !n) return;
    b.setAttribute("aria-expanded", String(open));
    n.classList.toggle("is-open", open);
    document.body.classList.toggle("nav-open", open);
  }
  if (b && n) {
    b.addEventListener("click", function () { setMenu(b.getAttribute("aria-expanded") !== "true"); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && n.classList.contains("is-open")) { setMenu(false); b.focus(); }
    });
    n.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
    wide.addEventListener("change", function () { if (wide.matches) setMenu(false); });
  }

  // Services menu (1021px and up). Hover opens it after a short pause and closes it after a short grace period.
  // A click on a menu that hover opened keeps it open (pinned); otherwise a click toggles it.
  // Arrow keys move through the links; Escape, an outside click or tabbing away closes it.
  document.querySelectorAll(".has-sub").forEach(function (li) {
    var btn = li.querySelector(".sub-toggle"), links = li.querySelectorAll(".sub a");
    var hoverable = window.matchMedia("(min-width: 1021px) and (hover: hover)");
    var openT = null, closeT = null, byHover = false;
    function set(open) {
      clearTimeout(openT); clearTimeout(closeT);
      if (open === li.classList.contains("is-open")) return;
      if (open) document.querySelectorAll(".has-sub.is-open").forEach(function (o) { if (o !== li) o.classList.remove("is-open"); });
      li.classList.toggle("is-open", open);
      btn.setAttribute("aria-expanded", String(open));
      if (!open) byHover = false;
    }
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      if (li.classList.contains("is-open") && byHover) { byHover = false; return; }
      set(!li.classList.contains("is-open"));
    });
    li.addEventListener("pointerenter", function (e) {
      if (e.pointerType !== "mouse" || !hoverable.matches) return;
      clearTimeout(closeT);
      if (!li.classList.contains("is-open")) openT = setTimeout(function () { set(true); byHover = true; }, 90);
    });
    li.addEventListener("pointerleave", function (e) {
      if (e.pointerType !== "mouse" || !hoverable.matches) return;
      clearTimeout(openT);
      closeT = setTimeout(function () { set(false); }, 280);
    });
    li.addEventListener("keydown", function (e) {
      var i = Array.prototype.indexOf.call(links, document.activeElement);
      if (e.key === "Escape" && li.classList.contains("is-open")) { set(false); btn.focus(); }
      else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        if (!wide.matches) return;
        e.preventDefault();
        if (!li.classList.contains("is-open")) set(true);
        var next = e.key === "ArrowDown" ? (i + 1) % links.length : (i <= 0 ? links.length - 1 : i - 1);
        links[next].focus();
      }
    });
    li.addEventListener("focusout", function (e) { if (e.relatedTarget && !li.contains(e.relatedTarget)) set(false); });
    document.addEventListener("click", function (e) { if (!li.contains(e.target)) set(false); });
    wide.addEventListener("change", function () { set(false); });
  });

  // Reveal on scroll: sections fade up once as they enter the viewport. Off for reduced motion and without IntersectionObserver.
  doc.classList.add("js");
  if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    document.querySelectorAll("main .section .wrap > *, main .close .wrap > *, .services > li, .principles > li, .kinds > li, .rows > li").forEach(function (el, i) {
      if (el.getBoundingClientRect().top < innerHeight) return;
      el.classList.add("reveal"); el.style.transitionDelay = (i % 4) * 70 + "ms"; io.observe(el);
    });
  }

  // Source tags: remember the first utm tags and referrer of the visit, for the contact form.
  try {
    var p = new URLSearchParams(location.search), keys = ["utm_source", "utm_medium", "utm_campaign", "ref"], got = [];
    keys.forEach(function (k) { if (p.get(k)) got.push(k + "=" + p.get(k).slice(0, 60)); });
    if (got.length || !sessionStorage.getItem("husig-src")) {
      var ref = document.referrer && document.referrer.indexOf(location.host) === -1 ? "referrer=" + document.referrer.slice(0, 120) : "";
      var val = got.concat(ref ? [ref] : []).concat(["landing=" + location.pathname]).join("; ");
      if (got.length || !sessionStorage.getItem("husig-src")) sessionStorage.setItem("husig-src", val);
    }
  } catch (e) {}
  window.husigSource = function () { try { return sessionStorage.getItem("husig-src"); } catch (e) { return null; } };

  // Cookie and analytics consent. Analytics scripts load only after "Accept".
  (function () {
    var box = document.getElementById("consent"), cfg = window.HUSIG_ANALYTICS || null, KEY = "husig-consent";
    function load() {
      if (!cfg || window.__husigAnalytics) return;
      window.__husigAnalytics = true;
      var sc = document.createElement("script");
      if (cfg.plausible) {
        sc.defer = true; sc.setAttribute("data-domain", cfg.plausible); sc.src = "https://plausible.io/js/script.tagged-events.js";
        window.plausible = window.plausible || function () { (window.plausible.q = window.plausible.q || []).push(arguments); };
      } else if (cfg.ga4) {
        sc.async = true; sc.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(cfg.ga4);
        window.dataLayer = window.dataLayer || []; window.gtag = function () { window.dataLayer.push(arguments); };
        window.gtag("js", new Date()); window.gtag("config", cfg.ga4);
      }
      document.head.appendChild(sc);
    }
    var choice = null;
    try { choice = localStorage.getItem(KEY); } catch (e) {}
    if (choice === "yes") load();
    if (box) {
      if (!choice) box.hidden = false;
      box.addEventListener("click", function (e) {
        var b = e.target.closest("[data-consent]"); if (!b) return;
        var v = b.getAttribute("data-consent");
        try { localStorage.setItem(KEY, v); } catch (e2) {}
        box.hidden = true;
        if (v === "yes") load();
      });
    }
    document.querySelectorAll("[data-consent-open]").forEach(function (o) {
      o.addEventListener("click", function () { if (box) { box.hidden = false; var f = box.querySelector("button"); if (f) f.focus(); } });
    });
  })();

  // Event tracking: sends only when an analytics tool is loaded (it is off by default).
  window.husigTrack = function (name, props) {
    props = props || {};
    if (typeof window.plausible === "function") window.plausible(name, { props: props });
    if (typeof window.gtag === "function") window.gtag("event", name, props);
  };
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("[data-track], a.btn");
    if (!a) return;
    window.husigTrack(a.getAttribute("data-track") || "book_click", { page: location.pathname, label: (a.textContent || "").trim().slice(0, 60) });
  });
  // Scroll depth on long pages (Audit, Annotation): 50% and 90%, once each.
  if (document.body.classList.contains("s-audit") || document.body.classList.contains("s-annotation")) {
    var sent = {};
    window.addEventListener("scroll", function () {
      var h = doc.scrollHeight - innerHeight, d = h > 0 ? scrollY / h : 1;
      [50, 90].forEach(function (m) { if (d * 100 >= m && !sent[m]) { sent[m] = 1; window.husigTrack("scroll_depth", { depth: m, page: location.pathname }); } });
    }, { passive: true });
  }

  // Filters by status label (Work, What we do).
  document.querySelectorAll("[data-filter-for]").forEach(function (bar) {
    var list = document.getElementById(bar.getAttribute("data-filter-for"));
    var scope = list || document;
    bar.addEventListener("click", function (e) {
      var btn = e.target.closest("button[data-filter]");
      if (!btn) return;
      var f = btn.getAttribute("data-filter");
      bar.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === btn)); });
      scope.querySelectorAll("[data-status]").forEach(function (row) {
        row.hidden = !(f === "all" || row.getAttribute("data-status") === f);
      });
      scope.querySelectorAll("[data-group-block]").forEach(function (g) {
        g.hidden = !g.querySelector("[data-status]:not([hidden])");
      });
    });
  });
})();
