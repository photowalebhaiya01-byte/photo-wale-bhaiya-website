/**
 * PHOTO WALE BHAIYA — Launch Cinema Engine
 * Isolated inside /coming-soon. Zero external dependencies.
 * Orchestrates Optical Aperture Preloader, IST Chronograph, Bokeh Motes & Parallax.
 */
(function () {
  "use strict";

  var root = document.documentElement;
  root.classList.add("has-cs-js", "cs-js-ready");

  var reducedMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function pad2(num) {
    return num < 10 ? "0" + num : String(num);
  }

  /* --------------------------------------------------------------------------
     1. Optical Aperture & Vertical Cinema Shutter Preloader
     -------------------------------------------------------------------------- */
  var preloader = document.getElementById("cs-preloader");
  var skipBtn = document.getElementById("cs-skip-btn");
  var barEl = document.getElementById("cs-preloader-bar");
  var pctEl = document.getElementById("cs-preloader-pct");
  var dismissed = false;
  var progressRaf = 0;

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
        sessionStorage.setItem("pwb_launch_intro_seen", "1");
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
    }, 940);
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
    var targetDuration = 2050;
    var assetsLoaded = false;

    function tickProgress(nowTs) {
      if (dismissed) return;
      var elapsed = (nowTs || (performance.now ? performance.now() : Date.now())) - startTs;
      var raw = Math.min(1, elapsed / targetDuration);
      var eased = 0.55 * raw + 0.45 * (1 - Math.pow(1 - raw, 2));
      var cap = assetsLoaded ? eased : Math.min(0.92, eased);
      setProgress(cap);
      if (!dismissed && (elapsed < targetDuration || !assetsLoaded)) {
        progressRaf = window.requestAnimationFrame(tickProgress);
      }
    }

    progressRaf = window.requestAnimationFrame(tickProgress);

    var heroBg = document.querySelector(".cs-hero-bg-img");
    var imgReady = !heroBg || heroBg.complete
      ? Promise.resolve()
      : Promise.race([
          new Promise(function (resolve) {
            heroBg.addEventListener("load", resolve, { once: true });
            heroBg.addEventListener("error", resolve, { once: true });
          }),
          new Promise(function (resolve) {
            window.setTimeout(resolve, 1100);
          })
        ]);

    var fontReady =
      document.fonts && document.fonts.ready
        ? Promise.race([
            document.fonts.ready.catch(function () {}),
            new Promise(function (resolve) {
              window.setTimeout(resolve, 900);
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
      }, 150);
    });

    window.setTimeout(function () {
      dismissPreloader(false);
    }, 3500);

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
     2. Real-Time Countdown to 04 January 2027 — 12:00 AM IST (+05:30)
     -------------------------------------------------------------------------- */
  var countdownEl = document.getElementById("cs-countdown");
  if (countdownEl) {
    var targetIso = countdownEl.getAttribute("data-target-iso") || "2027-01-04T00:00:00+05:30";
    var targetEpoch = Date.parse(targetIso);
    var liveGrid = countdownEl.querySelector("[data-countdown-live]");
    var completeBox = countdownEl.querySelector("[data-countdown-complete]");
    var sweepBar = countdownEl.querySelector("[data-chrono-sweep]");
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
        if (sweepBar) sweepBar.style.transform = "scaleX(1)";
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

      if (sweepBar) {
        var progress = (60 - seconds) / 60;
        sweepBar.style.transform = "scaleX(" + progress.toFixed(4) + ")";
      }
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
     3. Atmospheric Golden River-Light Bokeh Motes (Lightweight GPU Canvas)
     -------------------------------------------------------------------------- */
  var canvas = document.getElementById("cs-bokeh-canvas");
  if (canvas && canvas.getContext && !reducedMotion) {
    var ctx = canvas.getContext("2d");
    var motes = [];
    var cw = 0;
    var ch = 0;
    var dpr = 1;
    var bokehRaf = 0;

    function initCanvas() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cw = window.innerWidth;
      ch = window.innerHeight;
      canvas.width = Math.floor(cw * dpr);
      canvas.height = Math.floor(ch * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      var count = cw < 680 ? 14 : 24;
      motes = [];
      for (var i = 0; i < count; i++) {
        motes.push({
          x: Math.random() * cw,
          y: Math.random() * ch,
          r: 1.2 + Math.random() * 2.6,
          vy: -(0.12 + Math.random() * 0.24),
          vx: (Math.random() - 0.5) * 0.14,
          alpha: 0.08 + Math.random() * 0.22,
          phase: Math.random() * Math.PI * 2
        });
      }
    }

    function drawBokeh() {
      if (document.hidden) {
        bokehRaf = window.requestAnimationFrame(drawBokeh);
        return;
      }
      ctx.clearRect(0, 0, cw, ch);
      for (var i = 0; i < motes.length; i++) {
        var m = motes[i];
        m.x += m.vx + Math.sin(m.phase) * 0.06;
        m.y += m.vy;
        m.phase += 0.012;

        if (m.y < -10) {
          m.y = ch + 10;
          m.x = Math.random() * cw;
        }
        if (m.x < -10) m.x = cw + 10;
        if (m.x > cw + 10) m.x = -10;

        var pulseAlpha = m.alpha * (0.7 + 0.3 * Math.sin(m.phase));
        var grad = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 3.2);
        grad.addColorStop(0, "rgba(226, 197, 144, " + pulseAlpha.toFixed(3) + ")");
        grad.addColorStop(1, "rgba(196, 162, 101, 0)");

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r * 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      bokehRaf = window.requestAnimationFrame(drawBokeh);
    }

    initCanvas();
    bokehRaf = window.requestAnimationFrame(drawBokeh);

    var resizeTimer = 0;
    window.addEventListener("resize", function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(initCanvas, 200);
    }, { passive: true });
  }

  /* --------------------------------------------------------------------------
     4. Scroll Reveals, Header Elevation, Parallax & Optical Specular Beam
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

    // Guarantee all elements become revealed after initial entrance window or anchor jump
    window.setTimeout(function () {
      revealNodes.forEach(function (node) {
        var r = node.getBoundingClientRect();
        if (r.top <= (window.innerHeight || 900) * 1.15) {
          revealNode(node);
        }
      });
    }, 1500);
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
