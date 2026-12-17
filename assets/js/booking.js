// =============================================================================
// PHOTO WALE BHAIYA — 6-Step Photoshoot Booking Application
// Validates fields, blocks past dates (IST), supports backend persistence + honest fallback
// =============================================================================
(function () {
  "use strict";

  var app = document.querySelector("[data-booking-app]");
  if (!app) return;

  var form = document.getElementById("pwb-booking-form");
  var stepIndicators = document.querySelectorAll("[data-step-indicator]");
  var stepPanes = document.querySelectorAll("[data-step-pane]");
  var serviceCards = document.querySelectorAll("[data-service-choice]");
  var globalAlert = document.getElementById("pwb-form-global-alert");
  var submitError = document.getElementById("pwb-submit-error");
  var submitBtn = document.getElementById("pwb-submit-btn");
  var outcomeBox = document.getElementById("pwb-outcome-box");

  var waNumber = document.body.dataset.waNumber || "916202031810";
  var studioEmail = document.body.dataset.studioEmail || "Photowalebhaiya01@gmail.com";

  var state = {
    currentStep: 1,
    service_slug: "",
    service_title: "",
    idempotency_key: "pwb_" + Date.now() + "_" + Math.random().toString(36).slice(2, 10)
  };

  var getTodayIST = function () {
    try {
      return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
      }).format(new Date());
    } catch (e) {
      return new Date().toISOString().slice(0, 10);
    }
  };

  var dateInput = document.getElementById("booking-date");
  if (dateInput) dateInput.min = getTodayIST();

  var apiBase = (document.body.dataset.bookingApi || "").trim().replace(/\/$/, "");
  var detectApiBase = function () {
    if (apiBase) return Promise.resolve(apiBase);
    var host = window.location.hostname;
    var candidates = [];
    if (host === "127.0.0.1" || host === "localhost") {
      candidates.push("http://127.0.0.1:8787");
    }
    candidates.push("");

    var tryNext = function (idx) {
      if (idx >= candidates.length) return Promise.resolve(null);
      var base = candidates[idx];
      var ctrl = "AbortController" in window ? new AbortController() : null;
      var timer = window.setTimeout(function () { if (ctrl) ctrl.abort(); }, 1500);
      return fetch(base + "/api/health", { signal: ctrl ? ctrl.signal : undefined })
        .then(function (r) {
          window.clearTimeout(timer);
          return r.ok ? base : tryNext(idx + 1);
        })
        .catch(function () {
          window.clearTimeout(timer);
          return tryNext(idx + 1);
        });
    };
    return tryNext(0);
  };

  var escapeHtml = function (str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\"/g, "&quot;");
  };

  var syncSummary = function () {
    document.getElementById("sum-service").textContent = state.service_title || "Not selected yet";
    document.getElementById("sum-coverage").textContent = document.getElementById("pref-coverage").value;
    document.getElementById("sum-setting").textContent = document.getElementById("pref-setting").value;
    document.getElementById("sum-date").textContent = (dateInput && dateInput.value) || "Pending Step 03";
    document.getElementById("sum-time").textContent = document.getElementById("booking-time").value || "Pending Step 03";
    document.getElementById("sum-name").textContent = document.getElementById("cust-name").value.trim() || "Pending Step 04";
  };

  var syncConditionals = function () {
    var s = state.service_slug;
    document.getElementById("pref-service-label").textContent = state.service_title || "your shoot";
    document.getElementById("conditional-wedding-days").hidden = (s !== "wedding-photography-cinematography");
    document.getElementById("conditional-vehicle-model").hidden = (s !== "car-bike-delivery-shoot");
    document.getElementById("conditional-varanasi-route").hidden = !(s === "tourist-travel-photography" || s === "personal-couple-photoshoot");
  };

  var goToStep = function (stepNum) {
    state.currentStep = stepNum;
    stepPanes.forEach(function (pane) {
      var match = Number(pane.getAttribute("data-step-pane")) === stepNum;
      pane.hidden = !match;
      if (match && typeof window.gsap !== "undefined" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        window.gsap.fromTo(pane, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.35, ease: "power2.out" });
      }
    });
    stepIndicators.forEach(function (ind) {
      var n = Number(ind.getAttribute("data-step-indicator"));
      ind.classList.toggle("is-active", n === stepNum);
      ind.classList.toggle("is-done", n < stepNum);
    });
    if (stepNum === 5) buildReviewLedger();
    syncSummary();
    app.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  var selectServiceCard = function (slug) {
    serviceCards.forEach(function (btn) {
      var match = btn.getAttribute("data-slug") === slug;
      btn.classList.toggle("is-selected", match);
      btn.setAttribute("aria-checked", String(match));
      if (match) {
        state.service_slug = slug;
        state.service_title = btn.getAttribute("data-title");
      }
    });
    var err = document.getElementById("err-service");
    if (err) err.hidden = true;
    syncConditionals();
    syncSummary();
  };

  serviceCards.forEach(function (card) {
    card.addEventListener("click", function () {
      selectServiceCard(card.getAttribute("data-slug"));
    });
  });

  try {
    var params = new URLSearchParams(window.location.search);
    var qSvc = params.get("service");
    var qSub = params.get("sub");
    if (qSvc) selectServiceCard(qSvc);
    if (qSub) {
      var subField = document.getElementById("pref-subservice");
      if (subField) subField.value = qSub;
    }
  } catch (e) {}

  var setErr = function (id, show, customText) {
    var el = document.getElementById(id);
    if (!el) return;
    if (customText) el.textContent = customText;
    el.hidden = !show;
  };

  var validateStep = function (stepNum) {
    if (stepNum === 1) {
      if (!state.service_slug) {
        setErr("err-service", true);
        return false;
      }
      setErr("err-service", false);
      return true;
    }

    if (stepNum === 3) {
      var dVal = (dateInput.value || "").trim();
      var tVal = (document.getElementById("booking-time").value || "").trim();
      var today = getTodayIST();
      var okDate = /^\d{4}-\d{2}-\d{2}$/.test(dVal) && dVal >= today;
      var okTime = Boolean(tVal);
      setErr("err-date", !okDate, "Please choose today (" + today + ") or a future date.");
      setErr("err-time", !okTime);
      return okDate && okTime;
    }

    if (stepNum === 4) {
      var nameVal = document.getElementById("cust-name").value.trim();
      var phoneDigits = document.getElementById("cust-phone").value.replace(/\D/g, "");
      var emailVal = document.getElementById("cust-email").value.trim();
      var cityVal = document.getElementById("cust-city").value.trim();

      var okName = nameVal.length >= 2;
      var okPhone = phoneDigits.length >= 10;
      var okEmail = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(emailVal);
      var okCity = cityVal.length >= 2;

      setErr("err-name", !okName);
      setErr("err-phone", !okPhone);
      setErr("err-email", !okEmail);
      setErr("err-city", !okCity);
      return okName && okPhone && okEmail && okCity;
    }

    return true;
  };

  app.addEventListener("click", function (e) {
    var nextBtn = e.target.closest("[data-step-next]");
    if (nextBtn) {
      var target = Number(nextBtn.getAttribute("data-step-next"));
      if (validateStep(state.currentStep)) goToStep(target);
      return;
    }
    var prevBtn = e.target.closest("[data-step-prev]");
    if (prevBtn) goToStep(Number(prevBtn.getAttribute("data-step-prev")));
  });

  ["pref-coverage", "pref-setting", "booking-date", "booking-time", "cust-name"].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) {
      el.addEventListener("change", syncSummary);
      el.addEventListener("input", syncSummary);
    }
  });

  var collectPayload = function () {
    return {
      idempotency_key: state.idempotency_key,
      company_website: document.getElementById("company_website").value,
      service_slug: state.service_slug,
      service_title: state.service_title,
      preferences: {
        sub_service: document.getElementById("pref-subservice").value.trim(),
        coverage_style: document.getElementById("pref-coverage").value,
        environment: document.getElementById("pref-setting").value,
        participants: document.getElementById("pref-participants").value,
        ceremony_span: document.getElementById("pref-wedding-days").value.trim(),
        vehicle_dealership: document.getElementById("pref-vehicle-model").value.trim(),
        varanasi_route: document.getElementById("pref-varanasi-route").value.trim(),
        style_notes: document.getElementById("pref-style-note").value.trim()
      },
      preferred_date: document.getElementById("booking-date").value,
      preferred_time: document.getElementById("booking-time").value,
      flexible_dates: document.getElementById("booking-flexible").checked,
      full_name: document.getElementById("cust-name").value.trim(),
      phone: document.getElementById("cust-phone").value.trim(),
      whatsapp_number: document.getElementById("cust-wa").value.trim(),
      email: document.getElementById("cust-email").value.trim(),
      city: document.getElementById("cust-city").value.trim(),
      preferred_contact: document.getElementById("cust-contact-pref").value,
      message: document.getElementById("cust-message").value.trim()
    };
  };

  var buildReviewLedger = function () {
    var d = collectPayload();
    var rows = [
      ["Service", d.service_title + (d.preferences.sub_service ? " — " + d.preferences.sub_service : "")],
      ["Deliverables", d.preferences.coverage_style],
      ["Environment", d.preferences.environment + " · " + d.preferences.participants],
      ["Preferred Date", d.preferred_date + (d.flexible_dates ? " (Flexible +/- 2 days)" : "")],
      ["Time Window", d.preferred_time],
      ["Client Name", d.full_name],
      ["Phone / Email", d.phone + " · " + d.email],
      ["Venue / City", d.city],
      ["Reply Method", d.preferred_contact]
    ];
    if (d.message) rows.push(["Notes", d.message]);

    document.getElementById("pwb-review-ledger").innerHTML = rows.map(function (r) {
      return "<div class=\"review-row\"><dt>" + escapeHtml(r[0]) + "</dt><dd>" + escapeHtml(r[1]) + "</dd></div>";
    }).join("");
  };

  var buildWhatsAppLink = function (d, refCode) {
    var lines = [
      "Namaste Vishal ji! Submitting a PHOTO WALE BHAIYA photoshoot request:",
      refCode ? ("Reference ID: " + refCode) : "",
      "Service: " + d.service_title + (d.preferences.sub_service ? " (" + d.preferences.sub_service + ")" : ""),
      "Preferred Date: " + d.preferred_date + " · " + d.preferred_time,
      "Name: " + d.full_name + " (" + d.city + ")",
      "Phone: " + d.phone
    ].filter(Boolean).join("\n");
    return "https://wa.me/" + waNumber + "?text=" + encodeURIComponent(lines);
  };

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    submitError.hidden = true;
    globalAlert.hidden = true;

    if (!validateStep(1) || !validateStep(3) || !validateStep(4)) {
      submitError.textContent = "Please complete all required fields cleanly before submitting.";
      submitError.hidden = false;
      return;
    }

    var payload = collectPayload();
    submitBtn.disabled = true;
    submitBtn.textContent = "Recording Request...";

    detectApiBase().then(function (resolvedBase) {
      if (resolvedBase === null) {
        var waUrl = buildWhatsAppLink(payload, "");
        var mailSubject = encodeURIComponent("Photoshoot Request: " + payload.service_title + " — " + payload.preferred_date);
        var mailBody = encodeURIComponent(
          "Service: " + payload.service_title + "\nPreferred Date: " + payload.preferred_date + " (" + payload.preferred_time + ")\nName: " + payload.full_name + "\nPhone: " + payload.phone + "\nCity: " + payload.city + "\nNotes: " + payload.message
        );
        outcomeBox.innerHTML =
          "<div><span class=\"eyebrow\">Manual Studio Dispatch Required</span></div>" +
          "<h2 class=\"section-heading\" style=\"margin-bottom:0.6rem;\">Booking API Server Not Running</h2>" +
          "<div class=\"form-alert form-alert--error\">Notice: No booking backend API responded from this preview, so your inquiry was <strong>not stored in a remote database</strong>. Send your prefilled brief straight to Vishal Kumar below.</div>" +
          "<div class=\"btn-group\" style=\"margin-top:1.25rem;\">" +
          "<a class=\"btn btn--primary\" target=\"_blank\" rel=\"noopener noreferrer\" href=\"" + waUrl + "\">Send Prefilled Brief on WhatsApp &rarr;</a>" +
          "<a class=\"btn btn--outline\" href=\"mailto:" + studioEmail + "?subject=" + mailSubject + "&body=" + mailBody + "\">Open in Email Client</a>" +
          "</div>";
        goToStep(6);
        submitBtn.disabled = false;
        submitBtn.textContent = "Submit Booking Request →";
        return;
      }

      fetch(resolvedBase + "/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      })
        .then(function (res) {
          return res.json().then(function (body) { return { ok: res.ok, body: body }; });
        })
        .then(function (result) {
          submitBtn.disabled = false;
          submitBtn.textContent = "Submit Booking Request →";

          if (!result.ok || !result.body.ok) {
            submitError.textContent = result.body.error || "Validation error. Please inspect your fields.";
            submitError.hidden = false;
            return;
          }

          var inq = result.body.inquiry;
          var token = result.body.lookup_token;
          var waHref = result.body.whatsapp_url || buildWhatsAppLink(payload, inq.ref_code);
          var emailNotice = result.body.email_sent
            ? "Notification & acknowledgment dispatched to " + escapeHtml(inq.email) + "."
            : escapeHtml(result.body.email_note || "Email notifications unconfigured; save your Reference ID below.");

          outcomeBox.innerHTML =
            "<div><span class=\"eyebrow\">Step 06 · Inquiry Recorded</span></div>" +
            "<div class=\"ref-badge\" data-confirmed-ref>" + escapeHtml(inq.ref_code) + "</div>" +
            "<h2 class=\"section-heading\" style=\"margin-bottom:0.5rem;\">Photoshoot Request Received</h2>" +
            "<p style=\"font-size:var(--text-sm); color:var(--ink-secondary); margin-bottom:1rem;\">" +
            "Your inquiry status is <strong>" + escapeHtml(inq.status) + "</strong>. Vishal Kumar &amp; Vinay Maurya review every submission personally before confirming dates." +
            "</p>" +
            "<div class=\"form-alert form-alert--ok\" style=\"margin-bottom:1rem;\"><strong>Lookup Token:</strong> <code>" + escapeHtml(token) + "</code><br><small>" + emailNotice + "</small></div>" +
            "<dl class=\"review-grid\">" +
            "<div class=\"review-row\"><dt>Service</dt><dd>" + escapeHtml(inq.service_title) + "</dd></div>" +
            "<div class=\"review-row\"><dt>Requested Date</dt><dd>" + escapeHtml(inq.preferred_date + " · " + inq.preferred_time) + "</dd></div>" +
            "<div class=\"review-row\"><dt>Client</dt><dd>" + escapeHtml(inq.full_name + " (" + inq.city + ")") + "</dd></div>" +
            "</dl>" +
            "<div class=\"btn-group\">" +
            "<a class=\"btn btn--primary\" target=\"_blank\" rel=\"noopener noreferrer\" href=\"" + escapeHtml(waHref) + "\">Fast-Track via WhatsApp &rarr;</a>" +
            "<a class=\"btn btn--outline\" href=\"/portfolio/\">Explore Portfolio</a>" +
            "</div>";

          var refField = document.getElementById("lookup-ref");
          var tokField = document.getElementById("lookup-token");
          if (refField && tokField) {
            refField.value = inq.ref_code;
            tokField.value = token;
          }
          goToStep(6);
        })
        .catch(function () {
          submitBtn.disabled = false;
          submitBtn.textContent = "Submit Booking Request →";
          submitError.textContent = "Network error communicating with booking backend. Please retry or use WhatsApp.";
          submitError.hidden = false;
        });
    });
  });

  var lookupForm = document.getElementById("pwb-status-lookup");
  var lookupResult = document.getElementById("pwb-lookup-result");
  if (lookupForm && lookupResult) {
    lookupForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var refVal = document.getElementById("lookup-ref").value.trim().toUpperCase();
      var tokVal = document.getElementById("lookup-token").value.trim();
      lookupResult.hidden = false;
      lookupResult.innerHTML = "<p style=\"font-size:var(--text-xs);\">Checking inquiry status...</p>";

      detectApiBase().then(function (resolvedBase) {
        if (resolvedBase === null) {
          lookupResult.innerHTML = "<div class=\"form-alert form-alert--error\">Booking server is offline. Contact +91 6202031810 on WhatsApp with your reference code.</div>";
          return;
        }
        fetch(resolvedBase + "/api/inquiries/status?ref=" + encodeURIComponent(refVal) + "&token=" + encodeURIComponent(tokVal))
          .then(function (r) { return r.json().then(function (b) { return { ok: r.ok, b: b }; }); })
          .then(function (res) {
            if (!res.ok || !res.b.ok) {
              lookupResult.innerHTML = "<div class=\"form-alert form-alert--error\">" + escapeHtml(res.b.error || "Inquiry not found.") + "</div>";
              return;
            }
            var inq = res.b.inquiry;
            lookupResult.innerHTML =
              "<div class=\"form-alert form-alert--ok\">" +
              "<strong>" + escapeHtml(inq.ref_code) + "</strong> · Status: <strong>" + escapeHtml(inq.status) + "</strong><br>" +
              "<span>" + escapeHtml(inq.service_title) + " on " + escapeHtml(inq.preferred_date) + " (" + escapeHtml(inq.preferred_time) + ") — " + escapeHtml(inq.city) + "</span>" +
              "</div>";
          })
          .catch(function () {
            lookupResult.innerHTML = "<div class=\"form-alert form-alert--error\">Could not reach server to inspect reference.</div>";
          });
      });
    });
  }

  syncSummary();
})();
