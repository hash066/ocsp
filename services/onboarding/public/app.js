const STORAGE_KEY = "oscp_workspace_userId";

function $(id) {
  return document.getElementById(id);
}

function escapeHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function escapeAttr(s) {
  return escapeHtml(s).replace(/`/g, "&#096;");
}

function fmtTs(iso) {
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return String(iso || "—");
  }
}

function setStatus(id, msg, kind) {
  const el = $(id);
  if (!el) return;
  el.textContent = msg;
  el.className = "status " + (kind || "");
}

function getUserId() {
  const u = new URL(window.location.href);
  return (u.searchParams.get("userId") || localStorage.getItem(STORAGE_KEY) || "").trim();
}

function setUserId(userId) {
  const id = (userId || "").trim();
  if (!id) return;
  localStorage.setItem(STORAGE_KEY, id);
  $("userIdLabel").textContent = id;
  // keep URL in sync
  const u = new URL(window.location.href);
  u.searchParams.set("userId", id);
  window.history.replaceState({}, "", u.toString());
}

function logout() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {}
  // Drop userId from URL and go back to onboarding.
  try {
    const u = new URL(window.location.href);
    u.searchParams.delete("userId");
    u.searchParams.delete("connected");
    u.searchParams.delete("ok");
    u.searchParams.delete("error");
    window.location.assign(u.pathname || "/");
  } catch {
    window.location.assign("/");
  }
}

function toggleTheme() {
  const b = document.body;
  if (b.getAttribute("data-theme") === "light") b.removeAttribute("data-theme");
  else b.setAttribute("data-theme", "light");
}

function bootClock() {
  function pad(n) {
    return String(n).padStart(2, "0");
  }
  setInterval(() => {
    const d = new Date();
    let h = d.getHours();
    const am = h < 12;
    const hh = h % 12 || 12;
    $("ampm").textContent = am ? "AM" : "PM";
    $("hh").textContent = pad(hh);
    $("mm").textContent = pad(d.getMinutes());
  }, 500);
}

function bootCalendar() {
  const now = new Date();
  let month = now.getMonth();
  let year = now.getFullYear();

  const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  function render() {
    const first = new Date(year, month, 1);
    const last = new Date(year, month + 1, 0);
    const title = first.toLocaleString(undefined, { month: "long", year: "numeric" });
    $("calTitle").textContent = title;

    const grid = $("calGrid");
    grid.innerHTML = "";
    for (const dn of dayNames) {
      const el = document.createElement("div");
      el.className = "cal-day-name";
      el.textContent = dn;
      grid.appendChild(el);
    }

    // make Monday=0
    const jsDow = first.getDay(); // 0 Sunday
    const offset = (jsDow + 6) % 7;
    const prevLast = new Date(year, month, 0).getDate();

    const cells = [];
    for (let i = 0; i < offset; i++) {
      cells.push({ d: prevLast - (offset - 1 - i), faded: true });
    }
    for (let d = 1; d <= last.getDate(); d++) {
      cells.push({ d, faded: false, active: d === now.getDate() && month === now.getMonth() && year === now.getFullYear() });
    }
    while (cells.length < 42) {
      cells.push({ d: cells.length - (offset + last.getDate()) + 1, faded: true });
    }

    for (const c of cells) {
      const el = document.createElement("div");
      el.className = "cal-day" + (c.faded ? " faded" : "") + (c.active ? " active" : "");
      el.textContent = String(c.d);
      grid.appendChild(el);
    }
  }

  $("calPrev").addEventListener("click", () => {
    month -= 1;
    if (month < 0) {
      month = 11;
      year -= 1;
    }
    render();
  });
  $("calNext").addEventListener("click", () => {
    month += 1;
    if (month > 11) {
      month = 0;
      year += 1;
    }
    render();
  });

  render();
}

// Tour steps mimic your demo file but point at our real blocks.
const tourSteps = [
  { id: "subagents-block", text: "These services are live in the background (pipeline → strategy → drafts).", pos: "right" },
  { id: "leads-block", text: "These are opportunities found from your intent. Click Run strategy to generate drafts.", pos: "right" },
  { id: "connections-block", text: "These are your imported LinkedIn connections (ZIP → graph).", pos: "right" },
  { id: "drafts-block", text: "Approve & send drafts via Gmail once connected.", pos: "left" },
  { id: "console-block", text: "This is a lightweight console (UI-only). We can wire real commands later.", pos: "left" },
];
let currentTourStep = 0;

function startTour() {
  $("tour-backdrop").style.display = "block";
  showTourStep();
}

function showTourStep() {
  if (currentTourStep > 0) {
    const prev = $(tourSteps[currentTourStep - 1].id);
    prev?.classList.remove("tour-highlight");
  }

  if (currentTourStep >= tourSteps.length) {
    $("tour-backdrop").style.display = "none";
    $("tour-popover").style.display = "none";
    return;
  }

  const step = tourSteps[currentTourStep];
  const el = $(step.id);
  el.classList.add("tour-highlight");
  el.scrollIntoView({ behavior: "smooth", block: "center" });

  const popover = $("tour-popover");
  popover.querySelector(".tour-text").textContent = step.text;
  popover.style.display = "block";

  const rect = el.getBoundingClientRect();
  const top = rect.top + window.scrollY + 20;
  const left = step.pos === "right" ? rect.right + 20 : rect.left - 270;
  popover.style.top = top + "px";
  popover.style.left = left + "px";
}

function nextTourStep() {
  currentTourStep += 1;
  showTourStep();
}

async function onboardSubmit(e) {
  e.preventDefault();
  $("obStatus").textContent = "Submitting…";
  const fd = new FormData($("onboardForm"));
  const res = await fetch("/onboard", { method: "POST", body: fd });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    $("obStatus").textContent = json.error || json.message || "Onboarding failed.";
    return;
  }

  setUserId(json.userId);
  // Integrations
  if (json.connectUrls) {
    $("gmailConnect").href = json.connectUrls.gmail || "#";
    $("githubConnect").href = json.connectUrls.github || "#";
  }
  $("integrationsStatus").textContent =
    "Next: connect Gmail + GitHub, then use Run strategy to generate drafts.";

  // Transition to dashboard
  $("onboarding").style.display = "none";
  $("dashboard").style.display = "block";
  setTimeout(() => {
    $("dashboard").style.opacity = "1";
    setTimeout(startTour, 600);
  }, 30);

  await refreshAll();
}

async function loadOpps() {
  const uid = getUserId();
  if (!uid) return;
  const ex = $("excludeDemo").checked ? "true" : "false";
  const he = $("hideErrors").checked ? "true" : "false";
  setStatus("oppsStatus", "Loading…", "");
  try {
    const res = await fetch(
      "/api/opportunities?userId=" +
        encodeURIComponent(uid) +
        "&excludeDemo=" +
        ex +
        "&hideErrors=" +
        he +
        "&take=50",
    );
    const text = await res.text();
    if (!res.ok) throw new Error(text || res.statusText);
    const rows = JSON.parse(text);
    setStatus("oppsStatus", rows.length + " opportunity(ies).", "ok");
    $("oppsBody").innerHTML = rows
      .map((r) => {
        const when = r.updatedAt ? new Date(r.updatedAt).toLocaleString() : "—";
        return (
          "<tr>" +
          "<td>" +
          escapeHtml(r.title) +
          "</td>" +
          '<td><a href="' +
          escapeAttr(r.url) +
          '" target="_blank" rel="noopener">' +
          escapeHtml(r.url) +
          "</a></td>" +
          "<td>" +
          escapeHtml(when) +
          '</td><td><button class="btn-outline" type="button" data-run="' +
          escapeAttr(r.id) +
          '">Run strategy</button></td></tr>'
        );
      })
      .join("");
    $("oppsBody").querySelectorAll("[data-run]").forEach((btn) => {
      btn.addEventListener("click", () => runStrategy(btn.getAttribute("data-run")));
    });
  } catch (e) {
    setStatus("oppsStatus", String(e.message || e), "err");
    $("oppsBody").innerHTML = "";
  }
}

async function runStrategy(opportunityId) {
  const uid = getUserId();
  if (!uid) return;
  // UX: optimistic "timeline" + disable button to prevent double-queueing.
  setStatus("oppsStatus", "Queued → generating plan → generating drafts…", "");
  const btn = document.querySelector('[data-run="' + CSS.escape(String(opportunityId)) + '"]');
  if (btn) {
    btn.disabled = true;
    btn.textContent = "Queued…";
  }

  const before = await fetch("/api/drafts/" + encodeURIComponent(uid))
    .then((r) => r.json())
    .catch(() => ({ drafts: [] }));
  const beforeCount = Array.isArray(before?.drafts) ? before.drafts.length : 0;

  const res = await fetch("/api/opportunities/" + encodeURIComponent(opportunityId) + "/run-strategy", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ userId: uid }),
  });
  const text = await res.text();
  if (!res.ok) {
    setStatus("oppsStatus", text || res.statusText, "err");
    if (btn) {
      btn.disabled = false;
      btn.textContent = "Run strategy";
    }
    return;
  }

  setStatus("oppsStatus", "Queued. Waiting for drafts…", "ok");

  // Auto-poll drafts for a short window; stop as soon as we see new drafts.
  const started = Date.now();
  const timeoutMs = 45_000;
  const tickMs = 2500;

  async function poll() {
    try {
      const after = await fetch("/api/drafts/" + encodeURIComponent(uid))
        .then((r) => r.json())
        .catch(() => ({ drafts: [] }));
      const afterCount = Array.isArray(after?.drafts) ? after.drafts.length : 0;
      if (afterCount > beforeCount) {
        await loadDrafts();
        setStatus("oppsStatus", "Drafts ready. Scroll right → Drafts.", "ok");
        if (btn) {
          btn.disabled = false;
          btn.textContent = "Run strategy";
        }
        return;
      }
    } catch {}

    if (Date.now() - started < timeoutMs) {
      setStatus("oppsStatus", "Still working… (auto-refreshing drafts)", "");
      setTimeout(poll, tickMs);
      return;
    }

    setStatus("oppsStatus", "Still processing. Hit Refresh drafts in a bit.", "");
    if (btn) {
      btn.disabled = false;
      btn.textContent = "Run strategy";
    }
  }

  setTimeout(poll, 1200);
}

async function loadPeople() {
  const uid = getUserId();
  if (!uid) return;
  setStatus("peopleStatus", "Loading…", "");
  try {
    const res = await fetch("/api/people?userId=" + encodeURIComponent(uid) + "&take=200");
    const text = await res.text();
    if (!res.ok) throw new Error(text || res.statusText);
    const data = JSON.parse(text);
    const rows = data.people || [];
    setStatus("peopleStatus", rows.length + " people in graph.", "ok");
    $("peopleBody").innerHTML = rows
      .map((p) => {
        const li = p.linkedInUrl
          ? '<a href="' + escapeAttr(p.linkedInUrl) + '" target="_blank" rel="noopener">profile</a>'
          : "—";
        return (
          "<tr><td>" +
          escapeHtml(p.name || "—") +
          "</td><td>" +
          escapeHtml(p.headline || "—") +
          "</td><td>" +
          li +
          "</td></tr>"
        );
      })
      .join("");
  } catch (e) {
    setStatus("peopleStatus", String(e.message || e), "err");
    $("peopleBody").innerHTML = "";
  }
}

async function loadDrafts() {
  const uid = getUserId();
  if (!uid) return;
  setStatus("draftsStatus", "Loading…", "");
  try {
    const [draftRes, attemptsRes] = await Promise.all([
      fetch("/api/drafts/" + encodeURIComponent(uid)),
      fetch("/api/outreach/attempts?userId=" + encodeURIComponent(uid) + "&take=50"),
    ]);
    const text = await draftRes.text();
    const attemptsText = await attemptsRes.text().catch(() => "");
    const attemptsJson = attemptsText ? JSON.parse(attemptsText) : { attempts: [] };
    const attempts = Array.isArray(attemptsJson?.attempts) ? attemptsJson.attempts : [];
    if (!draftRes.ok) throw new Error(text || draftRes.statusText);
    const data = JSON.parse(text);
    const drafts = data.drafts || [];
    setStatus("draftsStatus", drafts.length + " draft(s).", "ok");
    if (!drafts.length) {
      $("draftsList").innerHTML =
        '<div class="card"><div class="muted">No drafts yet. Run strategy on an opportunity.</div></div>';
      return;
    }

    const attemptsByDraft = new Map();
    for (const a of attempts) {
      const did = a?.payload?.draftId;
      if (!did) continue;
      const arr = attemptsByDraft.get(did) || [];
      arr.push(a);
      attemptsByDraft.set(did, arr);
    }

    $("draftsList").innerHTML = drafts
      .map((d) => {
        const variants = Array.isArray(d.variants) ? d.variants : [];
        const emailVars = variants.filter((v) => (v.channel || "email") === "email");
        const dmVars = variants.filter((v) => v.channel === "linkedin_dm");

        function renderVariant(v) {
          const recommended = v.recommended ? "<span class='chip on'>recommended</span>" : "";
          const channelChip =
            v.channel === "linkedin_dm"
              ? "<span class='chip on'>LinkedIn DM</span>"
              : "<span class='chip on'>Email</span>";
          const score = typeof v.confidenceScore === "number" ? v.confidenceScore.toFixed(2) : "—";

          const strat = v.rationale
            ? "<div class='strategy-box'><div class='strong small'>Strategy</div><div class='muted small'>" +
              escapeHtml(v.rationale) +
              "</div></div>"
            : "";

          const subject =
            v.subject && v.channel !== "linkedin_dm"
              ? "<div class='muted small'>Subject: <span class='strong'>" +
                escapeHtml(v.subject) +
                "</span></div>"
              : "";

          return (
            "<div class='card'>" +
            "<div class='chip-row'>" +
            channelChip +
            recommended +
            "<span class='chip'>score " +
            escapeHtml(score) +
            "</span>" +
            "</div>" +
            "<div class='muted small' style='margin-top:8px'>planId <code>" +
            escapeHtml(d.planId) +
            "</code> · " +
            escapeHtml(v.style) +
            "</div>" +
            subject +
            "<pre>" +
            escapeHtml(v.content) +
            "</pre>" +
            strat +
            "<div style='margin-top:10px;display:flex;gap:8px;flex-wrap:wrap'>" +
            (v.channel === "linkedin_dm"
              ? "<button class='btn-outline' type='button' data-copy='" +
                escapeAttr(v.content) +
                "'>Copy DM</button>"
              : "<button class='btn-outline' type='button' data-approve='" +
                escapeAttr(d.id) +
                "' data-variant='" +
                escapeAttr(v.id || "") +
                "' data-style='" +
                escapeAttr(v.style) +
                "'>Approve & Send (Gmail)</button>") +
            "</div>" +
            "</div>"
          );
        }

        const rendered =
          "<div class='card'>" +
          "<div class='strong'>Draft</div>" +
          "<div class='muted small'>Pick the recommended best variant, then approve to send.</div>" +
          "</div>" +
          emailVars
            .sort((a, b) => (b.recommended ? 1 : 0) - (a.recommended ? 1 : 0))
            .map(renderVariant)
            .join("") +
          (dmVars.length
            ? "<div class='card'><div class='strong small'>LinkedIn DM variants</div></div>" +
              dmVars
                .sort((a, b) => (b.recommended ? 1 : 0) - (a.recommended ? 1 : 0))
                .map(renderVariant)
                .join("")
            : "");

        const timeline = (attemptsByDraft.get(d.id) || []).slice(0, 5);
        const timelineHtml = timeline.length
          ? "<div class='timeline'>" +
            timeline
              .map(
                (a) =>
                  "<div class='trow'><span class='state'>" +
                  escapeHtml(a.status || "—") +
                  "</span><span class='ts'>" +
                  escapeHtml(fmtTs(a.updatedAt || a.createdAt)) +
                  "</span></div>" +
                  (a?.payload?.reason || a?.payload?.error
                    ? "<div class='muted small' style='margin-top:6px'>" +
                      escapeHtml(String(a.payload.reason || a.payload.error)) +
                      "</div>"
                    : ""),
              )
              .join("") +
            "</div>"
          : "";

        return rendered + timelineHtml;
      })
      .join("");

    $("draftsList").querySelectorAll("[data-approve]").forEach((btn) => {
      btn.addEventListener("click", () =>
        approveAndSend(
          btn.getAttribute("data-approve"),
          btn.getAttribute("data-style"),
          btn.getAttribute("data-variant"),
        ),
      );
    });
    $("draftsList").querySelectorAll("[data-copy]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(btn.getAttribute("data-copy") || "");
          setStatus("draftsStatus", "Copied DM to clipboard.", "ok");
        } catch {
          setStatus("draftsStatus", "Copy failed (browser permissions).", "err");
        }
      });
    });
  } catch (e) {
    setStatus("draftsStatus", String(e.message || e), "err");
    $("draftsList").innerHTML = "";
  }
}

async function approveAndSend(draftId, style, variantId) {
  const email = ($("recipientEmail")?.value || "").trim();
  if (!email) {
    setStatus("draftsStatus", "Set recipient email first.", "err");
    return;
  }
  setStatus("draftsStatus", "Approving + dispatching…", "");
  const res = await fetch("/api/drafts/approve", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      draftId,
      channel: "gmail",
      recipientId: email,
      recipientEmail: email,
      subject: "YouGet draft (" + (style || "draft") + ")",
      variantId: variantId || undefined,
    }),
  });
  const text = await res.text();
  if (!res.ok) {
    setStatus("draftsStatus", text || res.statusText, "err");
    return;
  }
  setStatus("draftsStatus", "Approved. Tracking will update below.", "ok");
  setTimeout(loadDrafts, 800);
}

async function refreshAll() {
  await Promise.all([loadOpps(), loadPeople(), loadDrafts()]);
}

function hydrateDashboardFromUrl() {
  const uid = getUserId();
  if (!uid) return false;
  setUserId(uid);
  $("onboarding").style.display = "none";
  $("dashboard").style.display = "block";
  setTimeout(() => ($("dashboard").style.opacity = "1"), 30);
  return true;
}

function readOAuthToast() {
  const u = new URL(window.location.href);
  const connected = u.searchParams.get("connected");
  const ok = u.searchParams.get("ok");
  const err = u.searchParams.get("error");
  if (!connected) return;
  const msg =
    ok === "true"
      ? connected + " connected."
      : connected + " connection failed." + (err ? " " + err : "");
  $("integrationsStatus").textContent = msg;
}

// Boot
$("themeBtn").addEventListener("click", toggleTheme);
$("logoutBtn")?.addEventListener("click", logout);
$("tourNext").addEventListener("click", nextTourStep);
$("onboardForm").addEventListener("submit", onboardSubmit);
$("reloadOpps").addEventListener("click", loadOpps);
$("reloadPeople").addEventListener("click", loadPeople);
$("reloadDrafts").addEventListener("click", loadDrafts);
$("refreshAll").addEventListener("click", refreshAll);

bootClock();
bootCalendar();

if (hydrateDashboardFromUrl()) {
  readOAuthToast();
  refreshAll();
}

