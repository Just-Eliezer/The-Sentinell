// ==========================================
// SENTINELLE - JAVASCRIPT DU TABLEAU DE BORD
// ==========================================

const REFRESH_MS = 5000;
const TIMEOUT_MS = 8000;
const WARN = 70;
const CRIT = 85;
const HISTORY_SIZE = 60; // environ 5 minutes

const history = { cpu: [], memory: [], disk: [] };

const byId = id => document.getElementById(id);
const isNumber = value => typeof value === "number" && Number.isFinite(value);
const percent = (value, digits = 1) =>
    isNumber(value) ? value.toFixed(digits).replace(".", ",") + " %" : "–";

const gigabytes = (used, total) =>
    used.toLocaleString("fr-FR") + " Go utilisés sur " +
    total.toLocaleString("fr-FR") + " Go";

function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
}

function setText(id, text) {
    const node = byId(id);
    // N'écrit que si le texte change (évite les annonces répétées des lecteurs d'écran)
    if (node.textContent !== String(text)) node.textContent = text;
}


// Boucle d'actualisation : la requête suivante attend la fin de la précédente
async function loadDashboard() {

    try {
        const response = await fetch("/api/dashboard", {
            cache: "no-store",
            signal: AbortSignal.timeout(TIMEOUT_MS)
        });

        if (!response.ok) {
            throw new Error("Réponse HTTP " + response.status);
        }

        render(await response.json());

    } catch (error) {
        console.error("Erreur SENTINELLE :", error);
        document.body.classList.add("stale");
        if (location.protocol === "file:") {
            setVerdict("down", "Le serveur n'est pas lancé",
                "Cette page est ouverte comme un simple fichier. Démarrez le serveur, puis ouvrez son adresse dans le navigateur.");
        } else {
            setVerdict("down", "Impossible de joindre le serveur",
                "Aucune donnée à jour (" + error.message + "). Nouvelle tentative automatique.");
        }

    } finally {
        setTimeout(loadDashboard, REFRESH_MS);
    }
}


function render(data) {

    document.body.classList.remove("stale");

    // Chaque section est isolée : une donnée manquante ne bloque pas les autres
    const failed = [];
    const sections = [
        ["ressources", () => updateSystem(data.resources, data.process_count)],
        ["réseau", () => updateNetwork(data.network)],
        ["services", () => updateServices(data.services)],
        ["processus", () => updateProcesses(data.top_processes)],
        ["alertes", () => updateAlerts(data.alerts)]
    ];

    sections.forEach(([label, update]) => {
        try {
            update();
        } catch (error) {
            console.error("Section " + label + " :", error);
            failed.push(label);
        }
    });

    updateVerdict(data, failed);
    setText("last-update", new Date().toLocaleTimeString("fr-FR"));
}


// ==========================================
// ETAT GLOBAL
// ==========================================

function setVerdict(level, title, detail) {
    byId("overview").dataset.level = level;
    setText("verdict-title", title);
    setText("verdict-detail", detail);
}

function updateVerdict(data, failed) {

    const issues = [];
    let critical = false;

    const resources = data.resources || {};

    [["Processeur", resources.cpu],
     ["Mémoire", resources.memory],
     ["Stockage", resources.disk]].forEach(([label, item]) => {
        const value = item?.usage_percent;
        if (value >= WARN) issues.push(label + " à " + percent(value));
        if (value >= CRIT) critical = true;
    });

    if (data.network && !data.network.internet_connected) {
        issues.push("Internet hors ligne");
        critical = true;
    }

    const stopped = (data.services || []).filter(s => !s.active).length;
    if (stopped) issues.push(stopped + (stopped > 1 ? " services arrêtés" : " service arrêté"));

    const alerts = (data.alerts || []).length;
    if (alerts) issues.push(alerts + (alerts > 1 ? " alertes" : " alerte"));

    if (failed.length) issues.push("Données indisponibles : " + failed.join(", "));

    if (issues.length === 0) {
        setVerdict("ok", "Le système fonctionne normalement",
            "Aucune alerte, ressources sous les seuils.");
        return;
    }

    setVerdict(
        critical ? "crit" : "warn",
        critical ? "Intervention nécessaire" : "Système à surveiller",
        issues.join(", ") + "."
    );
}


// ==========================================
// 1. RESSOURCES SYSTEME
// ==========================================

function updateSystem(resources, processCount) {

    const { cpu, memory, disk, system } = resources;

    updateGauge("cpu", cpu.usage_percent);
    setText("cpu-detail",
        (cpu.cores ?? "?") + " cœurs, " +
        (cpu.frequency_mhz
            ? Math.round(cpu.frequency_mhz) + " MHz"
            : "fréquence indisponible"));

    updateGauge("memory", memory.usage_percent);
    setText("memory-detail",
        gigabytes(memory.used_gb, memory.total_gb));

    updateGauge("disk", disk.usage_percent);
    setText("disk-detail",
        gigabytes(disk.used_gb, disk.total_gb));

    setText("process-count", processCount ?? "–");

    setText("hostname", system.hostname + " (" + system.system + ")");
}


function updateGauge(name, value) {

    setText(name + "-value", percent(value));

    if (!isNumber(value)) return;

    const clamped = Math.min(100, Math.max(0, value));
    const bar = byId(name + "-bar");

    bar.style.width = clamped + "%";
    bar.closest(".gauge").dataset.level =
        clamped >= CRIT ? "crit" : clamped >= WARN ? "warn" : "ok";

    // Courbe d'historique
    const points = history[name];
    points.push(clamped);
    if (points.length > HISTORY_SIZE) points.shift();

    const step = 120 / (HISTORY_SIZE - 1);
    const start = HISTORY_SIZE - points.length;

    byId(name + "-spark").querySelector("polyline").setAttribute("points",
        points.map((v, i) =>
            ((start + i) * step).toFixed(1) + "," + (39 - v * 0.38).toFixed(1)
        ).join(" "));
}


// ==========================================
// 2. RESEAU
// ==========================================

function updateNetwork(network) {

    const status = byId("internet-status");
    status.textContent = network.internet_connected ? "Internet connecté" : "Hors ligne";
    status.className = "state " +
        (network.internet_connected ? "state-active" : "state-inactive");

    fillList("network-list", network.interfaces, "Aucune interface détectée.", item => [
        element("span", item.name, "name"),
        element("small", item.ipv4 || "Sans IPv4"),
        element("span", item.is_up ? "Active" : "Inactive",
            "state " + (item.is_up ? "state-active" : "state-inactive"))
    ]);
}


// ==========================================
// 3. SERVICES
// ==========================================

function updateServices(services) {

    const active = services.filter(s => s.active).length;
    setText("service-count", active + " sur " + services.length + " actifs");

    fillList("service-list", services, "Aucun service surveillé.", service => [
        element("span", service.name, "name"),
        element("span", service.status || "inconnu",
            "state " + (service.active ? "state-active" : "state-inactive"))
    ]);
}


function fillList(id, items, emptyMessage, buildCells) {

    const rows = items.map(item => {
        const row = element("li");
        row.append(...buildCells(item));
        return row;
    });

    byId(id).replaceChildren(
        ...(rows.length ? rows : [element("li", emptyMessage)]));
}


// ==========================================
// 4. PROCESSUS
// ==========================================

function updateProcesses(processes) {

    const rows = processes.map(proc => {
        const row = element("tr");
        row.append(
            element("td", proc.name || "–"),
            element("td", proc.pid ?? "–", "num"),
            element("td", proc.username || "–"),
            element("td", percent(proc.cpu_percent), "num"),
            element("td", percent(proc.memory_percent, 2), "num"),
            element("td", proc.status || "–")
        );
        return row;
    });

    if (!rows.length) {
        const cell = element("td", "Aucun processus à afficher.");
        cell.colSpan = 6;
        const row = element("tr");
        row.append(cell);
        rows.push(row);
    }

    byId("process-table").replaceChildren(...rows);
}


// ==========================================
// 5. ALERTES
// ==========================================

function updateAlerts(alerts) {

    setText("alert-count",
        alerts.length + (alerts.length > 1 ? " actives" : " active"));

    const items = alerts.map(alert => {
        const item = element("div", undefined, "alert-item");
        item.append(
            element("strong",
                [alert.type, alert.name].filter(Boolean).join(" : ") || "Alerte"),
            element("p", alert.message || "")
        );
        return item;
    });

    byId("alert-list").replaceChildren(
        ...(items.length ? items : [element("p", "Aucune anomalie détectée.", "empty")]));
}


// ==========================================
// NAVIGATION ET DEMARRAGE
// ==========================================

document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", () => {
        document.querySelector(".nav-link.active")?.classList.remove("active");
        link.classList.add("active");
    });
});

loadDashboard();
