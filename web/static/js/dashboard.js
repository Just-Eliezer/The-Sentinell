// ==========================================
// SENTINELLE - JAVASCRIPT DU TABLEAU DE BORD
// ==========================================


// Fonction pour récupérer les données de l'API
async function loadDashboard() {

    try {
        const response = await fetch("/api/dashboard");

        if (!response.ok) {
            throw new Error("Impossible de récupérer les données");
        }

        const data = await response.json();

        // Mise à jour des différentes sections
        updateSystem(data.resources, data.process_count);
        updateNetwork(data.network);
        updateServices(data.services);
        updateProcesses(data.top_processes);
        updateAlerts(data.alerts);

        // Date de dernière actualisation
        document.getElementById("last-update").textContent =
            new Date().toLocaleTimeString("fr-FR");

    } catch (error) {

        console.error("Erreur SENTINELLE :", error);

        document.getElementById("last-update").textContent =
            "Erreur de connexion";
    }
}


// ==========================================
// 1. RESSOURCES SYSTEME
// ==========================================

function updateSystem(resources, processCount) {

    const cpu = resources.cpu;
    const memory = resources.memory;
    const disk = resources.disk;
    const system = resources.system;

    // CPU
    document.getElementById("cpu-value").textContent =
        cpu.usage_percent.toFixed(1) + "%";

    document.getElementById("cpu-detail").textContent =
        cpu.cores + " cœurs · " +
        (cpu.frequency_mhz
            ? cpu.frequency_mhz.toFixed(0) + " MHz"
            : "Fréquence indisponible");

    updateProgress("cpu-bar", cpu.usage_percent);


    // RAM
    document.getElementById("memory-value").textContent =
        memory.usage_percent.toFixed(1) + "%";

    document.getElementById("memory-detail").textContent =
        memory.used_gb + " Go utilisés sur " +
        memory.total_gb + " Go";

    updateProgress("memory-bar", memory.usage_percent);


    // DISQUE
    document.getElementById("disk-value").textContent =
        disk.usage_percent.toFixed(1) + "%";

    document.getElementById("disk-detail").textContent =
        disk.used_gb + " Go utilisés sur " +
        disk.total_gb + " Go";

    updateProgress("disk-bar", disk.usage_percent);


    // PROCESSUS
    document.getElementById("process-count").textContent =
        processCount;


    // INFORMATIONS SYSTEME
    document.getElementById("hostname").textContent =
        system.hostname + " · " + system.system;
}


// Gestion des barres de progression
function updateProgress(elementId, value) {

    const bar = document.getElementById(elementId);

    const percentage = Math.min(100, Math.max(0, value));

    bar.style.width = percentage + "%";

    if (percentage >= 85) {
        bar.style.background = "#fb7185";
    } else if (percentage >= 70) {
        bar.style.background = "#fbbf24";
    } else {
        bar.style.background = "#38bdf8";
    }
}


// ==========================================
// 2. RESEAU
// ==========================================

function updateNetwork(network) {

    const container = document.getElementById("network-list");
    const internetStatus = document.getElementById("internet-status");

    internetStatus.textContent =
        network.internet_connected ? "CONNECTÉ" : "HORS LIGNE";

    internetStatus.className =
        network.internet_connected
            ? "status-badge state-active"
            : "status-badge state-inactive";


    container.innerHTML = "";

    network.interfaces.forEach(interfaceInfo => {

        const row = document.createElement("div");
        row.className = "data-row";

        const name = document.createElement("span");
        name.textContent = interfaceInfo.name;

        const details = document.createElement("small");
        details.textContent =
            interfaceInfo.ipv4 || "Pas d'adresse IPv4";

        const status = document.createElement("span");
        status.className = interfaceInfo.is_up
            ? "state state-active"
            : "state state-inactive";

        status.textContent = interfaceInfo.is_up
            ? "ACTIVE"
            : "INACTIVE";

        row.append(name, details, status);
        container.appendChild(row);
    });
}


// ==========================================
// 3. SERVICES
// ==========================================

function updateServices(services) {

    const container = document.getElementById("service-list");

    const activeCount = services.filter(
        service => service.active
    ).length;

    document.getElementById("service-count").textContent =
        activeCount + " / " + services.length + " actifs";


    container.innerHTML = "";

    services.forEach(service => {

        const row = document.createElement("div");
        row.className = "data-row";

        const name = document.createElement("span");
        name.textContent = service.name;

        const status = document.createElement("span");
        status.className = service.active
            ? "state state-active"
            : "state state-inactive";

        status.textContent = service.status.toUpperCase();

        row.append(name, status);
        container.appendChild(row);
    });
}


// ==========================================
// 4. PROCESSUS
// ==========================================

function updateProcesses(processes) {

    const table = document.getElementById("process-table");

    table.innerHTML = "";

    processes.forEach(process => {

        const row = document.createElement("tr");

        const values = [
            process.name,
            process.pid,
            process.username,
            process.cpu_percent.toFixed(1) + "%",
            process.memory_percent.toFixed(2) + "%",
            process.status
        ];

        values.forEach(value => {

            const cell = document.createElement("td");
            cell.textContent = value;

            row.appendChild(cell);
        });

        table.appendChild(row);
    });
}


// ==========================================
// 5. ALERTES
// ==========================================

function updateAlerts(alerts) {

    const container = document.getElementById("alert-list");

    document.getElementById("alert-count").textContent =
        alerts.length;


    container.innerHTML = "";

    if (alerts.length === 0) {

        const message = document.createElement("div");
        message.className = "no-alert";
        message.textContent = "Aucune anomalie détectée.";

        container.appendChild(message);

        return;
    }


    alerts.forEach(alert => {

        const item = document.createElement("div");
        item.className = "alert-item";

        const title = document.createElement("strong");
        title.textContent = alert.type + " · " +
            (alert.name || "ALERTE");

        const description = document.createElement("p");
        description.textContent = alert.message;

        item.append(title, description);
        container.appendChild(item);
    });
}


// ==========================================
// DEMARRAGE AUTOMATIQUE
// ==========================================

// Première récupération
loadDashboard();

// Actualisation toutes les 5 secondes
setInterval(loadDashboard, 5000);
