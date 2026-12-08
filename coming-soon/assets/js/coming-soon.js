/**
 * BANARAS WALE BHAIYA — Temporary Launch Experience Motion & Timekeeper
 * Zero dependencies. Safe failsafes. Strict prefers-reduced-motion support.
 */
(function () {
  "use strict";

  var root = document.documentElement;
  root.classList.add("has-cs-js", "cs-js-ready");

  var reducedMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* --------------------------------------------------------------------------
     1. 5-Stage Cinematic Preloader Orchestration
     -------------------------------------------------------------------------- */
  var preloader = document.getElementById("cs-preloader");
  var skipBtn = document.getElementById("cs-skip-btn");
  var dismissed = false;

  function dismissPreloader(immediate) {
    if (dismissed) return;
    dismissed = true;

    root.classList.remove("has-cs-preloader");
    root.classList.add("is-cs-preloader-done", "is-cs-hero-ready");

    if (immediate || reducedMotion) {
      root.classList.add("is-cs-preloader-gone");
      if (preloader) preloader.setAttribute("aria-hidden", "true");
      return;
    }

    window.setTimeout(function () {
      root.classList.add("is-cs-preloader-gone");
      if (preloader) preloader.setAttribute("aria-hidden", "true");
    }, 760);
  }

  if (!preloader || reducedMotion) {
    dismissPreloader(true);
  } else {
    var fontPromise =
      document.fonts && document.fonts.ready
        ? document.fonts.ready
        : Promise.resolve();

    var fontRace = Promise.race([
      fontPromise,
      new Promise(function (resolve) {
        window.setTimeout(resolve, 900);
      })
    ]);

    var minHold = new Promise(function (resolve) {
      window.setTimeout(resolve, 2450);
    });

    Promise.all([fontRace, minHold]).then(function () {
      dismissPreloader(false);
    });

    // Hard failsafe so preloader can never linger past 3.8s
    window.setTimeout(function () {
      dismissPreloader(false);
    }, 3800);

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
     2. Real-Time Countdown to 04 January 2027 — 00:00:00 IST (Asia/Kolkata)
     -------------------------------------------------------------------------- */
  var countdownEl = document.getElementById("cs-countdown");
  var previousValues = { days: "", hours: "", minutes: "", seconds: "" };

  function pad2(num) {
    return num < 10 ? "0" + num : String(num);
  }

  function updateUnit(el, key, nextVal) {
    if (!el || previousValues[key] === nextVal) return;
    var hadPrev = previousValues[key] !== "";
    previousValues[key] = nextVal;
    el.textContent = nextVal;

    if (hadPrev && !reducedMotion) {
      el.classList.remove("is-ticking");
      void el.offsetWidth;
      el.classList.add("is-ticking");
    }
  }

  if (countdownEl) {
    var targetIso = countdownEl.getAttribute("data-target-iso") || "2027-01-04T00:00:00+05:30";
    var targetEpoch = Date.parse(targetIso);
    var liveGrid = countdownEl.querySelector("[data-countdown-live]");
    var completeBox = countdownEl.querySelector("[data-countdown-complete]");
    var unitNodes = {
      days: countdownEl.querySelector('[data-unit="days"]'),
      hours: countdownEl.querySelector('[data-unit="hours"]'),
      minutes: countdownEl.querySelector('[data-unit="minutes"]'),
      seconds: countdownEl.querySelector('[data-unit="seconds"]')
    };

    function renderCountdown() {
      if (!Number.isFinite(targetEpoch)) return;
      var diffMs = targetEpoch - Date.now();

      if (diffMs <= 0) {
        updateUnit(unitNodes.days, "days", "00");
        updateUnit(unitNodes.hours, "hours", "00");
        updateUnit(unitNodes.minutes, "minutes", "00");
        updateUnit(unitNodes.seconds, "seconds", "00");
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
     3. Scroll-Triggered Editorial Reveals (IntersectionObserver + Failsafe)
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
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );

    revealNodes.forEach(function (node) {
      io.observe(node);
    });
  }

  /* --------------------------------------------------------------------------
     4. Header State, Ambient Beam & Subtle Scroll Parallax
     -------------------------------------------------------------------------- */
  var topbar = document.getElementById("cs-topbar");
  var ambientBeam = document.getElementById("cs-ambient-beam");
  var parallaxNodes = Array.prototype.slice.call(document.querySelectorAll("[data-parallax]"));
  var scrollTickScheduled = false;

  function applyScrollEffects() {
    scrollTickScheduled = false;
    var scrollY = window.scrollY || window.pageYOffset || 0;

    if (topbar) {
      if (scrollY > 36) {
        topbar.classList.add("is-scrolled");
      } else {
        topbar.classList.remove("is-scrolled");
      }
    }

    if (reducedMotion || parallaxNodes.length === 0) return;

    var vh = window.innerHeight || 900;
    parallaxNodes.forEach(function (el) {
      var speed = parseFloat(el.getAttribute("data-parallax") || "0");
      if (!speed) return;
      var rect = el.getBoundingClientRect();
      if (rect.bottom < -120 || rect.top > vh + 120) return;
      var centerOffset = rect.top + rect.height * 0.5 - vh * 0.5;
      var shift = Math.max(-22, Math.min(22, centerOffset * speed));
      el.style.setProperty("--parallax-y", shift.toFixed(1) + "px");
    });
  }

  window.addEventListener(
    "scroll",
    function () {
      if (!scrollTickScheduled) {
        scrollTickScheduled = true;
        window.requestAnimationFrame(applyScrollEffects);
      }
    },
    { passive: true }
  );

  applyScrollEffects();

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
