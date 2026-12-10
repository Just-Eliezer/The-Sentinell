import psutil
import socket


def get_network_interfaces():
    """Récupère les informations des interfaces réseau."""

    interfaces = psutil.net_if_addrs()
    stats = psutil.net_if_stats()

    result = []

    for interface, addresses in interfaces.items():

        info = {
            "name": interface,
            "is_up": stats[interface].isup if interface in stats else False,
            "ipv4": None
        }

        for address in addresses:
            if address.family == socket.AF_INET:
                info["ipv4"] = address.address

        result.append(info)

    return result


def check_connectivity():
    """Vérifie la connectivité vers une adresse externe."""

    try:
        connection = socket.create_connection(
            ("1.1.1.1", 53),
            timeout=3
        )
        connection.close()

        return True

    except OSError:
        return False


def get_network_info():
    """Regroupe les informations réseau."""

    return {
        "interfaces": get_network_interfaces(),
        "internet_connected": check_connectivity()
    }
