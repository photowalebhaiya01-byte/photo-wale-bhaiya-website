/**
 * PHOTO WALE BHAIYA — Cinematic GSAP + ScrollTrigger & Vanilla JS Engine
 * Progressive enhancement: GSAP/ScrollTrigger orchestrate kinetic luxury motion
 * with built-in IntersectionObserver + rAF fallback when offline/reduced-motion.
 */
(function () {
  "use strict";

  var docEl = document.documentElement;
  docEl.classList.add("js-reveal-ready");

  var prefersReducedMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function trackEvent(name, params) {
    if (typeof window.gtag === "function") {
      window.gtag("event", name, params || {});
    }
  }

  document.addEventListener("click", function (e) {
    var tracked = e.target.closest("[data-track]");
    if (tracked) {
      trackEvent(tracked.getAttribute("data-track"), {
        link_url: tracked.getAttribute("href") || ""
      });
    }
  });

  // ============================================================================
  // 1. BESPOKE CINEMA PRELOADER — APERTURE UNMASK, CHARACTER STAGGER & DISSOLVE
  // ============================================================================
  (function initPreloader() {
    var preloader = document.querySelector("[data-preloader]");
    var datumEl = document.querySelector("[data-preloader-datum]");
    var pctEl = document.querySelector("[data-preloader-pct]");
    var apertureEl = document.querySelector("[data-preloader-aperture]");
    var matEl = document.querySelector("[data-preloader-mat]");
    var brandEl = document.querySelector("[data-preloader-brand]");
    var locEl = document.querySelector("[data-preloader-location]");
    var veil = document.querySelector("[data-page-veil]");
    var isActive = docEl.classList.contains("has-preloader");

    function triggerHeroEntrance() {
      docEl.classList.add("is-hero-ready");
    }

    function forceDismissImmediate() {
      docEl.classList.remove("has-preloader", "js-gsap-preloader");
      docEl.classList.add("is-preloader-done", "is-preloader-gone");
      if (veil) veil.classList.remove("is-leaving");
      triggerHeroEntrance();
    }

    window.addEventListener("pageshow", function (ev) {
      if (veil) veil.classList.remove("is-leaving");
      if (ev.persisted) {
        forceDismissImmediate();
      }
    });

    if (!preloader || !isActive || prefersReducedMotion) {
      forceDismissImmediate();
      return;
    }

    // Character-by-character GSAP opening title choreography when available
    var gsapAvail = typeof window.gsap !== "undefined";
    var tl = null;
    if (gsapAvail) {
      docEl.classList.add("js-gsap-preloader");
      var g = window.gsap;
      tl = g.timeline();

      if (matEl) {
        tl.fromTo(
          matEl,
          { opacity: 0, clipPath: "inset(14% 0% 14% 0%)", scale: 0.96, y: 12 },
          { opacity: 1, clipPath: "inset(0% 0% 0% 0%)", scale: 1, y: 0, duration: 0.72, ease: "power3.out" },
          0
        );
      }

      if (apertureEl) {
        tl.fromTo(
          apertureEl,
          { scale: 1.045, filter: "brightness(0.72)" },
          { scale: 1, filter: "brightness(1)", duration: 0.78, ease: "power3.out" },
          0
        );
      }

      if (brandEl) {
        var rawBrand = brandEl.textContent.trim();
        brandEl.setAttribute("aria-label", rawBrand);
        brandEl.innerHTML = rawBrand
          .split("")
          .map(function (ch) {
            if (ch === " ") {
              return '<span class="preloader__char-mask" aria-hidden="true"><span class="preloader__char">&nbsp;</span></span>';
            }
            return '<span class="preloader__char-mask" aria-hidden="true"><span class="preloader__char">' + ch + "</span></span>";
          })
          .join("");

        var chars = brandEl.querySelectorAll(".preloader__char");
        tl.fromTo(
          chars,
          { yPercent: 112, opacity: 0 },
          { yPercent: 0, opacity: 1, duration: 0.46, stagger: 0.013, ease: "power3.out" },
          0.12
        );
      }

      if (locEl) {
        tl.fromTo(
          locEl,
          { y: 8, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.48, ease: "power3.out" },
          0.4
        );
      }
    }

    var startTime = Date.now();
    var minShowMs = 1750;
    var hardCapMs = 3100;
    var targetRatio = 0.25;
    var displayRatio = 0.04;
    var finished = false;
    var counterRaf = null;
    var introDoneAt = null;

    var introDonePromise = new Promise(function (resolve) {
      function markIntroDone() {
        introDoneAt = Date.now();
        targetRatio = Math.max(targetRatio, 0.96);
        resolve();
      }
      if (tl) {
        tl.eventCallback("onComplete", markIntroDone);
      } else {
        window.setTimeout(markIntroDone, 950);
      }
    });

    function renderTelemetry() {
      displayRatio += (targetRatio - displayRatio) * 0.16;
      if (datumEl) {
        datumEl.style.transform = "scaleX(" + Math.min(1, displayRatio).toFixed(4) + ")";
      }
      if (pctEl) {
        var val = Math.min(100, Math.round(displayRatio * 100));
        pctEl.textContent = (val < 10 ? "0" : "") + val;
      }
      if (!finished || displayRatio < 0.995) {
        counterRaf = window.requestAnimationFrame(renderTelemetry);
      }
    }
    counterRaf = window.requestAnimationFrame(renderTelemetry);

    function dismissPreloader(forceImmediate) {
      if (finished) return;
      finished = true;
      targetRatio = 1;
      try {
        sessionStorage.setItem("pwb_intro_seen", "1");
      } catch (e) {}

      var wait = 0;
      if (!forceImmediate) {
        var now = Date.now();
        var minFromStart = Math.max(0, minShowMs - (now - startTime));
        var minFromIntro = introDoneAt ? Math.max(0, 520 - (now - introDoneAt)) : 0;
        wait = Math.max(minFromStart, minFromIntro);
      }

      window.setTimeout(function () {
        if (datumEl) datumEl.style.transform = "scaleX(1)";
        if (pctEl) pctEl.textContent = "100";
        if (counterRaf) window.cancelAnimationFrame(counterRaf);
        docEl.classList.add("is-preloader-done");
        window.setTimeout(triggerHeroEntrance, 160);
        window.setTimeout(function () {
          docEl.classList.add("is-preloader-gone");
        }, 940);
      }, wait);
    }

    var heroImg = document.querySelector("[data-hero-img]");
    var logoImg = preloader.querySelector("img");

    var assetsReady = Promise.all([
      new Promise(function (resolve) {
        if (!logoImg || logoImg.complete) resolve();
        else {
          logoImg.addEventListener("load", resolve, { once: true });
          logoImg.addEventListener("error", resolve, { once: true });
        }
      }),
      new Promise(function (resolve) {
        if (!heroImg || heroImg.complete) resolve();
        else {
          heroImg.addEventListener("load", resolve, { once: true });
          heroImg.addEventListener("error", resolve, { once: true });
        }
      })
    ]).then(function () {
      targetRatio = Math.max(targetRatio, 0.78);
    });

    var fontsReady =
      document.fonts && document.fonts.ready
        ? document.fonts.ready.catch(function () {}).then(function () {
            targetRatio = Math.max(targetRatio, 0.9);
          })
        : Promise.resolve();

    Promise.all([assetsReady, fontsReady, introDonePromise]).then(function () {
      dismissPreloader(false);
    });
    window.setTimeout(function () {
      dismissPreloader(true);
    }, hardCapMs);
  })();

  // ============================================================================
  // 2. GSAP + SCROLLTRIGGER MOTION ENGINE (PROGRESSIVE ENHANCEMENT)
  // ============================================================================
  (function initGsapMotion() {
    if (prefersReducedMotion) return;
    if (typeof window.gsap === "undefined" || typeof window.ScrollTrigger === "undefined") {
      return;
    }

    var gsap = window.gsap;
    var ScrollTrigger = window.ScrollTrigger;
    gsap.registerPlugin(ScrollTrigger);

    // A. Word-by-word masked editorial typography reveals (preserving inline <em> accent phrases)
    function wrapSplitWords(container) {
      var frag = document.createDocumentFragment();
      Array.prototype.forEach.call(container.childNodes, function (node) {
        if (node.nodeType === 3) {
          var tokens = node.textContent.split(/(\s+)/);
          tokens.forEach(function (tok) {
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
        } else if (node.nodeType === 1) {
          var clone = document.createElement(node.tagName.toLowerCase());
          Array.prototype.forEach.call(node.attributes, function (attr) {
            clone.setAttribute(attr.name, attr.value);
          });
          clone.appendChild(wrapSplitWords(node));
          frag.appendChild(clone);
        }
      });
      return frag;
    }

    document.querySelectorAll("[data-split-words]").forEach(function (el) {
      var raw = el.textContent.replace(/\s+/g, " ").trim();
      if (!raw) return;
      el.setAttribute("aria-label", raw);
      var built = wrapSplitWords(el);
      el.innerHTML = "";
      el.appendChild(built);

      var inners = el.querySelectorAll(".split-word__inner");
      gsap.fromTo(
        inners,
        { yPercent: 112, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration: 0.9,
          stagger: 0.045,
          ease: "power3.out",
          scrollTrigger: {
            trigger: el,
            start: "top 90%",
            once: true
          }
        }
      );
    });

    // B. Scrubbed depth parallax on editorial photography boxes
    document.querySelectorAll("[data-parallax-box]").forEach(function (box) {
      var img = box.querySelector("img");
      if (!img) return;
      gsap.fromTo(
        img,
        { yPercent: -5 },
        {
          yPercent: 5,
          ease: "none",
          scrollTrigger: {
            trigger: box,
            start: "top bottom",
            end: "bottom top",
            scrub: 1.15
          }
        }
      );
    });

    // B2. Architectural Founder Monolith & Studio Seal Depth Choreography (uncropped frame protection)
    document.querySelectorAll("[data-founder-monolith]").forEach(function (monolith) {
      var plate = monolith.querySelector(".founder-monolith__plate");
      var seal = monolith.querySelector("[data-founder-seal]");
      if (plate) {
        gsap.fromTo(
          plate,
          { y: 24, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.95,
            ease: "power3.out",
            scrollTrigger: {
              trigger: monolith,
              start: "top 86%",
              once: true
            }
          }
        );
      }
      if (seal && window.matchMedia && window.matchMedia("(min-width: 561px)").matches) {
        gsap.fromTo(
          seal,
          { y: 18 },
          {
            y: -14,
            ease: "none",
            scrollTrigger: {
              trigger: monolith,
              start: "top bottom",
              end: "bottom top",
              scrub: 1.1
            }
          }
        );
      }
    });

    // C. Staggered editorial groups
    document.querySelectorAll("[data-stagger-group]").forEach(function (group) {
      var items = group.querySelectorAll("[data-stagger-item]");
      if (!items.length) return;
      gsap.fromTo(
        items,
        { y: 22, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.78,
          stagger: 0.1,
          ease: "power3.out",
          scrollTrigger: {
            trigger: group,
            start: "top 88%",
            once: true
          }
        }
      );
    });

    // D. Subtle magnetic attraction on desktop pointer controls
    if (window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      document.querySelectorAll("[data-magnetic]").forEach(function (btn) {
        var xTo = gsap.quickTo(btn, "x", { duration: 0.4, ease: "power3.out" });
        var yTo = gsap.quickTo(btn, "y", { duration: 0.4, ease: "power3.out" });

        btn.addEventListener("mousemove", function (e) {
          var rect = btn.getBoundingClientRect();
          var dx = ((e.clientX - rect.left) / rect.width - 0.5) * 10;
          var dy = ((e.clientY - rect.top) / rect.height - 0.5) * 8;
          xTo(dx);
          yTo(dy);
        });

        btn.addEventListener("mouseleave", function () {
          xTo(0);
          yTo(0);
        });
      });
    }
  })();

  // ============================================================================
  // 3. SMOOTH EDITORIAL PAGE TRANSITION VEIL (INTERNAL ROUTES)
  // ============================================================================
  (function initPageTransitions() {
    if (prefersReducedMotion) return;
    var veil = document.querySelector("[data-page-veil]");
    if (!veil) return;

    document.addEventListener("click", function (e) {
      if (e.defaultPrevented) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;

      var link = e.target.closest("a");
      if (!link) return;
      var href = link.getAttribute("href");
      if (!href || href.charAt(0) === "#" || link.target === "_blank") return;
      if (href.indexOf("tel:") === 0 || href.indexOf("mailto:") === 0) return;

      try {
        var url = new URL(link.href, window.location.href);
        if (url.origin !== window.location.origin) return;
        if (url.pathname === window.location.pathname && url.hash) return;

        e.preventDefault();
        veil.classList.add("is-leaving");
        window.setTimeout(function () {
          window.location.href = url.href;
        }, 230);
      } catch (err) {}
    });
  })();

  // ============================================================================
  // 4. FLOATING LUXURY WHATSAPP CONCIERGE DRAWER
  // ============================================================================
  (function initWhatsAppConcierge() {
    var widget = document.querySelector("[data-wa-widget]");
    if (!widget) return;

    var panel = widget.querySelector("[data-wa-panel]");
    var toggles = document.querySelectorAll("[data-wa-toggle]");
    var closeBtn = widget.querySelector("[data-wa-close]");
    var catBtns = widget.querySelectorAll("[data-wa-cat]");
    var dateInput = widget.querySelector("[data-wa-context-input]");
    var sendLink = widget.querySelector("[data-wa-send]");
    var waNumber = widget.getAttribute("data-whatsapp-number") || "916202031810";
    var selectedCategory = "Wedding Photography & Cinema";
    var lastToggle = null;

    function updateWhatsAppHref() {
      if (!sendLink) return;
      var contextText = dateInput ? dateInput.value.trim() : "";
      var msg =
        "Namaste Vishal ji,\n" +
        "We discovered PHOTO WALE BHAIYA via your website and would love to inquire about:\n" +
        "• Focus: " +
        selectedCategory +
        (contextText ? "\n• Preferred Dates / Venue: " + contextText : "") +
        "\nName: ";
      sendLink.href =
        "https://wa.me/" + waNumber + "?text=" + encodeURIComponent(msg);
    }

    function setOpenState(open, triggerEl) {
      if (!panel) return;
      panel.hidden = !open;
      toggles.forEach(function (t) {
        t.setAttribute("aria-expanded", open ? "true" : "false");
      });
      if (open) {
        lastToggle = triggerEl || lastToggle;
        updateWhatsAppHref();
        if (closeBtn) closeBtn.focus();
      } else if (lastToggle) {
        lastToggle.focus();
        lastToggle = null;
      }
    }

    toggles.forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        var willOpen = panel ? panel.hidden : false;
        setOpenState(willOpen, btn);
      });
    });

    if (closeBtn) {
      closeBtn.addEventListener("click", function () {
        setOpenState(false);
      });
    }

    catBtns.forEach(function (chip) {
      chip.addEventListener("click", function () {
        catBtns.forEach(function (c) {
          c.classList.remove("is-selected");
          c.setAttribute("aria-pressed", "false");
        });
        chip.classList.add("is-selected");
        chip.setAttribute("aria-pressed", "true");
        selectedCategory = chip.getAttribute("data-wa-cat") || selectedCategory;
        updateWhatsAppHref();
      });
    });

    if (dateInput) {
      dateInput.addEventListener("input", updateWhatsAppHref);
    }

    document.addEventListener("click", function (e) {
      if (panel && !panel.hidden && !widget.contains(e.target) && !e.target.closest("[data-wa-toggle]")) {
        panel.hidden = true;
        toggles.forEach(function (t) {
          t.setAttribute("aria-expanded", "false");
        });
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && panel && !panel.hidden) {
        setOpenState(false);
      }
    });

    updateWhatsAppHref();
  })();

  // ============================================================================
  // 5. SCROLL ENGINE: HEADER, READING PROGRESS, HERO PARALLAX & BACK TO TOP
  // ============================================================================
  (function initScrollEngine() {
    var header = document.querySelector("[data-header]");
    var progressBar = document.querySelector("[data-scroll-progress]");
    var heroMedia = document.querySelector("[data-hero-media]");
    var backToTopBtn = document.querySelector("[data-back-to-top]");
    var backToTopRing = backToTopBtn ? backToTopBtn.querySelector(".back-to-top__progress") : null;
    var ringCircumference = 119.38;
    var ticking = false;

    function applyScrollFrame() {
      ticking = false;
      var y = window.scrollY || window.pageYOffset || 0;
      var maxScroll = Math.max(1, docEl.scrollHeight - window.innerHeight);
      var ratio = Math.min(1, Math.max(0, y / maxScroll));

      if (header) {
        header.classList.toggle("is-scrolled", y > 36);
      }

      if (progressBar) {
        progressBar.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
      }

      if (heroMedia && !prefersReducedMotion && y < window.innerHeight * 1.2) {
        heroMedia.style.setProperty("--hero-parallax", (y * 0.16).toFixed(1) + "px");
      }

      if (backToTopBtn) {
        var showTop = y > 480;
        backToTopBtn.hidden = !showTop;
        if (backToTopRing && showTop) {
          backToTopRing.style.strokeDashoffset = (ringCircumference * (1 - ratio)).toFixed(2);
        }
      }
    }

    function onScroll() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(applyScrollFrame);
      }
    }

    applyScrollFrame();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    if (backToTopBtn) {
      backToTopBtn.addEventListener("click", function () {
        window.scrollTo({
          top: 0,
          behavior: prefersReducedMotion ? "auto" : "smooth"
        });
      });
    }
  })();

  // ============================================================================
  // 6. FINE-ART DESKTOP CURSOR (POINTER: FINE ONLY)
  // ============================================================================
  (function initEditorialCursor() {
    if (prefersReducedMotion) return;
    if (!window.matchMedia || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      return;
    }

    var cursorEl = document.querySelector("[data-cursor-el]");
    var labelEl = document.querySelector("[data-cursor-label]");
    if (!cursorEl) return;

    var targetX = -100;
    var targetY = -100;
    var curX = -100;
    var curY = -100;
    var rafId = null;

    function loop() {
      curX += (targetX - curX) * 0.24;
      curY += (targetY - curY) * 0.24;
      cursorEl.style.setProperty("--cx", curX.toFixed(1) + "px");
      cursorEl.style.setProperty("--cy", curY.toFixed(1) + "px");
      if (Math.abs(targetX - curX) > 0.2 || Math.abs(targetY - curY) > 0.2) {
        rafId = window.requestAnimationFrame(loop);
      } else {
        rafId = null;
      }
    }

    document.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") return;
      targetX = e.clientX;
      targetY = e.clientY;
      cursorEl.classList.add("is-active");
      if (!rafId) {
        rafId = window.requestAnimationFrame(loop);
      }

      var mediaTarget = e.target.closest("[data-cursor]");
      if (mediaTarget) {
        var mode = mediaTarget.getAttribute("data-cursor");
        cursorEl.classList.add("is-hover-media");
        cursorEl.classList.remove("is-hover-link");
        if (labelEl) {
          labelEl.textContent = mode === "play" ? "PLAY" : "VIEW";
        }
      } else if (e.target.closest("a, button")) {
        cursorEl.classList.remove("is-hover-media");
        cursorEl.classList.add("is-hover-link");
      } else {
        cursorEl.classList.remove("is-hover-media", "is-hover-link");
      }
    }, { passive: true });

    document.addEventListener("mouseleave", function () {
      cursorEl.classList.remove("is-active");
    });
  })();

  // ============================================================================
  // 7. HORIZONTAL EXHIBITION FILMSTRIP CONTROLS + DESKTOP DRAG
  // ============================================================================
  (function initFilmstrip() {
    var track = document.querySelector("[data-filmstrip]");
    if (!track) return;

    var prevBtn = document.querySelector("[data-strip-prev]");
    var nextBtn = document.querySelector("[data-strip-next]");
    var scrollAmt = function () {
      return Math.min(540, track.clientWidth * 0.72);
    };

    if (prevBtn) {
      prevBtn.addEventListener("click", function () {
        track.scrollBy({
          left: -scrollAmt(),
          behavior: prefersReducedMotion ? "auto" : "smooth"
        });
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener("click", function () {
        track.scrollBy({
          left: scrollAmt(),
          behavior: prefersReducedMotion ? "auto" : "smooth"
        });
      });
    }
  })();

  // ============================================================================
  // 8. INTERACTIVE DISCIPLINES PREVIEW, RITUAL SWITCHER & TWO WORLDS TABS
  // ============================================================================
  (function initInteractiveShowcases() {
    var discWrap = document.querySelector("[data-discipline-showcase]");
    if (discWrap) {
      var rows = discWrap.querySelectorAll("[data-discipline-row]");
      var slides = discWrap.querySelectorAll("[data-discipline-slide]");
      var capEl = discWrap.querySelector("[data-discipline-caption]");

      var activateDiscipline = function (idx, title, sub) {
        rows.forEach(function (r) {
          r.classList.toggle("is-active", r.getAttribute("data-discipline-row") === idx);
        });
        slides.forEach(function (s) {
          s.classList.toggle("is-active", s.getAttribute("data-discipline-slide") === idx);
        });
        if (capEl && title) {
          capEl.textContent = title + (sub ? " — " + sub : "");
        }
      };

      rows.forEach(function (row) {
        var idx = row.getAttribute("data-discipline-row");
        var titleEl = row.querySelector(".discipline-row__title");
        var subEl = row.querySelector(".discipline-row__sub");
        var handler = function () {
          activateDiscipline(
            idx,
            titleEl ? titleEl.textContent.trim() : "",
            subEl ? subEl.textContent.trim() : ""
          );
        };
        row.addEventListener("mouseenter", handler);
        row.addEventListener("focusin", handler);
        row.addEventListener("click", handler);
      });
    }

    var ritWrap = document.querySelector("[data-ritual-switcher]");
    if (ritWrap) {
      var ritTabs = ritWrap.querySelectorAll("[data-ritual-tab]");
      var ritPanels = ritWrap.querySelectorAll("[data-ritual-panel]");
      ritTabs.forEach(function (tab) {
        tab.addEventListener("click", function () {
          var target = tab.getAttribute("data-ritual-tab");
          ritTabs.forEach(function (t) {
            var active = t.getAttribute("data-ritual-tab") === target;
            t.classList.toggle("is-active", active);
            t.setAttribute("aria-selected", active ? "true" : "false");
          });
          ritPanels.forEach(function (p) {
            p.classList.toggle("is-active", p.getAttribute("data-ritual-panel") === target);
          });
        });
      });
    }

    var worldsWrap = document.querySelector("[data-worlds-switcher]");
    if (worldsWrap) {
      var wTabs = worldsWrap.querySelectorAll("[data-world-tab]");
      var wPanels = worldsWrap.querySelectorAll("[data-world-panel]");
      wTabs.forEach(function (tab) {
        tab.addEventListener("click", function () {
          var target = tab.getAttribute("data-world-tab");
          wTabs.forEach(function (t) {
            var active = t.getAttribute("data-world-tab") === target;
            t.classList.toggle("is-active", active);
            t.setAttribute("aria-selected", active ? "true" : "false");
          });
          wPanels.forEach(function (p) {
            p.hidden = p.getAttribute("data-world-panel") !== target;
          });
        });
      });
    }
  })();

  // ============================================================================
  // 9. SCROLL REVEALS & MEDIA CURTAIN TRANSITIONS
  // ============================================================================
  var revealTargets = document.querySelectorAll(".reveal, .reveal-media");
  if (revealTargets.length > 0 && "IntersectionObserver" in window) {
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.01, rootMargin: "0px 0px 100px 0px" }
    );
    revealTargets.forEach(function (el) {
      observer.observe(el);
    });
  } else {
    revealTargets.forEach(function (el) {
      el.classList.add("is-visible");
    });
  }

  // ============================================================================
  // 10. MOBILE NAVIGATION DRAWER
  // ============================================================================
  var drawer = document.querySelector("[data-mobile-drawer]");
  var openBtn = document.querySelector("[data-menu-open]");
  var closeBtns = document.querySelectorAll("[data-menu-close]");
  var lastFocusedBeforeDrawer = null;

  function openDrawer() {
    if (!drawer) return;
    lastFocusedBeforeDrawer = document.activeElement;
    drawer.hidden = false;
    drawer.setAttribute("aria-hidden", "false");
    if (openBtn) openBtn.setAttribute("aria-expanded", "true");
    document.body.style.overflow = "hidden";
    var firstClose = drawer.querySelector("[data-menu-close]");
    if (firstClose) firstClose.focus();
  }

  function closeDrawer() {
    if (!drawer || drawer.hidden) return;
    drawer.hidden = true;
    drawer.setAttribute("aria-hidden", "true");
    if (openBtn) openBtn.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
    if (lastFocusedBeforeDrawer) lastFocusedBeforeDrawer.focus();
  }

  if (openBtn) openBtn.addEventListener("click", openDrawer);
  closeBtns.forEach(function (btn) {
    btn.addEventListener("click", closeDrawer);
  });

  // ============================================================================
  // 11. FULL-SCREEN OBSIDIAN LIGHTBOX
  // ============================================================================
  var lightbox = document.querySelector("[data-lightbox]");
  var lbImg = document.querySelector("[data-lightbox-img]");
  var lbCaption = document.querySelector("[data-lightbox-caption]");
  var lbCounter = document.querySelector("[data-lightbox-counter]");
  var lbPrev = document.querySelector("[data-lightbox-prev]");
  var lbNext = document.querySelector("[data-lightbox-next]");
  var lbCloseBtns = document.querySelectorAll("[data-lightbox-close]");
  var lbItems = [];
  var lbIndex = 0;
  var lastFocusedBeforeLb = null;

  function renderLightboxItem() {
    var current = lbItems[lbIndex];
    if (!current || !lbImg) return;
    lbImg.src = current.src;
    lbImg.alt = current.caption || "PHOTO WALE BHAIYA Gallery Frame";
    if (lbCaption) lbCaption.textContent = current.caption || "";
    if (lbCounter) lbCounter.textContent = (lbIndex + 1) + " / " + lbItems.length;
    var single = lbItems.length <= 1;
    if (lbPrev) lbPrev.style.visibility = single ? "hidden" : "visible";
    if (lbNext) lbNext.style.visibility = single ? "hidden" : "visible";
  }

  function openLightbox(trigger) {
    if (!lightbox) return;
    var group = trigger.getAttribute("data-lightbox-group") || "gallery";
    var triggers = Array.prototype.slice.call(
      document.querySelectorAll('[data-lightbox-trigger][data-lightbox-group="' + group + '"]')
    );
    lbItems = triggers.map(function (el) {
      return {
        src: el.getAttribute("data-lightbox-src"),
        caption: el.getAttribute("data-lightbox-caption") || ""
      };
    });
    lbIndex = Math.max(0, triggers.indexOf(trigger));
    lastFocusedBeforeLb = trigger;
    renderLightboxItem();
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
    var closeBtn = lightbox.querySelector("[data-lightbox-close]");
    if (closeBtn) closeBtn.focus();
  }

  function closeLightbox() {
    if (!lightbox || lightbox.hidden) return;
    lightbox.hidden = true;
    document.body.style.overflow = "";
    if (lbImg) lbImg.src = "";
    if (lastFocusedBeforeLb) lastFocusedBeforeLb.focus();
  }

  document.addEventListener("click", function (e) {
    var trigger = e.target.closest("[data-lightbox-trigger]");
    if (trigger) {
      e.preventDefault();
      openLightbox(trigger);
    }
  });

  if (lbPrev) {
    lbPrev.addEventListener("click", function () {
      if (lbItems.length < 2) return;
      lbIndex = (lbIndex - 1 + lbItems.length) % lbItems.length;
      renderLightboxItem();
    });
  }

  if (lbNext) {
    lbNext.addEventListener("click", function () {
      if (lbItems.length < 2) return;
      lbIndex = (lbIndex + 1) % lbItems.length;
      renderLightboxItem();
    });
  }

  lbCloseBtns.forEach(function (btn) {
    btn.addEventListener("click", closeLightbox);
  });

  // ============================================================================
  // 12. CLICK-TO-PLAY CINEMA SCREENING MODAL
  // ============================================================================
  var filmModal = document.querySelector("[data-film-modal]");
  var filmScreen = document.querySelector("[data-film-screen]");
  var filmTitle = document.querySelector("[data-film-title]");
  var filmLocation = document.querySelector("[data-film-location]");
  var filmSummary = document.querySelector("[data-film-summary]");
  var filmCloseBtns = document.querySelectorAll("[data-film-close]");
  var lastFocusedBeforeFilm = null;

  function openFilmModal(trigger) {
    if (!filmModal || !filmScreen) return;
    lastFocusedBeforeFilm = trigger;
    var title = trigger.getAttribute("data-film-title") || "Wedding Film";
    var location = trigger.getAttribute("data-film-location") || "Varanasi";
    var summary = trigger.getAttribute("data-film-summary") || "";
    var type = trigger.getAttribute("data-video-type") || "";
    var videoId = trigger.getAttribute("data-video-id") || "";
    var mp4Url = trigger.getAttribute("data-mp4-url") || "";

    if (filmTitle) filmTitle.textContent = title;
    if (filmLocation) filmLocation.textContent = location;
    if (filmSummary) filmSummary.textContent = summary;

    filmScreen.innerHTML = "";
    if (type === "youtube" && videoId) {
      var yt = document.createElement("iframe");
      yt.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(videoId) + "?autoplay=1&rel=0";
      yt.title = title;
      yt.allow = "autoplay; fullscreen; picture-in-picture";
      yt.allowFullscreen = true;
      filmScreen.appendChild(yt);
    } else if (type === "vimeo" && videoId) {
      var vm = document.createElement("iframe");
      vm.src = "https://player.vimeo.com/video/" + encodeURIComponent(videoId) + "?autoplay=1&title=0&byline=0&portrait=0";
      vm.title = title;
      vm.allow = "autoplay; fullscreen; picture-in-picture";
      vm.allowFullscreen = true;
      filmScreen.appendChild(vm);
    } else if (type === "mp4" && mp4Url) {
      var vid = document.createElement("video");
      vid.src = mp4Url;
      vid.controls = true;
      vid.autoplay = true;
      vid.playsInline = true;
      filmScreen.appendChild(vid);
    } else {
      var box = document.createElement("div");
      box.className = "film-modal__pending";
      box.innerHTML =
        "<p class='eyebrow eyebrow--gold'>Private Screening Room</p>" +
        "<p>Clean 1080p/4K master highlight films from Vishal Kumar are shared privately with families during booking consultations. Connect directly on WhatsApp to request private wedding cinema links.</p>";
      filmScreen.appendChild(box);
    }

    trackEvent("play_wedding_film", { film_title: title });
    filmModal.hidden = false;
    document.body.style.overflow = "hidden";
    var closeBtn = filmModal.querySelector("[data-film-close]");
    if (closeBtn) closeBtn.focus();
  }

  function closeFilmModal() {
    if (!filmModal || filmModal.hidden) return;
    filmModal.hidden = true;
    document.body.style.overflow = "";
    if (filmScreen) filmScreen.innerHTML = "";
    if (lastFocusedBeforeFilm) lastFocusedBeforeFilm.focus();
  }

  document.addEventListener("click", function (e) {
    var trigger = e.target.closest("[data-film-trigger]");
    if (trigger) {
      e.preventDefault();
      openFilmModal(trigger);
    }
  });

  filmCloseBtns.forEach(function (btn) {
    btn.addEventListener("click", closeFilmModal);
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      closeDrawer();
      closeLightbox();
      closeFilmModal();
    } else if (lightbox && !lightbox.hidden) {
      if (e.key === "ArrowLeft" && lbPrev) lbPrev.click();
      if (e.key === "ArrowRight" && lbNext) lbNext.click();
    }
  });

  // ============================================================================
  // 13. ACCESSIBLE FAQ ACCORDIONS, MEGA MENU & SERVICE ATLAS FILTERS
  // ============================================================================
  var megaContainer = document.querySelector("[data-mega-container]");
  var megaToggle = document.querySelector("[data-mega-toggle]");
  var megaPanel = document.querySelector("[data-mega-panel]");
  var megaCloseTimer = null;

  function setMegaOpen(open) {
    if (!megaToggle || !megaPanel) return;
    megaToggle.setAttribute("aria-expanded", open ? "true" : "false");
    megaPanel.hidden = !open;
  }

  if (megaToggle && megaPanel && megaContainer) {
    megaToggle.addEventListener("click", function (e) {
      e.preventDefault();
      var isOpen = megaToggle.getAttribute("aria-expanded") === "true";
      setMegaOpen(!isOpen);
    });

    megaContainer.addEventListener("mouseenter", function () {
      clearTimeout(megaCloseTimer);
      setMegaOpen(true);
    });

    megaContainer.addEventListener("mouseleave", function () {
      megaCloseTimer = setTimeout(function () {
        if (!megaPanel.matches(":hover")) setMegaOpen(false);
      }, 160);
    });

    megaPanel.addEventListener("mouseenter", function () {
      clearTimeout(megaCloseTimer);
    });

    megaPanel.addEventListener("mouseleave", function () {
      megaCloseTimer = setTimeout(function () {
        setMegaOpen(false);
      }, 160);
    });

    document.addEventListener("click", function (e) {
      if (!megaPanel.hidden && !megaContainer.contains(e.target) && !megaPanel.contains(e.target)) {
        setMegaOpen(false);
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !megaPanel.hidden) {
        setMegaOpen(false);
        megaToggle.focus();
      }
    });
  }

  var atlasWrap = document.querySelector("[data-atlas-filter]");
  if (atlasWrap) {
    var atlasBtns = atlasWrap.querySelectorAll("[data-atlas-group]");
    var atlasInput = atlasWrap.querySelector("[data-atlas-search]");
    var atlasChapters = document.querySelectorAll("[data-atlas-chapter]");
    var atlasEmpty = document.querySelector("[data-atlas-empty]");
    var currentGroup = "all";

    var applyAtlasFilter = function () {
      var q = atlasInput ? atlasInput.value.trim().toLowerCase() : "";
      var visibleCount = 0;

      atlasChapters.forEach(function (ch) {
        var catGroup = ch.getAttribute("data-atlas-category") || "";
        var searchText = ch.getAttribute("data-search-text") || "";
        var groupOk = currentGroup === "all" || catGroup === currentGroup;
        var textOk = !q || searchText.indexOf(q) !== -1;
        var show = groupOk && textOk;
        ch.hidden = !show;
        if (show) visibleCount += 1;
      });

      if (atlasEmpty) {
        atlasEmpty.hidden = visibleCount > 0;
      }
    };

    atlasBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        currentGroup = btn.getAttribute("data-atlas-group") || "all";
        atlasBtns.forEach(function (b) {
          b.classList.toggle("is-active", b === btn);
        });
        applyAtlasFilter();
      });
    });

    if (atlasInput) {
      atlasInput.addEventListener("input", applyAtlasFilter);
    }
  }

  document.querySelectorAll("[data-faq-trigger]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var expanded = btn.getAttribute("aria-expanded") === "true";
      var panelId = btn.getAttribute("aria-controls");
      var panel = panelId ? document.getElementById(panelId) : null;
      btn.setAttribute("aria-expanded", expanded ? "false" : "true");
      if (panel) panel.hidden = expanded;
    });
  });

  var filterButtons = document.querySelectorAll("[data-filter]");
  var filterCards = document.querySelectorAll("[data-story-category]");
  if (filterButtons.length > 0) {
    filterButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var cat = btn.getAttribute("data-filter");
        filterButtons.forEach(function (b) {
          b.classList.remove("is-active");
          b.setAttribute("aria-pressed", "false");
        });
        btn.classList.add("is-active");
        btn.setAttribute("aria-pressed", "true");

        filterCards.forEach(function (card) {
          var cardCat = card.getAttribute("data-story-category") || "";
          card.hidden = !(cat === "all" || cardCat.indexOf(cat) !== -1);
        });
      });
    });
  }

  // ============================================================================
  // 14. BOOKING CONCIERGE FORM
  // ============================================================================
  var urlParams = new URLSearchParams(window.location.search);
  var requestedService = urlParams.get("service");
  var requestedSub = urlParams.get("sub");

  document.querySelectorAll("[data-concierge-form]").forEach(function (form) {
    var statusBox = form.querySelector("[data-form-status]");
    var resultBox = form.querySelector("[data-form-result]");
    var resultSummary = form.querySelector("[data-result-summary]");
    var resultWaLink = form.querySelector("[data-result-wa-link]");
    var copyBtn = form.querySelector("[data-result-copy]");
    var serviceSelect = form.querySelector('select[name="service"]');
    var subInput = form.querySelector('input[name="subservice"]');

    if (requestedService && serviceSelect) {
      Array.prototype.slice.call(serviceSelect.options).forEach(function (opt) {
        if (opt.value.toLowerCase().indexOf(requestedService.toLowerCase()) !== -1) {
          serviceSelect.value = opt.value;
        }
      });
    }

    if (requestedSub && subInput && !subInput.value) {
      subInput.value = requestedSub;
    }

    function showStatus(msg, isSuccess) {
      if (!statusBox) return;
      statusBox.textContent = msg;
      statusBox.hidden = false;
      statusBox.classList.toggle("is-success", Boolean(isSuccess));
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var fields = ["names", "dates", "venue", "phone"];
      var valid = true;
      var firstInvalid = null;

      fields.forEach(function (name) {
        var input = form.querySelector('[name="' + name + '"]');
        if (!input) return;
        var val = input.value.trim();
        var isPhone = name === "phone";
        var ok = val.length >= 2 && (!isPhone || val.replace(/\D/g, "").length >= 10);
        input.setAttribute("aria-invalid", ok ? "false" : "true");
        if (!ok) {
          valid = false;
          if (!firstInvalid) firstInvalid = input;
        }
      });

      if (!valid) {
        showStatus("Please fill in your name(s), preferred dates, city/venue, and a valid 10-digit WhatsApp/phone number.", false);
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      var names = form.querySelector('[name="names"]').value.trim();
      var dates = form.querySelector('[name="dates"]').value.trim();
      var venue = form.querySelector('[name="venue"]').value.trim();
      var phone = form.querySelector('[name="phone"]').value.trim();
      var service = form.querySelector('[name="service"]').value;
      var subEl = form.querySelector('[name="subservice"]');
      var subservice = subEl ? (subEl.value || "").trim() : "";
      var notes = (form.querySelector('[name="notes"]').value || "").trim();

      var compiledText =
        "Namaste Vishal ji,\n" +
        "We would love to check PHOTO WALE BHAIYA's availability:\n" +
        "• Name / Host: " + names + "\n" +
        "• Preferred Dates: " + dates + "\n" +
        "• City / Venue: " + venue + "\n" +
        "• Discipline: " + service +
        (subservice ? "\n• Specific Shoot: " + subservice : "") +
        "\n• Contact Number: " + phone +
        (notes ? "\n• Notes: " + notes : "");

      var waNumber = form.getAttribute("data-whatsapp") || "916202031810";
      var waUrl = "https://wa.me/" + waNumber + "?text=" + encodeURIComponent(compiledText);
      var endpoint = (form.getAttribute("data-endpoint") || "").trim();

      if (resultSummary) resultSummary.textContent = compiledText;
      if (resultWaLink) resultWaLink.href = waUrl;
      if (resultBox) resultBox.hidden = false;

      trackEvent("generate_lead", { service_focus: service, venue: venue });

      if (endpoint) {
        showStatus("Sending your inquiry...", true);
        fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            names: names,
            dates: dates,
            venue: venue,
            phone: phone,
            service: service,
            notes: notes
          })
        })
          .then(function (res) {
            if (res.ok) {
              showStatus("Thank you! Your inquiry has been sent to Vishal Kumar. You may also open the pre-filled WhatsApp thread below.", true);
            } else {
              showStatus("Direct form submission could not be confirmed; your formatted WhatsApp inquiry is ready below.", false);
            }
          })
          .catch(function () {
            showStatus("Network unreachable for form endpoint; use the pre-filled WhatsApp thread below to reach Vishal directly.", false);
          });
      } else {
        showStatus("Your celebration brief is formatted below. Click 'Open Pre-Filled WhatsApp Thread' to message Vishal directly.", true);
      }

      if (copyBtn && navigator.clipboard) {
        copyBtn.onclick = function () {
          navigator.clipboard.writeText(compiledText).then(function () {
            copyBtn.textContent = "Copied!";
            setTimeout(function () {
              copyBtn.textContent = "Copy Message Text";
            }, 2200);
          });
        };
      }
    });
  });
})();
