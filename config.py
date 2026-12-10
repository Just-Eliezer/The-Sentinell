import json
from pathlib import Path


CONFIG_FILE = Path(__file__).parent / "config" / "config.json"


def load_config():
    """Charge la configuration de SENTINELLE."""

    with open(CONFIG_FILE, "r") as file:
        config = json.load(file)

    return config
