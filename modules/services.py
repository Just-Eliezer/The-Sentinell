import subprocess


# Liste des services que SENTINELLE doit surveiller
SERVICES_TO_MONITOR = [
    "sshd",
    "NetworkManager",
    "postfix",
    "firewalld",
    "docker"
]


def get_service_status(service_name):
    """Vérifie l'état d'un service Linux."""

    result = subprocess.run(
        ["systemctl", "is-active", service_name],
        capture_output=True,
        text=True
    )

    status = result.stdout.strip()

    return {
        "name": service_name,
        "status": status,
        "active": status == "active"
    }


def get_all_services():
    """Récupère l'état de tous les services surveillés."""

    services = []

    for service in SERVICES_TO_MONITOR:
        info = get_service_status(service)
        services.append(info)

    return services
