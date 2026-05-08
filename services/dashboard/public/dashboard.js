const STORAGE_KEY = "oscp_dashboard_userId";

function $(id) {
  return document.getElementById(id);
}

function getUserId() {
  return $("userId").value.trim();
}

function setStatus(elId, msg, kind) {
  const el = $(elId);
  el.textContent = msg;
  el.className = "status " + (kind || "");
}

/** @param {string} tab */
function showTab(tab) {
  document.querySelectorAll(".tab").forEach((b) => {
    b.classList.toggle("active", b.dataset.tab === tab);
  });
  document.querySelectorAll(".panel").forEach((p) => {
    p.classList.toggle("active", p.id === "panel-" + tab);
  });
}

document.querySelectorAll(".tab").forEach((btn) => {
  btn.addEventListener("click", () => showTab(btn.dataset.tab));
});

$("saveUser").addEventListener("click", () => {
  const id = getUserId();
  if (id) localStorage.setItem(STORAGE_KEY, id);
  $("savedHint").textContent = id ? "Saved in this browser." : "";
  loadOpps();
  loadPeople();
  loadDrafts();
});

async function loadOpps() {
  const uid = getUserId();
  if (!uid) {
    setStatus("oppsStatus", "Set your userId above (from onboarding response).", "err");
    $("oppsBody").innerHTML = "";
    return;
  }
  const ex = $("excludeDemo").checked ? "true" : "false";
  const he = $("hideErrors").checked ? "true" : "false";
  const url =
    "/api/opportunities?userId=" +
    encodeURIComponent(uid) +
    "&excludeDemo=" +
    ex +
    "&hideErrors=" +
    he +
    "&take=50";
  setStatus("oppsStatus", "Loading…", "");
  try {
    const res = await fetch(url);
    const text = await res.text();
    if (!res.ok) throw new Error(text || res.statusText);
    const rows = JSON.parse(text);
    setStatus("oppsStatus", rows.length + " opportunities (filtered).", "ok");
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
          escapeHtml(trunc(r.url, 56)) +
          "</a></td>" +
          "<td>" +
          escapeHtml(when) +
          '</td><td class="btn-row">' +
          '<button type="button" class="small run-strat" data-id="' +
          escapeAttr(r.id) +
          '">Run strategy</button>' +
          "</td></tr>"
        );
      })
      .join("");
    $("oppsBody").querySelectorAll(".run-strat").forEach((btn) => {
      btn.addEventListener("click", () => runStrategy(btn.dataset.id));
    });
  } catch (e) {
    setStatus("oppsStatus", String(e.message || e), "err");
    $("oppsBody").innerHTML = "";
  }
}

async function runStrategy(opportunityId) {
  const uid = getUserId();
  if (!uid) return;
  setStatus("oppsStatus", "Queueing strategy for " + opportunityId + "…", "");
  try {
    const res = await fetch("/api/opportunities/" + encodeURIComponent(opportunityId) + "/run-strategy", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ userId: uid }),
    });
    const text = await res.text();
    if (!res.ok) throw new Error(text || res.statusText);
    setStatus("oppsStatus", "Queued: " + text, "ok");
  } catch (e) {
    setStatus("oppsStatus", String(e.message || e), "err");
  }
}

async function loadPeople() {
  const uid = getUserId();
  if (!uid) {
    setStatus("peopleStatus", "Set userId first.", "err");
    $("peopleBody").innerHTML = "";
    return;
  }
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
    setStatus(
      "peopleStatus",
      "Could not load connections (is `pnpm dev:connections` running?). " + (e.message || e),
      "err",
    );
    $("peopleBody").innerHTML = "";
  }
}

async function loadDrafts() {
  const uid = getUserId();
  if (!uid) {
    setStatus("draftsStatus", "Set userId first.", "err");
    $("draftsList").innerHTML = "";
    return;
  }
  setStatus("draftsStatus", "Loading…", "");
  try {
    const res = await fetch("/api/drafts/" + encodeURIComponent(uid));
    const text = await res.text();
    if (!res.ok) throw new Error(text || res.statusText);
    const data = JSON.parse(text);
    const drafts = data.drafts || [];
    setStatus("draftsStatus", drafts.length + " draft(s).", "ok");
    if (!drafts.length) {
      $("draftsList").innerHTML = "<p class=hint>No drafts yet — run strategy on an opportunity first.</p>";
      return;
    }
    $("draftsList").innerHTML = drafts
      .map((d) => {
        const vars = (d.variants || [])
          .map(
            (v) =>
              "<div><strong>" +
              escapeHtml(v.style) +
              "</strong><pre>" +
              escapeHtml(trunc(v.content, 1200)) +
              "</pre></div>",
          )
          .join("");
        return (
          '<div class="card"><div class="meta">planId <code>' +
          escapeHtml(d.planId) +
          "</code> · status " +
          escapeHtml(d.status) +
          " · " +
          new Date(d.createdAt).toLocaleString() +
          "</div>" +
          vars +
          "</div>"
        );
      })
      .join("");
  } catch (e) {
    setStatus("draftsStatus", String(e.message || e), "err");
    $("draftsList").innerHTML = "";
  }
}

function escapeHtml(s) {
  if (!s) return "";
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function escapeAttr(s) {
  return escapeHtml(s).replace(/'/g, "&#39;");
}

function trunc(s, n) {
  if (!s) return "";
  const t = String(s);
  return t.length <= n ? t : t.slice(0, n) + "…";
}

$("reloadOpps").addEventListener("click", loadOpps);
$("reloadPeople").addEventListener("click", loadPeople);
$("reloadDrafts").addEventListener("click", loadDrafts);
$("excludeDemo").addEventListener("change", loadOpps);
$("hideErrors").addEventListener("change", loadOpps);

const params = new URLSearchParams(window.location.search);
const qUid = params.get("userId");
if (qUid) {
  $("userId").value = qUid;
  localStorage.setItem(STORAGE_KEY, qUid);
  $("savedHint").textContent = "Loaded userId from link.";
} else {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    $("userId").value = saved;
    $("savedHint").textContent = "Loaded saved userId.";
  }
}
loadOpps();
