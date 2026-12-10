
from modules.resources import get_all_resources
from modules.services import get_all_services
from modules.network import get_network_info
from config import load_config
from modules.security import get_ssh_suspicious_sources

def check_resource_alerts():
    """Détecte les dépassements des seuils système."""

    config = load_config()
    resources = get_all_resources()
    thresholds = config["monitoring"]

    alerts = []

    checks = [
        ("CPU", resources["cpu"]["usage_percent"],
         thresholds["cpu_threshold"],
         "Utilisation élevée du processeur"),

        ("RAM", resources["memory"]["usage_percent"],
         thresholds["memory_threshold"],
         "Utilisation élevée de la mémoire RAM"),

        ("DISK", resources["disk"]["usage_percent"],
         thresholds["disk_threshold"],
         "Espace disque fortement utilisé")
    ]

    for name, value, threshold, message in checks:
        if value >= threshold:
            alerts.append({
                "type": name,
                "value": value,
                "threshold": threshold,
                "message": message
            })

    return alerts


def check_service_alerts():
    """Détecte les services Linux inactifs."""

    services = get_all_services()
    alerts = []

    for service in services:
        if not service["active"]:
            alerts.append({
                "type": "SERVICE",
                "name": service["name"],
                "status": service["status"],
                "message": f"Le service {service['name']} est inactif"
            })

    return alerts


def check_network_alerts():
    """Détecte les problèmes de connectivité réseau."""

    network = get_network_info()
    alerts = []

    if not network["internet_connected"]:
        alerts.append({
            "type": "NETWORK",
            "message": "Connexion Internet indisponible"
        })

    return alerts


def get_all_alerts():
    """Regroupe toutes les alertes de SENTINELLE."""

    alerts = []

    alerts.extend(check_resource_alerts())
    alerts.extend(check_service_alerts())
    alerts.extend(check_network_alerts())
    alerts.extend(check_security_alerts())

    return alerts


def check_security_alerts():
    """Détecte les sources SSH ayant trop d'échecs."""

    sources = get_ssh_suspicious_sources()
    alerts = []

    for source in sources:
        alerts.append({
            "type": "SECURITY",
            "name": source["source_ip"],
            "message": source["message"]
        })

    return alerts
