/**
 * BANARAS WALE BHAIYA — Luxury Coming Soon Motion & Interaction Controller
 * Zero external dependencies. Deterministic preloader choreography, smooth
 * showcase crossfades, discipline index, WhatsApp brief composer, and IST clock.
 */
(function () {
  "use strict";

  var root = document.documentElement;
  root.classList.add("has-cs-js", "cs-js-ready");

  var reducedMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* --------------------------------------------------------------------------
     1. Cinematic Film-Opening Preloader
     -------------------------------------------------------------------------- */
  var preloader = document.getElementById("cs-preloader");
  var skipBtn = document.getElementById("cs-skip-btn");
  var barEl = document.getElementById("cs-preloader-bar");
  var pctEl = document.getElementById("cs-preloader-pct");
  var dismissed = false;
  var progressRaf = 0;

  function pad2(num) {
    return num < 10 ? "0" + num : String(num);
  }

  function setProgress(ratio) {
    var clamped = Math.max(0, Math.min(1, ratio));
    if (barEl) {
      barEl.style.transform = "scaleX(" + clamped.toFixed(4) + ")";
    }
    if (pctEl) {
      pctEl.textContent = pad2(Math.round(clamped * 100)) + "%";
    }
  }

  function dismissPreloader(immediate) {
    if (dismissed) return;
    dismissed = true;
    if (progressRaf) {
      window.cancelAnimationFrame(progressRaf);
    }
    setProgress(1);

    try {
      if (window.sessionStorage) {
        sessionStorage.setItem("bwb_cs_intro_seen", "1");
      }
    } catch (err) {}

    if (immediate || reducedMotion) {
      root.classList.remove("has-cs-preloader");
      root.classList.add("is-cs-preloader-done", "is-cs-preloader-gone", "is-cs-hero-ready");
      if (preloader) preloader.setAttribute("aria-hidden", "true");
      return;
    }

    root.classList.add("is-cs-preloader-done");

    window.setTimeout(function () {
      root.classList.add("is-cs-hero-ready");
    }, 180);

    window.setTimeout(function () {
      root.classList.remove("has-cs-preloader");
      root.classList.add("is-cs-preloader-gone");
      if (preloader) preloader.setAttribute("aria-hidden", "true");
    }, 920);
  }

  window.addEventListener("pageshow", function (ev) {
    if (ev.persisted) {
      dismissPreloader(true);
    }
  });

  if (!preloader || !root.classList.contains("has-cs-preloader") || reducedMotion) {
    dismissPreloader(true);
  } else {
    var startTs = performance.now ? performance.now() : Date.now();
    var targetDuration = 1950;
    var assetsLoaded = false;

    function tickProgress(nowTs) {
      if (dismissed) return;
      var elapsed = (nowTs || (performance.now ? performance.now() : Date.now())) - startTs;
      var raw = Math.min(1, elapsed / targetDuration);
      // Cubic ease-out so progress glides swiftly then eases smoothly into 100%
      var eased = 1 - Math.pow(1 - raw, 3);
      var cap = assetsLoaded ? eased : Math.min(0.92, eased);
      setProgress(cap);
      if (!dismissed && (elapsed < targetDuration || !assetsLoaded)) {
        progressRaf = window.requestAnimationFrame(tickProgress);
      }
    }

    progressRaf = window.requestAnimationFrame(tickProgress);

    var heroImgs = Array.prototype.slice.call(
      document.querySelectorAll(".cs-hero-bg-img, .cs-stage-slide.is-active img")
    );
    var imgReady = Promise.all(
      heroImgs.map(function (img) {
        if (!img || img.complete) return Promise.resolve();
        return Promise.race([
          new Promise(function (resolve) {
            img.addEventListener("load", resolve, { once: true });
            img.addEventListener("error", resolve, { once: true });
          }),
          new Promise(function (resolve) {
            window.setTimeout(resolve, 1100);
          })
        ]);
      })
    );

    var fontReady =
      document.fonts && document.fonts.ready
        ? Promise.race([
            document.fonts.ready.catch(function () {}),
            new Promise(function (resolve) {
              window.setTimeout(resolve, 850);
            })
          ])
        : Promise.resolve();

    var minHold = new Promise(function (resolve) {
      window.setTimeout(resolve, targetDuration);
    });

    Promise.all([imgReady, fontReady]).then(function () {
      assetsLoaded = true;
    });

    Promise.all([imgReady, fontReady, minHold]).then(function () {
      setProgress(1);
      window.setTimeout(function () {
        dismissPreloader(false);
      }, 140);
    });

    // Strict failsafe preventing infinite loading under any network condition
    window.setTimeout(function () {
      dismissPreloader(false);
    }, 3400);

    if (skipBtn) {
      skipBtn.addEventListener("click", function () {
        dismissPreloader(false);
      });
    }

    document.addEventListener("keydown", function (ev) {
      if (!dismissed && (ev.key === "Escape" || ev.key === " " || ev.key === "Enter")) {
        dismissPreloader(false);
      }
    });
  }

  /* --------------------------------------------------------------------------
     2. Hero 4-Plate Curated Photographic Showcase
     -------------------------------------------------------------------------- */
  var showcase = document.querySelector("[data-hero-showcase]");
  if (showcase) {
    var slides = Array.prototype.slice.call(showcase.querySelectorAll("[data-hero-slide]"));
    var tabs = Array.prototype.slice.call(showcase.querySelectorAll("[data-hero-tab]"));
    var indexEl = showcase.querySelector("[data-hero-slide-index]");
    var captionEl = showcase.querySelector("[data-hero-slide-caption]");
    var activeHeroIdx = 0;
    var heroInterval = 0;
    var userPaused = false;

    function activateHeroSlide(idx) {
      if (!slides.length) return;
      activeHeroIdx = (idx + slides.length) % slides.length;

      slides.forEach(function (slide, i) {
        var on = i === activeHeroIdx;
        slide.classList.toggle("is-active", on);
        slide.setAttribute("aria-hidden", on ? "false" : "true");
      });

      tabs.forEach(function (tab, i) {
        var on = i === activeHeroIdx;
        tab.classList.toggle("is-active", on);
        tab.setAttribute("aria-selected", on ? "true" : "false");
        if (on) {
          if (indexEl) indexEl.textContent = tab.getAttribute("data-plate-index") || "";
          if (captionEl) captionEl.textContent = tab.getAttribute("data-plate-caption") || "";
        }
      });
    }

    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        var idx = parseInt(tab.getAttribute("data-hero-tab") || "0", 10);
        userPaused = true;
        if (heroInterval) window.clearInterval(heroInterval);
        activateHeroSlide(idx);
      });
    });

    if (!reducedMotion && slides.length > 1) {
      heroInterval = window.setInterval(function () {
        if (!userPaused && !document.hidden) {
          activateHeroSlide(activeHeroIdx + 1);
        }
      }, 5200);

      showcase.addEventListener("mouseenter", function () {
        userPaused = true;
      });
      showcase.addEventListener("mouseleave", function () {
        userPaused = false;
      });
    }
  }

  /* --------------------------------------------------------------------------
     3. Seven Disciplines Interactive Index & Concierge Topic Bridge
     -------------------------------------------------------------------------- */
  var discSection = document.querySelector("[data-disciplines]");
  if (discSection) {
    var discItems = Array.prototype.slice.call(discSection.querySelectorAll("[data-discipline-item]"));
    var discSlides = Array.prototype.slice.call(discSection.querySelectorAll("[data-discipline-slide]"));
    var discNumEl = discSection.querySelector("[data-discipline-preview-num]");
    var discLabelEl = discSection.querySelector("[data-discipline-preview-label]");

    function selectDiscipline(idx) {
      discItems.forEach(function (item, i) {
        var on = i === idx;
        item.classList.toggle("is-active", on);
        var btn = item.querySelector("[data-discipline-trigger]");
        if (btn) btn.setAttribute("aria-expanded", on ? "true" : "false");

        if (on) {
          var num = item.querySelector(".cs-disc-num");
          var title = item.querySelector(".cs-disc-title");
          var tag = item.querySelector(".cs-disc-tagline");
          if (discNumEl && num) {
            discNumEl.textContent = num.textContent + " / " + pad2(discItems.length);
          }
          if (discLabelEl && title && tag) {
            discLabelEl.textContent = title.textContent + " — " + tag.textContent;
          }
        }
      });

      discSlides.forEach(function (slide, i) {
        slide.classList.toggle("is-active", i === idx);
      });
    }

    discItems.forEach(function (item, idx) {
      var trigger = item.querySelector("[data-discipline-trigger]");
      if (trigger) {
        trigger.addEventListener("click", function () {
          selectDiscipline(idx);
        });
      }
      item.addEventListener("mouseenter", function () {
        if (window.innerWidth >= 1024) {
          selectDiscipline(idx);
        }
      });
    });
  }

  /* --------------------------------------------------------------------------
     4. WhatsApp Concierge Occasion Composer
     -------------------------------------------------------------------------- */
  var waConcierge = document.querySelector("[data-wa-concierge]");
  if (waConcierge) {
    var waNumber = waConcierge.getAttribute("data-wa-number") || "916202031810";
    var waChips = Array.prototype.slice.call(waConcierge.querySelectorAll("[data-wa-chip]"));
    var waCta = waConcierge.querySelector("[data-wa-cta]");

    function applyWaTopic(chip) {
      if (!chip) return;
      waChips.forEach(function (c) {
        var on = c === chip;
        c.classList.toggle("is-selected", on);
        c.setAttribute("aria-pressed", on ? "true" : "false");
      });
      var message = chip.getAttribute("data-wa-message") || "";
      if (waCta && message) {
        waCta.setAttribute("href", "https://wa.me/" + waNumber + "?text=" + encodeURIComponent(message));
      }
    }

    waChips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        applyWaTopic(chip);
      });
    });

    if (waChips.length) {
      applyWaTopic(waChips[0]);
    }

    // Connect discipline "Enquire for ..." links directly to matching WhatsApp occasion
    var topicLinks = Array.prototype.slice.call(document.querySelectorAll("[data-select-topic]"));
    topicLinks.forEach(function (link) {
      link.addEventListener("click", function () {
        var topicName = (link.getAttribute("data-select-topic") || "").toLowerCase();
        var match = waChips[0];
        if (topicName.indexOf("couple") !== -1 || topicName.indexOf("editorial") !== -1) {
          match = waChips[1] || waChips[0];
        } else if (topicName.indexOf("film") !== -1) {
          match = waChips[2] || waChips[0];
        } else if (topicName.indexOf("celebration") !== -1) {
          match = waChips[3] || waChips[0];
        }
        applyWaTopic(match);
      });
    });
  }

  /* --------------------------------------------------------------------------
     5. Real-Time Countdown to 04 January 2027 — 00:00:00 IST (Asia/Kolkata)
     -------------------------------------------------------------------------- */
  var countdownEl = document.getElementById("cs-countdown");
  if (countdownEl) {
    var targetIso = countdownEl.getAttribute("data-target-iso") || "2027-01-04T00:00:00+05:30";
    var targetEpoch = Date.parse(targetIso);
    var liveGrid = countdownEl.querySelector("[data-countdown-live]");
    var completeBox = countdownEl.querySelector("[data-countdown-complete]");
    var prev = { days: "", hours: "", minutes: "", seconds: "" };
    var unitNodes = {
      days: countdownEl.querySelector('[data-unit="days"]'),
      hours: countdownEl.querySelector('[data-unit="hours"]'),
      minutes: countdownEl.querySelector('[data-unit="minutes"]'),
      seconds: countdownEl.querySelector('[data-unit="seconds"]')
    };

    function updateUnit(el, key, nextVal) {
      if (!el || prev[key] === nextVal) return;
      var hadPrev = prev[key] !== "";
      prev[key] = nextVal;
      el.textContent = nextVal;

      if (hadPrev && !reducedMotion) {
        el.classList.remove("is-ticking");
        void el.offsetWidth;
        el.classList.add("is-ticking");
      }
    }

    function renderCountdown() {
      if (!Number.isFinite(targetEpoch)) return;
      var diffMs = targetEpoch - Date.now();
      if (diffMs <= 0) {
        if (liveGrid) liveGrid.hidden = true;
        if (completeBox) completeBox.hidden = false;
        countdownEl.setAttribute("data-countdown-status", "complete");
        return;
      }

      var totalSeconds = Math.floor(diffMs / 1000);
      var days = Math.floor(totalSeconds / 86400);
      var hours = Math.floor((totalSeconds % 86400) / 3600);
      var minutes = Math.floor((totalSeconds % 3600) / 60);
      var seconds = totalSeconds % 60;

      updateUnit(unitNodes.days, "days", pad2(days));
      updateUnit(unitNodes.hours, "hours", pad2(hours));
      updateUnit(unitNodes.minutes, "minutes", pad2(minutes));
      updateUnit(unitNodes.seconds, "seconds", pad2(seconds));
    }

    renderCountdown();
    var timerId = window.setInterval(function () {
      renderCountdown();
      if (targetEpoch - Date.now() <= 0) {
        window.clearInterval(timerId);
      }
    }, 1000);
  }

  /* --------------------------------------------------------------------------
     6. Scroll Reveals, Header Elevation & Subtle GPU Parallax
     -------------------------------------------------------------------------- */
  var revealNodes = Array.prototype.slice.call(document.querySelectorAll("[data-reveal]"));
  function revealNode(node) {
    node.classList.add("is-revealed");
  }

  if (reducedMotion || typeof IntersectionObserver !== "function") {
    revealNodes.forEach(revealNode);
  } else {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            revealNode(entry.target);
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.02, rootMargin: "0px 0px 40px 0px" }
    );

    revealNodes.forEach(function (node) {
      io.observe(node);
    });
  }

  var topbar = document.getElementById("cs-topbar");
  var ambientBeam = document.getElementById("cs-ambient-beam");
  var parallaxNodes = Array.prototype.slice.call(document.querySelectorAll("[data-parallax]"));
  var scrollScheduled = false;

  function applyScrollMotion() {
    scrollScheduled = false;
    var y = window.scrollY || window.pageYOffset || 0;
    var vh = window.innerHeight || 900;

    if (topbar) {
      topbar.classList.toggle("is-scrolled", y > 32);
    }

    // Ensure any reveal block already scrolled into or above viewport becomes visible
    if (!reducedMotion && revealNodes.length) {
      revealNodes.forEach(function (node) {
        if (!node.classList.contains("is-revealed")) {
          var r = node.getBoundingClientRect();
          if (r.top <= vh * 1.02) {
            revealNode(node);
          }
        }
      });
    }

    if (reducedMotion || parallaxNodes.length === 0) return;

    parallaxNodes.forEach(function (el) {
      var speed = parseFloat(el.getAttribute("data-parallax") || "0");
      if (!speed) return;
      var rect = el.getBoundingClientRect();
      if (rect.bottom < -120 || rect.top > vh + 120) return;
      var offset = rect.top + rect.height * 0.5 - vh * 0.5;
      var shift = Math.max(-18, Math.min(18, offset * speed));
      el.style.setProperty("--parallax-y", shift.toFixed(1) + "px");
    });
  }

  window.addEventListener(
    "scroll",
    function () {
      if (!scrollScheduled) {
        scrollScheduled = true;
        window.requestAnimationFrame(applyScrollMotion);
      }
    },
    { passive: true }
  );

  applyScrollMotion();

  if (ambientBeam && !reducedMotion && window.matchMedia && window.matchMedia("(pointer: fine)").matches) {
    window.addEventListener(
      "pointermove",
      function (ev) {
        var px = ((ev.clientX / window.innerWidth) * 100).toFixed(1) + "%";
        var py = ((ev.clientY / window.innerHeight) * 100).toFixed(1) + "%";
        ambientBeam.style.setProperty("--pointer-x", px);
        ambientBeam.style.setProperty("--pointer-y", py);
      },
      { passive: true }
    );
  }
})();
