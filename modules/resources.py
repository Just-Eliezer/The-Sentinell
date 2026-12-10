import psutil
import platform
from datetime import datetime


def get_cpu_info():
    """Récupère les informations du processeur."""
    frequency = psutil.cpu_freq()

    return {
        "usage_percent": psutil.cpu_percent(interval=1),
        "cores": psutil.cpu_count(logical=True),
        "frequency_mhz": frequency.current if frequency else None
    }


def get_memory_info():
    """Récupère les informations de la mémoire RAM."""
    memory = psutil.virtual_memory()

    return {
        "total_gb": round(memory.total / (1024 ** 3), 2),
        "used_gb": round(memory.used / (1024 ** 3), 2),
        "available_gb": round(memory.available / (1024 ** 3), 2),
        "usage_percent": memory.percent
    }


def get_disk_info():
    """Récupère les informations du disque principal."""
    disk = psutil.disk_usage("/")

    return {
        "total_gb": round(disk.total / (1024 ** 3), 2),
        "used_gb": round(disk.used / (1024 ** 3), 2),
        "free_gb": round(disk.free / (1024 ** 3), 2),
        "usage_percent": disk.percent
    }


def get_system_info():
    """Récupère les informations générales du système."""
    return {
        "hostname": platform.node(),
        "system": platform.system(),
        "release": platform.release(),
        "timestamp": datetime.now().isoformat()
    }


def get_all_resources():
    """Regroupe toutes les informations système."""
    return {
        "cpu": get_cpu_info(),
        "memory": get_memory_info(),
        "disk": get_disk_info(),
        "system": get_system_info()
    }
