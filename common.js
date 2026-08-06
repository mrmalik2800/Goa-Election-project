// ======================================================
// GOVIS - COMMON.JS
// Shared helpers used by every page:
//   - fetchVoters()      -> always the live server dataset
//   - updateVoter(...)   -> save a flag/remark/leaning change
//                           back to the server (so it shows
//                           up in the Excel export too)
//   - addVoterAPI(...)   -> add a brand new voter
//   - toast(...)         -> small pop-up instead of alert()
//   - openVoterListModal(...) -> reusable "list of voters" popup
//     used by the clickable KPI cards
//   - renderAppShell(...) -> builds the sidebar + topbar once,
//     from a single source of truth, so every page stays visually
//     consistent without repeating the nav markup in every .html
// ======================================================

// ----- APP SHELL (sidebar + topbar) --------------------------------

const GOVIS_NAV = [
    { href: "dashboard.html", icon: "fa-chart-line",        label: "Dashboard" },
    { href: "family.html",    icon: "fa-house-user",        label: "Family Search" },
    { href: "booth.html",     icon: "fa-landmark",          label: "Booth Analysis" },
    { href: "village.html",   icon: "fa-map-location-dot",  label: "Village Analysis" },
    { href: "reports.html",   icon: "fa-file-lines",        label: "Reports" },
    { href: "ai.html",        icon: "fa-robot",             label: "AI Prediction" },
    { href: "settings.html",  icon: "fa-gear",              label: "Settings" }
];

function renderAppShell(opts) {
    opts = opts || {};
    const currentFile = location.pathname.split("/").pop() || "dashboard.html";
    const role = localStorage.getItem("role") || "Admin";
    const initial = role.trim().charAt(0).toUpperCase() || "A";

    const navHtml = GOVIS_NAV.map(item => `
        <li>
            <a class="${item.href === currentFile ? "active" : ""}" href="${item.href}">
                <i class="fa ${item.icon}"></i> ${item.label}
            </a>
        </li>
    `).join("");

    const sidebarSlot = document.getElementById("sidebarSlot");
    if (sidebarSlot) {
        sidebarSlot.innerHTML = `
            <div class="sidebar-backdrop" id="sidebarBackdrop" onclick="closeSidebar()"></div>
            <div class="sidebar" id="govisSidebar">
                <button class="sidebar-close" onclick="closeSidebar()">&times;</button>
                <div class="sidebar-brand">
                    <div class="brand-mark">🗳</div>
                    <div>
                        <h2>GOVIS</h2>
                        <span>Goa Voter Intelligence</span>
                    </div>
                </div>
                <ul>${navHtml}</ul>
                <div class="sidebar-foot">
                    <div class="sidebar-user">
                        <div class="avatar">${initial}</div>
                        <div>
                            <div class="who">${role}</div>
                            <div class="role">Signed in</div>
                        </div>
                    </div>
                    <a class="logout-link" onclick="govisLogout()"><i class="fa fa-right-from-bracket"></i> Logout</a>
                </div>
            </div>
        `;
    }

    const headerSlot = document.getElementById("headerSlot");
    if (headerSlot) {
        headerSlot.innerHTML = `
            <button class="menu-toggle" onclick="openSidebar()"><i class="fa fa-bars"></i></button>
            <div>
                <h1>${opts.title || "Dashboard"}</h1>
                ${opts.subtitle ? `<p>${opts.subtitle}</p>` : ""}
            </div>
            <div class="header-right">
                ${opts.headerRight || ""}
                <span class="live-pill"><span class="dot"></span> Live data</span>
                <b id="today"></b>
            </div>
        `;
        const clock = document.getElementById("today");
        if (clock) clock.textContent = new Date().toLocaleString();
    }
}

function openSidebar() {
    document.getElementById("govisSidebar").classList.add("sidebar-open");
    document.getElementById("sidebarBackdrop").classList.add("show");
}
function closeSidebar() {
    const sb = document.getElementById("govisSidebar");
    const bd = document.getElementById("sidebarBackdrop");
    if (sb) sb.classList.remove("sidebar-open");
    if (bd) bd.classList.remove("show");
}

function govisLogout() {
    localStorage.removeItem("login");
    localStorage.removeItem("role");
    location.href = "login.html";
}


// ----- DATA ACCESS -----------------------------------------------

async function fetchVoters() {
    const res = await fetch("/api/voters");
    if (!res.ok) throw new Error("Could not load voter data");
    return res.json();
}

async function updateVoter(epic, patch) {
    try {
        const res = await fetch("/api/voter/" + encodeURIComponent(epic), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(patch)
        });
        return await res.json();
    } catch (e) {
        toast("Could not reach the server - is server.py running?", "error");
        throw e;
    }
}

async function addVoterAPI(voter) {
    const res = await fetch("/api/voter", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(voter)
    });
    return res.json();
}

// ----- TOAST (small, non-blocking, replaces alert()) --------------

function toast(message, type) {
    type = type || "success";
    let box = document.getElementById("govisToastBox");
    if (!box) {
        box = document.createElement("div");
        box.id = "govisToastBox";
        box.className = "toast-box";
        document.body.appendChild(box);
    }
    const el = document.createElement("div");
    el.className = "toast toast-" + type;
    el.textContent = message;
    box.appendChild(el);
    setTimeout(() => el.classList.add("toast-show"), 10);
    setTimeout(() => {
        el.classList.remove("toast-show");
        setTimeout(() => el.remove(), 300);
    }, 2600);
}

// ----- VOTER LIST MODAL (used by clickable KPI cards) --------------

function ensureModalExists() {
    if (document.getElementById("govisModal")) return;

    const modal = document.createElement("div");
    modal.id = "govisModal";
    modal.className = "modal-overlay";
    modal.innerHTML = `
        <div class="modal-box">
            <div class="modal-header">
                <h3 id="govisModalTitle">Voters</h3>
                <span class="modal-close" onclick="closeVoterListModal()">&times;</span>
            </div>
            <input id="govisModalSearch" class="modal-search" type="text"
                   placeholder="Search by name, house no, EPIC..."
                   oninput="filterVoterListModal()">
            <div class="modal-body" id="govisModalBody"></div>
        </div>
    `;
    document.body.appendChild(modal);
    modal.addEventListener("click", function (e) {
        if (e.target === modal) closeVoterListModal();
    });
}

let _modalVoters = [];

function openVoterListModal(title, list) {
    ensureModalExists();
    _modalVoters = list;
    document.getElementById("govisModalTitle").textContent =
        title + " (" + list.length + ")";
    document.getElementById("govisModalSearch").value = "";
    renderVoterListModal(list);
    document.getElementById("govisModal").classList.add("modal-visible");
    document.body.style.overflow = "hidden";
}

function closeVoterListModal() {
    const modal = document.getElementById("govisModal");
    if (modal) modal.classList.remove("modal-visible");
    document.body.style.overflow = "";
}

function filterVoterListModal() {
    const q = document.getElementById("govisModalSearch").value.trim().toLowerCase();
    if (!q) return renderVoterListModal(_modalVoters);
    const filtered = _modalVoters.filter(v =>
        String(v.Name || "").toLowerCase().includes(q) ||
        String(v["House No"] || "").toLowerCase().includes(q) ||
        String(v["EPIC No"] || "").toLowerCase().includes(q) ||
        String(v.Villages || "").toLowerCase().includes(q)
    );
    renderVoterListModal(filtered);
}

function leaningColor(leaning) {
    if (leaning === "With Us") return "#28a745";
    if (leaning === "Without Us") return "#dc3545";
    return "#ffc107";
}

function renderVoterListModal(list) {
    const body = document.getElementById("govisModalBody");
    if (!list.length) {
        body.innerHTML = `<div class="modal-empty">No voters match.</div>`;
        return;
    }
    body.innerHTML = list.map(v => `
        <div class="modal-row">
            <div class="modal-row-main">
                <b>${v.Name || "-"}</b>
                <span class="modal-row-sub">EPIC ${v["EPIC No"] || "-"} &middot; House ${v["House No"] || "-"} &middot; ${v.Villages || "-"} &middot; Booth ${v["Booth no."] || "-"}</span>
            </div>
            <div class="modal-row-tags">
                <span class="status-pill" style="background:${leaningColor(v.Leaning)}">${v.Leaning || "Neutral"}</span>
                ${v.Flag === "Yes" ? `<span class="status-pill" style="background:#6f42c1">Flagged</span>` : ""}
                ${v.Follow_Up === "Yes" ? `<span class="status-pill" style="background:#17a2b8">Follow Up</span>` : ""}
            </div>
        </div>
    `).join("");
}
