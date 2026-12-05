/**
 * PHOTO WALE BHAIYA — Editorial Motion & Concierge Engine
 * Modular, progressive, accessible Vanilla JS with zero external dependencies.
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

  // Track outbound conversion links (WhatsApp / Tel)
  document.addEventListener("click", function (e) {
    var tracked = e.target.closest("[data-track]");
    if (tracked) {
      trackEvent(tracked.getAttribute("data-track"), {
        link_url: tracked.getAttribute("href") || ""
      });
    }
  });

  // ============================================================================
  // 1. SIGNATURE CINEMATIC PRELOADER LIFECYCLE
  // ============================================================================
  (function initPreloader() {
    var preloader = document.querySelector("[data-preloader]");
    var bar = document.querySelector("[data-preloader-bar]");
    var isActive = docEl.classList.contains("has-preloader");

    function forceDismissImmediate() {
      docEl.classList.remove("has-preloader");
      docEl.classList.add("is-preloader-done", "is-preloader-gone");
    }

    // Never trap users on browser back/forward cache restore
    window.addEventListener("pageshow", function (ev) {
      if (ev.persisted) {
        forceDismissImmediate();
      }
    });

    if (!preloader || !isActive || prefersReducedMotion) {
      forceDismissImmediate();
      return;
    }

    var startTime = Date.now();
    var minShowMs = 1050;
    var hardCapMs = 2100;
    var finished = false;

    function setProgress(ratio) {
      if (bar) {
        bar.style.transform = "scaleX(" + Math.min(1, Math.max(0.08, ratio)) + ")";
      }
    }

    function dismissPreloader() {
      if (finished) return;
      finished = true;
      setProgress(1);
      try {
        sessionStorage.setItem("pwb_intro_seen", "1");
      } catch (e) {}

      var elapsed = Date.now() - startTime;
      var wait = Math.max(0, minShowMs - elapsed);

      window.setTimeout(function () {
        docEl.classList.add("is-preloader-done");
        window.setTimeout(function () {
          docEl.classList.add("is-preloader-gone");
        }, 980);
      }, wait);
    }

    setProgress(0.35);

    var heroImg = document.querySelector("[data-hero-img]");
    var heroReady = new Promise(function (resolve) {
      if (!heroImg || heroImg.complete) {
        resolve();
      } else {
        heroImg.addEventListener("load", resolve, { once: true });
        heroImg.addEventListener("error", resolve, { once: true });
      }
    });

    var fontsReady =
      document.fonts && document.fonts.ready
        ? document.fonts.ready.catch(function () {})
        : Promise.resolve();

    Promise.all([heroReady, fontsReady]).then(function () {
      setProgress(0.88);
      dismissPreloader();
    });

    // Hard failsafe so visitor is never trapped if an asset stalls
    window.setTimeout(dismissPreloader, hardCapMs);
  })();

  // ============================================================================
  // 2. FLOATING LUXURY WHATSAPP CONCIERGE DRAWER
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
  // 3. SCROLL ENGINE: HEADER, READING PROGRESS, HERO PARALLAX & BACK TO TOP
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
  // 4. FINE-ART DESKTOP CURSOR (POINTER: FINE ONLY)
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
  // 5. SCROLL REVEALS & MEDIA CURTAIN TRANSITIONS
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
  // 6. MOBILE NAVIGATION DRAWER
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
  // 7. FULL-SCREEN OBSIDIAN LIGHTBOX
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
  // 8. CLICK-TO-PLAY CINEMA SCREENING MODAL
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
        "<p class='eyebrow eyebrow--gold'>Screening Slot Ready</p>" +
        "<p>Clean 1080p/4K master highlight films from Vishal Kumar are currently awaiting final unwatermarked archival upload for web screening. Request private wedding film links directly on WhatsApp.</p>";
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
  // 9. ACCESSIBLE FAQ ACCORDIONS & PORTFOLIO FILTERS
  // ============================================================================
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
  // 10. BOOKING CONCIERGE 5-FIELD FORM
  // ============================================================================
  var urlParams = new URLSearchParams(window.location.search);
  var requestedService = urlParams.get("service");

  document.querySelectorAll("[data-concierge-form]").forEach(function (form) {
    var statusBox = form.querySelector("[data-form-status]");
    var resultBox = form.querySelector("[data-form-result]");
    var resultSummary = form.querySelector("[data-result-summary]");
    var resultWaLink = form.querySelector("[data-result-wa-link]");
    var copyBtn = form.querySelector("[data-result-copy]");
    var serviceSelect = form.querySelector('select[name="service"]');

    if (requestedService && serviceSelect) {
      Array.prototype.slice.call(serviceSelect.options).forEach(function (opt) {
        if (opt.value.toLowerCase().indexOf(requestedService.toLowerCase()) !== -1) {
          serviceSelect.value = opt.value;
        }
      });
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
      var notes = (form.querySelector('[name="notes"]').value || "").trim();

      var compiledText =
        "Namaste Vishal ji,\n" +
        "We would love to check PHOTO WALE BHAIYA's availability:\n" +
        "• Couple / Host: " + names + "\n" +
        "• Preferred Dates: " + dates + "\n" +
        "• City / Venue: " + venue + "\n" +
        "• Focus: " + service + "\n" +
        "• Contact Number: " + phone +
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
