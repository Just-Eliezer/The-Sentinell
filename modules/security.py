
import subprocess
import re
import ipaddress


SSH_FAILURE_THRESHOLD = 5


def get_ssh_logs():
    """Récupère les journaux du service SSH."""

    result = subprocess.run(
        [
            "journalctl",
            "-u", "sshd",
            "--since", "1 hour ago",
            "--no-pager",
            "-o", "cat"
        ],
        capture_output=True,
        text=True,
        timeout=10
    )

    if result.returncode != 0:
        return []

    return result.stdout.splitlines()


def analyze_ssh_logs(logs):
    """Identifie les échecs SSH et leurs adresses IP."""

    events = []

    failure_patterns = [
        ("FAILED_LOGIN", "Failed password"),
        ("INVALID_USER", "Invalid user"),
        ("AUTH_FAILURE", "authentication failure")
    ]

    for line in logs:
        for event_type, pattern in failure_patterns:

            if pattern.lower() in line.lower():

                match = re.search(
                    r"(?:from\s+|rhost=)([0-9a-fA-F:.]+)",
                    line,
                    re.IGNORECASE
                )

                source_ip = None

                if match:
                    try:
                        source_ip = str(
                            ipaddress.ip_address(match.group(1))
                        )
                    except ValueError:
                        pass

                events.append({
                    "type": event_type,
                    "source_ip": source_ip,
                    "message": "Échec d'authentification SSH détecté"
                })

                break

    return events


def get_ssh_security_events():
    """Récupère et analyse les événements SSH."""

    logs = get_ssh_logs()

    return analyze_ssh_logs(logs)


def get_suspicious_ssh_sources(logs, threshold=SSH_FAILURE_THRESHOLD):
    """Regroupe les échecs SSH par adresse IP."""

    events = analyze_ssh_logs(logs)

    attempts_by_ip = {}

    for event in events:
        source_ip = event["source_ip"]

        if source_ip is None:
            continue

        if source_ip not in attempts_by_ip:
            attempts_by_ip[source_ip] = 0

        attempts_by_ip[source_ip] += 1

    suspicious_sources = []

    for source_ip, attempts in attempts_by_ip.items():

        if attempts >= threshold:
            suspicious_sources.append({
                "source_ip": source_ip,
                "attempts": attempts,
                "threshold": threshold,
                "message": (
                    f"Activité SSH suspecte : {attempts} "
                    f"échecs depuis {source_ip}"
                )
            })

    return suspicious_sources


def get_ssh_suspicious_sources():
    """Détecte les adresses IP ayant accumulé trop d'échecs SSH."""

    logs = get_ssh_logs()

    return get_suspicious_ssh_sources(logs)

