// =============================================================================
// PHOTO WALE BHAIYA — Editorial Motion & Interactive Atelier Engine
// Zero artificial blocking preloader; crisp progressive fallback without GSAP CDN
// =============================================================================
(function () {
  "use strict";

  var docEl = document.documentElement;
  var reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reducedMotion) {
    docEl.classList.add("has-scroll-motion");
  }

  // ---------------------------------------------------------------------------
  // 1. HERO DAWN & DUSK LIGHT STUDY SWITCHER
  // ---------------------------------------------------------------------------
  (function initHeroSwitchers() {
    document.querySelectorAll("[data-hero-switcher]").forEach(function (hero) {
      var btns = hero.querySelectorAll("[data-hero-study-btn]");
      var slides = hero.querySelectorAll("[data-hero-slide]");
      var locEl = hero.querySelector("[data-hero-location]");
      var capEl = hero.querySelector("[data-hero-caption]");
      if (!btns.length || !slides.length) return;

      btns.forEach(function (btn) {
        btn.addEventListener("click", function () {
          var target = btn.getAttribute("data-hero-study-btn");
          btns.forEach(function (b) {
            var active = b === btn;
            b.classList.toggle("is-active", active);
            b.setAttribute("aria-pressed", String(active));
          });
          slides.forEach(function (slide) {
            slide.classList.toggle("is-active", slide.getAttribute("data-hero-slide") === target);
          });
          if (locEl && btn.getAttribute("data-study-location")) {
            locEl.textContent = btn.getAttribute("data-study-location");
          }
          if (capEl && btn.getAttribute("data-study-caption")) {
            capEl.textContent = btn.getAttribute("data-study-caption");
          }
        });
      });
    });
  })();

  // ---------------------------------------------------------------------------
  // 2. SCROLL ENGINE: HEADER, PROGRESS HAIRLINE, HERO PARALLAX & TOP DIAL
  // ---------------------------------------------------------------------------
  (function initScrollEngine() {
    var header = document.querySelector("[data-site-header]");
    var progressBar = document.querySelector("[data-scroll-progress]");
    var heroMedia = document.querySelector("[data-hero-media]");
    var topBtn = document.querySelector("[data-back-to-top]");
    var topRing = topBtn ? topBtn.querySelector(".back-to-top__progress") : null;
    var circumference = 119.38;
    var ticking = false;

    var frame = function () {
      ticking = false;
      var y = window.scrollY || window.pageYOffset || 0;
      var maxY = Math.max(1, docEl.scrollHeight - window.innerHeight);
      var ratio = Math.min(1, Math.max(0, y / maxY));

      if (header) header.classList.toggle("is-scrolled", y > 36);
      if (progressBar) progressBar.style.transform = "scaleX(" + ratio.toFixed(4) + ")";

      if (heroMedia && !reducedMotion && y < window.innerHeight * 1.25) {
        heroMedia.style.transform = "translate3d(0, " + (y * 0.14).toFixed(1) + "px, 0) scale(1.03)";
      }

      if (topBtn) {
        var show = y > 460;
        topBtn.hidden = !show;
        if (topRing && show) {
          topRing.style.strokeDashoffset = (circumference * (1 - ratio)).toFixed(2);
        }
      }
    };

    var requestTick = function () {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(frame);
      }
    };

    frame();
    window.addEventListener("scroll", requestTick, { passive: true });
    window.addEventListener("resize", requestTick, { passive: true });

    if (topBtn) {
      topBtn.addEventListener("click", function () {
        window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
      });
    }
  })();

  // ---------------------------------------------------------------------------
  // 3. GSAP + SCROLLTRIGGER CHOREOGRAPHY (NON-BLOCKING + INTERSECTION FALLBACK)
  // ---------------------------------------------------------------------------
  (function initMotion() {
    var reveals = document.querySelectorAll(".reveal-up");
    var apertures = document.querySelectorAll("[data-aperture-reveal]");

    if (reducedMotion) {
      reveals.forEach(function (el) { el.classList.add("is-visible"); });
      return;
    }

    var gsapInitialized = false;
    var setupGsapMotion = function () {
      if (gsapInitialized) return;
      var gsapAvail = typeof window.gsap !== "undefined" && typeof window.ScrollTrigger !== "undefined";
      if (!gsapAvail) return;
      gsapInitialized = true;

      var gsap = window.gsap;
      var ScrollTrigger = window.ScrollTrigger;
      gsap.registerPlugin(ScrollTrigger);

      // Masked Editorial Words Headline Reveal (Section Headings)
      document.querySelectorAll("[data-split-words]").forEach(function (el) {
        var raw = el.textContent.replace(/\s+/g, " ").trim();
        if (!raw) return;
        el.setAttribute("aria-label", raw);

        var wrapNode = function (node) {
          var frag = document.createDocumentFragment();
          Array.prototype.forEach.call(node.childNodes, function (child) {
            if (child.nodeType === 3) {
              child.textContent.split(/(\s+)/).forEach(function (tok) {
                if (!tok) return;
                if (/^\s+$/.test(tok)) {
                  frag.appendChild(document.createTextNode(" "));
                } else {
                  var outer = document.createElement("span");
                  outer.className = "split-word";
                  outer.setAttribute("aria-hidden", "true");
                  var inner = document.createElement("span");
                  inner.className = "split-word__inner";
                  inner.textContent = tok;
                  outer.appendChild(inner);
                  frag.appendChild(outer);
                }
              });
            } else if (child.nodeType === 1) {
              var clone = document.createElement(child.tagName.toLowerCase());
              Array.prototype.forEach.call(child.attributes, function (a) { clone.setAttribute(a.name, a.value); });
              clone.appendChild(wrapNode(child));
              frag.appendChild(clone);
            }
          });
          return frag;
        };

        var built = wrapNode(el);
        el.innerHTML = "";
        el.appendChild(built);
        gsap.fromTo(
          el.querySelectorAll(".split-word__inner"),
          { yPercent: 108, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.56,
            stagger: 0.024,
            ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 95%", once: true }
          }
        );
      });

      // Aperture Shutter Reveals on Photography Frames
      apertures.forEach(function (fig) {
        var media = fig.querySelector(".editorial-frame__media");
        var img = fig.querySelector("img");
        if (!media) return;
        gsap.fromTo(
          media,
          { clipPath: "inset(6% 2.5% 6% 2.5%)", opacity: 0.78 },
          {
            clipPath: "inset(0% 0% 0% 0%)",
            opacity: 1,
            duration: 0.85,
            ease: "power3.out",
            scrollTrigger: { trigger: fig, start: "top 92%", once: true }
          }
        );
        if (img) {
          gsap.fromTo(
            img,
            { scale: 1.07 },
            {
              scale: 1,
              duration: 1.1,
              ease: "power3.out",
              scrollTrigger: { trigger: fig, start: "top 92%", once: true }
            }
          );
        }
      });

      // Scrubbed Subtle Image Parallax
      document.querySelectorAll("[data-parallax-box]").forEach(function (box) {
        var img = box.querySelector("img");
        if (!img) return;
        gsap.fromTo(
          img,
          { yPercent: -4 },
          {
            yPercent: 4,
            ease: "none",
            scrollTrigger: { trigger: box, start: "top bottom", end: "bottom top", scrub: 1 }
          }
        );
      });

      // Subtle Desktop Magnetic Buttons
      if (window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
        document.querySelectorAll("[data-magnetic]").forEach(function (btn) {
          var xTo = gsap.quickTo(btn, "x", { duration: 0.35, ease: "power3.out" });
          var yTo = gsap.quickTo(btn, "y", { duration: 0.35, ease: "power3.out" });
          btn.addEventListener("mousemove", function (e) {
            var r = btn.getBoundingClientRect();
            xTo(((e.clientX - r.left) / r.width - 0.5) * 8);
            yTo(((e.clientY - r.top) / r.height - 0.5) * 6);
          });
          btn.addEventListener("mouseleave", function () { xTo(0); yTo(0); });
        });
      }
    };

    setupGsapMotion();
    window.addEventListener("DOMContentLoaded", setupGsapMotion);
    window.addEventListener("load", setupGsapMotion);

    // Native IntersectionObserver + Scroll-Jump Visibility Guarantee
    var checkVisibleReveals = function () {
      var h = window.innerHeight || 900;
      reveals.forEach(function (el) {
        if (el.classList.contains("is-visible")) return;
        var rect = el.getBoundingClientRect();
        if (rect.top <= h + 80) {
          el.classList.add("is-visible");
        }
      });
    };

    if ("IntersectionObserver" in window && reveals.length) {
      var obs = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      }, { rootMargin: "0px 0px 80px 0px", threshold: 0.01 });
      reveals.forEach(function (el) { obs.observe(el); });
      window.addEventListener("scroll", checkVisibleReveals, { passive: true });
      checkVisibleReveals();
    } else {
      reveals.forEach(function (el) { el.classList.add("is-visible"); });
    }
  })();

  // ---------------------------------------------------------------------------
  // 4. OPTICAL FINE-POINTER CURSOR (Desktop Mouse Only)
  // ---------------------------------------------------------------------------
  (function initCursor() {
    if (reducedMotion || !window.matchMedia || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    var cursorEl = document.querySelector("[data-cursor-el]");
    var labelEl = document.querySelector("[data-cursor-label]");
    if (!cursorEl) return;

    var tx = -100, ty = -100, cx = -100, cy = -100, raf = null;
    var loop = function () {
      cx += (tx - cx) * 0.25;
      cy += (ty - cy) * 0.25;
      cursorEl.style.setProperty("--cx", cx.toFixed(1) + "px");
      cursorEl.style.setProperty("--cy", cy.toFixed(1) + "px");
      if (Math.abs(tx - cx) > 0.2 || Math.abs(ty - cy) > 0.2) {
        raf = window.requestAnimationFrame(loop);
      } else {
        raf = null;
      }
    };

    document.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") return;
      tx = e.clientX;
      ty = e.clientY;
      cursorEl.classList.add("is-active");
      if (!raf) raf = window.requestAnimationFrame(loop);

      var media = e.target.closest("[data-cursor]");
      if (media) {
        cursorEl.classList.add("is-hover-media");
        cursorEl.classList.remove("is-hover-link");
        if (labelEl) labelEl.textContent = (media.getAttribute("data-cursor") || "VIEW").toUpperCase();
      } else if (e.target.closest("a, button")) {
        cursorEl.classList.remove("is-hover-media");
        cursorEl.classList.add("is-hover-link");
      } else {
        cursorEl.classList.remove("is-hover-media", "is-hover-link");
      }
    }, { passive: true });

    document.addEventListener("mouseleave", function () { cursorEl.classList.remove("is-active"); });
  })();

  // ---------------------------------------------------------------------------
  // 5. NAVIGATION: LIVE-PREVIEW MEGAMENU, MOBILE DRAWER & WHATSAPP CONCIERGE
  // ---------------------------------------------------------------------------
  (function initNavigation() {
    var megaTrigger = document.querySelector("[data-megamenu-trigger]");
    var megamenu = document.querySelector("[data-megamenu]");
    var megaParent = document.querySelector("[data-megamenu-parent]");
    if (megaTrigger && megamenu) {
      var closeMega = function () {
        megamenu.hidden = true;
        megaTrigger.setAttribute("aria-expanded", "false");
        if (megaParent) megaParent.classList.remove("is-open");
      };
      var openMega = function () {
        megamenu.hidden = false;
        megaTrigger.setAttribute("aria-expanded", "true");
        if (megaParent) megaParent.classList.add("is-open");
      };

      megaTrigger.addEventListener("click", function (e) {
        if (window.innerWidth >= 1120 && megamenu.hidden) {
          e.preventDefault();
          openMega();
        }
      });
      if (megaParent) {
        var timer = null;
        megaParent.addEventListener("mouseenter", function () { clearTimeout(timer); openMega(); });
        megaParent.addEventListener("mouseleave", function () { timer = setTimeout(closeMega, 180); });
        megamenu.addEventListener("mouseenter", function () { clearTimeout(timer); });
        megamenu.addEventListener("mouseleave", function () { timer = setTimeout(closeMega, 180); });
      }
      document.addEventListener("click", function (e) {
        if (!megamenu.hidden && !megamenu.contains(e.target) && (!megaParent || !megaParent.contains(e.target))) closeMega();
      });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && !megamenu.hidden) { closeMega(); megaTrigger.focus(); }
      });

      var previewImg = megamenu.querySelector("[data-mega-preview-img]");
      var previewCap = megamenu.querySelector("[data-mega-preview-text]");
      var previewLinks = megamenu.querySelectorAll("[data-mega-preview-src]");
      previewLinks.forEach(function (link) {
        var swapPreview = function () {
          previewLinks.forEach(function (l) { l.classList.toggle("is-hovered", l === link); });
          if (previewImg) {
            previewImg.src = link.getAttribute("data-mega-preview-src");
            previewImg.alt = link.getAttribute("data-mega-preview-alt") || "";
          }
          if (previewCap) {
            previewCap.textContent = link.getAttribute("data-mega-preview-caption") || "";
          }
        };
        link.addEventListener("mouseenter", swapPreview);
        link.addEventListener("focus", swapPreview);
      });
    }

    var menuToggle = document.querySelector("[data-menu-toggle]");
    var mobileDrawer = document.querySelector("[data-mobile-drawer]");
    if (menuToggle && mobileDrawer) {
      var openDrawer = function () {
        mobileDrawer.hidden = false;
        document.body.classList.add("is-locked");
        menuToggle.setAttribute("aria-expanded", "true");
        var closeTarget = mobileDrawer.querySelector("[data-menu-close]");
        if (closeTarget) closeTarget.focus();
      };
      var closeDrawer = function () {
        mobileDrawer.hidden = true;
        document.body.classList.remove("is-locked");
        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.focus();
      };
      menuToggle.addEventListener("click", openDrawer);
      mobileDrawer.querySelectorAll("[data-menu-close]").forEach(function (btn) { btn.addEventListener("click", closeDrawer); });
      mobileDrawer.querySelectorAll("a").forEach(function (a) {
        a.addEventListener("click", function () { mobileDrawer.hidden = true; document.body.classList.remove("is-locked"); });
      });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !mobileDrawer.hidden) closeDrawer(); });
    }

    var waToggle = document.querySelector("[data-wa-toggle]");
    var waPanel = document.getElementById("pwb-wa-panel");
    if (waToggle && waPanel) {
      waToggle.addEventListener("click", function () {
        var nextOpen = waPanel.hidden;
        waPanel.hidden = !nextOpen;
        waToggle.setAttribute("aria-expanded", String(nextOpen));
      });
    }
  })();

  // ---------------------------------------------------------------------------
  // 6. INTERACTIVE SHOWCASES: WORKBENCH PINS + TABS, 8-DISCIPLINE STAGE, RITUALS, FILMSTRIP
  // ---------------------------------------------------------------------------
  (function initShowcases() {
    var activateSpec = function (wrap, target) {
      var btns = wrap.querySelectorAll("[data-spec-btn]");
      var panels = wrap.querySelectorAll("[data-spec-panel]");
      var pins = wrap.querySelectorAll("[data-workbench-pin]");

      btns.forEach(function (b) {
        var on = b.getAttribute("data-spec-btn") === target;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-selected", String(on));
      });
      panels.forEach(function (p) {
        p.hidden = p.getAttribute("data-spec-panel") !== target;
      });
      pins.forEach(function (pin) {
        pin.classList.toggle("is-active", pin.getAttribute("data-workbench-pin") === target);
      });
    };

    document.querySelectorAll("[data-workbench]").forEach(function (wb) {
      wb.querySelectorAll("[data-spec-btn]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          activateSpec(wb, btn.getAttribute("data-spec-btn"));
        });
      });
      wb.querySelectorAll("[data-workbench-pin]").forEach(function (pin) {
        pin.addEventListener("click", function () {
          activateSpec(wb, pin.getAttribute("data-workbench-pin"));
        });
      });
    });

    document.querySelectorAll("[data-spec-tabs]").forEach(function (wrap) {
      if (wrap.closest("[data-workbench]")) return;
      wrap.querySelectorAll("[data-spec-btn]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          activateSpec(wrap, btn.getAttribute("data-spec-btn"));
        });
      });
    });

    var discShowcase = document.querySelector("[data-discipline-showcase]");
    if (discShowcase) {
      var rows = discShowcase.querySelectorAll("[data-discipline-row]");
      var discSlides = discShowcase.querySelectorAll("[data-discipline-slide]");
      var cap = discShowcase.querySelector("[data-stage-caption]");
      var bookBtn = discShowcase.querySelector("[data-discipline-book]");

      var activateDisc = function (idx, caption, slug) {
        rows.forEach(function (r) { r.classList.toggle("is-active", r.getAttribute("data-discipline-row") === idx); });
        discSlides.forEach(function (s) { s.classList.toggle("is-active", s.getAttribute("data-discipline-slide") === idx); });
        if (cap && caption) cap.textContent = caption;
        if (bookBtn && slug) bookBtn.href = "/book/?service=" + encodeURIComponent(slug);
      };

      rows.forEach(function (row) {
        var idx = row.getAttribute("data-discipline-row");
        var caption = row.getAttribute("data-row-caption");
        var slug = row.getAttribute("data-discipline-slug");
        var onSelect = function () { activateDisc(idx, caption, slug); };
        row.addEventListener("mouseenter", onSelect);
        row.addEventListener("focusin", onSelect);
        row.addEventListener("click", onSelect);
      });
    }

    document.querySelectorAll("[data-ritual-switcher]").forEach(function (wrap) {
      var tabs = wrap.querySelectorAll("[data-ritual-tab]");
      var panels = wrap.querySelectorAll("[data-ritual-panel]");
      tabs.forEach(function (t) {
        t.addEventListener("click", function () {
          var id = t.getAttribute("data-ritual-tab");
          tabs.forEach(function (btn) {
            var on = btn === t;
            btn.classList.toggle("is-active", on);
            btn.setAttribute("aria-selected", String(on));
          });
          panels.forEach(function (p) { p.classList.toggle("is-active", p.getAttribute("data-ritual-panel") === id); });
        });
      });
    });

    var stripTrack = document.querySelector("[data-filmstrip]");
    if (stripTrack) {
      var stripPrev = document.querySelector("[data-strip-prev]");
      var stripNext = document.querySelector("[data-strip-next]");
      var stripProgress = document.querySelector("[data-strip-progress]");
      var stepPx = function () { return Math.min(500, stripTrack.clientWidth * 0.78); };
      var syncProgress = function () {
        if (!stripProgress) return;
        var maxScroll = Math.max(1, stripTrack.scrollWidth - stripTrack.clientWidth);
        var pct = Math.min(1, Math.max(0, stripTrack.scrollLeft / maxScroll));
        stripProgress.style.width = (22 + pct * 78).toFixed(1) + "%";
      };
      if (stripPrev) stripPrev.addEventListener("click", function () { stripTrack.scrollBy({ left: -stepPx(), behavior: reducedMotion ? "auto" : "smooth" }); });
      if (stripNext) stripNext.addEventListener("click", function () { stripTrack.scrollBy({ left: stepPx(), behavior: reducedMotion ? "auto" : "smooth" }); });
      stripTrack.addEventListener("scroll", syncProgress, { passive: true });
      syncProgress();
    }
  })();

  // ---------------------------------------------------------------------------
  // 7. EXTREME MULTI-FACET PORTFOLIO DISCOVERY ENGINE (/portfolio/)
  // ---------------------------------------------------------------------------
  (function initPortfolio() {
    var pfApp = document.querySelector("[data-portfolio-app]");
    if (!pfApp) return;

    var pfGrid = pfApp.querySelector("[data-portfolio-grid]");
    var pfCards = Array.prototype.slice.call(pfApp.querySelectorAll("[data-portfolio-card]"));
    var catBtns = pfApp.querySelectorAll("[data-pf-category]");
    var provBtns = pfApp.querySelectorAll("[data-pf-provenance]");
    var orientSelect = pfApp.querySelector("[data-pf-orientation]");
    var sortSelect = pfApp.querySelector("[data-pf-sort]");
    var searchInput = pfApp.querySelector("[data-pf-search]");
    var viewBtns = pfApp.querySelectorAll("[data-pf-view]");
    var countEl = pfApp.querySelector("[data-pf-count]");
    var emptyEl = pfApp.querySelector("[data-pf-empty]");
    var resetBtns = pfApp.querySelectorAll("[data-pf-reset]");

    var state = { category: "all", provenance: "all", orientation: "all", sort: "curated", search: "", view: "mosaic" };

    var applyPortfolio = function () {
      var q = state.search.trim().toLowerCase();

      var sorted = pfCards.slice().sort(function (a, b) {
        if (state.sort === "title") {
          return (a.getAttribute("data-title") || "").localeCompare(b.getAttribute("data-title") || "");
        }
        if (state.sort === "portrait") {
          var oa = a.getAttribute("data-orientation") === "portrait" ? 0 : 1;
          var ob = b.getAttribute("data-orientation") === "portrait" ? 0 : 1;
          if (oa !== ob) return oa - ob;
        }
        if (state.sort === "documentary") {
          var da = a.getAttribute("data-provenance") === "documentary" ? 0 : 1;
          var db = b.getAttribute("data-provenance") === "documentary" ? 0 : 1;
          if (da !== db) return da - db;
        }
        return Number(a.getAttribute("data-order") || 99) - Number(b.getAttribute("data-order") || 99);
      });
      sorted.forEach(function (card) { pfGrid.appendChild(card); });

      var shown = 0;
      sorted.forEach(function (card) {
        var c = card.getAttribute("data-category");
        var p = card.getAttribute("data-provenance");
        var o = card.getAttribute("data-orientation");
        var kw = card.getAttribute("data-keywords") || "";
        var okC = state.category === "all" || c === state.category;
        var okP = state.provenance === "all" || p === state.provenance;
        var okO = state.orientation === "all" || o === state.orientation;
        var okQ = !q || kw.indexOf(q) !== -1;
        var match = okC && okP && okO && okQ;
        card.hidden = !match;
        if (match) shown += 1;
      });

      pfGrid.className =
        state.view === "sheet"
          ? "portfolio-view-sheet"
          : state.view === "index"
          ? "portfolio-view-index"
          : "portfolio-view-mosaic";

      if (countEl) countEl.textContent = "Showing " + shown + " of " + pfCards.length + " plates";
      if (emptyEl) emptyEl.hidden = shown > 0;
    };

    catBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.category = btn.getAttribute("data-pf-category") || "all";
        catBtns.forEach(function (b) { b.classList.toggle("is-active", b === btn); b.setAttribute("aria-pressed", String(b === btn)); });
        applyPortfolio();
      });
    });

    provBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.provenance = btn.getAttribute("data-pf-provenance") || "all";
        provBtns.forEach(function (b) { b.classList.toggle("is-active", b === btn); b.setAttribute("aria-pressed", String(b === btn)); });
        applyPortfolio();
      });
    });

    viewBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.view = btn.getAttribute("data-pf-view") || "mosaic";
        viewBtns.forEach(function (b) { b.classList.toggle("is-active", b === btn); b.setAttribute("aria-pressed", String(b === btn)); });
        applyPortfolio();
      });
    });

    if (orientSelect) orientSelect.addEventListener("change", function () { state.orientation = orientSelect.value; applyPortfolio(); });
    if (sortSelect) sortSelect.addEventListener("change", function () { state.sort = sortSelect.value; applyPortfolio(); });
    if (searchInput) searchInput.addEventListener("input", function () { state.search = searchInput.value; applyPortfolio(); });

    resetBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        state = { category: "all", provenance: "all", orientation: "all", sort: "curated", search: "", view: state.view };
        catBtns.forEach(function (b) {
          var isAll = b.getAttribute("data-pf-category") === "all";
          b.classList.toggle("is-active", isAll);
          b.setAttribute("aria-pressed", String(isAll));
        });
        provBtns.forEach(function (b) {
          var isAll = b.getAttribute("data-pf-provenance") === "all";
          b.classList.toggle("is-active", isAll);
          b.setAttribute("aria-pressed", String(isAll));
        });
        if (orientSelect) orientSelect.value = "all";
        if (sortSelect) sortSelect.value = "curated";
        if (searchInput) searchInput.value = "";
        applyPortfolio();
      });
    });

    applyPortfolio();
  })();

  // Services Catalog Filter + Search (/services/)
  (function initServicesCatalog() {
    var svcSection = document.querySelector("[data-services-catalog]");
    if (!svcSection) return;
    var svcChips = svcSection.querySelectorAll("[data-svc-filter]");
    var svcSearch = svcSection.querySelector("[data-svc-search]");
    var svcCards = svcSection.querySelectorAll("[data-service-card]");
    var svcEmpty = document.getElementById("svc-empty-note");
    var svcGroup = "all";

    var filterSvcs = function () {
      var q = (svcSearch ? svcSearch.value : "").trim().toLowerCase();
      var count = 0;
      svcCards.forEach(function (card) {
        var g = card.getAttribute("data-group");
        var txt = card.getAttribute("data-search") || "";
        var show = (svcGroup === "all" || g === svcGroup) && (!q || txt.indexOf(q) !== -1);
        card.hidden = !show;
        if (show) count += 1;
      });
      if (svcEmpty) svcEmpty.hidden = count > 0;
    };

    svcChips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        svcGroup = chip.getAttribute("data-svc-filter");
        svcChips.forEach(function (c) { c.classList.toggle("is-active", c === chip); c.setAttribute("aria-pressed", String(c === chip)); });
        filterSvcs();
      });
    });
    if (svcSearch) svcSearch.addEventListener("input", filterSvcs);
  })();

  // ---------------------------------------------------------------------------
  // 8. PRO FULL-SCREEN LIGHTBOX WITH 1.55X ZOOM LOUPE, SWIPE & BOOKING LINK
  // ---------------------------------------------------------------------------
  (function initLightbox() {
    var lightbox = document.getElementById("pwb-lightbox");
    if (!lightbox) return;
    var lbImg = lightbox.querySelector("[data-lightbox-img]");
    var lbCap = lightbox.querySelector("[data-lightbox-caption]");
    var lbMeta = lightbox.querySelector("[data-lightbox-meta]");
    var lbCount = lightbox.querySelector("[data-lightbox-counter]");
    var lbPrev = lightbox.querySelector("[data-lightbox-prev]");
    var lbNext = lightbox.querySelector("[data-lightbox-next]");
    var lbZoom = lightbox.querySelector("[data-lightbox-zoom]");
    var lbBook = lightbox.querySelector("[data-lightbox-book-link]");
    var lbSlides = [];
    var idx = 0;
    var lastFocus = null;
    var touchX = 0;

    var setZoom = function (on) {
      if (!lbImg) return;
      lbImg.classList.toggle("is-zoomed", on);
      if (lbZoom) {
        lbZoom.classList.toggle("is-active", on);
        lbZoom.textContent = on ? "Zoom 1.55x (Reset)" : "Zoom 1.55x";
      }
    };

    var renderLb = function () {
      if (!lbSlides.length) return;
      setZoom(false);
      var t = lbSlides[idx];
      lbImg.src = t.getAttribute("data-lightbox-src") || "";
      lbImg.alt = t.getAttribute("aria-label") || "";
      if (lbCap) lbCap.textContent = t.getAttribute("data-lightbox-caption") || "";
      if (lbMeta) {
        var prov = t.getAttribute("data-lightbox-provenance") || "";
        var loc = t.getAttribute("data-lightbox-location") || "";
        lbMeta.textContent = [prov, loc].filter(Boolean).join(" · ");
      }
      if (lbBook) {
        var bs = t.getAttribute("data-lightbox-book") || "custom-photoshoot";
        lbBook.href = "/book/?service=" + encodeURIComponent(bs);
      }
      if (lbCount) lbCount.textContent = (idx + 1) + " / " + lbSlides.length;
    };

    var openLb = function (trigger) {
      var g = trigger.getAttribute("data-lightbox-group") || "gallery";
      lbSlides = Array.prototype.slice.call(
        document.querySelectorAll('[data-lightbox-trigger][data-lightbox-group="' + g + '"]')
      ).filter(function (el) { return !el.closest("[hidden]"); });
      if (!lbSlides.length) lbSlides = [trigger];
      idx = Math.max(0, lbSlides.indexOf(trigger));
      lastFocus = document.activeElement;
      renderLb();
      lightbox.hidden = false;
      document.body.classList.add("is-locked");
      var closeC = lightbox.querySelector(".lightbox__close");
      if (closeC) closeC.focus();
    };

    var closeLb = function () {
      setZoom(false);
      lightbox.hidden = true;
      lbImg.removeAttribute("src");
      document.body.classList.remove("is-locked");
      if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
    };

    var stepLb = function (dir) {
      if (lbSlides.length <= 1) return;
      idx = (idx + dir + lbSlides.length) % lbSlides.length;
      renderLb();
    };

    document.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-lightbox-trigger]");
      if (btn) { e.preventDefault(); openLb(btn); }
    });

    if (lbPrev) lbPrev.addEventListener("click", function () { stepLb(-1); });
    if (lbNext) lbNext.addEventListener("click", function () { stepLb(1); });
    if (lbZoom) lbZoom.addEventListener("click", function () { setZoom(!lbImg.classList.contains("is-zoomed")); });
    if (lbImg) lbImg.addEventListener("click", function () { setZoom(!lbImg.classList.contains("is-zoomed")); });
    lightbox.querySelectorAll("[data-lightbox-close]").forEach(function (b) { b.addEventListener("click", closeLb); });

    document.addEventListener("keydown", function (e) {
      if (lightbox.hidden) return;
      if (e.key === "Escape") closeLb();
      if (e.key === "ArrowLeft") stepLb(-1);
      if (e.key === "ArrowRight") stepLb(1);
    });
    lightbox.addEventListener("touchstart", function (e) { if (e.touches && e.touches[0]) touchX = e.touches[0].clientX; }, { passive: true });
    lightbox.addEventListener("touchend", function (e) {
      if (e.changedTouches && e.changedTouches[0]) {
        var dx = e.changedTouches[0].clientX - touchX;
        if (Math.abs(dx) > 45) stepLb(dx < 0 ? 1 : -1);
      }
    }, { passive: true });
  })();

  // ---------------------------------------------------------------------------
  // 9. CINEMA SCREENING MODAL
  // ---------------------------------------------------------------------------
  (function initFilmModal() {
    var filmModal = document.getElementById("pwb-film-modal");
    if (!filmModal) return;
    var fmTitle = filmModal.querySelector("[data-film-title]");
    var fmLoc = filmModal.querySelector("[data-film-location]");
    var fmSum = filmModal.querySelector("[data-film-summary]");
    var fmScreen = filmModal.querySelector("[data-film-screen]");
    var closeFm = function () {
      filmModal.hidden = true;
      fmScreen.innerHTML = "";
      document.body.classList.remove("is-locked");
    };
    document.addEventListener("click", function (e) {
      var tr = e.target.closest("[data-film-trigger]");
      if (!tr) return;
      e.preventDefault();
      var title = tr.getAttribute("data-film-title") || "Cinema Film";
      fmTitle.textContent = title;
      fmLoc.textContent = tr.getAttribute("data-film-location") || "Varanasi";
      fmSum.textContent = tr.getAttribute("data-film-summary") || "";
      fmScreen.innerHTML = "";
      var vType = tr.getAttribute("data-video-type") || "";
      var vId = (tr.getAttribute("data-video-id") || "").trim();
      var mp4 = (tr.getAttribute("data-mp4-url") || "").trim();
      if (vType === "youtube" && vId) {
        var yt = document.createElement("iframe");
        yt.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(vId) + "?autoplay=1&rel=0";
        yt.title = title;
        yt.allowFullscreen = true;
        fmScreen.appendChild(yt);
      } else if (mp4) {
        var v = document.createElement("video");
        v.src = mp4;
        v.controls = true;
        v.autoplay = true;
        v.playsInline = true;
        fmScreen.appendChild(v);
      } else {
        fmScreen.innerHTML = "<div style=\"padding:2rem;text-align:center;color:#D7CEC3;\"><p style=\"font-family:var(--font-display);font-size:1.55rem;color:#F6F1E7;margin-bottom:0.65rem;\">Private Family Cinema Screening</p><p style=\"font-size:0.875rem;max-width:44ch;margin:0 auto;\">Unwatermarked 4K wedding highlights and showroom reels are shared privately over WhatsApp upon consultation request to respect family privacy.</p></div>";
      }
      filmModal.hidden = false;
      document.body.classList.add("is-locked");
    });
    filmModal.querySelectorAll("[data-film-close]").forEach(function (b) { b.addEventListener("click", closeFm); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !filmModal.hidden) closeFm(); });
  })();
})();
