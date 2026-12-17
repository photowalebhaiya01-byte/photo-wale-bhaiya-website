// =============================================================================
// PHOTO WALE BHAIYA — Protected Studio Admin Portal (/admin/)
// =============================================================================
(function () {
  "use strict";

  var app = document.querySelector("[data-admin-app]");
  if (!app) return;

  var loginBox = document.getElementById("pwb-admin-login-box");
  var loginForm = document.getElementById("pwb-admin-login-form");
  var loginErr = document.getElementById("pwb-admin-login-error");
  var dashboard = document.getElementById("pwb-admin-dashboard");
  var apiInput = document.getElementById("admin-api-override");
  var tableBody = document.getElementById("admin-table-body");
  var statsBar = document.getElementById("admin-stats-bar");
  var actionAlert = document.getElementById("admin-action-alert");
  var searchInput = document.getElementById("admin-search-input");

  var STATUSES = ["New", "Contacted", "Awaiting Confirmation", "Confirmed", "Completed", "Cancelled"];
  var activeStatus = "";

  var getApiBase = function () {
    var manual = apiInput ? apiInput.value.trim().replace(/\/$/, "") : "";
    if (manual) return manual;
    try {
      var saved = sessionStorage.getItem("pwb_admin_api");
      if (saved) return saved;
    } catch (e) {}
    var cfg = (document.body.dataset.bookingApi || "").trim().replace(/\/$/, "");
    if (cfg) return cfg;
    if (window.location.hostname === "127.0.0.1" || window.location.hostname === "localhost") {
      return "http://127.0.0.1:8787";
    }
    return "";
  };

  var getToken = function () {
    try { return sessionStorage.getItem("pwb_admin_token") || ""; } catch (e) { return ""; }
  };

  var setToken = function (tok, apiBase) {
    try {
      if (tok) {
        sessionStorage.setItem("pwb_admin_token", tok);
        if (apiBase) sessionStorage.setItem("pwb_admin_api", apiBase);
      } else {
        sessionStorage.removeItem("pwb_admin_token");
      }
    } catch (e) {}
  };

  var escapeHtml = function (s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\"/g, "&quot;");
  };

  var statusClass = function (status) {
    var map = {
      "New": "new",
      "Contacted": "contacted",
      "Awaiting Confirmation": "awaiting",
      "Confirmed": "confirmed",
      "Completed": "completed",
      "Cancelled": "cancelled"
    };
    return "status-tag status-tag--" + (map[status] || "new");
  };

  var showAlert = function (msg, isErr) {
    actionAlert.textContent = msg;
    actionAlert.className = "form-alert " + (isErr ? "form-alert--error" : "form-alert--ok");
    actionAlert.hidden = false;
  };

  var renderStats = function (counts) {
    statsBar.innerHTML = STATUSES.map(function (st) {
      return "<div class=\"admin-stat\"><span>" + escapeHtml(st) + "</span><strong>" + (counts[st] || 0) + "</strong></div>";
    }).join("");
  };

  var fetchQueue = function () {
    var base = getApiBase();
    var token = getToken();
    if (!token) {
      loginBox.hidden = false;
      dashboard.hidden = true;
      return;
    }

    var url = base + "/api/admin/inquiries?limit=150";
    if (activeStatus) url += "&status=" + encodeURIComponent(activeStatus);
    if (searchInput && searchInput.value.trim()) url += "&q=" + encodeURIComponent(searchInput.value.trim());

    fetch(url, { headers: { "Authorization": "Bearer " + token } })
      .then(function (r) {
        if (r.status === 401 || r.status === 403) {
          setToken("");
          loginBox.hidden = false;
          dashboard.hidden = true;
          loginErr.textContent = "Session expired or unauthorized. Please sign in again.";
          loginErr.hidden = false;
          return null;
        }
        return r.json();
      })
      .then(function (data) {
        if (!data) return;
        loginBox.hidden = true;
        dashboard.hidden = false;
        renderStats(data.counts || {});

        if (!data.inquiries || !data.inquiries.length) {
          tableBody.innerHTML = "<tr><td colspan=\"6\" style=\"padding:1.5rem; text-align:center;\">No matching inquiries found.</td></tr>";
          return;
        }

        tableBody.innerHTML = data.inquiries.map(function (inq) {
          var prefs = inq.preferences || {};
          var prefStr = [prefs.sub_service, prefs.coverage_style, prefs.environment, prefs.participants].filter(Boolean).join(" · ");
          var opts = STATUSES.map(function (st) {
            return "<option value=\"" + escapeHtml(st) + "\"" + (st === inq.status ? " selected" : "") + ">" + escapeHtml(st) + "</option>";
          }).join("");

          return (
            "<tr data-ref=\"" + escapeHtml(inq.ref_code) + "\">" +
            "<td><strong>" + escapeHtml(inq.ref_code) + "</strong><br><span class=\"" + statusClass(inq.status) + "\">" + escapeHtml(inq.status) + "</span><br><small style=\"color:var(--ink-muted);\">" + escapeHtml(inq.created_at) + "</small></td>" +
            "<td><strong>" + escapeHtml(inq.full_name) + "</strong><br>" + escapeHtml(inq.phone) + "<br><small>" + escapeHtml(inq.email) + "</small><br><small>City: " + escapeHtml(inq.city) + " · Via " + escapeHtml(inq.preferred_contact) + "</small></td>" +
            "<td><strong>" + escapeHtml(inq.service_title) + "</strong><br><small>" + escapeHtml(prefStr) + "</small>" + (inq.message ? "<br><small style=\"color:var(--ink-secondary);\">Note: " + escapeHtml(inq.message) + "</small>" : "") + "</td>" +
            "<td><strong>" + escapeHtml(inq.preferred_date) + "</strong><br><small>" + escapeHtml(inq.preferred_time) + "</small>" + (inq.flexible_dates ? "<br><small>(Flexible)</small>" : "") + "</td>" +
            "<td><select class=\"form-select\" data-row-status style=\"margin-bottom:0.45rem; padding:0.4rem;\">" + opts + "</select><textarea class=\"form-textarea\" data-row-notes style=\"min-height:56px; padding:0.45rem; font-size:0.75rem;\" placeholder=\"Internal studio notes...\">" + escapeHtml(inq.internal_notes || "") + "</textarea></td>" +
            "<td><button type=\"button\" class=\"btn btn--obsidian btn--sm\" data-save-row>Save</button></td>" +
            "</tr>"
          );
        }).join("");
      })
      .catch(function () {
        showAlert("Failed to connect to booking backend API at " + base, true);
      });
  };

  loginForm.addEventListener("submit", function (e) {
    e.preventDefault();
    loginErr.hidden = true;
    var base = getApiBase();
    var pwd = document.getElementById("admin-password").value;

    fetch(base + "/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: pwd })
    })
      .then(function (r) { return r.json().then(function (b) { return { ok: r.ok, b: b }; }); })
      .then(function (res) {
        if (!res.ok || !res.b.ok) {
          loginErr.textContent = res.b.error || "Sign in rejected by studio backend.";
          loginErr.hidden = false;
          return;
        }
        setToken(res.b.token, base);
        document.getElementById("admin-password").value = "";
        fetchQueue();
      })
      .catch(function () {
        loginErr.textContent = "Cannot connect to booking backend at " + (base || window.location.origin) + ". Run `python backend/server.py` locally.";
        loginErr.hidden = false;
      });
  });

  tableBody.addEventListener("click", function (e) {
    var saveBtn = e.target.closest("[data-save-row]");
    if (!saveBtn) return;
    var row = saveBtn.closest("tr");
    var ref = row.getAttribute("data-ref");
    var newStatus = row.querySelector("[data-row-status]").value;
    var newNotes = row.querySelector("[data-row-notes]").value;
    saveBtn.disabled = true;
    saveBtn.textContent = "Saving...";

    fetch(getApiBase() + "/api/admin/inquiries/" + encodeURIComponent(ref), {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + getToken()
      },
      body: JSON.stringify({ status: newStatus, internal_notes: newNotes })
    })
      .then(function (r) { return r.json().then(function (b) { return { ok: r.ok, b: b }; }); })
      .then(function (res) {
        saveBtn.disabled = false;
        saveBtn.textContent = "Save";
        if (!res.ok || !res.b.ok) {
          showAlert(res.b.error || "Failed to update inquiry.", true);
          return;
        }
        showAlert("Updated " + ref + " -> " + newStatus, false);
        fetchQueue();
      })
      .catch(function () {
        saveBtn.disabled = false;
        saveBtn.textContent = "Save";
        showAlert("Network error saving row.", true);
      });
  });

  var filterChips = document.querySelectorAll("[data-status-filter]");
  filterChips.forEach(function (btn) {
    btn.addEventListener("click", function () {
      activeStatus = btn.getAttribute("data-status-filter");
      filterChips.forEach(function (c) { c.classList.toggle("is-active", c === btn); });
      fetchQueue();
    });
  });

  if (searchInput) {
    var t = null;
    searchInput.addEventListener("input", function () {
      window.clearTimeout(t);
      t = window.setTimeout(fetchQueue, 260);
    });
  }

  document.getElementById("admin-refresh-btn").addEventListener("click", fetchQueue);
  document.getElementById("admin-logout-btn").addEventListener("click", function () {
    setToken("");
    loginBox.hidden = false;
    dashboard.hidden = true;
  });

  if (getToken()) fetchQueue();
})();
