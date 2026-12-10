
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates

from modules.resources import get_all_resources
from modules.processes import get_all_processes
from modules.services import get_all_services
from modules.network import get_network_info
from modules.monitor import get_all_alerts


# Chemin du dossier web
BASE_DIR = Path(__file__).resolve().parent

# Création de l'application FastAPI
app = FastAPI(
    title="SENTINELLE",
    version="1.0.0",
    description="Application de supervision système et réseau"
)

# Configuration des fichiers statiques
app.mount(
    "/static",
    StaticFiles(directory=BASE_DIR / "static"),
    name="static"
)

# Configuration des templates HTML
templates = Jinja2Templates(
    directory=BASE_DIR / "templates"
)


@app.get("/", response_class=HTMLResponse)
async def dashboard(request: Request):
    """Affiche la page principale."""

    return templates.TemplateResponse(
        request=request,
        name="index.html",
        context={"request": request}
    )


@app.get("/api/dashboard")
def dashboard_data():
    """Fournit les données de supervision au navigateur."""

    resources = get_all_resources()
    processes = get_all_processes()
    services = get_all_services()
    network = get_network_info()
    alerts = get_all_alerts()

    # Sélection des cinq processus utilisant le plus de RAM
    top_processes = sorted(
        processes,
        key=lambda process: process["memory_percent"],
        reverse=True
    )[:5]

    return {
        "resources": resources,
        "process_count": len(processes),
        "top_processes": top_processes,
        "services": services,
        "network": network,
        "alerts": alerts
    }
