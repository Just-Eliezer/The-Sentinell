import psutil


def get_process_info(process):
    """Récupère les informations d'un processus."""

    try:
        return {
            "pid": process.pid,
            "name": process.name(),
            "username": process.username(),
            "status": process.status(),
            "cpu_percent": process.cpu_percent(interval=None),
            "memory_percent": round(process.memory_percent(), 2)
        }

    except (psutil.NoSuchProcess, psutil.AccessDenied):
        return None


def get_all_processes():
    """Récupère la liste des processus actifs."""

    processes = []

    for process in psutil.process_iter():
        info = get_process_info(process)

        if info is not None:
            processes.append(info)

    return processes
